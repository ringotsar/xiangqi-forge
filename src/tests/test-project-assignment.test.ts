/**
 * Vérifie que la liste des suites « pures » reste honnête.
 *
 * @remarks
 * La suite unitaire tourne en deux projets Vitest (voir `vitest-projects.ts` et le
 * bloc `projects` de `vite.config.ts`) : « pure » partage son registre de modules
 * entre ses fichiers (`isolate: false`), « dom » garde l'isolation par fichier et
 * le setup du navigateur français. Le partage ne peut rien casser tant que la
 * liste « pure » ne contient que de la logique : ni rendu (`react-dom/server`),
 * ni option `happy-dom`, ni import d'un module d'application dont l'état vit au
 * niveau du module (moteur, audio, préférences, journal UCI, chargement de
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
 * @packageDocumentation
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PURE_TEST_FILES } from '../../vitest-projects';

const ROOT = process.cwd();

/**
 * Ce fichier-ci est dans la liste « pure » comme les autres, mais son propre
 * source contient littéralement les motifs interdits (les expressions régulières
 * de détection et leur documentation). Les deux analyses de contenu l'écartent
 * donc d'elles-mêmes ; l'analyse d'existence et de forme s'applique quand même.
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
      const lines = readFileSync(resolve(ROOT, file), 'utf8').split('\n');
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
});
