# Plan d’implémentation — refonte des paramètres

**Statut :** `PREF-01` à `PREF-06` ont leur code livré et sont couverts par des tests. `PREF-07` a livré sa part automatisée — chaîne complète, balayage E2E cinq modes × trois formats mobiles, formats bureau compacts, résultats consignés dans [la campagne](./pref-07-validation.md). Il ne reste des cases `Validation` que ce qu’un navigateur réel, un appareil ou une écoute peuvent seuls cocher. Prochaine étape : `PREF-08`, une fois ces validations faites. Référence produit : [analyse UX](../../analyses/reorganisation-parametres.md). Nature de chaque réglage (préférence portable, préférence d'appareil, paramètre gelé au lancement, état de session) : [référence des réglages](../../architecture/settings-taxonomy.md). Ce chantier passe avant la [reprise du chantier responsive](./multi-platform-roadmap.md). Les lots `PREF-01` à `PREF-08` sont ordonnés ; chaque lot doit pouvoir être revu avec ses propres tests.

## Pause et périmètre

- Geler la campagne responsive `W-18`, la production des baselines `W-13` et le retest `G0-Android` jusqu’à stabilisation de la nouvelle interface. Ne rien déclarer validé par anticipation ; `G0-Safari` reste bloqué tant qu’un appareil physique manque.
- Conserver `W-15` à `W-17` comme socle : `home → setup → board`, aucun plateau sur `setup`, shell `100dvh`, zones sûres, cibles de 44 px, portrait sans débordement et rail paysage. Corriger dans ce chantier les régressions qu’il introduit, sans rouvrir toute la refonte responsive.
- Pas de compte, de synchronisation réseau ni de nouvel adaptateur distant dans ce chantier. La portabilité du modèle de données prépare une future décision, sans l’anticiper.

## Actions ordonnées

### Vue d’ensemble — code, tests, validation

Trois natures de travail sont désormais distinguées, avec une case par nature : **Code** (livré dans le dépôt), **Tests** (couvert par Vitest ou Playwright), **Validation** (ce qui exige un navigateur réel, un appareil ou une écoute). Une case décochée indique donc explicitement *ce qui manque*, et non plus confusément « le lot n’est pas fini ».

| Lot | Code | Vitest | E2E (CI) | Validation navigateur | Appareil physique |
| --- | --- | --- | --- | --- | --- |
| `PREF-01` | complet — contrat unifié livré | oui | — | — | — |
| `PREF-02` | complet | oui | partiel — ouverture mobile seulement | à faire (écoute, clavier) | à faire |
| `PREF-03` | complet — commandes unifiées, abandon confirmé | oui | oui (cinq modes × trois formats) | à faire | à faire |
| `PREF-04` | complet | oui | oui (rechargement + reprise) | à faire | à faire |
| `PREF-05` | complet | oui | oui | à faire | à faire |
| `PREF-06` | complet | oui | oui (suites existantes) | à faire | à faire |

**Ce qui reste ouvert, en clair.** Aucun lot `PREF-01` à `PREF-06` n’a de manque de code ni de test : le balayage E2E des cinq modes et l’absence de recentrage de la frise sont livrés avec `PREF-07`. Les cases encore décochées sont toutes de la **validation** — navigateur réel, appareil physique, écoute — et une seule personne peut les cocher. Les colonnes « E2E (CI) » du tableau disent ce que la CI couvre, pas ce qu’un appareil confirmerait.

**Ordre des lots.** Les lots restent la référence, mais `PREF-06` a été livré avant la clôture de `PREF-01` à `PREF-03` (`PREF-01` est clos depuis). Motif : la préparation IA contre IA de `PREF-05` était déjà en production de code et présentait deux défauts que seul `PREF-06` corrige (simulation sans pendule bloquée après une expiration, attente de présentation orpheline), alors que la roadmap demande de livrer `PREF-05` et `PREF-06` ensemble. Les manques de code de `PREF-01` à `PREF-03` sont désormais comblés ; reste `PREF-07`, qui exige un navigateur et des appareils.

### PREF-01 — Cadrer les contrats et protéger l’existant

**1. Cartographier l’état et les clés stockées**
- [x] Code — tableau d’inventaire ci-dessous : portée, clé, valeur par défaut et décision de migration pour chaque famille.
- [x] Relecture — lecteurs vérifiés un à un : thème/langue/habillage (`src/modules/theme`, `src/modules/i18n`), son (`audio/settings-storage.ts`), moteur (`engine/settings-storage.ts`), disposition (`preferences/desktop-layout-storage.ts`), bandeau (`preferences/analysis-display-storage.ts`), reprise solo (`solo-game/solo-match-storage.ts`).

**2. Contrats versionnés, valeurs par défaut et cloisonnement**
- [x] Code — chaque famille possède sa clé versionnée et ses valeurs par défaut : `xiangqi-forge_desktop_layout_v1`, `xiangqi-forge_analysis_banner_v1`, `xiangqi-forge_stockfish_settings_v1`, instantané solo `version: 1`.
- [x] Code — repli sur stockage indisponible : `try/catch` sur chaque lecteur, magasin mémoire pour le moteur (`settings-storage.ts`).
- [x] Code — lecture rétrocompatible : `xiangqi_sidebar_collapsed` reste lu en repli, sans réécriture au démarrage.
- [x] Code — les schémas et bornes restent dans le cœur (`@xiangqi-forge/core`), les accès navigateur dans la couche web.
- [x] Code — contrat unifié « portable » / « appareil » dans `src/modules/preferences/contract.ts` : un descripteur par famille (`id`, `scope`, `storageKey` + `legacyKeys`, `version`, codec, défaut) et deux fonctions pures `readPreference` / `writePreference`, sans `window` ni `localStorage`.
- [x] Code — inventaire unique dans `registry.ts` : neuf familles classées. Portable : langue, thème, habillage, coordonnées, marche/arrêt du son. Appareil : volume (propriété des haut-parleurs, et lecture à gain fixe sur mobile), moteur (URL et ressources machine), disposition, bandeau.
- [x] Code — un seul adaptateur navigateur (`preference-storage.ts` : `loadPreference`, `savePreference`, `removePreference`, `readPreferenceSnapshot`) avec repli mémoire ; `i18n-context`, `theme-context`, `board-ui/themes`, `audio/settings-storage`, `analysis-display-storage` et `desktop-layout-storage` délèguent au lieu de dupliquer le `try/catch`, et l’écran de secours réinitialise via le registre — l’ancienne clé `xiangqi_engine_settings` n’existait plus et le vrai réglage moteur n’était donc jamais effacé.
- [x] Code — habillage du plateau et réglages moteur restent validés par leur propriétaire (catalogue de thèmes, schéma du cœur) : le registre les classe sans dupliquer leur codec, et `DEFAULT_THEME_STATE` vient désormais du registre.
- [x] Code — aucune clé ne change : les neuf clés historiques sont conservées, `xiangqi_sidebar_collapsed` reste lu via `legacyKeys`, et le pré-affichage du thème dans `index.html` pointe sur la même clé.
- [x] Tests — `preferences.test.ts` (32 tests) : inventaire et cloisons, clés historiques figées une à une, alignement de `index.html`, lecture prioritaire/legacy/corrompue, écriture sous la clé courante, stockage bloqué en lecture comme en écriture, familles déléguées (coordonnées `1`/`0`, volume hors bornes sans réactivation du son, migration de la disposition, bandeau), instantané par portée, `removePreference`.
- [x] Tests — `module-boundaries.test.ts` : la couche `preferences` n’importe ni React ni un module d’interface.
- [x] Tests — `desktop-layout-storage.test.ts`, `engine-settings.test.ts`, `sound-settings-storage.test.ts`, `solo-match-storage.test.ts`, `theme.test.ts` couvrent lecture, défauts, valeurs invalides et stockage indisponible.
- [ ] Validation — exercer le contrat sur navigateur réel (stockage bloqué, mode privé) : à faire avec la validation navigateur du lot.
- [ ] Validation — export/import d’un profil portable : hors périmètre, aucun consommateur ; le contrat rend le format possible, il ne le livre pas.

**3. Invariants de tests**
- [x] Tests — aucun accès aux aides en partie classique (`analysis-aids.test.tsx`).
- [x] Tests — aucun démarrage moteur induit par l’accueil ou la préparation (`home-screen.test.tsx`, `setup-screen.test.tsx`).
- [x] Tests — aucune mutation de cadence depuis le plateau (`game-clock-integration.test.tsx` : « does not change an active clock when selecting the next cadence » ; `setup-screen.test.tsx` : plus de `#time-control` sur le plateau).
- [x] Tests — aucun changement de baseline visuelle dans ce lot ; les baselines restent celles de `W-13`.

#### Inventaire initial (`PREF-01`)

| Portée | Données actuelles | Décision de migration |
| --- | --- | --- |
| Préférences potentiellement portables | Langue `xiangqi-forge_language`, thème `xiangqi-forge_theme` (défaut système), habillage `xiangqi-forge_theme_configuration`, coordonnées `xiangqi-forge_show_coordinates`, marche/arrêt du son `xiangqi_sound_enabled` | Garder les clés et les lecteurs actuels, désormais déclarés au registre. Le lecteur audio valide marche/arrêt et volume séparément : un ancien volume invalide ne doit pas réactiver le son. Aucune synchronisation réseau. |
| Appareil / moteur | Volume `xiangqi_sound_volume` (propriété des haut-parleurs ; lecture à gain fixe sur mobile) ; `xiangqi-forge_stockfish_settings_v1` (configuration du moteur, avec validation et bornes de ressources) ; disposition `xiangqi-forge_desktop_layout_v1` ; bandeau `xiangqi-forge_analysis_banner_v1` | Ne pas synchroniser la configuration moteur en bloc : elle mélange préférences de recherche, ressources et URL. La disposition lit encore `xiangqi_sidebar_collapsed` en repli, sans réécrire au démarrage. |
| Vue temporaire | Orientation du plateau, tiroir et onglet mobile, aides du Labo | États de session, pas de migration vers le profil. |
| Préparation et match | Camp, cadence, difficulté et profil personnalisé gérés en mémoire ; partie et horloges gérées séparément des surfaces de réglages | Ne pas traiter un brouillon comme une configuration de match effective. Le format de reprise est réservé à `PREF-04`. |

Tests de référence : `home-screen.test.tsx` pour le démarrage moteur, `analysis-aids.test.tsx` pour la visibilité par mode, `game-clock-integration.test.tsx` pour la cadence. Lors de `PREF-03`, compléter la couverture au niveau du plateau : pas de formulaire de prochaine partie et accès à la cadence seulement en préparation. Aucun changement de baseline à ce stade.

**Contrat de transition.** Pas de réécriture globale du stockage à l’ouverture des paramètres : chaque famille conserve sa clé, son lecteur et ses valeurs par défaut — le contrat de `PREF-01` les fait seulement passer par `contract.ts`. Lorsque les choix seront réunis dans l’UI, le formulaire appellera ces mêmes services. En particulier, le niveau audio fixe sur mobile sera une règle de lecture effective côté web dans `PREF-02`, pas une écriture qui écrase le volume historique. Un éventuel format de profil synchronisé sera versionné lorsqu’il aura un consommateur ; il ne contiendra ni le volume historique, ni les URL personnalisées, ni les ressources machine. Depuis `PREF-01`, chaque famille déclarée au registre porte son `version` (toutes à 1) : les formats versionnés sont donc ceux du moteur, du volet desktop, du bandeau et des neuf familles du registre.

### PREF-02 — Centraliser les préférences générales

**1. Surface Paramètres**
- [x] Code — `GeneralSettingsDialog` (`general-settings-dialog`) réutilise `ModalShell` et les composants existants.
- [x] Code — accessible depuis l’accueil, depuis le plateau (`⋯` mobile : `mobile-open-general-settings`), depuis la barre latérale et depuis les anciennes entrées moteur, qui ouvrent désormais les paramètres généraux.
- [x] Code — l’en-tête de l’accueil ne garde que **Thème** puis **Langue**.
- [x] Code — valeurs Clair / Sombre / Système et suivi de l’apparence système (`DarkModeToggle`, `theme`).
- [x] Tests — ouverture, bascules coordonnées/son, fermeture par bouton et par `Échap` (`home-screen.test.tsx`), piège et restitution du focus (`modal-shell.test.tsx`).
- [x] Validation E2E — le volet Paramètres est ouvert sur mobile (`e2e/mobile-layout.spec.ts:574`), vert en CI.
- [ ] Validation — parcours clavier complet et restitution du focus sur navigateur réel.

**2. Langue, apparence et son**
- [x] Code — langue, thème, habillage, coordonnées et son regroupés dans la même surface.
- [x] Code — curseur de volume retiré : plus aucun `type="range"` de volume dans l’application ; le niveau tactile est fixé à la lecture (`audio-service.ts` : `(pointer: coarse)` → gain `DEFAULT_SOUND_SETTINGS.volume`), sans écraser la valeur historique ni désactiver le silence.
- [x] Code — marche/arrêt dans Paramètres et raccourci de silence hors Paramètres (barre du plateau, feuille mobile `btn-toggle-sound`).
- [x] Tests — `audio.test.ts`, `sound-settings-storage.test.ts`, `audio-visibility.test.ts`, `home-screen.test.tsx`.
- [ ] Validation — écoute du niveau fixe sur haut-parleur puis écouteurs, puis choix définitif.

**3. Moteur d’analyse**
- [x] Code — **Moteur d’analyse** dans le formulaire général, sous-section **Réglages avancés** repliée (`engine-advanced-settings`).
- [x] Code — accès directs supprimés ; valeurs, bornes matérielles, validation des URL et explication du calcul distant préservées (`EngineSettingsModal`, `engine-resources`).
- [x] Code — « Appliquer ne reconfigure pas un bot actif » : les ressources d’un bot solo (build, threads, hash) sont lues **une fois**, au lancement ou à la reprise de la partie (`soloResourcesRef`), puis réutilisées pour toutes les recherches de cette partie ; une simulation fige les siennes par camp depuis `PREF-06`. Une reprise garde le build enregistré dans l’instantané et regèle les ressources des réglages en vigueur à cet instant.
- [x] Tests — `engine-settings-modal.test.tsx`, `engine-settings.test.ts`, `engine-resources.test.ts`, `engine-switch.test.ts`.
- [x] Tests — non-régression « Appliquer pendant une partie solo » : `game-clock-integration.test.tsx` vérifie qu’un changement de threads/hash en cours de partie ne touche pas la recherche en cours mais s’applique à la partie suivante, et qu’une reprise regèle les ressources tout en conservant le build sauvegardé (les deux tests échouent sans le gel).

- [x] Code — deux raccourcis de silence, une seule préférence : la touche `M` sur bureau, depuis n’importe quel écran (`useSoundShortcut`, monté une fois dans la coque), et le contrôle rapide « Couper / Rétablir » de la feuille `⋯` mobile (`btn-toggle-sound`). Tous deux passent par `audioService.toggleEnabled()` et restent synchronisés avec l’interrupteur des Paramètres. Couvert par `sound-shortcut.test.tsx`, `app-wiring.test.tsx` et `audio-visibility.test.ts`.

**4. Contrôles transverses**
- [x] Tests — persistance des familles (voir `PREF-01` §2) et libellés des huit langues (`i18n.test.ts`, `setup-screen.test.tsx`).
- [x] Code — `prefers-reduced-motion` respecté (`index.css`, `PieceView.tsx`) ; aucun réglage supplémentaire introduit.
- [ ] Validation — parcours navigateur (clavier, focus, fermeture) et rendu des libellés longs sur les huit langues.

### PREF-03 — Simplifier le plateau et ses surfaces d’information

**1. Commandes par mode**
- [x] Code — portrait et rail paysage partagent une seule barre (`MobileBoardActionBar`, `layout="bar" | "rail"`).
- [x] Code — les trois surfaces partagent désormais leurs règles, dans une seule source (`board-ui/board-commands.ts` : autoplay, retournement, mode spectateur) ; `board-commands.test.tsx` vérifie qu’elles s’accordent sur les cinq modes.
- [x] Code — une seule liste de commandes, `boardCommandsFor` (`board-ui/board-commands.ts`) : présence et disponibilité de chaque commande, décidées une fois pour le mode et l’état de la partie, groupées en navigation / match / session / plateau. Les trois surfaces la consomment — `BoardToolbar`, `PlaybackControls` et la barre mobile — et ne réévaluent plus aucune condition ; `board-commands.test.tsx` vérifie, mode par mode et statut par statut, que chaque surface n’affiche que ce que la liste offre. Le bureau garde deux bandeaux là où le mobile n’en a qu’un : la disposition reste propre au format, les commandes non.
- [x] Code — `M` coupe et rétablit le son sur bureau (`useSoundShortcut`, monté une fois dans la coque, donc actif sur tous les écrans) ; il pilote la même préférence que l’interrupteur du bandeau et celui des Paramètres, et ne tire jamais dans un champ ni derrière un modal (`keyboard/shortcuts.ts`).
- [x] Code — son, retournement et actions peu fréquentes dans `⋯` (feuille mobile, onglet **Options** : son, retournement, Paramètres, Nouvelle partie) ; **Aides** restent au Labo (`LabAnalysisPanel`, onglet *aides*).
- [x] Code — une seule surface à la fois : la feuille se ferme avant d’ouvrir un modal (`handleOpenModalAndCloseSheet`) et Paramètres referme le popover d’habillage.
- [x] Tests — l’ouverture d’une surface ne suspend pas le chrono (`game-clock-integration.test.tsx` : « continues the clock while a mode-change confirmation is open »).
- [ ] Validation — cohérence des commandes entre les trois formats sur navigateur (desktop peu haut, portrait, paysage).

**2. Bandeau moteur détaillé**
- [x] Code — masqué par défaut (`loadAnalysisBanner` renvoie faux par défaut), activable uniquement dans **Paramètres** depuis l’Analyse sur desktop (`canShowDetailedBanner`), mémorisé localement.
- [x] Code — jamais proposé au Labo ni en IA contre IA ; jauge, flèche et graphe restent distincts.
- [x] Tests — `home-screen.test.tsx` (interrupteur présent en Analyse desktop, absent ailleurs), `analysis-display.test.tsx`, `analysis-aids.test.tsx`.
- [ ] Validation — changement de mode et de format à l’écran, sans confusion avec la jauge ni la flèche.

**3. Frise horizontale portrait**
- [x] Code — `MobileMoveStrip` : coup consulté, suivi de la tête, bouton de retour au direct, masquée si moins de 740 px de hauteur ou hors portrait.
- [x] Code — repli sur **Coups** à toutes les tailles ; en paysage, rail + panneau temporaire conservés.
- [x] Code — défilement seulement si la puce active sort du cadre (`scrollLeft` conditionnel), donc pas de recentrage à chaque nouveau coup pendant l’exploration.
- [x] Tests — `mobile-move-strip.test.tsx` (puce active, retour au direct) et `mobile-board-sheet.test.tsx`.
- [x] Tests — absence de recentrage pendant l’exploration : `e2e/mobile-layout.spec.ts` mesure `scrollLeft` de `mobile-move-strip-track` avant puis après deux pas dans l’historique (`PREF-07`).
- [ ] Validation — gestes, clavier et interaction avec le plateau sur appareil.

**4. Solo, Labo et abandon**
- [x] Code — formulaire de prochaine partie retiré du plateau : la cadence ne se règle plus qu’en préparation.
- [x] Code — **Nouvelle partie** ouvre la préparation distincte après confirmation (`InterruptGameModal`) ; annuler conserve le match et son horloge, qui continue de tourner pendant la préparation.
- [x] Code — redémarrage direct retiré du plateau desktop pendant un match solo ; le Labo ne propose plus de changer d’adversaire depuis **Aides**.
- [x] Code — **Abandonner** demande confirmation des trois côtés (desktop, barre mobile, panneau local) : la règle et la question vivent dans le contrôleur (`canResign`, `requestResign`, `confirmResign`, `cancelResign`) et une seule boîte les affiche (`ResignConfirmModal`). Annuler conserve le match, et l’horloge continue de tourner sous la question.
- [x] Tests — `setup-screen.test.tsx` (confirmation, conservation du match, préparation), `human-vs-human-local.test.tsx`, `mobile-board-action-bar.test.tsx`.
- [x] Tests — confirmation d’abandon : `game-clock-integration.test.tsx` (« resignation confirmation » : horloge qui tourne sous la question, annulation qui conserve le match, refus quand l’abandon n’est pas offert, fermeture si le temps tombe) et `resign-confirm-modal.test.tsx` (boutons, croix, `Échap`).
- [ ] Validation — parcours solo complet sur navigateur et appareil.

**5. Options mobiles**
- [x] Code — doublons de thème, langue, habillage et coordonnées retirés du tiroir ; ils vivent dans **Paramètres**.
- [x] Code — son et retournement conservés comme raccourcis, ce dernier seulement là où il a un sens (Analyse, IA contre IA).
- [x] Tests — `mobile-board-sheet.test.tsx`, `mobile-board-action-bar.test.tsx`.
- [ ] Validation — rendu réel du tiroir sur les deux formats mobiles.

**Premier incrément `PREF-03` :** frise horizontale lorsque la partie contient des coups et que le portrait offre au moins 740 px de hauteur. Le tiroir **Coups** reste disponible à toutes les tailles ; en paysage et en portrait court, il remplace la frise. Le seuil reste à vérifier sur appareils physiques.

**Actions solo et Labo :** « Nouvelle partie » renvoie vers la préparation après confirmation (sur mobile, depuis **Options**). Le redémarrage direct disparaît du plateau desktop pendant un match solo actif, et le Labo ne propose plus de modifier son adversaire depuis le tiroir **Aides**. Annuler la confirmation conserve le match ; confirmer interrompt encore la partie avant la préparation, en attendant la reprise `PREF-04`.

**Liste de commandes unifiée :** les commandes du plateau sont décidées une fois, pour le mode et l’état de la partie, puis disposées par chaque format. Deux écarts de comportement disparaissent, volontairement. D’une part, le bandeau de lecture du bureau n’affiche plus ▶ pendant un match humain en cours — le plateau suit la partie, et une relecture y ferait regarder une position antérieure pendant que la pendule tourne ; la relecture reste offerte en Analyse, en IA contre IA et une fois la partie terminée. D’autre part, « Annuler » n’existe plus après la fin d’une partie : un bouton définitivement grisé n’aidait personne, et le panneau propose déjà de rejouer. Le sélecteur de vitesse suit la même règle : là où une relecture existe, jamais pendant une simulation en cours.

**Abandon et raccourcis :** « Abandonner » ne clôt plus la partie d’un clic. Le contrôleur décide si l’abandon est offert (partie en cours, tour du joueur, au moins un coup joué en solo) et ouvre une question ; une seule boîte la porte pour les trois surfaces. La question ne met pas l’horloge en pause — elle continue de tomber dessous — et elle se referme d’elle-même si la partie se termine entre-temps. Sur bureau, `M` coupe et rétablit le son depuis n’importe quel écran ; l’interrupteur du bandeau et celui des Paramètres suivent, puisqu’il n’y a qu’une préférence. Les raccourcis partagent désormais une seule garde : jamais dans un champ, jamais derrière un modal, jamais avec `Ctrl`/`Cmd`/`Alt`.

**Bandeau moteur détaillé :** implémenté, désactivé par défaut. Son interrupteur apparaît uniquement dans **Paramètres** depuis l’Analyse sur desktop ; le choix est mémorisé localement. Le résumé compact et le graphe restent disponibles en Analyse sur mobile, sans bandeau détaillé. Le Labo conserve ses autres aides, sans interrupteur pour le bandeau.

### PREF-04 — Sauvegarder et reprendre le solo avec sa persona

**1. Instantané versionné**
- [x] Code — `SoloSnapshotV1` : historique/position, trait, couleur humaine, persona et configuration effective, cadence et état des deux horloges.
- [x] Code — validation à la lecture : rejeu de l’historique, refus des incohérences (trait, FEN, coup illégal, position terminée) et des horloges expirées, sans bloquer l’accueil.
- [x] Tests — `solo-match-storage.test.ts` (aller-retour, versions inconnues, historique illégal, stockage indisponible).

**2. Sauvegarde et mise de côté**
- [x] Code — sauvegarde aux transitions stables ; le match est conservé si la nouvelle préparation est annulée, mis de côté à la confirmation d’un nouveau lancement.
- [x] Code — **Reprendre** exposé hors plateau (**Accueil → Plus → Reprendre la partie solo**), avec avertissement de remplacement ; échec d’écriture → le match reste à l’écran.
- [x] Tests — `setup-screen.test.tsx`, `home-screen.test.tsx`, `solo-match-storage.test.ts`.
- [x] Validation E2E — `e2e/setup.spec.ts:112` : sortie confirmée puis reprise après rechargement, vert en CI.
- [ ] Validation — rechargement réel sur appareil, avec onglet suspendu puis reprise.

**3. Restauration**
- [x] Code — pas de temps hors écran facturé : `MatchClock.resume` repart des temps capturés.
- [x] Code — aucune recherche obsolète réutilisée : la requête en vol est annulée, une seule est relancée si le bot a le trait.
- [x] Code — un abandon n’est jamais reprenable (`captureSoloMatch` renvoie `null` dès qu’un résultat existe).
- [x] Tests — `game-clock-integration.test.tsx` (« resumes a saved bot turn with fresh timing and exactly one request using the saved opponent », « does not capture a solo game after resignation »), `solo-match-storage.test.ts`.
- [ ] Validation — reprise depuis l’historique sur navigateur, puis appareil physique.

**Premier incrément :** contrat v1 et stockage local d’un seul match humain contre IA. La lecture rejoue l’historique depuis la position standard et refuse les incohérences (trait, FEN, coups illégaux ou position terminée) et les horloges expirées. Le format conserve la persona et les paramètres effectifs du bot, sans données de recherche en cours ni limites matérielles. La restauration reconstruit également une partie jouable et un historique navigable avec la persona et la cadence sauvegardées. Le contrôleur peut restaurer ce record et relancer une seule recherche si le bot a le trait. La pendule sait capturer les deux temps sans modifier le match, puis repartir du trait sauvegardé sans facturer le temps hors jeu. Le point de reprise est le premier point d’annulation disponible : les temps des tours plus anciens ne sont pas inventés. Les commandes du plateau respectent cette limite.

**Capture côté contrôleur :** la capture prend la dernière position effectivement jouée même si le joueur consulte l’historique, lit la pendule à l’instant de l’action et ignore les matchs qui ne sont plus actifs ou dont le temps est dépassé. Elle ne modifie pas la navigation et ne relance pas le bot. Le retour confirmé à l’accueil ou le lancement d’une nouvelle partie enregistre un emplacement local, avec avertissement en cas de remplacement. **Accueil → Plus → Reprendre la partie solo** consomme cet emplacement. Si l’écriture échoue, le match reste à l’écran. La préparation solo utilise un brouillon indépendant. La pendule et le bot continuent pendant la préparation, comme annoncé avant son ouverture. Revenir à la partie ne change ni ses réglages ni l’emplacement sauvegardé.

### PREF-05 — Ajouter une préparation IA contre IA

**1. Modèle `home → setup → board`**
- [x] Code — carte IA contre IA depuis **Accueil → Plus**, écran de préparation sans plateau, démarrage vers le plateau.
- [x] Code — cartes Rouge et Noir, choix du moteur local, action **Copier vers l’autre camp**, options avancées repliées (`SimulationSetupFields`).
- [x] Tests — `setup-screen.test.tsx`, `simulation-setup.test.ts`, `mobile-board-sheet.test.tsx`.
- [x] Validation E2E — `e2e/board-gameplay.spec.ts`, `e2e/mobile-layout.spec.ts` (préparation IA contre IA sans plateau), verts en CI.

**2. Adaptateurs, isolation et défauts**
- [x] Code — seuls les adaptateurs locaux capables de produire un coup sont proposés (`SimulationBotSchema` : `fairy-stockfish-hce | fairy-stockfish-nnue`) ; aucun fournisseur d’analyse.
- [x] Code — configurations par camp isolées (`copySimulationBot` copie, ne lie pas) et figées au lancement (`lockSimulationSetup`).
- [x] Code — défaut symétrique : HCE, budget modéré (20 000 nœuds, 8 demi-coups, 1,5 s), sans pendule Fischer, délai de présentation non nul (600 ms).
- [x] Code — cadences Fischer proposées (`SimulationSetupFields`, sélecteur de cadence, option sans pendule).
- [x] Code — repli de capacité : un worker en échec retombe sur l’évaluateur de repli (`opponent-engine.ts`), sans interrompre la simulation.
- [x] Tests — `simulation-setup.test.ts` (défauts, asymétrie, copie, refus des moteurs d’analyse et des budgets hors bornes), `engine.test.ts` (repli).

**3. Application au lancement**
- [x] Code — le contrôleur applique le moteur, le budget, le délai et la cadence du camp au trait, sans recycler les réglages d’analyse.
- [x] Code — la partie sans pendule conserve son budget par coup ; une cadence Fischer lance et gèle les deux horloges.
- [x] Tests — « plays an untimed simulation with the locked search limits and engine of each side » (asymétrie réelle, en-têtes PGN), « freezes a timed simulation during pause… », `setup-screen.test.tsx` (aucun démarrage moteur avant **Lancer la simulation**).
- [ ] Validation — partie longue en navigateur (NNUE réel, deux camps différents) et rendu de la préparation compacte.

**Socle de préparation :** le contrat valide deux configurations locales indépendantes (HCE ou NNUE), avec budgets bornés et un délai de présentation distinct de la cadence. Le défaut est symétrique, en HCE et sans pendule Fischer. La copie vers l’autre camp et la validation au lancement détachent les configurations du brouillon. Le contrôleur accepte le brouillon validé et applique le moteur, le budget et le délai du camp au trait sans reprendre les paramètres d’analyse. La partie sans pendule conserve son budget par coup. L’écran est accessible depuis **Accueil → Plus → IA contre IA** et le moteur ne démarre qu’au lancement. Les cartes par camp proposent la copie et des réglages avancés repliés. La pause annule la recherche en cours et gèle la cadence Fischer si elle est active ; consulter l’historique ne met pas la simulation en pause. La validation navigateur reste à faire.

### PREF-06 — Implémenter le délai et la pause de simulation

**1. Délai minimal exposé et appliqué**
- [x] Code — préparation IA contre IA : délai commun aux deux camps, affinable par camp dans **Avancé** (`ResponsePaceSelect`, `simulation-pace`).
- [x] Code — préparation humain contre IA : défaut de la persona, aucun, 0,5 s, 1 s, 1,5 s, 2 s (`solo-response-pace`), sans toucher aux limites de recherche.
- [x] Code — Labo : délai du bot personnalisé, panneau et fenêtre de réglages existants.
- [x] Code — le délai choisi est conservé dans l’instantané solo (`opponent.minMoveDelayMs`).
- [x] Code — plancher mesuré depuis le début du tour du bot, sans bloquer le joueur humain ; attente plafonnée par le temps de réflexion accordé ; résultat arrivé après l’expiration rejeté.
- [x] Code — l’attente est un minuteur possédé par `useBotRequestGate` (`waitForHold`/`releaseHold`), libéré par pause, redémarrage, expiration, changement de mode et démontage.
- [x] Tests — `game-clock-integration.test.tsx` : délai de chaque persona, délai du bot personnalisé, plafond par le temps accordé, délai choisi en préparation solo, absence de délai, expiration avant résultat, cadence courte.
- [x] Tests — `setup-screen.test.tsx` : les deux contrôles de préparation, délai commun appliqué aux deux camps.
- [ ] Validation — réglage du délai sur navigateur, dans les trois modes, avec un vrai moteur.

**2. Pause et historique**
- [x] Code — drapeau de pause synchrone, deux horloges figées, recherche et attente annulées, reprise à la dernière position jouée avec les temps gelés et une seule recherche.
- [x] Code — ni un menu ni l’historique ne déclenchent de pause implicite ; le coup consulté reste à l’écran.
- [x] Code — après la fin d’une simulation, barre mobile et commandes de relecture rejouent les coups ; la barre espace ne déclenche plus de relecture dans les menus, les champs, les boutons ou une partie humaine.
- [x] Code — `MatchClock.reset` efface le drapeau d’une partie chronométrée : une simulation sans pendule reste jouable après une expiration.
- [x] Code — préparation IA contre IA : clé `ui.sidebar.modeBotVsBot` au lieu de la clé absente `gameMode.botVsBot`.
- [x] Tests — `time-control.test.ts` (remise à zéro), `game-clock-integration.test.tsx` (pause pendant recherche et pendant attente, reprise depuis l’historique, redémarrage pendant l’attente, simulation sans pendule, après expiration).
- [ ] Validation — pause/reprise et consultation d’historique sur navigateur et appareil, y compris en paysage.

**Couverture du lot :** `time-control.test.ts` vérifie la remise à zéro de l’horloge ; `game-clock-integration.test.tsx` couvre l’expiration avant l’arrivée du résultat, le plafond du délai par le temps accordé, le délai choisi en préparation solo, la pause pendant la recherche et pendant l’attente, la reprise depuis l’historique, le redémarrage pendant l’attente, la pause d’une simulation sans pendule et une simulation sans pendule lancée après une expiration. `setup-screen.test.tsx` vérifie les deux nouveaux contrôles de préparation. La CI (Vitest, E2E bureau/moteur/mobiles) est verte sur la branche du lot.

### PREF-07 — Valider la refonte avant de relancer le responsive

*Lot de validation : ses cases sont par nature des validations, sauf les compléments d’E2E explicitement nommés.*

- [x] Exécuter typecheck, lint, format, Vitest et build, puis E2E desktop et projets mobiles Chrome/WebKit. Compléter `e2e/mobile-layout.spec.ts` et les parcours d’accessibilité : les cinq modes, les écrans de préparation, desktop peu haut, portrait 320×568 et 390×844, paysage 844×390. → fait : balayage cinq modes × trois formats mobiles, `desktop-formats.spec.ts` pour 1280×600 / 1024×700 / 1440×900, résultats consignés dans [la campagne](./pref-07-validation.md).
- [x] Vérifier que plateau et horloges restent visibles, que seules les surfaces internes défilent, et que rotation, zones sûres, focus, textes longs, ouverture/fermeture des panneaux et retour navigateur ne cassent pas l’état de jeu. Vérifier les parcours solo, les bots asymétriques et les aides par mode. → vérifié en CI pour plateau, pendules, défilement interne, ouverture/fermeture des panneaux et retour navigateur ; le **retour arrière sort de l’application** (aucun `pushState`), constat consigné et à arbitrer ; zones sûres et clavier logiciel restent du ressort de l’appareil.
- [x] Consigner les résultats et écarts ; bloquer la livraison sur une régression critique de jeu ou d’espace. Les résultats Playwright ne valent pas validation sur appareil physique. → [campagne `PREF-07`](./pref-07-validation.md) : aucun écart critique, un écart de navigation (retour arrière), cases de validation laissées ouvertes.

**Avancement :** typecheck, lint, format, contrôle des littéraux JSX, Vitest et build passent sur `PREF-05`/`PREF-06`, et la CI exécute sans échec les projets E2E bureau, moteur et mobiles (Chrome/WebKit), y compris les contrôles de non-défilement après l’ajout du délai en préparation. La campagne `PREF-07` ajoute le balayage des cinq modes sur les trois formats mobiles et trois formats bureau compacts : plateau et pendules visibles, coque sans défilement, commandes du mode présentes — voir [les résultats](./pref-07-validation.md). Les navigateurs Playwright ne sont pas installés dans l’environnement de travail local : toute nouvelle campagne passe par la CI ou un poste outillé. Restent les baselines visuelles et le retest sur appareil physique, en commençant par la carte de préparation en portrait 320×568 et paysage 844×390.

### PREF-08 — Passer le relais au chantier responsive

- [ ] Une fois la refonte stabilisée, reprendre la partie automatisée de `W-18` sur les nouveaux écrans. Mettre à jour les scénarios et plans de test existants, sans dupliquer la campagne.
- [ ] Produire puis relire les baselines Linux `W-13` sur l’interface stabilisée (clair/sombre, portrait/paysage), puis clôturer le volet visuel de `W-18` et mener le retest Galaxy S26 / `G0-Android`. Documenter `G0-Auto`, `G0-Android` et `G0-Safari` séparément ; réouvrir le volet physique Safari uniquement si le matériel est disponible.
- [ ] Mettre à jour les statuts et les preuves dans la feuille de route principale. Reprendre la séquence de portage `C-03+` selon les critères de `ADR-020`, sans rouvrir les lots déjà livrés.
