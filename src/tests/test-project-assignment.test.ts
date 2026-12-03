/**
 * Vérifie que la liste des suites « pures » reste honnête.
 *
 * @remarks
 * La suite unitaire tourne en deux projets Vitest (voir `vitest-projects.ts` et le
 * bloc `projects` de `vite.config.ts`) : « pure » partage son registre de modules
 * entre ses fichiers (`isolate: false`), « dom » garde l'isolation par fichier et
 * le setup du navigateur français. Le partage ne peut rien casser tant que la
 * liste « pure » ne contient que de la logique : ni rendu (`react-dom/server`),
 * ni option `happy-dom`, ni chaîne d'imports — directe ou via les réexports d'un
 * barrel, que le garde-fou suit — atteignant un module d'application dont l'état
 * vit au niveau du module (moteur, audio, préférences, journal UCI, chargement de
 * dictionnaire). Ce test échoue, en nommant le fichier, la ligne et la raison,
 * dès que la liste glisse dans l'un de ces cas — ou quand un fichier listé a
 * été renommé ou supprimé sans que la liste suive.
 *
 * La base de parties est volontairement absente des imports interdits : son
 * constructeur n'a pas d'effet de bord et les suites ne lisent que `SAMPLE_GAMES`.
 *
 * Un fichier de test ajouté à `src/tests` rejoint « dom » automatiquement (le
 * projet sûr, isolé) ; le déplacer vers « pure » exige de satisfaire les règles
 * ci-dessus. Une dérive est donc lente et sûre — un fichier mal classé resterait
 * isolé et ralenti, jamais partagé par erreur — et ce test la nomme au lieu de
 * la laisser passer.
 *
 * Le même fichier vérifie l'autre côté de la frontière : le setup « dom » ne
 * précharge que le dictionnaire français (l'anglais replie sur sa table
 * statique), donc une suite qui appelle `setLanguage` sur une autre langue doit
 * gérer son cache elle-même — `preloadAllDictionaries` ou `resetDictionaryCache`
 * — et le garde-fou nomme le fichier et la ligne quand une suite oublie.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { PURE_TEST_FILES } from '../../vitest-projects';

const ROOT = process.cwd();

/**
 * Ce fichier-ci est dans la liste « pure » comme les autres, mais son propre
 * source contient littéralement les motifs interdits (les expressions régulières
 * de détection et leur documentation). Les analyses de contenu l'écartent donc
 * d'elles-mêmes ; l'analyse d'existence et de forme s'applique quand même.
 */
const SELF = 'src/tests/test-project-assignment.test.ts';

/** Imports dont l'état runtime vit au niveau du module : interdits dans « pure ». */
const FORBIDDEN_IMPORTS: ReadonlyArray<{ readonly pattern: RegExp; readonly why: string }> = [
  {
    pattern: /react-dom\/server/,
    why: 'rend des composants : la suite a besoin du projet « dom » (setup + isolation)',
  },
  {
    pattern: /dictionary-loader/,
    why: 'dépend du préchargement synchrone des dictionnaires, propre au projet « dom »',
  },
  {
    pattern: /from '\.\.\/modules\/engine'/,
    why: 'le barrel moteur exporte engine-service, settings-storage et opponent-engine',
  },
  {
    pattern: /modules\/engine\/(engine-service|settings-storage|opponent-engine|uci-debug-log)/,
    why: 'singleton d’application : un registre partagé le laisserait fuiter entre fichiers',
  },
  {
    pattern: /from '\.\.\/modules\/audio'/,
    why: 'le barrel audio exporte audio-service, qui installe un écouteur au niveau du module',
  },
  {
    pattern: /modules\/audio\/audio-service/,
    why: 'singleton d’application : un registre partagé le laisserait fuiter entre fichiers',
  },
  {
    pattern: /preference-storage/,
    why: 'mémoire de repli au niveau du module : état partagé entre fichiers d’un même worker',
  },
];

/**
 * Modules dont l'état runtime vit au niveau du module. Contrairement à
 * FORBIDDEN_IMPORTS (qui matche les lignes d'import du fichier de test lui-même),
 * ces motifs matchent le chemin résolu de tout module atteint par la suite —
 * l'analyse transitive suit les réexports des barrels, qu'une suite est aussi
 * chargée d'état que le module le plus profond de sa chaîne d'imports.
 */
const FORBIDDEN_MODULE_PATHS: ReadonlyArray<{
  readonly pattern: RegExp;
  readonly why: string;
}> = [
  {
    pattern: /preferences\/preference-storage/,
    why: 'mémoire de repli au niveau du module : état partagé entre fichiers d’un même worker',
  },
  {
    pattern: /modules\/i18n\/dictionary-loader/,
    why: 'cache de dictionnaires au niveau du module, propre au projet « dom »',
  },
  {
    pattern: /modules\/engine\/(engine-service|settings-storage|opponent-engine|uci-debug-log)/,
    why: 'singleton d’application : un registre partagé le laisserait fuiter entre fichiers',
  },
  {
    pattern: /modules\/audio\/audio-service/,
    why: 'singleton d’application : installe un écouteur au niveau du module',
  },
];

/**
 * Formes d'imports/réexports « type » uniquement : effacés à l'exécution, ils ne
 * chargent rien. Le balisage est volontairement limité aux formes qui portent
 * réellement `from` — une déclaration locale `export type Flag = boolean;` n'en
 * porte pas, et une recherche non-gourmande jusqu'au prochain `from '…'` avalerait
 * un réexport exécuté voisin (revue Copilot du 2026-12-03 : le réexport d'un
 * singleton devenait invisible au scan).
 */
const TYPE_ONLY_STATEMENTS: readonly RegExp[] = [
  /import\s+type\s+(?:\{[^}]*\}|\*\s+as\s+[\w$]+|[\w$]+(?:\s*,\s*\{[^}]*\})?)\s*from\s+['"][^'"]+['"]/g,
  /export\s+type\s+(?:\{[^}]*\}|\*\s+as\s+[\w$]+)\s*from\s+['"][^'"]+['"]/g,
];

/**
 * Retire les instructions « type » du texte source, en préservant les sauts de
 * ligne : un motif supprimé est remplacé par autant de sauts de ligne qu'il en
 * contenait, pour que les numéros de ligne signalés dans les diagnostics
 * (`fichier:ligne`) restent exacts.
 */
function withoutTypeOnlyImports(content: string): string {
  let stripped = content;
  for (const pattern of TYPE_ONLY_STATEMENTS) {
    stripped = stripped.replace(pattern, (match) => '\n'.repeat((match.match(/\n/g) ?? []).length));
  }
  return stripped;
}

/** Specifiers relatifs chargés par ce texte source : statique, réexport, effet de bord, dynamique. */
function relativeSpecifiersIn(content: string): string[] {
  const stripped = withoutTypeOnlyImports(content);
  const specs: string[] = [];
  for (const match of stripped.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) specs.push(match[1]);
  for (const match of stripped.matchAll(/import\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g)) {
    specs.push(match[1]);
  }
  for (const match of stripped.matchAll(/^\s*import\s+['"](\.[^'"]+)['"]/gm)) specs.push(match[1]);
  return specs;
}

/** Specifiers relatifs qu'un fichier module charge vraiment. */
function loadedRelativeSpecifiers(file: string): string[] {
  return relativeSpecifiersIn(readFileSync(file, 'utf8'));
}

/** Résout './x' ou '../x' vers un fichier source, extensions TypeScript comprises. */
function resolveLocalModule(importer: string, specifier: string): string | null {
  const base = resolve(dirname(importer), specifier);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mts`,
    resolve(base, 'index.ts'),
    resolve(base, 'index.tsx'),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

describe('liste des suites « pures » : frontière honnête', () => {
  it('ne référence que des fichiers de test existants, sans doublon', () => {
    const problems: string[] = [];
    const shape = /^src\/tests\/[^/]+\.test\.tsx?$/;
    for (const file of PURE_TEST_FILES) {
      if (!shape.test(file)) {
        problems.push(`${file} : ce n’est pas un fichier de test de src/tests/`);
      } else if (!existsSync(resolve(ROOT, file))) {
        problems.push(`${file} : listé comme pur mais absent du dépôt — renommé ou supprimé ?`);
      }
    }
    const duplicated = PURE_TEST_FILES.filter(
      (file, index) => PURE_TEST_FILES.indexOf(file) !== index,
    );
    for (const file of duplicated) {
      problems.push(`${file} : listé deux fois`);
    }
    expect(
      problems,
      'La liste des fichiers « pures » (vitest-projects.ts) a dérivé : un fichier listé ' +
        'n’existe plus, n’a pas la bonne forme, ou figure deux fois. Corriger la liste — ' +
        'sinon le fichier concerné part silencieusement dans le projet « dom ».',
    ).toEqual([]);
  });

  it('aucune suite « pure » n’opte dans happy-dom', () => {
    const offenders = PURE_TEST_FILES.filter(
      (file) =>
        file !== SELF &&
        readFileSync(resolve(ROOT, file), 'utf8').includes('@vitest-environment happy-dom'),
    );
    expect(
      offenders,
      'Ces fichiers sont listés comme « pures » mais déclarent happy-dom : ils dépendent ' +
        'du DOM et doivent vivre dans le projet « dom » (retirer la liste pure, ou le ' +
        'docblock, selon l’intention).',
    ).toEqual([]);
  });

  it('aucune suite « pure » n’importe un module à état partagé', () => {
    const offenders: string[] = [];
    for (const file of PURE_TEST_FILES) {
      if (file === SELF) continue;
      // Contenu après effacement des instructions « type » : un `import type`
      // est effacé à l'exécution et ne charge aucun singleton — il ne doit pas
      // rejeter une suite légitimement pure. Les sauts de ligne étant préservés,
      // les numéros signalés restent exacts.
      const lines = withoutTypeOnlyImports(readFileSync(resolve(ROOT, file), 'utf8')).split('\n');
      lines.forEach((line, index) => {
        for (const { pattern, why } of FORBIDDEN_IMPORTS) {
          if (pattern.test(line)) {
            offenders.push(`${file}:${index + 1} : ${line.trim()} — ${why}`);
          }
        }
      });
    }
    expect(
      offenders,
      'Ces lignes importent un module dont l’état runtime est partagé entre les fichiers ' +
        'd’un même worker — incompatible avec « pure » (isolate: false). Retirer le ' +
        'fichier de la liste pure (il rejoindra « dom », isolé) ou importer une ' +
        'fonction sans état au niveau du module.',
    ).toEqual([]);
  });

  it('n’atteint aucun module à état via un barrel ou un réexport', () => {
    const offenders: string[] = [];
    // Une ligne ne compte que dans un véritable import/export : la prose qui
    // cite un module interdit (docblocks de ce fichier et de `vitest-projects.ts`)
    // n'est pas un import.
    const statementContext = /(?:from\s+['"]|import\s*\(\s*['"]|^\s*import\s+['"])/;

    for (const file of PURE_TEST_FILES) {
      if (file === SELF) continue;
      const start = resolve(ROOT, file);
      const queue: string[][] = [[start]];
      const visited = new Set<string>([start]);
      while (queue.length > 0) {
        const chain = queue.shift() ?? [];
        const current = chain[chain.length - 1] ?? start;
        const modulePath = relative(ROOT, current);
        const chainText = chain.map((step) => relative(ROOT, step)).join(' → ');

        const forbidden = FORBIDDEN_MODULE_PATHS.find(({ pattern }) => pattern.test(modulePath));
        if (forbidden !== undefined) {
          offenders.push(`${chainText} — ${forbidden.why}`);
          break; // approfondir un module interdit ne change rien
        }
        // Idem qu'au contrôle direct : un `import type … from 'react-dom/server'`
        // ne charge rien et ne doit pas signaler le module intermédiaire.
        const renders = withoutTypeOnlyImports(readFileSync(current, 'utf8'))
          .split('\n')
          .some((line) => /react-dom\/server/.test(line) && statementContext.test(line));
        if (renders) {
          offenders.push(`${chainText} — importe react-dom/server`);
          break;
        }
        for (const specifier of loadedRelativeSpecifiers(current)) {
          const target = resolveLocalModule(current, specifier);
          if (target !== null && !visited.has(target)) {
            visited.add(target);
            queue.push([...chain, target]);
          }
        }
      }
    }

    expect(
      offenders,
      'Ces suites « pure » atteignent un module dont l’état runtime est partagé entre ' +
        'les fichiers d’un même worker — directement ou via un réexport de barrel ' +
        '(le garde-fou suit le graphe des imports). Retirer le fichier de la liste ' +
        'pure (il rejoindra « dom », isolé) ou couper la chaîne vers le module à état.',
    ).toEqual([]);
  });
});

describe('setup « dom » : préchargement ciblé', () => {
  const TESTS_DIR = resolve(ROOT, 'src', 'tests');

  /**
   * Le setup ne précharge que le français — l'anglais se replie sur la table
   * statique de `dictionary-loader` — donc une suite « dom » qui appelle
   * `setLanguage('de')` (littéral) rendrait du texte anglais et échouerait sur un
   * détail de cache, pas sur le code testé. La suite doit gérer son cache
   * elle-même : précharger ce qu'elle affirme (`loadDictionary('de')`,
   * `preloadAllDictionaries()`) ou repartir du cache vide pour observer le
   * téléchargement réel (`resetDictionaryCache()`).
   *
   * Deux limites assumées, documentées plutôt que simulées :
   * 1. seuls les appels à argument littéral sont vus — `setLanguage(target)` par
   *    variable échappe au balayage, la suite qui l'écrit reste responsable de
   *    son cache ;
   * 2. `saveStoredLanguage('de')` n'est pas signalé : ce n'est qu'une écriture de
   *    préférence, elle ne devient une dépendance de cache que combinée à un rendu
   *    de texte traduit — une cooccurrence au niveau du fichier ne permet pas de
   *    le savoir. Les suites qui combinent les deux (par exemple
   *    `board-piece-theme.test.ts`, qui affiche l'interface en allemand)
   *    préchargent la langue et l'écrivent en commentaire.
   */
  it('toute suite « dom » qui appelle setLanguage sur une autre langue gère son cache', () => {
    const offenders: string[] = [];
    const otherLanguage = '(de|es|ru|vi|zh-CN|zh-TW)';
    const switchCall = new RegExp(`\\bsetLanguage\\s*\\(\\s*['"\`]${otherLanguage}['"\`]`);
    const selfManagesCache = /preloadAllDictionaries|resetDictionaryCache|loadDictionary/;

    const files = readdirSync(TESTS_DIR).filter(
      (name) => name.endsWith('.test.ts') || name.endsWith('.test.tsx'),
    );

    for (const name of files) {
      const file = resolve(TESTS_DIR, name);
      // Les chemins de PURE_TEST_FILES sont relatifs à la racine du dépôt.
      if (PURE_TEST_FILES.some((p) => resolve(ROOT, p) === file)) continue;
      if (file.endsWith(SELF)) continue; // le présent fichier ne rend rien

      const lines = readFileSync(file, 'utf8').split('\n');
      const first = lines.findIndex((l) => switchCall.test(l));
      if (first === -1) continue;
      if (lines.some((l) => selfManagesCache.test(l))) continue;

      offenders.push(
        `${name}:${first + 1} : ${lines[first]?.trim()} — la suite appelle setLanguage ` +
          'sur une langue que le setup « dom » ne précharge pas (seul « fr » est ' +
          'préchargé ; « en » est le repli statique). Gérer le cache dans la suite : ' +
          "loadDictionary('xx')/preloadAllDictionaries() avant le rendu, ou " +
          'resetDictionaryCache() pour observer le téléchargement réel.',
      );
    }

    expect(
      offenders,
      'Ces suites « dom » basculent vers une langue hors du préchargement du setup. ' +
        'Sans cache local, le fournisseur rend l’anglais (repli statique) et les ' +
        'assertions de textes traduits échouent avec un message qui nie le problème. ' +
        'Ajouter loadDictionary(...) / preloadAllDictionaries() (avant le rendu) ou ' +
        'resetDictionaryCache() (pour tester le chargement à la demande).',
    ).toEqual([]);
  });
});

describe('analyse du garde-fou : instructions « type »', () => {
  /**
   * Cas de la revue Copilot du 2026-12-03 : une déclaration de type locale
   * (`export type Flag = boolean;`, sans `from`) suivie d'un réexport exécuté.
   * L'ancien effacement — « export type » suivi de n'importe quel texte jusqu'au
   * prochain `from` — avalait le réexport : une suite réexportant un singleton
   * passait le contrôle de frontière sans que sa dépendance soit visible.
   */
  it('ne prend pas une déclaration de type locale pour un réexport de type', () => {
    const fixture = [
      'export type Flag = boolean;',
      "export { engineService } from '../engine/engine-service';",
      "export type { View } from './types';",
      "export type * as Views from './views';",
      "import type { Raw } from './raw';",
      "import type Legacy from './legacy';",
      "import type * as NS from './ns';",
      "import { live } from './live';",
    ].join('\n');

    expect(relativeSpecifiersIn(fixture)).toEqual(['../engine/engine-service', './live']);
  });

  /**
   * Cas du troisième cycle de la revue Copilot (2026-12-03) : les deux contrôles
   * par lignes (scan direct et détection `react-dom/server`) lisaient le contenu
   * brut — un `import type` d'un module à état rejetait une suite légitimement
   * pure, alors qu'il ne charge rien à l'exécution. Les deux contrôles lisent
   * maintenant le contenu après effacement ; l'effacement préserve les sauts de
   * ligne pour que les diagnostics `fichier:ligne` restent exacts.
   */
  it('rends les imports de type invisibles aux contrôles sans décaler les lignes', () => {
    const fixture = [
      "import type { EngineSwitchState } from '../modules/engine/engine-service';",
      "import type { ServerRenderFunction } from 'react-dom/server';",
      'import type {',
      '  DeepType,',
      "} from '../modules/i18n/dictionary-loader';",
      "import { live } from './live';",
    ].join('\n');

    const stripped = withoutTypeOnlyImports(fixture).split('\n');

    // Préservation des sauts de ligne : l'import valeur reste en ligne 6.
    expect(stripped).toHaveLength(6);
    expect(stripped[5]).toBe("import { live } from './live';");
    // Le contrôle direct, appliqué au contenu effacé, ne voit plus rien…
    for (const line of stripped) {
      for (const { pattern } of FORBIDDEN_IMPORTS) {
        expect(pattern.test(line)).toBe(false);
      }
    }
    // …ni le contrôle `react-dom/server`.
    expect(stripped.join('\n')).not.toContain('react-dom/server');
  });
});
