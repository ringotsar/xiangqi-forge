# Provenance du code et des données embarquées

Ce document précise le §5.11 d'[`AGENTS.md`](../../AGENTS.md) et la tâche `C-00` de la
[feuille de route multi-plateforme](../roadmap/current/multi-platform-roadmap.md), référence des
tâches et jalons de ce chantier. Il ne constitue pas un avis juridique ni une certification
de conformité de l'ensemble du dépôt.

## 1. Périmètre et licences

Le **code applicatif original reste propriétaire**, conformément au choix du responsable du
projet (`ADR-019`, 2026-11-18), à la notice [`LICENSE`](../../LICENSE) et à la métadonnée
`license: "UNLICENSED"` de `package.json`. `LicenseRef-Xiangqi-Forge-Proprietary` désigne cette
notice dans les fiches de provenance ; ce n'est pas une licence de la liste SPDX.
La notice ne transfère pas les droits entre contributeurs et ne relicencie aucun composant tiers.

Les moteurs, dépendances, réseaux et données tiers **conservent leurs licences et attributions**.
Fairy-Stockfish reste GPLv3 et son offre de sources web reste accessible dans `LicenseModal`.
Le futur moteur Rust MIT conservera sa notice et son copyright. Le simple emploi d'UCI, d'un
Worker ou d'un processus séparé ne prouve pas une simple agrégation : la revue qualifiée de la
distribution reste exigée en §7.2 de la feuille de route, notamment pour Web/Android avec
Fairy-Stockfish. Le mode Rust seul reste le repli prévu pour Android si cette preuve manque.

La règle ci-dessous couvre le code, les livres ECCO, tables de finales, études, réseaux NNUE,
catalogues de parties, binaires, jeux de données générés et images générées (fonds de l'écran
d'accueil : sources PNG et fiche dans `assets-src/home-backdrop/`, versions WebP servies dans
`public/images/home-backdrop/` ; logo vectoriel de référence dans `public/images/logo_circle.svg`,
archive historique PNG et fiche dans `assets-src/logo/`). Elle s'applique à `src/`, à
`packages/core` (`@xiangqi-forge/core`, `private: true`, `license: "UNLICENSED"`) et à tout
futur paquet `packages/*` ou application `apps/mobile`.

## 2. Règle de revue

1. **Fiche avant ajout ou mise à jour.** Tout nouvel élément copié dans le dépôt doit avoir une
   fiche dans un `PROVENANCE.md` adjacent, ou un en-tête pour un fichier unique. Les lacunes de
   l'existant sont signalées au §4 : cette règle ne les transforme pas en provenances vérifiées.
2. **Origine vérifiable.** Noter l'URL pérenne, le tag/commit ou la référence bibliographique,
   la licence exacte, la date de récupération et les modifications locales. Pour une création
   interne, noter la spécification et la date de conception, sans inventer de source amont.
3. **Preuve jointe.** Conserver les notices et l'élément justifiant le droit d'intégration :
   création propre, domaine public, autorisation ou licence compatible avec la distribution.
   Pour les futures données théoriques partagées, exiger du domaine public ou une licence
   compatible MIT/BSD/CC0 ; rejeter les données opaques ou sans licence identifiée.
4. **Pas de dérivation GPL/AGPL dans le code propre.** Ne pas copier de code ou de données
   GPL/AGPL dans `src/`, `packages/core`, `packages/design`, `packages/test-support` ou
   `apps/mobile`. Une réécriture doit suivre une spécification indépendante, pas reproduire les
   constantes, commentaires ou formules de l'implémentation tierce. Ses tests décrivent le
   contrat propre. La qualification juridique d'une réécriture reste distincte de ses tests.
5. **Binaires.** Consigner le SHA-256 de l'artefact distribué, ses sources exactes et les scripts
   et options de reconstruction. Une fiche de catalogue doit aussi couvrir la provenance des
   partitions, traductions et annotations, pas seulement celle des positions de jeu.
6. **Moteurs isolés.** Les artefacts de `public/engine/` restent réservés au web. L'intégration
   native Fairy-Stockfish et son réseau sont prévus pour Android seulement ; aucun artefact
   GPLv3 dans un bundle iOS. Les garde-fous automatisés restent ceux prévus en `C-12`/`R-03`.

## 3. Modèle de fiche

```yaml
asset: <chemin ou périmètre exact>
origin: <URL pérenne, ou création interne + spécification>
version: <tag/commit, référence bibliographique, ou version de la spécification interne>
license: <SPDX exact, LicenseRef documenté, ou statut du domaine public justifié>
retrieved: <AAAA-MM-JJ ; pour une création interne, renseigner created à la place>
sha256: <obligatoire pour un binaire, réseau ou jeu de données généré distribué>
modifications: <modifications locales et outil de génération, ou aucune>
evidence: <chemin de la notice et preuve du droit d'intégration>
distribution: <plateformes autorisées, attribution, offre de sources, restrictions>
```

Une licence non identifiée n'est pas remplacée par la notice propriétaire du projet.

## 4. Inventaire de revue (pas un audit exhaustif)

| Élément | Origine / licence | Preuves disponibles et limites |
|---|---|---|
| Distribution Fairy-Stockfish WASM dans `public/engine/` | Fairy-Stockfish ; GPLv3 | Archive `fairy-stockfish-nnue-src.zip`, lien dans `LicenseModal`, recette `scripts/fairy-stockfish/package-engine-source.sh`. Le commit C++ exact et la correspondance sources/réseau/binaires restent à vérifier pour la release (`R-03`). Aucun artefact modifié en `C-00`. |
| `packages/core/src/engine/opponent-level.ts` | Création interne, spécification `C-00` du 2026-11-18, déplacé dans `@xiangqi-forge/core` en `C-02` ; `LicenseRef-Xiangqi-Forge-Proprietary` | Conception au §5 et dans l'en-tête du module ; tests de contrat `opponent-level.test.ts`. La dérivation connue de la règle de handicap est retirée ; ce constat n'est pas une certification juridique. |
| `src/modules/game-database/memorable-games-data.ts`, `src/modules/game-database/dan-ti-pao-game.ts` | Catalogue historique et prose éditoriale en français (fiche par défaut extraite dans `dan-ti-pao-game.ts` pour garder le catalogue hors du bloc de démarrage) ; droits à préciser | Les références des partitions et le statut des annotations ne sont pas suffisamment établis. Maintenus **hors de `packages/core`** en `C-02` (seul `GameCatalog` pur est extrait ; garde-fou automatisé dans `src/tests/module-boundaries.test.ts`). Ne pas enrichir ni copier ces données dans `packages/*` sans fiche justifiée. Cette lacune reste à lever pour la conformité de release (§7.2/`R-03`). |
| `packages/rust-engine` (futur `C-16`) | `engine/` de `tranbaocuongwp-wq/co-tuong` v0.8.2, commit `6ce53dd` ; MIT selon `ADR-015` | À vérifier lors de la vendorisation, avec conservation de `LICENSE` et du copyright Trần Bảo Cường. Pas encore présent dans le dépôt. |
| Polices auto-hébergées dans `public/fonts/` (`Cinzel`, `Inter`, `JetBrains Mono`, `Noto Serif SC`, `Outfit`) | Google Fonts ; OFL-1.1 | Fiche, sous-ensembles et empreintes SHA-256 dans `assets-src/fonts/PROVENANCE.md` ; notices et texte intégral de la licence dans `public/fonts/OFL-1.1.txt` (15 fichiers WOFF2, ~380 Kio, zéro requête vers Google Fonts). |
| Logo et icônes (`public/images/logo_circle.svg`, `public/favicon.png`, `public/apple-touch-icon.png`, archive `assets-src/logo/logo_circle.png`) | Création interne du projet ; `LicenseRef-Xiangqi-Forge-Proprietary` | `public/images/logo_circle.svg` est la référence vectorielle actuelle ; les PNG sont régénérés depuis ce SVG. Empreintes SHA-256, commandes et historique dans `assets-src/logo/PROVENANCE.md`. |
| Fairy-Stockfish Android (futurs `P-01`/`P-02`) | Exécutable UCI et réseau `.nnue` GPLv3 | Pas encore présent. Fiche, sources exactes, flags NDK, SHA-256 et offre HTTPS à fournir avant distribution ; absent d'iOS. |

## 5. Spécification de la réécriture `C-00`

La précédente version de `opponent-level.ts` reprenait `Skill::pick_best` de Fairy-Stockfish.
La nouvelle règle part de la sélection softmax/Boltzmann demandée par la feuille de route,
pas des valeurs internes ou du mécanisme de handicap d'un moteur :

- niveau entier `L` entre 0 et 20 ; à 20, meilleur coup sans aléa ;
- perte maximale admissible `G = 45 × (20 − L)` centipions, température `T = G / 3` ; ce sont
  des réglages de l'application, non un calibrage Elo ;
- pour les lignes admissibles, `P(i) = exp(−écart(i)/T) / Σ exp(−écart(j)/T)` ; le rapport
  entre le poids d'une ligne à la limite et celui de la meilleure vaut donc `exp(−3)` ;
- tirage par Gumbel-max : maximiser `−écart + T × (−log(−log(u)))`, avec un tirage uniforme
  par ligne rapportée en ordre de score ; bornage des extrémités pour garder des calculs finis ;
- classes séparées : mat gagnant > centipions > mat perdant, indépendamment de leur magnitude ;
  aucun tirage ne sacrifie un mat connu pour un score ordinaire ni l'inverse pour un mat perdant ;
- dans une classe de mats, une unité de comparaison par coup de distance : favoriser les gains
  rapides et les pertes retardées ; `mate 0` est une perte, comme dans le parseur UCI ;
- à scores égaux, probabilités égales sous le niveau 20 ; à totaux perturbés égaux, ordre de
  rapport conservé. Source aléatoire injectée, entrées immuables, aucun effet de plateforme.

Les tests vérifient la distribution théorique, les limites de perte, les classes de mats, les
égalités, la stabilité par translation des scores, l'ordre des lignes et les entrées malformées.
Les tests d'intégration conservent l'isolation analyse/adversaire et l'interdiction d'envoyer
l'option UCI `Skill Level`. Le champ persistant et la clé i18n `skillLevel` restent inchangés ;
la mention trompeuse « UCI » est retirée du libellé dans les huit langues.

## 6. Checklist de revue

- [ ] Chaque ajout ou mise à jour embarquée a sa fiche (§3).
- [ ] Licence et droit de distribution justifiés ; aucune licence propriétaire plaquée sur du tiers.
- [ ] Ni dérivation GPL/AGPL ni données opaques dans le code propre partagé.
- [ ] Tout binaire distribué est identifié et reconstruisible depuis les sources correspondantes.
- [ ] Toute réécriture a sa spécification propre et ses tests de contrat.
- [ ] Offre de sources GPL Web/Android et notice MIT préservées ; zéro GPLv3 dans iOS si activé.

Références : [`AGENTS.md` §5.11](../../AGENTS.md), [feuille de route §7.2, `C-00`, `C-12`,
`C-16`, `P-02`, `R-03`, `ADR-019`](../roadmap/current/multi-platform-roadmap.md) et
[conception différée `ADR-017`](../roadmap/deferred/pattern-detection-design.md).
