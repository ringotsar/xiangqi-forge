# Documentation dans le code

Ces règles précisent [AGENTS.md §8.1](../../AGENTS.md). Les commentaires et blocs TSDoc sont en
anglais ; le niveau de détail dépend de la responsabilité et de la visibilité de l'élément.

## Langage et balises

Utiliser des balises TSDoc valides : `@packageDocumentation`, `@remarks`, `@param`, `@returns`,
`@throws`, `@example`, `@defaultValue`, `@deprecated`, `@see`, `@public`, `@internal` et `@beta`.
Éviter les anciennes balises JSDoc non TSDoc `@type`, `@typedef`, `@augments`, `@return` et
`@fileoverview`. Ne pas répéter les types TypeScript dans `@param` ou `@returns`.

## Responsabilité du fichier

Tout fichier de réexport de module `src/modules/*/index.ts` et tout fichier source non trivial
commence, avant les imports, par un bloc TSDoc supérieur se terminant par
`@packageDocumentation`. Expliquer en une phrase pourquoi le fichier existe comme unité séparée
et sa responsabilité unique. Dans `@remarks`, documenter la frontière qu'il garantit et les
invariants interdits à l'intérieur, par exemple logique pure contre effets React/DOM, isolation
du worker ou périmètre de validation de sécurité.

## Niveau de détail selon le module

- **Règles du cœur, moteur et analyseurs** (`xiangqi-core`, `engine`, `pgn-parser`,
  `pgn-export`, `game-review`) : TSDoc exhaustif pour chaque fonction, classe, type et interface
  exporté. Inclure un résumé du comportement, les contraintes non triviales des paramètres,
  `@returns`, `@throws` et au moins un `@example` exécutable pour une API complexe ou critique.
- **Interface et modules à état** (`board-ui`, `game-mode`, `solo-game`, `time-control`,
  `game-database`, `audio`, `i18n`, `theme`) : documentation ciblée, avec une phrase sur le rôle
  du composant, hook ou service, puis seulement les propriétés ou options non évidentes, les
  contraintes de format ou `@defaultValue`.
- **Aides internes et tests** (`src/tests/`, fonctions non exportées) : pas de bloc TSDoc
  obligatoire ; réserver les commentaires courts aux algorithmes non triviaux, cas particuliers
  du xiangqi ou contournements.

## Échecs et mémoire

Pour une entrée FEN, PGN ou UCI invalide, préciser si la fonction lève une erreur typée
(`@throws`) ou renvoie un résultat discriminé ou `null`. Pour les fonctions qui manipulent des
workers WASM, `SharedArrayBuffer`, des arbres de recherche ou de grandes bases de parties,
documenter dans `@remarks` la complexité en temps ou en espace, ou les contraintes de durée de
vie de la mémoire.
