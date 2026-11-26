/**
 * Vérifie que la documentation ne recopie pas des faits qui appartiennent au code.
 *
 * @remarks
 * La charte (`docs/README.md`, §2 « un seul propriétaire par fait ») dit qu'un fait a un seul
 * propriétaire et que les autres documents y renvoient par un lien. La règle existait sans
 * contrôle : un badge a annoncé React 18 quand le projet tournait en 19, le README a présenté
 * quatre thèmes de plateau quand `themes.ts` en déclarait dix, et l'inventaire des clés
 * `localStorage` de la check-list de publication listait des clés disparues en oubliant les
 * nouvelles. Les quatre écarts sont corrigés ; ce fichier les empêche de revenir.
 *
 * Ce fichier ne réécrit aucune documentation : il échoue, en nommant le fichier, la ligne et la
 * valeur attendue. La correction reste un geste humain — soit on met à jour la prose, soit on
 * supprime la copie et on renvoie au code, ce que la charte préfère.
 *
 * Il lit les sources comme du texte plutôt que de les importer : les modules de `src/` utilisent
 * les alias de `tsconfig` et du JSX, qu'un test unitaire tournant sous Node ne résout pas. Le
 * dépôt a déjà ce précédent avec `src/tests/workflow-runner-image.test.ts`.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();

function read(relativePath: string): string {
  return readFileSync(resolve(ROOT, relativePath), 'utf8');
}

/** Lit une version dans `package.json`, sans son préfixe de portée (`^`, `~`). */
function declaredVersion(packageName: string): string {
  const manifest = JSON.parse(read('package.json')) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const spec =
    manifest.dependencies?.[packageName] ?? manifest.devDependencies?.[packageName] ?? '';
  const version = spec.replace(/^[\^~]/, '');
  if (!version)
    throw new Error(`${packageName} n'est déclaré ni dans dependencies ni dans devDependencies`);
  return version;
}

/** Découpe un fichier en lignes, pour nommer la ligne fautive dans le message d'échec. */
function lineOf(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

/** Tous les documents Markdown et HTML de `docs/`, en chemins absolus. */
function documentationFiles(): string[] {
  const found: string[] = [];
  const walk = (absolute: string): void => {
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      const child = resolve(absolute, entry.name);
      if (entry.isDirectory()) walk(child);
      else if (entry.name.endsWith('.md') || entry.name.endsWith('.html')) found.push(child);
    }
  };
  walk(resolve(ROOT, 'docs'));
  return found;
}

function markdownFiles(): string[] {
  return documentationFiles().filter((file) => file.endsWith('.md'));
}

describe('README : les badges annoncent les versions installées', () => {
  const readme = read('README.md');

  /** Un badge shields.io de version, par exemple `[![React](…/badge/React-18.3.1-…)]`. */
  const badgeVersionPattern = /badge\/([A-Za-z .]+)-(\d+\.\d+\.\d+)-/g;

  const claimed = [...readme.matchAll(badgeVersionPattern)].map((match) => ({
    label: (match[1] ?? '').trim(),
    version: match[2] ?? '',
    line: lineOf(readme, match.index ?? 0),
  }));

  it('trouve au moins un badge de version à vérifier', () => {
    expect(claimed.length).toBeGreaterThan(0);
  });

  const packages: Record<string, string> = {
    TypeScript: 'typescript',
    React: 'react',
    Vite: 'vite',
    TailwindCSS: 'tailwindcss',
    Vitest: 'vitest',
    Playwright: '@playwright/test',
    Zod: 'zod',
  };

  it.each(Object.entries(packages))(
    'le badge %s correspond à package.json',
    (label, packageName) => {
      const badges = claimed.filter((badge) => badge.label === label);
      if (badges.length === 0) return; // Un badge retiré n'est pas une erreur.
      const expected = declaredVersion(packageName);
      for (const badge of badges) {
        expect(
          badge.version,
          `README.md ligne ${badge.line} : le badge ${label} annonce ${badge.version}, ` +
            `package.json déclare ${expected}. Corriger le badge, ou le remplacer par un badge ` +
            'dynamique pour que la version cesse d’être recopiée à la main.',
        ).toBe(expected);
      }
    },
  );

  it('le badge Bun correspond à packageManager', () => {
    const manifest = JSON.parse(read('package.json')) as { packageManager?: string };
    const pinned = /^bun@(\d+\.\d+\.\d+)$/.exec(manifest.packageManager ?? '')?.[1];
    expect(
      pinned,
      'package.json doit épingler une version exacte de Bun dans packageManager',
    ).toBeDefined();
    const bunBadges = claimed.filter((badge) => badge.label === 'Bun');
    for (const badge of bunBadges) {
      expect(
        badge.version,
        `README.md ligne ${badge.line} : le badge Bun contredit packageManager`,
      ).toBe(pinned);
    }
  });
});

describe('README : le catalogue de thèmes n’est pas recopié', () => {
  const readme = read('README.md');

  /**
   * Le README énumérait quatre thèmes de plateau comme s'il n'y en avait que quatre, alors que
   * `themes.ts` en déclarait dix, plus neuf jeux de pièces et onze presets. Le remède n'est pas de
   * mettre le compte à jour — il périmerait au thème suivant — mais de ne pas tenir de compte du
   * tout : le catalogue vit dans `themes.ts`, qui est un fichier TypeScript lisible.
   *
   * Ce test refuse donc un total en prose. S'il échoue, la réponse attendue n'est pas « corriger
   * le nombre » mais « supprimer le nombre ».
   */
  it('n’annonce aucun total de thèmes', () => {
    // Le README est en anglais : on cherche la forme anglaise. Le français est couvert au cas où
    // une section serait retraduite un jour.
    const totals = [
      ...readme.matchAll(
        /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+(?:built-in\s+)?(?:board|piece|plateau|pièce)s?\s+(?:themes?|thèmes?)/gi,
      ),
    ].map((match) => match[0]);
    expect(
      totals,
      'README.md annonce un total de thèmes. Ce total a déjà divergé du code une fois : ' +
        'retirer le chiffre (et la liste nominative) et renvoyer à src/modules/board-ui/themes.ts.',
    ).toEqual([]);
  });

  it('n’énumère pas les thèmes de plateau', () => {
    // La forme qui a périmé : une puce « Board Themes » suivie d'une sous-liste de quatre thèmes.
    // Une énumération se relit mal et se met à jour encore plus mal ; un renvoi au fichier, non.
    const lines = readme.split('\n');
    const index = lines.findIndex((line) => /\*\*Board Themes\*\*/.test(line));
    expect(index, 'README.md doit garder une puce « Board Themes »').toBeGreaterThan(-1);
    const following = lines[index + 1] ?? '';
    expect(
      /^\s+[-*]\s/.test(following),
      'README.md énumère les thèmes de plateau en sous-liste. Cette liste a déjà annoncé quatre ' +
        'thèmes quand themes.ts en déclarait dix : renvoyer au fichier au lieu de lister.',
    ).toBe(false);
  });
});

describe('check-list de publication : les clés localStorage sont celles du registre', () => {
  const checklist = read('docs/how-to/pre-publication-checklist.md');
  const registry = read('src/modules/preferences/registry.ts');
  const soundSettings = read('src/modules/preferences/sound-settings.ts');
  const engineSettings = read('packages/core/src/engine/settings.ts');

  /**
   * Toutes les clés de stockage que le registre déclare.
   *
   * Trois entrées du registre n'écrivent pas leur clé en clair : deux passent par
   * `SOUND_STORAGE_KEYS` (contrat de préférence, `preferences/sound-settings.ts`) et une par
   * `ENGINE_SETTINGS_STORAGE_KEY` (cœur partagé).
   * On résout ces deux constantes à leur source plutôt que de les recopier ici : un test qui
   * dupliquerait la valeur ne vérifierait plus rien.
   */
  function keysInRegistry(): string[] {
    const literal = [...registry.matchAll(/storageKey: '([^']+)'/g)].map((match) => match[1] ?? '');
    const soundEnabled = /ENABLED: '([^']+)'/.exec(soundSettings)?.[1];
    const soundVolume = /VOLUME: '([^']+)'/.exec(soundSettings)?.[1];
    const engineSettingsKey = /ENGINE_SETTINGS_STORAGE_KEY = '([^']+)'/.exec(engineSettings)?.[1];
    const resolved: string[] = [];
    for (const key of literal) resolved.push(key);
    // Les constantes apparaissent dans le registre sous leur nom, pas entre quotes : on les
    // ajoute explicitement, en n'admettant aucune valeur manquante.
    if (registry.includes('SOUND_STORAGE_KEYS.ENABLED')) {
      if (!soundEnabled) throw new Error('SOUND_STORAGE_KEYS.ENABLED introuvable dans types.ts');
      resolved.push(soundEnabled);
    }
    if (registry.includes('SOUND_STORAGE_KEYS.VOLUME')) {
      if (!soundVolume) throw new Error('SOUND_STORAGE_KEYS.VOLUME introuvable dans types.ts');
      resolved.push(soundVolume);
    }
    if (registry.includes('ENGINE_SETTINGS_STORAGE_KEY')) {
      if (!engineSettingsKey)
        throw new Error('ENGINE_SETTINGS_STORAGE_KEY introuvable dans settings.ts');
      resolved.push(engineSettingsKey);
    }
    return resolved;
  }

  /**
   * Les clés d'ancienne génération que le registre migre encore.
   *
   * Elles font partie du registre — c'est lui qui les connaît, les lit et les réécrit sous la
   * nouvelle clé — mais elles ne comptent pas dans le total des clés *écrites* : les compter
   * reviendrait à annoncer deux fois la même préférence.
   */
  function legacyKeysInRegistry(): string[] {
    return [...registry.matchAll(/legacyKeys: \[([^\]]*)\]/g)]
      .flatMap((match) => [...(match[1] ?? '').matchAll(/'([^']+)'/g)])
      .map((match) => match[1] ?? '');
  }

  it('lit au moins une clé dans le registre', () => {
    expect(keysInRegistry().length).toBeGreaterThan(0);
  });

  it('n’invente aucune clé absente du registre', () => {
    const declared = new Set([...keysInRegistry(), ...legacyKeysInRegistry()]);
    const documented = [...checklist.matchAll(/`(xiangqi[-_][A-Za-z0-9_.-]+)`/g)].map(
      (match) => match[1] ?? '',
    );
    const invented = documented.filter((key) => !declared.has(key));
    expect(
      invented,
      'La check-list cite des clés de stockage que le registre ne déclare pas : ' +
        `${invented.join(', ')}. Les clés vivent dans src/modules/preferences/registry.ts ; ` +
        'retirer la liste du document et y renvoyer.',
    ).toEqual([]);
  });

  it('n’annonce pas un total de clés faux', () => {
    const declared = keysInRegistry();
    const announcements = [...checklist.matchAll(/(\d+)\s+clés?\s+`localStorage`/g)].map((match) =>
      Number(match[1]),
    );
    for (const count of announcements) {
      expect(
        count,
        `La check-list annonce ${count} clés localStorage ; le registre en déclare ${declared.length}.`,
      ).toBe(declared.length);
    }
  });
});

describe('documentation : aucun lien relatif mort', () => {
  /**
   * Les fichiers Markdown dont les liens sont vérifiés : tout `docs/`, plus les deux documents de
   * la racine qui pointent vers `docs/` (`README.md`, `AGENTS.md`). Sans eux, un déplacement dans
   * `docs/` casserait leurs liens sans qu'aucun test ne s'en aperçoive — le trou qui existait
   * avant la réorganisation en quatre cases.
   */
  function linkedMarkdownFiles(): string[] {
    return [...markdownFiles(), resolve(ROOT, 'README.md'), resolve(ROOT, 'AGENTS.md')];
  }

  it('résout chaque cible relative', () => {
    const broken: string[] = [];
    for (const file of linkedMarkdownFiles()) {
      const content = readFileSync(file, 'utf8');
      for (const match of content.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
        const target = match[1] ?? '';
        if (target.startsWith('http') || target.startsWith('mailto')) continue;
        const resolved = resolve(file, '..', target);
        if (!existsSync(resolved)) {
          const relative = file.replace(`${ROOT}/`, '');
          broken.push(`${relative} → ${target} (ligne ${lineOf(content, match.index ?? 0)})`);
        }
      }
    }
    expect(
      broken,
      'Ces liens de documentation ne résolvent vers aucun fichier. Un fichier déplacé doit ' +
        'être corrigé dans le même changement :\n' +
        broken.join('\n'),
    ).toEqual([]);
  });

  it('résout les liens, images et ressources CSS des documents HTML', () => {
    const broken: string[] = [];
    for (const file of documentationFiles().filter((path) => path.endsWith('.html'))) {
      const content = readFileSync(file, 'utf8');
      const targets = [
        ...content.matchAll(
          /<(?:a|img|link|script)\b[^>]*\b(?:href|src)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
        ),
        ...content.matchAll(/url\(['"]?([^'")]+)['"]?\)/g),
      ];
      for (const match of targets) {
        const target = match[1] ?? match[2] ?? match[3] ?? '';
        if (/^(?:https?:|mailto:|data:)/.test(target)) continue;
        const [path = '', fragment] = target.split('#');
        const resolved = path ? resolve(file, '..', path) : file;
        const exists = existsSync(resolved);
        const hasFragment =
          !fragment ||
          (exists &&
            statSync(resolved).isFile() &&
            readFileSync(resolved, 'utf8').includes(`id="${decodeURIComponent(fragment)}"`));
        if (!exists || !hasFragment) {
          broken.push(
            `${file.replace(`${ROOT}/`, '')} → ${target} (ligne ${lineOf(content, match.index ?? 0)})`,
          );
        }
      }
    }
    expect(broken, `Ressources HTML introuvables :\n${broken.join('\n')}`).toEqual([]);
  });
});

describe('documentation : chaque fichier figure dans l’arborescence de la charte', () => {
  /**
   * L'index du §5 décrit chaque document ; l'arborescence du §1, elle, dit **où le poser**. Les deux
   * avaient divergé : l'arbre ne listait que 20 des 39 fichiers, et la question « où va un document
   * de ce genre ? » n'avait donc pas de réponse complète. Le contrôle voisin ne couvrait que les
   * dossiers, ce qui laissait passer exactement ce cas.
   *
   * L'arbre est indenté de quatre caractères par niveau, la première ligne étant `docs/`. Le chemin
   * d'un fichier se reconstruit donc par sa pile de dossiers — comparer les seuls noms ne suffirait
   * pas, quatre `README.md` coexistant dans `docs/`.
   */
  it('liste chaque document Markdown ou HTML de docs/ dans l’arbre', () => {
    const charter = read('docs/README.md');
    const tree = /```text\n([\s\S]*?)```/.exec(charter)?.[1] ?? '';
    expect(
      tree.length,
      'docs/README.md doit contenir un bloc ```text avec son arborescence',
    ).toBeGreaterThan(0);

    const stack: string[] = [];
    const declared = new Set<string>();
    for (const line of tree.split('\n')) {
      const match = /^([│├└─ ]*)(\S+)/.exec(line);
      if (!match) continue;
      const indentation = (match[1] ?? '').length;
      // Un dossier s'écrit `reference/` dans l'arbre : la barre finale est décorative, elle ne fait
      // pas partie du segment de chemin.
      const name = (match[2] ?? '').replace(/\/$/, '');
      // `docs/` est à l'indentation 0 et n'a pas de parent : c'est la racine de l'arbre.
      const depth = indentation / 4 - 1;
      if (!Number.isInteger(depth) || depth < 0) continue;
      // `name` est le premier mot de la ligne, préfixes de branche exclus. La pile se reconstruit
      // par `slice` et non par `stack.length = depth` : agrandir un tableau par sa longueur crée des
      // emplacements vides, que `join` rend visibles sous la forme `reference//fichier.md`.
      const parents = stack.slice(0, depth);
      parents.push(name);
      stack.splice(0, stack.length, ...parents);
      if (name.endsWith('.md') || name.endsWith('.html')) declared.add(parents.join('/'));
    }

    const actual = documentationFiles().map((file) => file.replace(`${ROOT}/docs/`, ''));
    const missing = actual.filter((relative) => !declared.has(relative));
    expect(
      missing,
      'Ces documents ne figurent pas dans l’arborescence du §1 de docs/README.md. L’arbre dit où ' +
        'poser un document ; un fichier absent le rend muet :\n' +
        missing.join('\n'),
    ).toEqual([]);
  });
});

describe('documentation : chaque dossier est décrit dans la charte', () => {
  /**
   * L'arborescence est décrite au §1 de `docs/README.md`, et cette description avait déjà dérivé :
   * quatre dossiers de `screenshots/` existaient sans y figurer. Un dossier non décrit est un dossier
   * où quelqu'un finira par déposer un document que personne ne cherchera.
   *
   * La règle est volontairement stricte : tout dossier sous `docs/`, à n'importe quelle
   * profondeur, doit apparaître dans l'arbre de la charte, suffixé d'un `/`.
   */
  it('décrit chaque dossier existant', () => {
    const charter = read('docs/README.md');
    const folders: string[] = [];
    const walk = (absolute: string): void => {
      for (const entry of readdirSync(absolute, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const child = resolve(absolute, entry.name);
        folders.push(child.replace(`${ROOT}/docs/`, ''));
        walk(child);
      }
    };
    walk(resolve(ROOT, 'docs'));

    // `node_modules` ou tout dossier d'outillage n'a pas sa place ici, mais on ne le suppose pas :
    // ce qui n'est pas décrit échoue, quelle qu'en soit la raison.
    const described = (folder: string): boolean =>
      charter.includes(`${folder.split('/').pop()}/`) || charter.includes(`${folder}/`);

    const missing = folders.filter((folder) => !described(folder));
    expect(
      missing,
      'Ces dossiers de docs/ n’apparaissent pas dans l’arborescence du §1 de docs/README.md. ' +
        'Décrire le dossier, ou le supprimer s’il est vide et sans rôle :\n' +
        missing.join('\n'),
    ).toEqual([]);
  });
});

describe('documentation : chaque document est indexé', () => {
  it('cite chaque document Markdown ou HTML de docs/ dans docs/README.md', () => {
    const index = read('docs/README.md');
    const missing = documentationFiles()
      .map((file) => file.replace(`${ROOT}/docs/`, ''))
      .filter((relative) => relative !== 'README.md')
      .filter((relative) => !index.includes(relative.split('/').pop() ?? relative));

    expect(
      missing,
      'Ces documents ne figurent pas dans l’index de docs/README.md. La charte §4 impose ' +
        'qu’un document ajouté entre dans l’index dans le même changement :\n' +
        missing.join('\n'),
    ).toEqual([]);
  });
});
