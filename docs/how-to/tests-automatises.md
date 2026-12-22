# Écrire et exécuter les tests automatisés

Les commandes et obligations générales sont dans [AGENTS.md](../../AGENTS.md). Ce guide précise
les précautions propres aux tests unitaires, aux tests dans un navigateur et aux comparaisons
visuelles.

## Commandes

`bun run test:watch` relance les tests unitaires au changement ; `bun run test:coverage` produit
la couverture LCOV. Les commandes de contrôle obligatoires restent dans `AGENTS.md`.

`bun run lint` vérifie aussi que `AGENTS.md` ne dépasse pas 219 lignes, lignes vides comprises.
`agents-line-limit.test.ts` vérifie la limite et les fins de ligne acceptées.

`bun run test:e2e` lance les tests navigateur avec son propre serveur sur `127.0.0.1:5173` :
`vite preview` après construction en CI (ou en local avec `E2E_PREVIEW=1` après `bun run build:vite`
/ `bun run design:build`), `bun run dev` par défaut en local. Pour limiter l'exécution :

| Commande `bun run` | Portée |
|---|---|
| `test:e2e:chromium-ui` / `test:e2e:chromium-engine` | Un projet navigateur ; la CI les exécute sur des machines distinctes |
| `test:e2e:design` | Projet `chromium-design` (`e2e/design-system.spec.ts` contre `apps/design-system/` sur le port `5174`) |
| `test:e2e:mobile` | Dispositions Pixel 7 et iPhone 14 |
| `test:e2e:visual` / `test:e2e:visual:update` | Comparaison / mise à jour explicite des images de référence mobiles |
| `test:e2e:ui` / `test:e2e:headed` | Interface interactive / navigateur visible |

`e2e/accessibility.spec.ts` utilise axe pour l'analyse et la fenêtre de réglages du moteur ;
`e2e/license.spec.ts` vérifie l'offre de sources GPL avec la notice propriétaire dans le projet
`chromium-ui`. `e2e/support/engine-traffic.ts` enregistre séparément les échanges des moteurs
d'analyse et adversaire pour comparer l'affichage aux annonces du moteur réel.

## Tests unitaires et intégrité

Placer les suites par comportement dans `src/tests/<area>.test.ts(x)`. `bun run test` lance
`bun test` avec `--environment=happy-dom` par défaut ; les suites sans DOM qui ne doivent pas
exposer `window` ou `Worker` (comme `engine-settings.test.ts` ou `engine-ui-integration.test.tsx`)
optent pour `// @vitest-environment node` en première ligne.

Tester les fonctions pures directement, sans simuler `xiangqi-core`, `pgn-parser` ni
`fallback-evaluator` ; ne simuler que les frontières navigateur et réseau (`Worker`, `fetch`,
`localStorage`). Préférer les règles et comportements observables aux instantanés.

`docs-integrity.test.ts` vérifie les versions des badges, les nombres de thèmes annoncés, les clés
de préférences et leurs totaux, les liens relatifs, ainsi que l'arbre et l'index de `docs/`. Il
lit les sources comme texte ; il contrôle aussi les liens, images et ressources CSS HTML, et les
liens du `README.md` racine et d'`AGENTS.md`. L'échec nomme le fichier et la ligne : corriger
la prose ou supprimer la copie et renvoyer à son propriétaire. Les liens Markdown sont vérifiés
pour leur fichier cible, pas pour leur ancre.

`module-boundaries.test.ts` contrôle les frontières d'import et la pureté des modules.

## Tests dans un navigateur

Passer par les sélecteurs de `XiangqiPage`, sans sélecteur de chemin CSS ; conserver des tests
indépendants pour l'exécution parallèle `fullyParallel`. `goto()` attend le document et le
plateau, pas les polices tierces facultatives. Les tests visuels attendent séparément
`document.fonts.ready`.

En local comme en CI, seuls les échecs laissent des traces : un test en échec garde une capture
d'écran, puis Playwright le relance une fois en enregistrant une vidéo et une trace. Cette vidéo
montre la relance, pas la première tentative. Un test qui ne réussit qu'à la relance est signalé
« flaky » (instable) : en local la commande échoue, en CI elle réussit.

Les fichiers de test de l'application importent `test` et `expect` depuis
`e2e/support/fixtures.ts`, pas depuis `@playwright/test`. Ce module ferme la page d'un test
réussi avant que Playwright ne termine la session du navigateur, ce qui lui évite de prendre une
capture d'écran qu'il jetterait aussitôt. Un test en échec garde sa page, donc sa capture.
`design-system.spec.ts` fait exception : une modification de `e2e/support/` ne lance pas son job
en CI. Il porte donc sa propre copie de ces quelques lignes, à modifier en même temps que
l'original. Partout ailleurs dans `e2e/`, `bun run lint` refuse un `test` importé de
`@playwright/test` (règle dans `bunfig.toml`).

Un appel lancé sans `await` peut être coupé par cette fermeture : le test échoue alors sans
capture, souvent avec `Target page, context or browser has been closed`. `bun run lint` refuse
ces oublis dans tout `e2e/` (règle `no-floating-promises`).

Hors du projet `chromium-engine`, `e2e/support/fixtures.ts` intercepte également
`/engine/engine-worker.js*` pour servir le worker UCI simulé instantané de
`e2e/support/mock-engine-worker.ts`, ce qui évite de lancer le moteur WebAssembly pendant les
tests purement interface et mobiles. `chromium-engine` reste à 100 % sur le vrai moteur WASM ;
un test d'un autre projet peut demander le vrai moteur explicitement via
`test.use({ useRealEngine: true })`.

Les attributs d'analyse lus par `XiangqiPage.captureAnalysis()` (`data-fen`, `data-ply`,
`data-score-red`, `data-evaluated-fen`, `data-evaluations`, `data-uci`, `data-searching`) font
partie du contrat E2E avec les sélecteurs et rôles accessibles. Les barres d'évaluation, le graphe
et la flèche sont absents en `humanVsBot` et `humanVsHumanLocal`; le bandeau moteur est absent
dans ces modes et en `botVsBot`. En `lab`, chacun de ces éléments apparaît uniquement quand son
interrupteur `lab-aid-<aid>` est activé (`role="switch"`, `aria-checked`).

Ne pas interroger `isVisible()` pendant un changement d'écran : les écrans et la barre latérale
sont chargés à la demande et peuvent tous être absents pendant la transition. Attendre d'abord
un écran avec `waitForTopLevelScreen`, puis choisir le chemin à suivre.

Pour vérifier le contact tactile sur le plateau dessiné, utiliser `tapIntersection()`, qui
touche de vraies coordonnées ; un clic forcé passant à travers une pièce ou un calque ne prouve
pas l'utilisabilité tactile.

## Images de référence et appareils réels

Les comparaisons restent strictes : `updateSnapshots: 'none'` en local et en CI ; la commande
`test:e2e:visual:update` emploie explicitement `--update-snapshots=all`. Une comparaison ne crée
pas de référence manquante et n'accepte pas automatiquement une image.
`.github/workflows/visual-validation.yml` est une procédure manuelle en lecture seule : elle
enregistre les métadonnées Linux et navigateur, propose des images à relire puis compare la
révision contenant les références approuvées ; elle ne publie ni commit ni déploiement et n'est
pas une cinquième vérification automatique. Ne pas approuver une référence produite avec un
navigateur local de substitution. `visual-validation-config.test.ts` protège cette configuration.

Pour les appareils réels, suivre le [plan mobile commun](./mobile-test-plan.md), puis le plan
Chrome Android ou Safari iPhone/iPad correspondant. Distinguer révision du plan, version et
empreinte de l'application, et campagne ; conserver les identifiants historiques `M-*` et
identifier chaque résultat par plateforme, campagne et appareil. Un document, un test unitaire ou
un navigateur simulé ne valide ni un appareil physique ni un jalon de feuille de route : consigner
les preuves dans le journal du plan concerné. Ces plans ne sont pas un second carnet de tâches.

## Attribution des évaluations du moteur

`engine-analysis.spec.ts` utilise le vrai moteur WASM, dont les scores varient selon la machine.
Ne pas fixer un score ou un coup attendu ; comparer l'affichage à ce que le moteur a annoncé pour
la position avec `attributionErrors` et `reconstructSearches`. Le test importe les seuils depuis
`src/modules/engine/analysis-display.ts`, seul fichier applicatif importé par une spécification
E2E : le garder sans import nécessitant un navigateur.

L'évaluation apparaît après le premier message du moteur : attendre ce qui est affiché avec
`showsDisplayedPosition`, pas seulement les messages, avant de quitter la position.
`recordDisplayChanges` horodate l'affichage sur la même horloge que les messages.
