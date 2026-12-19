/**
 * Vérifie que les suites qui changent de langue gèrent leur propre cache de
 * dictionnaires.
 *
 * @remarks
 * `src/tests/setup.ts` ne précharge que le dictionnaire français (l'anglais se
 * replie sur la table statique de `dictionary-loader`). Une suite qui appelle
 * `setLanguage` sur une autre langue doit donc précharger ce qu'elle affirme
 * (`loadDictionary('de')`, `preloadAllDictionaries()`) ou repartir du cache vide
 * (`resetDictionaryCache()`).
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const SELF = 'src/tests/test-project-assignment.test.ts';

describe('setup : préchargement ciblé des dictionnaires', () => {
  const TESTS_DIR = resolve(ROOT, 'src', 'tests');

  it('toute suite qui appelle setLanguage sur une autre langue gère son cache', () => {
    const offenders: string[] = [];
    const otherLanguage = '(de|es|ru|vi|zh-CN|zh-TW)';
    const switchCall = new RegExp(`\\bsetLanguage\\s*\\(\\s*['"\`]${otherLanguage}['"\`]`);
    const selfManagesCache = /preloadAllDictionaries|resetDictionaryCache|loadDictionary/;

    const files = readdirSync(TESTS_DIR).filter(
      (name) => name.endsWith('.test.ts') || name.endsWith('.test.tsx'),
    );

    for (const name of files) {
      const file = resolve(TESTS_DIR, name);
      if (file === resolve(ROOT, SELF)) continue;

      const lines = readFileSync(file, 'utf8').split('\n');
      const first = lines.findIndex((l) => switchCall.test(l));
      if (first === -1) continue;
      if (lines.some((l) => selfManagesCache.test(l))) continue;

      offenders.push(
        `${name}:${first + 1} : ${lines[first]?.trim()} — la suite appelle setLanguage ` +
          'sur une langue que setup.ts ne précharge pas (seul « fr » est préchargé ; ' +
          '« en » est le repli statique). Gérer le cache dans la suite : ' +
          "loadDictionary('xx')/preloadAllDictionaries() avant le rendu, ou " +
          'resetDictionaryCache() pour observer le téléchargement réel.',
      );
    }

    expect(
      offenders,
      'Ces suites basculent vers une langue hors du préchargement du setup. ' +
        'Sans cache local, le fournisseur rend l’anglais (repli statique) et les ' +
        'assertions de textes traduits échouent. Ajouter loadDictionary(...) / ' +
        'preloadAllDictionaries() (avant le rendu) ou resetDictionaryCache().',
    ).toEqual([]);
  });
});
