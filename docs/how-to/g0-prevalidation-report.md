# G0 — relevé de prévalidation automatisée

**Date :** 2026-11-18

**État :** préparation locale réalisée ; **G0 non validé**

**Référence :** branche `arena/2250dc4a-xiangqi-forge`, base
`579fb222af06aaaf97942d384f102e4c68a97e74`, changements du worktree non committés.
Les résultats ci-dessous concernent cet état local, **pas le seul SHA de base**, ni un candidat
HTTPS déployé. Aucun commit, push, lancement de CI distante ou déploiement n’est déclaré ici.

> Ce relevé conserve les résultats obtenus et leurs limites. Ce n’est ni un nouveau backlog,
> ni un journal de tests physiques. La [roadmap](../roadmap/current/multi-platform-roadmap.md)
> reste la référence ; les campagnes réelles sont dans les plans
> [Web Android](./web-android-test-plan.md) et [Web Safari](./web-safari-test-plan.md).

## 1. Travail réalisé avant les appareils

| Périmètre existant | Préparation livrée | Ce que cela ne prouve pas |
|---|---|---|
| W-10, ressources moteur | Détection des iPad utilisant une identité `Macintosh` avec plusieurs points tactiles ; limites threads/hash appliquées comme sur mobile. Huit tests supplémentaires, dont protections Mac/Windows et absence de `navigator`. | Mémoire totale WASM/NNUE, chauffe et stabilité d’un iPad réel |
| W-12, E2E mobiles | Sept scénarios par navigateur : largeur, menu, PGN, tap non forcé, compact 320 × 568, capacités COI/SAB et paysage. Sélecteurs/actions centralisés dans `XiangqiPage`. | Clavier virtuel, encoche, gestes système, interruption audio ou Android physique |
| W-13, visuel | Comparaisons strictes sans création de référence implicite ; mise à jour explicite `--update-snapshots=all` ; workflow Linux `propose`/`compare` avec manifeste et artefacts à relire. Quatre tests de configuration. | Une baseline approuvée ou une comparaison Chromium/WebKit effectivement exécutée |
| W-14, procédure | Plans cibles 1.1, protocole commun 2.1, procédure visuelle et présent relevé. | Acceptation d’un cas manuel ou passage de G0 |
| Prévisualisation | Build de production servi sur `0.0.0.0` avec les hôtes locaux autorisés par défaut de Vite ; aucun nom de bac à sable n'est embarqué. Les hôtes supplémentaires sont opt-in via `PREVIEW_ALLOWED_HOSTS`, avec en-têtes COOP/COEP conservés. | En-têtes et capacités de la future URL de production sur les appareils cibles |

La correction iPad a d’abord été reproduite : deux nouveaux tests échouaient avec
`isMobile: false` / absence de limite de threads. Ils passent après la correction. Les Mac
sans multi-touch et les PC Windows tactiles gardent leurs réglages desktop ; l’heuristique
n’est pas un détecteur universel d’appareil et reste à confirmer par M-29/M-40 sur iPad.

Aucun code natif, paquet partagé, moteur Rust ou déplacement d’application n’a été commencé.
Les assets moteur, le ZIP GPL et `bun.lock` sont inchangés. Le choix de licence propriétaire
et les licences tierces de `C-00` ne sont pas modifiés par cette préparation.

## 2. Environnement et reproductibilité

- Linux sandbox, **2 vCPU** ; ce n’est pas le runner Ubuntu 24.04 des futures références visuelles.
- Node **22.22.3**, npm **10.9.8**, Bun **1.4.4**.
- `bun install --frozen-lockfile --ignore-scripts` réussi, sans modification de `bun.lock`.
  L’installation a d’abord été vérifiée dans un dossier isolé, puis appliquée à la racine.
- Outils du lockfile : Playwright **1.65.1**, Vitest/coverage-v8 **5.1.0**, Vite **8.3.7**.
  Le Vitest 5.1.1 installé précédemment via les plages npm a été remplacé par la version figée.
- Build de production via `npm run build`, servi par
  `npm run preview -- --host 0.0.0.0 --port 5173 --strictPort`.
- Navigateur local de substitution : **Chromium 153.0.8010.0**, via
  `@sparticuz/chromium` **153.0.0**, installé uniquement dans un cache ignoré.
- Playwright 1.65.1 attend normalement Chromium **159.0.8154.6** et WebKit **27.2**
  (révision **2388**) : **ces navigateurs standard n’ont pas été exécutés ici**.

La configuration locale ignorée `.cache/playwright.local.config.ts` conserve les projets et
leurs assertions, utilise un seul worker de test, le binaire Chromium ci-dessus et ses
bibliothèques locales ; elle désactive la vidéo (ffmpeg absent), ne capture que les échecs,
et retire les dépendances de projet puisque UI et moteur sont lancés séparément. Les options
de lancement supplémentaires sont `--no-sandbox`, `--disable-dev-shm-usage`, `--no-zygote`.
Aucun contournement de sécurité d’origine, d’isolation ou de disponibilité SAB n’est ajouté.
Ce détour local **n’est pas intégré à la configuration standard ni aux dépendances du projet**.

## 3. Résultats obtenus

| Vérification exécutée | Résultat local | Limite |
|---|---|---|
| Installation Bun figée | Réussie, lockfile inchangé | N’est pas un run CI distant |
| `npm run typecheck` | Réussi | Vérification statique |
| `npm run lint` | Réussi, zéro avertissement ESLint | Vérification statique |
| `npm run format:check` | Réussi | Markdown/docs exclus par la convention existante ; revue et liens vérifiés séparément |
| `npm run check:jsx-literals` | Réussi ; quatre signaux informatifs existants à relire | Pas de nouvelle chaîne utilisateur introduite |
| `npm run test:coverage` | **985 tests / 66 fichiers réussis**, 87,77 s | Tests unitaires/intégration, pas appareils physiques |
| `npm run build` | Réussi | Avertissement non bloquant sur le chunk JS > 500 Ko |
| E2E `chromium-ui` sur build de production | **28 / 28 réussis**, dont les deux audits axe | Chromium de substitution, pas matrice CI standard |
| E2E `chromium-engine` sur build de production | **14 / 14 réussis**, WASM réel | Pas de benchmark mobile ni de certification de force |
| E2E `mobile-chrome` sur build de production | **7 / 7 réussis** | Émulation Pixel, pas téléphone Android |
| Vérification du workflow et du programme JS embarqué | Aucune erreur signalée, voir outil ci-dessous | Pas d’exécution distante du workflow |
| `git diff --check`, liens et structure des plans | Réussis | Vérifications documentaires |

**Total E2E local : 49 réussites**, sans test supprimé, ignoré ni assertion moteur affaiblie.
Les trois projets ont été exécutés séquentiellement, sans contention d’un autre run moteur.
Le helper de navigation attend désormais le DOM et le plateau rendu plutôt que les fontes
tierces ; les tests visuels conservent leur attente spécifique `document.fonts.ready`.

Pour le lint des workflows, le binaire officiel `rhysd/actionlint` 1.7.12 n’a pas pu être
récupéré dans ce réseau. Le contrôle local a utilisé **`kjanat/actionlint` 1.17.1**, avec les
mêmes options `-shellcheck= -pyflakes=`, via une installation npm ignorée ; il ne remplace pas
le passage avec la version officielle épinglée par la CI. Le JavaScript de collecte de
métadonnées du nouveau workflow a aussi passé `node --input-type=module --check`.

### Couverture mesurée

| Périmètre | Lignes | Instructions | Branches | Fonctions |
|---|---:|---:|---:|---:|
| Ensemble instrumenté `src/` | 83,59 % | 82,31 % | 74,25 % | 72,00 % |
| Sélecteur `opponent-level.ts` | 100 % | 100 % | 100 % | 100 % |

Le fichier `settings.ts` contient d’autres réglages que la détection mobile : sa couverture
n’est pas annoncée à 100 %. Les 15 cas de `engine-resources.test.ts` passent ; quatre autres
cas protègent la configuration visuelle. Ces **12 ajouts** expliquent le passage de 973 à 985.

Build mesuré : JS **948,85 Ko** (gzip **261,72 Ko**), CSS **142,72 Ko** (gzip **20,10 Ko**).
Ce ne sont pas des mesures Lighthouse ou de latence sur téléphone.

### Première tentative non retenue comme validation

Une première tentative étendue utilisait le serveur de développement et les arguments
spécifiques du navigateur serverless. Elle a rencontré des timeouts et a été arrêtée après
la limite de 900 s ; elle **n’est pas un run vert**. Un défaut de contraste du pied de page
**développement uniquement** a aussi été observé par axe ; ce pied de page n’est pas livré
dans le bundle de production testé par la CI. Il n’a pas été « corrigé » en excluant axe.

La configuration locale a ensuite été réduite aux arguments de lancement nécessaires, la
navigation alignée sur le plateau rendu, et le serveur remplacé par le build de production.
Les trois projets complets ci-dessus ont été relancés et ont réussi, audits axe inclus.

## 4. Rejouer les contrôles standard

Avec Bun 1.4.4 et les téléchargements de navigateurs accessibles, depuis un checkout identifié :

```bash
bun install --frozen-lockfile --ignore-scripts
bun run typecheck
bun run lint
bun run format:check
bun run check:jsx-literals
bun run test:coverage
bun run build
bunx playwright install --with-deps chromium webkit
bun run test:e2e:chromium-ui
bun run test:e2e:chromium-engine
bun run test:e2e:mobile
```

Installer aussi `rhysd/actionlint` 1.7.12 et exécuter `bun run lint:workflows`, conformément au
[document CI/CD](../reference/ci-cd-architecture.md). En CI, les scripts de test servent
le build de production ; en local ils lancent Vite dev si aucun serveur compatible n’est déjà
disponible. Pour reproduire le contrôle du bundle final, utiliser `vite preview` dans un terminal
séparé, puis lancer les tests. Les résultats locaux détaillés sont conservés temporairement
sous `.cache/pre-g0/` ; ces caches ne sont ni des artefacts pérennes ni des fichiers à committer.

Les comparaisons visuelles restent séparées : le workflow
[`visual-validation.yml`](../../.github/workflows/visual-validation.yml) et le
[protocole commun](./mobile-test-plan.md), §8.1, décrivent `propose` → revue → `compare`.
Aucune image produite par Chromium 153 local n’est utilisée comme baseline CI.

## 5. Ce qui reste hors des résultats de ce relevé

- Publier un candidat committé, l’identifier et obtenir un run vert de la **CI standard**,
  notamment Chromium fourni par Playwright et WebKit.
- Exécuter le workflow visuel Linux, relire les 12 images candidates, intégrer uniquement les
  références approuvées puis obtenir une comparaison stricte. Aucun run de proposition ou de
  comparaison n’est déclaré ici ; le workflow doit d’abord être disponible sur la branche par défaut.
- Exécuter les cas P0 des deux plans sur les profils requis, avec preuves réelles, et exécuter
  ou justifier le report des P1. Leurs cases restent `NE`.
- Confirmer sur l’URL HTTPS cible les capacités, les téléchargements et le comportement du moteur,
  sans supposer que les en-têtes du serveur local prouvent ceux de l’hébergeur.

`C-00`, W-02/W-04/W-08/W-10/W-12/W-13 et **G0 ne sont pas promus** par ce relevé.
L’ordre **G0 → N-02 → G1 → G2 → G4** est conservé. Les limites de provenance et la revue
juridique de distribution restent, séparément, celles de `C-00`/`R-03` dans la roadmap.
