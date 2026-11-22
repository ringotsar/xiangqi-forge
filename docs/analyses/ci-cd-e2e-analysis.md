# CI/CD et tests E2E — bilan et priorités

**Audit du 18 novembre 2026**, sur `main` au commit `216e1984`. Sources : [workflow CI/CD](../../.github/workflows/ci.yml), [configuration Playwright](../../playwright.config.ts), [commandes du projet](../../package.json) et [run de cette révision](https://github.com/ringotsar/xiangqi-forge/actions/runs/44322258999). L’[architecture](../architecture/ci-cd-architecture.md) décrit le fonctionnement en place ; les changements proposés ci-dessous ne sont pas implémentés par cet audit.

**Priorité : rendre les tests obligatoires avant fusion, puis vérifier quelle révision est effectivement en ligne.** Après un push sur `main`, les contrôles décident si le hook Cloudflare peut être appelé. Leur succès ne prouve pas que le site sert le commit testé. Pour réduire le délai avant cet appel, c’est la suite moteur qu’il faut examiner en premier, pas SonarCloud.

## Ce que valide la chaîne aujourd’hui

`ci.yml` s’exécute pour les PR visant `main` et les pushs sur cette branche, sauf si tous les chemins sont ignorés (documentation, configuration d’éditeur, `.gitignore`). Les jobs de test utilisent Node 22, Bun 1.4.4 et `bun install --frozen-lockfile --ignore-scripts`. Les actions sont épinglées par SHA ; les runs obsolètes sont annulés par référence. Les durées ci-dessous sont celles des **jobs** du run `44322258999` (push, première tentative), pas des objectifs de service.

| Job | Dépendance | Vérification ou action | Durée |
|---|---|---|---:|
| `checks` | Aucune | Gitleaks, OSV sur `bun.lock`, ESLint, Prettier, TypeScript, signal i18n informatif et actionlint | 38 s |
| `unit-tests` | Aucune | Vitest avec couverture V8, résumé sur le run et artefact LCOV | 1 min 42 s |
| `e2e` / `ui` | `checks` | `chromium-ui`, 2 workers ; 28 tests dont deux audits axe | 1 min 46 s |
| `e2e` / `engine` | `checks` | `chromium-engine`, 1 worker sur un runner distinct ; 14 tests comparant l’affichage au [trafic des vrais moteurs WASM](../../e2e/support/engine-traffic.ts) | 3 min 11 s |
| `e2e-mobile` | `checks` | 7 scénarios sur chacun des projets `mobile-chrome` (Pixel 7) et `mobile-safari` (iPhone 14/WebKit), en émulation | 2 min 29 s |
| `sonar` | `checks` et `unit-tests` | Réutilise le LCOV ; scan si `SONAR_TOKEN` est présent. Informatif, hors déploiement | 4 min 20 s |
| `deploy` | `checks`, `unit-tests`, `e2e`, `e2e-mobile` | Sur push `main` seulement : `node scripts/deploy-prod.mjs` appelle le hook | 19 s |

Ne pas additionner ces durées : depuis la création du run, le dernier contrôle de déploiement (`engine`) se termine à **3 min 53 s**, le job du hook à **4 min 15 s**, le workflow à **6 min 06 s** (Sonar). Lors du [push précédent](https://github.com/ringotsar/xiangqi-forge/actions/runs/44314494101), moteur et mobile finissaient à deux secondes d’intervalle. Ce sont deux observations, pas une tendance ni une mesure du temps de publication chez Cloudflare.

Pour relire les chronos ou faire la même mesure sur un autre run, depuis le dépôt :

```sh
gh api repos/{owner}/{repo}/actions/runs/44322258999/jobs \
  --jq '.jobs[] | [.name, .started_at, .completed_at, .conclusion] | @tsv'
```

### Suivi des trois points de l’audit E2E des 16–17 novembre

1. **Tester le build de production : fait.** Chacun des trois runners navigateur construit `dist/` avec `bun run build:vite`, sans répéter `tsc`. La CI sert ce dossier via `vite preview --strictPort`, avec les en-têtes COOP/COEP nécessaires à `SharedArrayBuffer`. En local, Playwright démarre par défaut le serveur de développement ; le test en preview ne vérifie pas les en-têtes de l’hébergeur.
2. **Isoler le moteur et mettre les navigateurs en cache : fait, clé de cache à corriger.** Les deux entrées de la matrice desktop tournent en parallèle (`fail-fast: false`). Le script `test:e2e:chromium-engine` utilise `--no-deps` pour ne pas rejouer `chromium-ui`. Les caches Chromium et Chromium/WebKit existent déjà.
3. **Éviter les clics forcés et tester le glisser-déposer : partiel.** [Le test desktop](../../e2e/board-gameplay.spec.ts) déplace réellement un canon à la souris, vérifie la cible magnétique, puis que l’historique avance d’un seul demi-coup. [Le test mobile](../../e2e/mobile-layout.spec.ts) sélectionne et désélectionne une pièce avec `tapIntersection()`, sans forcer le tap sur le cercle SVG. En revanche, `playMove()` dans [XiangqiPage](../../e2e/pages/XiangqiPage.ts) utilise encore `clickIntersection()`, qui exécute `.click({ force: true })` sur le cercle sous la pièce. Il ne vérifie pas que la cible reçoit normalement le clic ; le navigateur peut toucher l’élément qui la recouvre. Un tap n’est pas non plus un drag tactile de bout en bout.

Deux distinctions comptent pour interpréter un résultat vert :

- Sur PR, le [classificateur](../../.github/ci/comment-only.ts) examine le **diff cumulé** du commit de fusion par rapport à son parent côté `main`. Seuls des commentaires ordinaires modifiés dans des fichiers existants `src/modules/**/*.ts` (hors `.d.ts`) **et deux bundles identiques** autorisent à sauter Playwright : Tailwind peut tirer une classe CSS d’un commentaire. Les deux checks desktop restent nommés (étapes sautées), le job mobile est ignoré ; `checks` et Vitest s’exécutent. Doute, directive ou erreur de comparaison : tests normaux. Sur un push `main` déclenchant la CI, tous les tests habituels restent requis pour déployer.
- Le [workflow visuel](../../.github/workflows/visual-validation.yml) est **manuel**, en lecture seule et sans déploiement. Sous Ubuntu 24.04, `propose` fournit 12 images candidates ; après revue et commit des références, `compare` échoue sur référence manquante ou écart hors tolérance (`updateSnapshots: 'none'`). Aucune référence PNG n’est suivie au SHA audité. La CI standard verte ci-dessus est distincte du [relevé local avec Chromium de substitution](../test-plans/g0-prevalidation-report.md). Ni l’une ni l’autre ne valide les appareils réels ou le jalon G0 : suivre le [protocole mobile, §8.1](../test-plans/mobile-test-plan.md) pour les preuves visuelles.

## Changements proposés, par ordre de priorité

Cet ordre concerne la CI/CD, pas les jalons de la [feuille de route](../roadmap/current/multi-platform-roadmap.md).

### 1. Faire respecter les contrôles de fusion sans bloquer la documentation

Le YAML conditionne **le déploiement**, pas **la fusion**. Le 18 novembre, `gh api repos/{owner}/{repo}/branches/main` indique `protected: false` et aucun contexte requis. Activer tels quels les checks recommandés dans l’architecture créerait un autre problème : `pull_request.paths-ignore` ne produit **aucun** statut pour une PR de documentation seule, qui pourrait rester en attente indéfiniment.

1. Avant de changer la règle de branche, déclencher le workflow pour toute PR vers `main` et déplacer la décision « documentation/IDE seuls » au début de `checks`. Pour ce cas, publier un contrôle léger (p. ex. secrets et liens locaux) et indiquer explicitement pourquoi les tests lourds ne sont pas exécutés. Conserver le filtre sur **push** pour ne pas déployer la documentation.
2. Préserver les noms des cinq statuts issus des quatre jobs de contrôle, y compris `E2E Tests (ui)` et `E2E Tests (engine)` (renommés le 21 novembre 2026 ; le ruleset doit être mis à jour dans la même PR). Traiter une PR mixte ou un diff non classable comme du code ; conserver la preuve par comparaison de bundles pour les commentaires TypeScript. Ni un statut vert inconditionnel ni un passe-droit administrateur ne remplacent ces contrôles.
3. Vérifier sur PR les cas **docs seules**, **commentaires seuls**, **docs + code** et **test en échec**. Une fois les statuts attendus observés dans chaque cas, rendre la PR et les cinq contrôles obligatoires sur `main` : pas de statut manquant sur docs, pas de fusion sur test rouge. Ne rendre obligatoires ni Sonar, ni le visuel manuel, ni `deploy`.

### 2. Distinguer « hook accepté » de « révision servie »

L’ancien script de déploiement Pages, remplacé depuis par la [chaîne Workers](../architecture/cloudflare-deployment.md), valide la destination HTTPS, masque le secret et considère une réponse HTTP 2xx comme un succès. Il ne transmet pas `dist/`, n’attend pas la fin du build distant et ne compare pas le SHA publié à `github.sha`. L’annulation d’un run Actions ne rappelle pas un POST déjà accepté.

- Confirmer d’abord la configuration côté hébergeur : projet et branche ciblés, absence d’un second déploiement automatique contournant les tests, `BUN_VERSION=1.4.4` si Pages reconstruit. Le hook Pages et la configuration Workers Static Assets de [`wrangler.json`](../../wrangler.json) ne suffisent pas à établir cette configuration (voir [OPS-02/03/07](../roadmap/deferred/pre-publication-checklist.md)).
- Sur push validé seulement, corréler le run à l’identifiant et au SHA du déploiement côté hébergeur. Attendre son état final avec un délai borné, puis sonder l’URL HTTPS cible : révision attendue (p. ex. un marqueur public issu du SHA du build distant), page avec `Cross-Origin-Opener-Policy: same-origin` et `Cross-Origin-Embedder-Policy: require-corp`, `.wasm` servi comme `application/wasm` plutôt que le HTML de repli. Publier le SHA et le résultat, jamais l’URL du hook. Réserver les secrets de déploiement à l’environnement de production, hors PR et hors variables `VITE_`.
- **Recette en préproduction :** une ancienne révision répondant 200, un en-tête absent ou un timeout doit donner « publication non confirmée » et une alerte, pas un second POST automatique. Répéter le retour à la dernière révision validée (par exemple par `git revert` et passage des mêmes contrôles).

### 3. Corriger la clé du cache navigateur et vérifier le binaire OSV

Ces deux corrections peuvent être livrées sans accès aux réglages de production.

**Cache Playwright.** Les jobs desktop et mobile lisent la plage `^1.65.1` dans `package.json`, pas la version `1.65.1` résolue par [`bun.lock`](../../bun.lock). Un changement de version dans la même plage peut donc restaurer les mauvais binaires. Sur hit desktop, seules les bibliothèques système sont installées ; sur mobile, `install --with-deps chromium webkit` est relancé, sans nécessairement retélécharger un binaire présent.

- Après l’installation figée, utiliser `node -p "require('./node_modules/@playwright/test/package.json').version"` dans une étape commune aux jobs navigateur. Former la clé avec la version résolue, la distribution du runner, l’architecture et le lot de navigateurs. Conserver l’installation des dépendances système sur les VM neuves.
- **Vérification :** une mise à jour de Playwright dans la même plage doit produire un *miss*, une mise à jour sans rapport doit conserver le *hit*. Comparer le temps de restauration **plus** installation sur un run à froid puis à chaud.

**Intégrité d’OSV-Scanner.** L’URL fixe `v2.7.1`, mais `checks` exécute le binaire téléchargé sans vérifier son empreinte. Appliquer le contrôle déjà utilisé pour actionlint : télécharger dans `$RUNNER_TEMP`, vérifier avec `sha256sum --check` une empreinte de confiance consignée dans le dépôt et revue avec le changement de version, puis exécuter. Une empreinte incorrecte doit arrêter `checks` **avant** le scan. Un scan périodique séparé, en lecture seule et sans hook, permettrait aussi de traiter de nouvelles alertes même sans push ; la prochaine [exception OSV](../../osv-scanner.toml) arrive à échéance le 17 décembre 2026.

### 4. Réduire la durée et l’instabilité là où elles sont mesurées

- **Rendre visibles les reprises.** Playwright autorise deux retries en CI, trace le premier retry, mais le rapport HTML ordinaire n’est archivé que si le job échoue (3 jours, et sans vidéo depuis le 21 novembre 2026 : la trace suffit au diagnostic et représentait l’essentiel du volume). Reporter dans `$GITHUB_STEP_SUMMARY`, par projet et même au vert, les réussites du premier coup, les réussites après reprise, les échecs et les tests les plus lents. Vérifier qu’un cas qui passe à la deuxième tentative y apparaît sans archiver toutes les vidéos des runs verts.
- **Mesurer avant de répartir davantage.** Sur le run de référence, les tests moteur prennent 154 s des 191 s du job. À durée mobile inchangée, accélérer uniquement le moteur ferait gagner **au plus 42 s avant le dernier contrôle** sur ce run, et 2 s sur le précédent. Profiler notamment `collectPositionFens()`, qui parcourt la partie avant plusieurs [scénarios moteur](../../e2e/engine-analysis.spec.ts). Comparer avant/après, par exemple sur 20 runs complets de même périmètre par série, la médiane et le 95e centile du délai jusqu’au dernier contrôle, le taux de reprises et la somme des minutes-runner (indicateur de coût). Séparer caches froids/chauds et runs annulés. Si le moteur domine toujours, essayer des groupes de specs indépendants sur des runners séparés, pas plusieurs moteurs concurrents sur la même VM. Ne retenir la répartition que si le délai baisse à coût acceptable, à assertions UCI et stabilité inchangées.
- **Ne pas mutualiser `dist/` pour un gain supposé.** Les trois étapes `build:vite` prennent ici 1 à 2 s chacune et s’exécutent en parallèle ; `public/engine/` seul pèse environ 19 Mio. Un job de build suivi d’un transfert vers trois runners peut être plus lent. Un artefact unique du même run `main`, identifié par SHA et vérifié par empreinte dans les jobs de test et de publication, aurait surtout un intérêt pour **déployer les octets testés** : cela suppose une décision de publication de cet artefact au lieu du hook de reconstruction. Mesurer transfert et délai de bout en bout avant de changer la chaîne.

### 5. Fermer deux angles morts des tests navigateur

- **Interaction du plateau (ancien point 3).** Faire cibler à `playMove()` la pièce peinte ou l’intersection libre sans `force`, en conservant les `data-testid`. Tester qu’un plateau recouvert ne change ni de FEN ni de demi-coup, puis que le même geste après fermeture de la modale joue exactement un coup. Compléter le tap par un drag tactile avec cible légale et annulation ; distinguer les [tests d’événements du composant](../../src/tests/board-drag-interaction.test.tsx) de la vérification du geste sur vrai téléphone.
- **Typage des tests eux-mêmes.** [`tsconfig.json`](../../tsconfig.json) inclut `src`, Vite et la configuration Playwright, mais pas les specs et le Page Object sous `e2e/`. Les ajouter au contrôle `tsc --noEmit` de `checks` (ou à une configuration de test dérivée), sans répéter ce travail dans les jobs navigateur. Une erreur de type introduite temporairement dans un appel au Page Object doit alors être détectée *avant* l’allocation des runners E2E.
