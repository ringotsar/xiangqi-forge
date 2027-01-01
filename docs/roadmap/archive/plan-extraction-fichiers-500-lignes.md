# Plan d'implémentation — découpage préventif des fichiers proches du plafond de 500 lignes

**État vérifié sur** : branche `arena/62a383c3-xiangqi-forge`, base `main` `5dd5ace`
(fusion de la PR #338) · **Relevé du** : 2027-01-01, confirmé par `bun run lint:size`
(Bun 1.5.0 : 43 avertissements, 323 fichiers comptés) et `bun run lint` (0 problème,
513 fichiers) — les nombres ci-dessous sont les nombres officiels, identiques au tableau de
l'issue #347 du 2026-12-31 pour les huit fichiers qu'il cite.

**Décisions tranchées le 2027-01-01** : D1 chantier dédié (les onze fichiers, en lots
séquentiels) ; D2 cible ≤ 400 lignes de code après découpage pour l'application et les
paquets, ≤ 300 lignes par fichier résultant pour la charte graphique ; D3 charte graphique
**incluse dans le même chantier et la même demande de fusion** que l'application (lot 11
obligatoire, sa livraison propre seulement parce que sa porte Playwright est distincte) ;
D4 règle de déclenchement pour les 9 fichiers de surveillance de 400 à 450 lignes (lot 12), abandonnée à la revue du 2027-01-01, suivi déporté en issue #356 (voir « Clôture du chantier »).
Politique des façades affinée approuvée le même jour : voir l'exigence transverse 6.
La dette est inscrite au registre [`dette-technique.md`](../../reference/dette-technique.md)
sous l'identifiant `TD-003`, retirée à la clôture quand sa condition de retrait est remplie.
Le lot 1 est livré : porte complète de référence verte le 2027-01-01 (colonne Bun,
2126 tests passés, 1 ignoré, 0 échec).

**Chantier clos le 2027-01-01** : les douze lots sont livrés (voir « Clôture du chantier »
en fin de document) et ce plan est archivé avec sa demande de fusion.

Le plan couvre douze lots, exécutables dans l'ordre **1 → 2 → … → 12**. La seule dépendance
écrite est « le lot 1 précède tous les autres » : il gèle la liste mesurée et la référence de
tests avant le premier découpage. Entre les lots 2 à 12, aucun lot n'en attend un autre ;
la position suit le risque croissant (du plus mécanique au plus câblé), pas une contrainte.
La règle de lotissement est écrite dans [`AGENTS.md`](../../../AGENTS.md) §0.13. Le précédent
direct est le chantier du cliquet `max-lines`, clos le 2026-11-26
([plan archivé](../archive/plan-cliquet-max-lines.md)) : même méthode, même porte, alors que
dix fichiers dépassaient le plafond. Ici, aucun fichier ne le dépasse encore — le risque est
le prochain ajout, pas l'existant.

## Ce que « 500 lignes » veut dire

La règle `max-lines` de `bun lint` ([`bunfig.toml`](../../../bunfig.toml), propriétaire du
fait, `AGENTS.md` §8) plafonne les fichiers de production à **500 lignes de code** — une ligne
de code n'est ni vide ni un commentaire — et échoue si le plafond est franchi. La commande
`bun run lint:size` (`package.json`) applique la même comptabilité avec un seuil d'avertissement
à **300 lignes** ; ses avertissements ne bloquent pas. Sont exclus des deux comptages, et ce
plan ne change pas ces exclusions : les tests (`src/tests/**`), les dictionnaires de langue
exclusivement utilisés (`packages/core/src/i18n/locales/**`) et le catalogue éditorial de
parties (`src/modules/game-database/memorable-games-data.ts`) — des données et des tests,
pas une dette de découpage.

## État des lieux (relevé du 2027-01-01)

323 fichiers de production comptés (`src/`, `packages/core/src/`, `packages/design/src/`,
`packages/ui/src/`, `apps/design-system/src/`, exclusions ci-dessus retirées) :
**43 fichiers au-dessus de 300 lignes** (comme mesuré dans l'issue #347 le 2026-12-31),
**20 au-dessus de 400**, **11 au-dessus de 450**, **aucun au-dessus de 500**. Le peloton
au-delà de 450 est le périmètre du plan ; au relevé d'ouverture, les 9 fichiers entre 400 et 450
forment la bande de surveillance du lot 12 — sept y restent à la clôture (voir « Clôture du
chantier », surveillance déportée en issue #356) ; les 23 entre 300 et 400 ne sont pas traités (la
cible D2 retenue est 400).

| Fichier | Lignes de code | Marge avant 500 | Lot |
|---|---:|---:|---|
| `src/modules/game-mode/useGameModeController.ts` | 497 | 3 | 3 |
| `src/modules/board-ui/XiangqiBoard.tsx` | 492 | 8 | 4 |
| `src/modules/board-ui/GameControls.tsx` | 482 | 18 | 2 |
| `apps/design-system/src/sections/TypographySection.tsx` | 478 | 22 | 11 |
| `src/modules/board-ui/MobileBoardActionBar.tsx` | 476 | 24 | 5 |
| `src/modules/app-shell/MobileBoardSheet.tsx` | 476 | 24 | 6 |
| `src/modules/game-mode/useMatchSetup.ts` | 465 | 35 | 7 |
| `src/modules/engine/engine-service.ts` | 464 | 36 | 8 |
| `apps/design-system/src/sections/components/OverlayDisclosureSheets.tsx` | 463 | 37 | 11 |
| `src/modules/app-shell/Sidebar.tsx` | 456 | 44 | 9 |
| `packages/ui/src/Select.tsx` | 452 | 48 | 10 |

Lecture : la marge est le nombre de lignes de code qui peuvent encore être ajoutées avant
l'échec du lint. À 3 lignes, le prochain ajout fonctionnel sur le contrôleur de mode échoue
et force une extraction dans l'urgence — c'est arrivé une fois dans le cycle de la PR #338,
quand l'état d'erreur du dégel de la pendule en partie contre l'ordinateur a été placé dans
`useHumanVsBotPauseControls.ts` (le crochet des contrôles de pause) plutôt que dans le crochet
d'état, en partie pour ne pas franchir le plafond du contrôleur.

Liste de surveillance (lot 12) : `ThemeSelector.tsx` (448),
`palette/palette-tables.tsx` (443, charte graphique), `SoloGameLobby.tsx` (429),
`BoardWorkspace.tsx` (425), `useBotMoveScheduler.ts` (424), `opponent-engine.ts` (418),
`SetupScreen.tsx` (415), `targets/board-lab/BoardLabSection.tsx` (409, charte graphique),
`EngineAdvancedSettings.tsx` (402).

## Décisions tranchées le 2027-01-01

D1 = chantier dédié · D2 = ≤ 400 lignes (≤ 300 par fichier de charte graphique) ·
D3 = charte graphique dans le même chantier et la même demande de fusion ·
D4 = règle de déclenchement à 450 lignes pour la surveillance (abandonnée à la revue du 2027-01-01, suivi déporté en issue #356).
Le tableau ci-dessous conserve la trace des options écartées et de leur raisonnement.

| Décision | Option | Avantages | Inconvénients | Réversible ? |
|---|---|---|---|---|
| **D1 — Mode** | Opportuniste seul (extraire au prochain passage sur le fichier) | Zéro demande de fusion dédiée ; le découpage se fait dans un contexte déjà ouvert | Le risque visé survit : le prochain ajout sur le contrôleur (3 lignes de marge) casse le lint au milieu d'autre chose, comme en passe 4 de la PR #338 | Oui, un lot dédié peut être ouvert à tout moment |
| | Hybride (dédié pour les six fichiers à moins de 25 lignes de marge, opportuniste ensuite) | Supprime l'urgence sur les six fichiers les plus tendus pour environ la moitié du chantier ; la méthode est prouvée avant d'être généralisée | Les cinq autres (marges 35 à 48) peuvent retomber sur le plafond avant leur prochain passage ; l'issue reste ouverte sur une liste de surveillance | Oui |
| | Chantier dédié (les onze fichiers, séquentiel) | Critères de l'issue vérifiables à la clôture ; méthode identique au chantier du cliquet clos le 2026-11-26 ; aucune extraction ne dépend d'un futur chantier | Une suite de livraisons sans rien de visible pour l'utilisateur ; effort concentré sur quelques jours | Oui, chaque lot est un commit indépendant |
| **D2 — Cible** | ≤ 450 lignes après découpage | Effort minimal ; c'est le seuil cité dans l'issue (« au-delà de ~450 ») | Marge restaurée d'au moins 50 lignes seulement : un chantier fonctionnel ordinaire peut la consommer et re-déclencher l'urgence | Oui, un second passage peut suivre |
| | ≤ 400 lignes après découpage | Marge d'au moins 100 lignes ; les tranches proposées par lot atteignent cette cible sans découpage artificiel | Effort estimé supérieur d'environ un tiers à la cible de 450 (ordre de grandeur, par les volumes déplacés indiqués par lot) | Oui |
| | ≤ 300 lignes pour les 43 fichiers au-dessus | Confort maximal, plus aucun avertissement `lint:size` | Chantier très large, bien au-delà de l'issue ; risque de tranches artificielles là où un fichier a une seule responsabilité (par exemple la façade moteur) | Oui, au prix de l'effort déjà fourni |
| **D3 — Charte graphique** | Lot séparé, même chantier (lot 11, cible ≤ 300 par fichier) | `TypographySection.tsx` et `OverlayDisclosureSheets.tsx` sont purement présentationnels : le découpage par section numérotée y est mécanique ; aucun fichier > 450 ne subsiste | Deux fichiers de plus, et un passage de la porte « charte graphique » (tests E2E concernés) en plus des tests unitaires | Oui |
| | Exclusion explicite | Périmètre applicatif seul ; l'avertissement à 300 est assumé et consigné ici | Les deux fichiers restent au-delà de 450 : le critère de clôture doit être reformulé (« aucun fichier applicatif »), et le risque de l'issue y demeure | Oui, le lot peut être ajouté plus tard |
| **D4 — Surveillance** | Règle de déclenchement (lot 12) | Aucun effort maintenant ; la tranche est choisie sur le fichier tel qu'il sera, pas tel qu'il est | La tranche est choisie au moment du franchissement, donc sous la pression du chantier en cours | Oui |
| | Inclure les 9 fichiers de 400–450 maintenant | Aucun fichier applicatif au-delà de 400 à la clôture | Neuf lots de plus : le périmètre passe de 11 à 20 fichiers | Oui |
| | Ne rien traiter | Effort nul | `ThemeSelector.tsx` à 448 lignes reproduira l'issue au prochain ajout qui le touche | Oui |

**Décisions appliquées.** Les options retenues sont celles de la ligne de synthèse ci-dessus.
L'inconvénient accepté du chantier dédié est l'absence de livraison visible pendant les lots ;
la raison est que le mode opportuniste seul laisse le risque exactement là où il a déjà mordu
une fois (passe 4 de la PR #338), et que le chantier du cliquet de novembre 2026 a déjà prouvé
cette méthode sur dix fichiers plus gros. La demande de fusion est **unique** : un commit par
lot sur la branche du chantier, une seule porte complète avant son ouverture en brouillon,
charte graphique et application comprises.

**Politique des façades (approuvée le 2027-01-01).** Une façade qui présente au module une
surface stable n'est pas conservée par principe : elle est **classée** à chaque découpage.
Frontière publique d'un module ou d'un paquet (`EngineService`, le barrel de
`@xiangqi-forge/ui`) : permanente, les appelants ne migrent jamais vers les fichiers internes.
Assemblage réel (enveloppe de section, ordre des crochets du contrôleur) : permanente, elle
est le propriétaire de cet assemblage. Passerelle née d'un simple déplacement : **transitoire** —
les appelants internes peu nombreux migrent vers le nouveau fichier canonique (commit
d'imports séparé dans le même lot) puis le réexport est supprimé ; aucune passerelle
transitoire ne survit à la clôture du chantier (audit du lot 12). Le risque de dérive visé
est celui d'une passerelle jamais retirée, devenue un second chemin canonique concurrent du
fichier propriétaire.
## Ce que ce plan ne touche pas

* **Ni le seuil ni les exclusions.** 500 reste le plafond bloquant, 300 l'avertissement,
  les exclusions de comptage restent inchangées. Aucun cliquet par fichier n'est réintroduit :
  la marge se regagne par découpage, pas par exception.
* **Aucun comportement.** Rendu, ordre du DOM, identifiants de test (`data-testid`), rôles et
  attributs accessibles, clés de traduction, contenu des dictionnaires : inchangés. Chaque lot
  est un déplacement de code entre fichiers, jamais une retouche.
* **Aucun contrat public ne change de sens.** Les signatures et les exports consommés restent
  les mêmes ; quand des appelants internes migrent vers le fichier canonique d'une tranche
  extraite, le changement se limite aux chemins d'import (exigence transverse 6). L'ordre de
  déclaration des crochets et le câblage des sessions (`AGENTS.md` §5.10) ne bougent pas.

## Exigences transverses, valables dans chaque lot

1. **Documentation du découpage.** Le même lot met à jour
   [`module-responsibilities.md`](../../reference/module-responsibilities.md) quand une
   responsabilité, un nom ou une frontière de fichier change, et la référence de sous-système
   concernée quand elle existe : [`game-course.md`](../../reference/game-course.md) pour le
   contrôleur de mode, [`engine-boundary.md`](../../reference/engine-boundary.md) pour le
   moteur, [`boutons-et-menus.md`](../../reference/boutons-et-menus.md) pour les barres et
   contrôles du plateau.
2. **Fichiers nouveaux.** Exports nommés, chemins relatifs, en-tête de documentation du fichier
   (`AGENTS.md` §8.1), et fichier `index.ts` du module mis à jour quand il existe.
3. **Tests.** Un test qui casse signale un comportement changé : il n'est jamais adapté en
   silence pour repasser au vert, ni supprimé, ni affaibli. La seule réécriture prévue est
   celle du lot 4 (importer le code réel au lieu de sa recopie dans le test), à assertions
   identiques. Entre deux lots, seules les suites concernées sont relancées
   (`bun test --isolate=global --environment=happy-dom --preload ./src/tests/setup.ts <fichier>`) ;
   la porte complète — `bun run typecheck && bun run format:check && bun run lint && bun run test`,
   colonne Bun de `AGENTS.md` §3.1 — est lancée une fois, immédiatement avant l'ouverture de
   la demande de fusion unique du chantier (charte graphique comprise), jamais après chaque
   lot. Elle est ouverte en brouillon, conformément à `AGENTS.md` §3.1.
4. **Un lot, un commit.** Le message du commit nomme la tranche déplacée et la marge restaurée
   (« après » mesuré par `bun run lint:size`). La revue du diff vérifie qu'aucun littéral, aucune
   clé de traduction et aucun attribut n'a changé de valeur.
5. **Mesure après chaque lot.** `bun run lint:size` est relancé et le tableau de l'état des lieux
   est corrigé dans ce plan au fil des livraisons ; un lot n'est fini que si le fichier visé est
   passé sous la cible retenue.
6. **Façades classées, appelants inventoriés.** Avant chaque lot, les appelants du fichier
   visé sont relevés par recherche d'imports. Toute façade créée ou conservée par le lot est
   classée dans le message du commit : frontière permanente, assemblage permanent, ou
   passerelle transitoire. Une passerelle transitoire est supprimée dans le lot même quand
   les appelants internes sont peu nombreux et migrent sans autre changement qu'un chemin :
   la suppression est un commit d'imports séparé, dans le même lot. Une façade ne gagne
   aucune logique métier pendant un lot d'extraction : délégations, types publics et
   composition seulement ; la logique nouvelle va au fichier propriétaire de la tranche. Les
   interfaces internes des tranches extraites (par exemple l'interface d'hôte du lot 8) ne
   sont jamais réexportées publiquement.

## Lot 1 — Mesure officielle et référence verte

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Rien dans le code. La sortie de `bun run lint:size` et
de `bun run lint` sur l'arbre intact confirme le relevé ci-dessus, et la porte complète de
référence (colonne Bun, `AGENTS.md` §3.1) est enregistrée : c'est elle que chaque lot devra
rendre à nouveau verte, à résultat identique. Livré le 2027-01-01 : 43 avertissements sur
323 fichiers, lint sans problème sur 513 fichiers, porte complète verte (2126 tests passés,
1 ignoré, 0 échec).

**Fichiers.** Ce plan uniquement (tableau de l'état des lieux corrigé avec les nombres officiels).

**Tests à passer.** La porte complète, avant tout découpage.

**Lot préalable.** Aucun. **Décision requise.** Aucune.

## Lot 2 — `GameControls.tsx` (482 lignes) découpé en ses trois sections déjà numérotées

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/board-ui/GameControls.tsx` (les contrôles du
plateau : navigation d'historique, barre d'outils, composite historique) contient trois sections
délimitées par ses propres commentaires numérotés (section 1, `PlaybackControls`, lignes 42–250 ;
section 2, `BoardToolbar`, lignes 251–466 ; section 3, composite `GameControls`, lignes 467–550).
Chaque section devient son fichier — `PlaybackControls.tsx` et `BoardToolbar.tsx` dans le même
module `board-ui/` — et `GameControls.tsx` conserve le composite, seul propriétaire restant
de ce fichier. Les appelants internes de `PlaybackControls` et `BoardToolbar` sont peu
nombreux et connus (`BoardSideColumn.tsx`, `board-commands.test.tsx`,
`game-controls.test.tsx`) : leurs imports migrent vers les nouveaux fichiers dans un commit
d'imports séparé du même lot, et **aucun réexport-passerelle n'est conservé** pour ces deux
composants (exigence transverse 6). Seul le composite `GameControls` garde son chemin. Volume déplacé ≈ 400 lignes physiques ; chaque fichier résultant est
sous 300 lignes de code, donc sous l'avertissement comme sous la cible de 450 comme de 400.

**Garde-fou.** Les trois surfaces partagent la lecture des commandes du plateau
(`board-commands.ts`) : seules les définitions déménagent, les appels restent au même endroit
dans le JSX, dans le même ordre.

**Tests à passer, inchangés.** `game-controls.test.tsx`, `board-commands.test.tsx` —
seuls leurs chemins d'import changent (commit d'imports du lot), aucune assertion ne bouge.

**Lot préalable.** Lot 1 uniquement.

## Lot 3 — `useGameModeController.ts` (497 lignes, marge 3) : sortir l'assemblage du résultat

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Dans `src/modules/game-mode/useGameModeController.ts`
(contrôleur principal des modes de jeu), la fonction du crochet se termine par un objet retourné
d'environ 105 lignes (lignes 454–558), dont plusieurs propriétés sont des accesseurs qui lisent
les références miroirs au moment de l'accès. Cet assemblage devient
`buildGameModeControllerResult` dans un nouveau fichier `game-mode-controller-result.ts` du même
module, qui reçoit les valeurs et les références et retourne un objet typé par l'interface
existante `GameModeController`. S'y ajoute, pour la cible de 400, la fonction pure qui calcule
le statut initial de partie (lignes 107–117) extraite dans le même nouveau fichier ou un module
pur voisin. Le contrôleur retombe ainsi autour de 400 lignes, puis sous la cible de 450 dans
les deux cas.

**Garde-fou.** Les trois références miroirs (`modeRef`, `matchStatusRef`, `latestPlyRef`,
remplies par des effets de mise en page après le rendu) **restent dans le contrôleur** : elles
ne sont pas fusionnées dans `useMirroredState.ts`, dont le sémantisme diffère (son accesseur
écrit la référence avant le rendu, pour les notifications) — les mélanger changerait ce que les
rappels lisent dans le même passage. L'ordre d'appel des sous-crochets est inchangé
([`game-course.md`](../../reference/game-course.md) en fait foi).

**Tests à passer, inchangés.** `game-mode-controller.test.tsx`,
`game-mode-controller-contract.test.ts` (l'égalité de types entre le retour du crochet et
`GameModeController` y est vérifiée par le compilateur : le constructeur extrait doit retourner
exactement ce type), `game-clock-integration.test.tsx`, `human-vs-human-local.test.tsx`,
`lab-mode.test.tsx`, `solo-game.test.ts`.

**Tests à écrire.** Aucun obligatoire : aucun comportement ne change, les suites inchangées en
sont la preuve, comme aux lots du chantier du cliquet de novembre 2026.

**Lot préalable.** Lot 1 uniquement. **Urgence propre au lot.** Marge de 3 lignes : c'est,
avec le lot 4, le fichier qui aurait cassé le lint au prochain ajout fonctionnel.

## Lot 4 — `XiangqiBoard.tsx` (492 lignes) : trois tranches indépendantes

**Ce qui change pour l'utilisateur.** Rien. Le rendu du plateau, l'ordre des nœuds du DOM et
les identifiants de test sont figés (le test de parité du balisage compare une empreinte du
rendu : elle doit rester identique sans être régénérée).

**Ce qui change dans l'application.** Trois déplacements, trois commits dans le lot :

1. **Calculs purs de mouvement** — les formules de trajectoire du canon captant et du pivot du
   cheval (environ 110 lignes dans le corps du composant, lignes 391–538) deviennent les
   fonctions pures `calculateCannonWaypoints` et le calcul de pivot, dans `piece-movement.ts`
   (module `board-ui/`). Le test `board-animation.test.ts` recopie aujourd'hui ces formules en
   local (lignes 260–415) au lieu d'exercer le code réel : il est réécrit pour importer les
   fonctions extraites, à assertions identiques — le test devient plus fort, pas plus faible.
2. **Registre stable des pièces** — la liste des pièces à identité DOM stable (références et
   `useMemo`, lignes 157–212) devient le crochet `useStablePieceList` dans
   `use-stable-piece-list.ts`. Garde-fou : le registre est muté pendant le calcul du `useMemo` ;
   l'ordre et le moment de ces mutations sont conservés tels quels, pas « corrigés » en effet.
3. **Définitions SVG** — le bloc `<defs>` (dégradé, marqueur de flèche, filtres, lignes 303–346)
   devient le composant `BoardDefs` dans `BoardDefs.tsx`, recevant le thème et les jetons de
   surbrillance en propriétés.

La tranche 1 seule fait passer le fichier sous 450 ; les trois tranches le font passer autour
de 350 lignes de code.

**Tests à passer, inchangés.** `board-coordinates.test.ts`, `board-drag-drop.test.ts`,
`board-drag-interaction.test.tsx`, `board-drawing.test.tsx`, `board-layers.test.tsx`,
`board-markup-parity.test.tsx`, `board-piece-theme.test.ts`, `captured-pieces.test.ts`.
**Test à réécrire.** `board-animation.test.ts` (import du code réel, voir ci-dessus).

**Lot préalable.** Lot 1 uniquement.

## Lot 5 — `MobileBoardActionBar.tsx` (476 lignes) : sortir les branches de rendu par mode

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Dans `src/modules/board-ui/MobileBoardActionBar.tsx`
(barre d'actions mobile du plateau), le composant principal contient des fonctions de rendu
internes par mode de jeu : navigation d'analyse (lignes 242–313), partie contre l'ordinateur
via le composant déjà extrait en PMB-07, boutons de nulle (199–240) et bouton des aides du
laboratoire (169–197). La tranche minimale pour 450 : les boutons de nulle et des aides
deviennent les composants `MobileDrawAction` et `MobileLabAidsButton` (même module). La
tranche complète pour 400 : s'y ajoute la branche d'analyse (`MobileAnalysisButtons`), qui ne
touche ni au clavier ni aux gardes de pause. Les fonctions extraites deviennent des composants
recevant les mêmes propriétés déjà déstructurées par la barre ; aucun `memo` n'est ajouté — les
composants sont appelés au même moment du rendu, avec les mêmes valeurs.

**Garde-fou.** L'effet de raccourcis clavier (lignes 112–166) reste dans la barre : il lit les
gardes « partie en pause, barre inerte, clavier matériel compris » (PMB-06), et son déplacement
est un chantier séparé, hors de ce lot.

**Tests à passer, inchangés.** `mobile-board-action-bar.test.tsx`, `board-commands.test.tsx`,
`human-vs-bot-pause-dialog.test.tsx`.

**Lot préalable.** Lot 1 uniquement.

## Lot 6 — `MobileBoardSheet.tsx` (476 lignes) : sortir la rangée utilitaire et les bascules

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Dans `src/modules/app-shell/MobileBoardSheet.tsx`
(feuille mobile « Plus » attachée au plateau), les sections sont déjà délimitées par des
commentaires : en-tête (200), onglets (229), corps défilant (260), rangée utilitaire — revue,
export et import du PGN, vitesse de lecture (285–361) —, raccourcis de gestion de partie
(362–460), interrupteur de son (461–494), retournement du plateau (495–fin). La rangée
utilitaire devient `MobileSheetUtilityRow` ; la tranche complète pour 400 y ajoute les deux
bascules terminales dans `MobileSheetToggles`. La feuille conserve l'en-tête, les onglets,
l'arbitrage du corps (repli sur l'onglet « Coups » si les aides sont désactivées) et les
raccourcis de partie.

**Tests à passer, inchangés.** `mobile-board-sheet.test.tsx`, `mobile-move-strip.test.tsx`.

**Lot préalable.** Lot 1 uniquement.

## Lot 7 — `useMatchSetup.ts` (465 lignes) : sortir le groupe des salons de partie

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Dans `src/modules/game-mode/useMatchSetup.ts` (création
des parties et des salons : solo, humain contre humain en local, bot contre bot, reprise d'une
partie sauvegardée), les cinq fonctions de salon de partie (lignes 374–485 :
`setupSoloLobby`, `setupHumanVsHumanLocalLobby`, `startHumanVsHumanLocalGame`,
`setupBotVsBotLobby`, `startBotVsBotGame`) deviennent le crochet `useMatchLobbies` dans
`useMatchLobbies.ts`. Elles ne consomment que `beginSession`, `soloModeNow`, les libellés
d'enregistrement déjà calculés dans le crochet principal, et des accesseurs/références passés
en paramètres — aucun état nouveau. Le crochet principal garde la référence du dernier mode
solo, `beginSession`, les libellés, le démarrage solo, la reprise et l'entrée en analyse.
Volume déplacé ≈ 110 lignes : le fichier passe autour de 355 lignes de code, sous les deux
cibles.

**Garde-fou.** `startBotVsBotGame` déclenche le premier coup du bot après l'écriture de la
nouvelle partie : la ligne `triggerBotMove(new XiangqiGame(INITIAL_XIANGQI_FEN), [])` garde
exactement sa position relative. L'interface d'options du crochet (environ 40 champs) n'est
pas remaniée dans ce lot.

**Tests à passer, inchangés.** `game-mode-controller.test.tsx`, `game-flow.test.tsx`,
`game-clock-integration.test.tsx`, `lab-mode.test.tsx`, `human-vs-human-local.test.tsx`,
`human-vs-bot-match-storage.test.ts`, `solo-game.test.ts`.

**Lot préalable.** Lot 1 uniquement.

## Lot 8 — `engine-service.ts` (464 lignes) : sortir l'application des réglages

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/engine/engine-service.ts` est la façade
d'analyse du moteur (composée de cinq modules internes). Le groupe « application des réglages »
y fait encore environ 110 lignes : `applyUciOptions` (270–279), `beginPositionRequest`
(294–311), `updateSettings` (312–336), `applySettingsTransition` (337–361), `startSwitch` et
`resetToDefaults` (362–377). Il devient `settings-transition.ts` (même module `engine/`),
sur le patron déjà en place dans `evaluation-runners.ts` : le nouveau module exporte une
interface d'hôte (les accès à la façade : réglages courants, cache des analyses terminées,
arrêt de la recherche, désactivation des travailleurs locaux, notification, réévaluation de
la position courante) et des fonctions pures d'orchestration ; les méthodes publiques de
`EngineService` deviennent des délégations d'une ligne. La façade publique — singleton
`engineService`, abonnements, getters — ne change ni de nom ni de chemin.

**Garde-fou.** C'est le lot au risque le plus élevé du périmètre applicatif : la séquence
« arrêter, désactiver, annoncer prêt, notifier, réévaluer » et les gardes de concurrence
documentées dans [`pool-workers-concurrence.md`](../../explanation/pool-workers-concurrence.md)
restent dans le même ordre, au même moment. Si la relecture du diff montre que l'interface
d'hôte dégrade la façade en simple passe-plat sans responsabilité propre, la tranche de repli
— extraction du cycle de vie (`stop`, `pause`, `release`, `terminate`, lignes 544–628 et
703–718) dans un module `engine-lifecycle.ts` de même patron — est soumise avant codage,
avec les mêmes tests ; on ne bascule pas de tranche en silence au milieu du lot.

**Tests à passer, inchangés.** `engine.test.ts`, `engine-settings.test.ts`, `engine-switch.test.ts`,
`engine-evaluation-attribution.test.tsx`, `engine-providers.test.ts`,
`engine-idle-release.test.tsx`, `engine-idle-release.integration.test.tsx`,
`local-worker-contract.test.ts`, `local-worker-provider.test.ts`.

**Lot préalable.** Lot 1 uniquement.

## Lot 9 — `Sidebar.tsx` (456 lignes) : sortir l'en-tête et la section d'outils

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Dans `src/modules/app-shell/Sidebar.tsx` (navigation
latérale et panneau de configuration), les tables de modes et le formatage de la date de
version ont déjà été extraits lors du chantier du cliquet. Restent dans le fichier : l'en-tête
de marque et le bouton de repli (lignes 121–173) et la section « Données et outils »
(bibliothèque, chargement PGN, paramètres du moteur, licence ; lignes 302–fin), délimitée par
ses commentaires. La tranche minimale pour 450 est l'en-tête (`SidebarHeader`) ; la tranche
complète pour 400 ajoute la section d'outils (`SidebarToolsSection`), qui reçoit les
rappels d'ouverture des fenêtres en propriétés. La navigation par modes et son infobulle
flottante restent dans le fichier, avec la gestion du tiroir mobile (piège de focus, fermeture
par Échap) — le comportement de focus ne change pas d'ordre.

**Tests à passer, inchangés.** `sidebar.test.tsx`, `sidebar-drawer.test.tsx`, `app-wiring.test.tsx`.

**Lot préalable.** Lot 1 uniquement.

## Lot 10 — `packages/ui/src/Select.tsx` (452 lignes) : sortir la ligne d'option et le clavier

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Dans `packages/ui/src/Select.tsx` (composant de sélection
partagé de `@xiangqi-forge/ui`), le composant principal (à partir de la ligne 292) voisine avec
des briques déjà autonomes : icônes (15–45), ligne d'option `SelectOptionRow` (197–246),
fond de fenêtre `SelectBackdrop` (247–267), et le traitement des touches du menu ouvrant
`handleOpenSelectKey` (145–196). La ligne d'option et le fond deviennent
`select-option-row.tsx` ; le clavier du menu devient `select-keyboard.ts` (module de
comportement, comme `segmented-control-behavior.ts` voisin). Le composant principal garde
l'état d'ouverture, le focus, le défilement de l'option active et la mesure de l'ancre du
menu déroulant. La façade du paquet (`index.ts` : `Select`, `SelectOption`, `SelectProps`)
est inchangée. Volume retiré ≈ 120 lignes : le fichier passe autour de 340 lignes de code.

**Garde-fou.** La restauration du focus avant sortie par Tab et l'évitement de l'avertissement
`aria-hidden` à la fermeture sont des comportements commentés dans le code : ils restent
attachés aux mêmes lignes d'effet, dans le même ordre — seul le fichier d'origine change.

**Tests à passer, inchangés.** `field.test.tsx` (ouvre la liste, sélection au clic et au
clavier, fermeture au clic sur le fond, focus restauré, options désactivées, tiroir mobile),
`component-library-rules.test.ts`.

**Lot préalable.** Lot 1 uniquement.

## Lot 11 — Charte graphique : découpage par section numérotée, dans la même demande de fusion

**Ce qui change pour l'utilisateur.** Rien dans l'application ; la charte graphique compilée
rend le même document, aux mêmes ancrages.

**Ce qui change dans l'application.** Deux fichiers, découpés selon leurs propres sections :

* `apps/design-system/src/sections/TypographySection.tsx` (478 lignes) est une seule section
  « 4. Typographie » en trois sous-sections : polices et usages (lignes 13–262), tailles de
  l'accueil existant (263–350), styles pour un écran nouveau (351–444). Chaque sous-section
  devient un composant dans `sections/typography/` (`FontsSubsection`, `HomeSizesSubsection`,
  `NewScreenStylesSubsection`) ; le fichier d'origine devient l'assemblage de la section
  `typographie`, ancrages `4-typographie`, `41-…`, `42-…`, `43-…` inchangés.
* `apps/design-system/src/sections/components/OverlayDisclosureSheets.tsx` (463 lignes)
  rend six fiches (§6.14 accordéon, §6.15 progression, §6.16 dialogue, §6.17 case à cocher,
  §6.18 onglets, §6.19 alerte et toast). Chaque fiche devient un composant dans
  `sections/components/overlay-disclosure/` ; l'état propre à une démo (progression, dialogue,
  onglet actif, alerte) déménage avec sa fiche. Le fichier d'origine devient l'assemblage des
  six fiches ; son chemin et son export (`OverlayDisclosureSheets`, consommé par `App.tsx` de
  la charte) sont inchangés.

Chaque fichier résultant est sous 300 lignes de code. Ce lot fait partie de la demande de
fusion unique du chantier (D3) ; il ajoute seulement, avant son ouverture, la porte de la
charte graphique : `bun run test:e2e:design` (Playwright, projet `chromium-design`).

**Tests à passer, inchangés.** `design-system-components.test.tsx` (comptage des fiches et des
sections, ancrages, registre de parité), `design-system-foundations.test.tsx`,
`design-system-board-lab.test.tsx`, `docs-integrity.test.ts`.

**Lot préalable.** Lot 1 uniquement. **Décision requise.** Aucune : D3 est tranchée, ce lot est obligatoire pour la clôture.

## Lot 12 — Surveillance des fichiers de 400–450 lignes, et clôture du chantier

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Une règle, pas un découpage (D4 tranchée) : toute
demande de fusion qui modifie un fichier de la liste de surveillance (§ « État des lieux »)
et le fait passer au-delà de 450 lignes de code embarque l'extraction d'une tranche du même
fichier, choisie à la relecture de ses sections au moment du passage — le seuil de 450
devient un déclencheur d'extraction, pas seulement un constat. La liste vit dans ce plan,
corrigée à chaque passage de `bun run lint:size` dans une demande de fusion qui touche ces
fichiers. La tranche déjà identifiée pour le premier d'entre eux reste écrite ici :
`ThemeSelector.tsx` (448 lignes), dont les trois grilles de thèmes répétées (onglets
chinois, occidental, fantasy, lignes 270–494) se factorisent en une grille paramétrée le
jour où un chantier le touche. Le même lot audite les façades : chaque réexport subsistant
est classé (frontière, assemblage, passerelle) et toute passerelle transitoire encore
présente est supprimée avant clôture (exigence transverse 6).

(Correctif de revue du 2027-01-01 : la règle de déclenchement à 450 lignes décrite
ci-dessus a été abandonnée — retirée d'`AGENTS.md` §8 faute d'outil pour la vérifier ;
le suivi des fichiers de 400 à 500 lignes est déporté en issue #356, voir « Clôture du
chantier ».)

L'entrée `TD-003` du registre
de dette est alors retirée des contournements actifs, sa condition de retrait étant remplie.

**Clôture.** Quand le dernier lot du périmètre retenu est livré, la clôture se fait dans le
même changement, comme l'exige `AGENTS.md` §3 : ce plan passe de `docs/roadmap/current/` à
`docs/roadmap/archive/`, reçoit sa ligne dans `docs/roadmap/archive/README.md`, l'arborescence
et les tables de `docs/README.md` sont mises à jour, et l'en-tête du plan consigne la clôture
avec les commits de livraison. L'issue #347 est alors fermée avec un renvoi vers le plan
archivé et les commits — un plan se lit en un seul endroit, versionné avec le code.

**Critères de clôture vérifiables** (ceux de l'issue #347, rendus mesurables) :

* `bun run lint:size` ne signale plus, dans le périmètre retenu, aucun fichier au-delà de la
  cible D2, et `bun run lint` confirme zéro fichier au-delà de 500 lignes ;
* la porte complète est verte avant le premier lot (référence du lot 1) et après le dernier,
  avec la même colonne Bun ;
* chaque commit d'extraction ne contient aucun changement de littéral, de clé de traduction,
  d'identifiant de test ni d'attribut — vérifié en revue de diff, lot par lot ;
* [`module-responsibilities.md`](../../reference/module-responsibilities.md) et les références
  de sous-système des exigences transverses décrivent les fichiers résultants ;
* l'audit des façades du lot 12 ne laisse aucune passerelle transitoire, et l'entrée
  `TD-003` a quitté les contournements actifs du registre de dette.

**Lot préalable.** Le dernier lot de découpage du périmètre retenu.


---

## Clôture du chantier (2027-01-01)

**Livraison.** Les douze lots sont livrés dans une demande de fusion unique (branche
`arena/62a383c3-xiangqi-forge`) : `552c658` (lot 1), `f59bea7` (lot 2), `cd2a54e` (lot 3),
`5f5005d` (lot 4), `493ba5e` (lot 5), `d862007` (lot 6), `fb92ad0` (lot 7), `e12cb64`
(lot 8), `36cdab3` (lot 9, correctif `28427db`), `d39ce3c` (lot 10, correctif `58c2df3`),
`7031a60` (lot 11), `e110cd8` (formatage), le présent lot 12, puis les correctifs des
revues successives (`938e992`, `9c3a9f3`, `3a4ad6c`, `6b51518`, `99a49af`, `826281a`) et les présents correctifs de revue. L'issue #347 est fermée à
la fusion de cette demande de fusion (« Closes #347 »), avec renvoi vers ce plan archivé.

**Résultat mesuré** (`bun run lint:size`, Bun 1.5.0, après le lot 11, actualisé à la tête de la demande de fusion après correctifs de revue) : 26 avertissements
au-delà de 300 lignes (contre 43 à l'ouverture), aucun fichier au-delà de 450 lignes dans
l'application et les paquets, aucun au-delà de 300 dans la charte, et `bun run lint` à zéro
problème (plafond de 500 tenu partout). Les onze fichiers du périmètre, avant → après
(fichiers créés entre parenthèses) : `useGameModeController.ts` 497 → 367
(`game-mode-controller-result.ts` 287, `useMatchPauseControls.ts` 124) ;
`XiangqiBoard.tsx` 492 → 376 (`piece-movement.ts`, `use-stable-piece-list.ts`,
`BoardDefs.tsx`) ; `GameControls.tsx` 482 → 80 (`PlaybackControls.tsx` 187,
`BoardToolbar.tsx` 210) ; `TypographySection.tsx` 478 → 232 (`TypographyFontsInApp.tsx`
253) ; `MobileBoardActionBar.tsx` 476 → 178 (`mobile-playback-simulation-actions.tsx` 181,
`mobile-match-state-actions.tsx` 189, type partagé `mobile-buttons-props.ts` 43) ; `MobileBoardSheet.tsx` 476 → 305
(`MobileSheetMovesActions.tsx` 159, `MobileSheetOptionsPanel.tsx` 110) ;
`useMatchSetup.ts` 465 → 391 (`useMatchLobbies.ts` 166) ; `engine-service.ts` 464 → 393
(`settings-transition.ts` 81, `worker-failure.ts` 51, choix du lanceur dans
`evaluation-runners.ts` 175) ; `OverlayDisclosureSheets.tsx` 463 → 11
(`AccordionProgressSheets.tsx` 172, `DialogCheckboxSheets.tsx` 144,
`TabsAlertSheets.tsx` 163) ; `Sidebar.tsx` 456 → 223 (`SidebarTools.tsx` 189,
`SidebarHeader.tsx` 64, `useSidebarMobileDrawer.ts` 43) ; `Select.tsx` 452 → 300
(`select-option-row.tsx` 82, `select-keyboard.ts` 76). Les treize fichiers de la charte
au-delà de 300 lignes sont tous ramenés à 300 ou moins (dont `palette-tables.tsx`
443 → 118/177/154 et `BoardLabSection.tsx` 409 → 175/243).

**Surveillance (D4).** Sept fichiers se situent entre 400 et 450 lignes à la clôture :
`ThemeSelector.tsx` (448), `SoloGameLobby.tsx` (429), `BoardWorkspace.tsx` (425),
`useBotMoveScheduler.ts` (424), `opponent-engine.ts` (418), `SetupScreen.tsx` (415) et
`EngineAdvancedSettings.tsx` (402) ; `HomeScreen.tsx` (399) est juste sous la bande. La
surveillance est déportée en issue #356 (« Fichiers de production entre 400 et 500
lignes ») : la liste se recalcule par `bun run lint:size`, et traiter l'issue vise à
ramener ces fichiers sous 400 lignes. (La règle de déclenchement à 450 lignes prévue au
lot 12 a été retirée d'`AGENTS.md` §8 à la revue du 2027-01-01, faute d'outil pour la
vérifier.) La tranche déjà identifiée pour `ThemeSelector.tsx` reste celle du lot 12
ci-dessus (factorisation des trois grilles de thèmes répétées).

**Audit des façades (transverse 6).** Aucune passerelle transitoire ne subsiste : aucun
des composites créés ou réduits par le chantier (`GameControls.tsx`,
`MobileBoardActionBar.tsx`, `MobileBoardSheet.tsx`, `Sidebar.tsx`, `useMatchSetup.ts`,
`useGameModeController.ts`, `Select.tsx`, `parity-registry.ts`, `TypographySection.tsx`,
`FormSheets.tsx`, `OverlayDisclosureSheets.tsx`, `ActionsSheets.tsx`,
`AppTargetSheets.tsx`) ne contient d'instruction de réexport — les importateurs ont été
migrés dans le lot même. Restent trois frontières permanentes antérieures au chantier,
inchangées : les réexports de `XiangqiBoard.tsx` (`PERSPECTIVE_FLIP_DURATION_MS`,
`computeMaterialAnalysis` / `PIECE_MATERIAL_VALUES`, `PlayerCompartment`, `computePvArrow`
et ses types), ceux de `engine-service.ts` (`COMPLETED_ANALYSIS_CAPACITY`,
`resolveLocalEngineTarget`, types de moteur et d'état de basculement) et le réexport de
`BOARD_DEFAULT_PALETTE` par `PaletteSection.tsx`.

**Porte complète finale.** Identique à la référence du lot 1 à la clôture du lot 12 :
typage des 7 projets, formatage, lint sans problème (552 fichiers) et suite complète à
2126 tests passés, 1 ignoré, 0 échec (139 fichiers). Après les correctifs des revues
successives (`938e992`, `9c3a9f3`, `3a4ad6c`, `6b51518`, `99a49af`, `826281a` et les présents correctifs), la porte est
maintenue verte : lint sans problème (554 fichiers) et suite complète à 2134 tests
passés, 1 ignoré, 0 échec
(140 fichiers). La porte Playwright de la charte (`test:e2e:design`), non exécutable dans
le bac à sable de l'agent (navigateurs non installés, réseau restreint), est validée en CI
sur la demande de fusion (« E2E Tests (design-system) » et « E2E Tests (ui) » verts) ;
l'application de charte est aussi validée localement par son bouquetage
(`bun run design:build`) et ses suites unitaires.

**Dette.** L'entrée `TD-003` est déplacée dans la section « Entrées résolues » du
registre [`dette-technique.md`](../../reference/dette-technique.md), sa condition de
retrait étant remplie (lots 2 à 11 livrés, audit ci-dessus sans passerelle, surveillance
déportée en issue #356).
