# Plan d’implémentation — refonte des paramètres

**Statut :** `PREF-05` et `PREF-06` livrés côté code (validation navigateur en attente) ; `PREF-01` et `PREF-02` poursuivent leur itération. Prochain lot vérifiable de bout en bout : `PREF-07`. Référence produit : [analyse UX](../../analyses/reorganisation-parametres.md). Ce chantier passe avant la [reprise du chantier responsive](./multi-platform-roadmap.md). Les lots `PREF-01` à `PREF-08` sont ordonnés ; chaque lot doit pouvoir être revu avec ses propres tests.

## Pause et périmètre

- Geler la campagne responsive `W-18`, la production des baselines `W-13` et le retest `G0-Android` jusqu’à stabilisation de la nouvelle interface. Ne rien déclarer validé par anticipation ; `G0-Safari` reste bloqué tant qu’un appareil physique manque.
- Conserver `W-15` à `W-17` comme socle : `home → setup → board`, aucun plateau sur `setup`, shell `100dvh`, zones sûres, cibles de 44 px, portrait sans débordement et rail paysage. Corriger dans ce chantier les régressions qu’il introduit, sans rouvrir toute la refonte responsive.
- Pas de compte, de synchronisation réseau ni de nouvel adaptateur distant dans ce chantier. La portabilité du modèle de données prépare une future décision, sans l’anticiper.

## Actions ordonnées

### PREF-01 — Cadrer les contrats et protéger l’existant

- [x] Cartographier l’état et les clés stockées : thème, langue, habillage, audio, moteur, disposition ; distinguer préférences, brouillon de préparation, état de vue et partie active.
- [ ] Définir des contrats versionnés et des valeurs par défaut ; prévoir une lecture rétrocompatible, un repli sur stockage indisponible et un cloisonnement entre données potentiellement synchronisables et limites propres à l’appareil. Réutiliser les modules de stockage ; garder le cœur indépendant du navigateur.
- [ ] Fixer les invariants de tests : aucun accès aux aides en partie classique, aucun démarrage moteur induit par l’ouverture de l’accueil ou de la préparation, aucune mutation de cadence depuis le plateau. Relever les tests existants à adapter, sans régénérer les baselines visuelles.

#### Inventaire initial (`PREF-01`)

| Portée | Données actuelles | Décision de migration |
| --- | --- | --- |
| Préférences potentiellement portables | Langue `xiangqi-forge_language`, thème `xiangqi-forge_theme` (défaut système), habillage `xiangqi-forge_theme_configuration`, coordonnées `xiangqi-forge_show_coordinates`, son `xiangqi_sound_enabled` et `xiangqi_sound_volume` | Garder les lecteurs actuels. Le lecteur audio valide marche/arrêt et volume séparément : un ancien volume invalide ne doit pas réactiver le son. Les clés ne changent pas ; aucune synchronisation réseau. |
| Appareil / moteur | `xiangqi-forge_stockfish_settings_v1` (configuration actuelle du moteur, avec validation et bornes de ressources) ; disposition `xiangqi-forge_desktop_layout_v1` | Ne pas synchroniser la configuration moteur en bloc : elle mélange préférences de recherche, ressources et URL. La disposition lit encore `xiangqi_sidebar_collapsed` en repli, sans réécrire au démarrage. |
| Vue temporaire | Orientation du plateau, tiroir et onglet mobile, aides du Labo | États de session, pas de migration vers le profil. |
| Préparation et match | Camp, cadence, difficulté et profil personnalisé gérés en mémoire ; partie et horloges gérées séparément des surfaces de réglages | Ne pas traiter un brouillon comme une configuration de match effective. Le format de reprise est réservé à `PREF-04`. |

Tests de référence : `home-screen.test.tsx` pour le démarrage moteur, `analysis-aids.test.tsx` pour la visibilité par mode, `game-clock-integration.test.tsx` pour la cadence. Lors de `PREF-03`, compléter la couverture au niveau du plateau : pas de formulaire de prochaine partie et accès à la cadence seulement en préparation. Aucun changement de baseline à ce stade.

**Contrat de transition.** Pas de réécriture globale du stockage à l’ouverture des paramètres : chaque famille conserve son lecteur et ses valeurs par défaut. Lorsque les choix seront réunis dans l’UI, le formulaire appellera ces mêmes services. En particulier, le niveau audio fixe sur mobile sera une règle de lecture effective côté web dans `PREF-02`, pas une écriture qui écrase le volume historique. Un éventuel format de profil synchronisé sera versionné lorsqu’il aura un consommateur ; il ne contiendra ni le volume historique, ni les URL personnalisées, ni les ressources machine. Les seuls formats déjà versionnés à ce stade sont ceux du moteur et du volet desktop.

### PREF-02 — Centraliser les préférences générales

- [ ] Créer une surface **Paramètres** accessible depuis la navigation et `⋯` ; réutiliser `ModalShell` et les composants existants. Sur l’accueil, ne garder en haut à droite que **Thème**, puis **Langue**. Vérifier les valeurs Clair / Sombre / Système et les changements d’apparence système.
- [ ] Regrouper langue, apparence et son. Garder marche/arrêt et le raccourci de silence ; retirer le curseur mobile, sans laisser une ancienne valeur de volume influer sur le niveau mobile. Choisir le niveau fixe après écoute sur haut-parleur et écouteurs ; ne pas introduire de curseur desktop dans ce lot.
- [ ] Intégrer **Moteur d’analyse** au formulaire général, avec une sous-section **Réglages avancés**. Supprimer les accès directs existants ; préserver les valeurs, les bornes matérielles, la validation des URL et l’explication du calcul distant. Vérifier qu’Appliquer ne reconfigure pas un bot actif.
- [ ] Tester persistance, navigation au clavier, restitution du focus, fermeture et libellés dans les huit langues. Vérifier le respect de `prefers-reduced-motion` avant d’envisager un réglage supplémentaire.

**Avancement :** l’en-tête de l’accueil ne contient que le thème et la langue. **Paramètres** regroupe langue, thème, habillage, son et accès au formulaire du moteur d’analyse (avec son volet avancé). Les anciennes entrées moteur ouvrent désormais les paramètres généraux. Les licences restent un outil distinct dans **Plus**. Sur les appareils dont le pointeur principal est tactile (`pointer: coarse`), le niveau de lecture utilise désormais le gain par défaut existant (0,75), sans écraser la valeur historique et sans désactiver le bouton de silence. Ce niveau reste à valider à l’écoute sur haut-parleur et écouteurs ; la validation des parcours sur navigateur reste également à faire.

### PREF-03 — Simplifier le plateau et ses surfaces d’information

- [ ] Partager les commandes par mode entre desktop, barre portrait et rail paysage. Mettre son, retournement et actions peu fréquentes dans `⋯` ; garder **Aides** au Labo. Ouvrir une seule surface à la fois et ne pas suspendre implicitement le chrono.
- [ ] Masquer le bandeau détaillé partout par défaut ; ajouter son activation dans les options d’affichage d’Analyse sur desktop uniquement. Tester le changement de mode et de format ; ne pas confondre le bandeau avec la jauge ou la flèche. Ne pas l’ouvrir au Labo ni en IA contre IA sans décision complémentaire.
- [ ] Introduire la frise horizontale portrait (coup consulté, suivi de la tête, retour au direct). Ne pas recentrer l’historique à chaque nouveau coup si le joueur l’explore. Repli sur **Coups** si la hauteur manque ; en paysage garder le rail et le panneau temporaire. Tester gestes, clavier et interaction avec le plateau.
- [ ] Retirer le formulaire de prochaine partie en solo. **Nouvelle partie** ouvre une préparation distincte ; annuler revient au match avec l’horloge cohérente. Jusqu’à `PREF-04`, avertir avant remplacement. **Abandonner** confirme et clôture la partie.

**Premier incrément `PREF-03` :** frise horizontale lorsque la partie contient des coups et que le portrait offre au moins 740 px de hauteur. Le tiroir **Coups** reste disponible à toutes les tailles ; en paysage et en portrait court, il remplace la frise. Le seuil reste à vérifier sur appareils physiques.

**Actions solo et Labo :** « Nouvelle partie » renvoie vers la préparation après confirmation (sur mobile, depuis **Options**). Le redémarrage direct disparaît du plateau desktop pendant un match solo actif, et le Labo ne propose plus de modifier son adversaire depuis le tiroir **Aides**. Annuler la confirmation conserve le match ; confirmer interrompt encore la partie avant la préparation, en attendant la reprise `PREF-04`.

**Options mobiles :** supprimer les doublons de thème, langue, habillage et coordonnées du tiroir. Ils se retrouvent dans **Paramètres** ; garder le son et le retournement (dans les modes qui le proposent déjà) comme raccourcis.

**Bandeau moteur détaillé :** implémenté, désactivé par défaut. Son interrupteur apparaît uniquement dans **Paramètres** depuis l’Analyse sur desktop ; le choix est mémorisé localement. Le résumé compact et le graphe restent disponibles en Analyse sur mobile, sans bandeau détaillé. Le Labo conserve ses autres aides, sans interrupteur pour le bandeau.

### PREF-04 — Sauvegarder et reprendre le solo avec sa persona

- [x] Définir un instantané versionné : historique/position, trait, couleur humaine, persona et configuration effective, cadence et état des deux horloges. Valider la cohérence à la lecture et ignorer les instantanés invalides sans bloquer l’accueil.
- [x] Sauvegarder aux transitions stables, conserver le match si la nouvelle préparation est annulée, puis mettre de côté à la confirmation d’un nouveau lancement. Exposer **Reprendre** hors plateau ; au premier lot, borner à un match solo mis de côté et annoncer son remplacement le cas échéant.
- [ ] Restaurer sans décompter le temps hors écran ni réutiliser de recherche obsolète ; replanifier au plus un coup si le bot a le trait. Un abandon n’est jamais reprenable. Tester rechargement, mauvais instantané, recherche en vol, annulation et abandon.

**Premier incrément :** contrat v1 et stockage local d’un seul match humain contre IA. La lecture rejoue l’historique depuis la position standard et refuse les incohérences (trait, FEN, coups illégaux ou position terminée) et les horloges expirées. Le format conserve la persona et les paramètres effectifs du bot, sans données de recherche en cours ni limites matérielles. La restauration reconstruit également une partie jouable et un historique navigable avec la persona et la cadence sauvegardées. Le contrôleur peut restaurer ce record et relancer une seule recherche si le bot a le trait. La pendule sait capturer les deux temps sans modifier le match, puis repartir du trait sauvegardé sans facturer le temps hors jeu. Le point de reprise est le premier point d’annulation disponible : les temps des tours plus anciens ne sont pas inventés. Les commandes du plateau respectent cette limite.

**Capture côté contrôleur :** la capture prend la dernière position effectivement jouée même si le joueur consulte l’historique, lit la pendule à l’instant de l’action et ignore les matchs qui ne sont plus actifs ou dont le temps est dépassé. Elle ne modifie pas la navigation et ne relance pas le bot. Le retour confirmé à l’accueil ou le lancement d’une nouvelle partie enregistre un emplacement local, avec avertissement en cas de remplacement. **Accueil → Plus → Reprendre la partie solo** consomme cet emplacement. Si l’écriture échoue, le match reste à l’écran. La préparation solo utilise un brouillon indépendant. La pendule et le bot continuent pendant la préparation, comme annoncé avant son ouverture. Revenir à la partie ne change ni ses réglages ni l’emplacement sauvegardé.

### PREF-05 — Ajouter une préparation IA contre IA

- [ ] Étendre le modèle `home → setup → board` à IA contre IA. Ajouter les cartes Rouge et Noir, choix du moteur de jeu et des paramètres compatibles, options avancées repliées et action **Copier vers l’autre camp**.
- [ ] Vérifier les adaptateurs capables de produire des coups et l’isolation de leurs configurations ; ne pas proposer de fournisseur d’analyse incompatible. Fixer un défaut local compatible, identique pour les deux camps, avec budget modéré, cadence sans horloge et délai de présentation non nul. Proposer également les cadences Fischer.
- [ ] Figer et appliquer les deux configurations au lancement, sans recycler les réglages d’analyse. Tester une configuration asymétrique, les replis de capacité, le démarrage sans modification et le setup compact sans plateau ni moteur démarré prématurément.

**Socle de préparation :** le contrat valide deux configurations locales indépendantes (HCE ou NNUE), avec budgets bornés et un délai de présentation distinct de la cadence. Le défaut est symétrique, en HCE et sans pendule Fischer. La copie vers l’autre camp et la validation au lancement détachent les configurations du brouillon. Le contrôleur accepte le brouillon validé et applique le moteur, le budget et le délai du camp au trait sans reprendre les paramètres d’analyse. La partie sans pendule conserve son budget par coup. L’écran est accessible depuis **Accueil → Plus → IA contre IA** et le moteur ne démarre qu’au lancement. Les cartes par camp proposent la copie et des réglages avancés repliés. La pause annule la recherche en cours et gèle la cadence Fischer si elle est active ; consulter l’historique ne met pas la simulation en pause. La validation navigateur reste à faire.

### PREF-06 — Implémenter le délai et la pause de simulation

- [x] Exposer le délai minimal en préparation IA contre IA et humain contre IA (Labo compris). Implémenter un plancher à partir du début du tour du bot, sans bloquer le joueur humain ; écourter l’attente de présentation si elle seule menace la pendule et rejeter tout résultat arrivé après expiration.
- [x] En IA contre IA, distinguer **Pause / Reprendre** de la consultation d’historique. Geler les deux horloges en pause ; annuler ou invalider recherche et délai en cours. Reprendre à la dernière position jouée sans réinitialiser la cadence ni publier deux coups. Ni menu ni historique ne déclenchent une pause implicite.
- [x] Avec horloge contrôlée, couvrir résultat avant/après le délai, expiration, incrément, pause pendant recherche et attente, reprise depuis l’historique, redémarrage et changement de mode. Livrer `PREF-05` et `PREF-06` ensemble côté utilisateur si la préparation présente déjà les nouvelles options.

**Délai et pause livrés :** le délai minimal se règle en préparation IA contre IA (un délai commun aux deux camps, affinable par camp dans **Avancé**), en préparation humain contre IA (choix parmi le défaut de la persona, aucun, 0,5 s, 1 s, 1,5 s et 2 s) et au Labo par les réglages du bot personnalisé. Ce choix ne modifie que l’attente de présentation : la recherche garde les limites de la persona, et le délai est enregistré avec l’instantané solo pour la reprise. Le plancher part du début du tour du bot et ne retarde jamais le joueur humain ; l’attente reste plafonnée par le temps de réflexion accordé, qui réserve déjà une marge avant la pendule, et tout résultat arrivé après l’expiration est rejeté. L’attente de présentation est désormais un minuteur possédé par la porte des requêtes : pause, redémarrage, expiration, changement de mode et démontage le libèrent immédiatement, sans minuteur orphelin capable de jouer dans la partie suivante.

**Pause et historique :** la pause lit un drapeau synchrone, fige les deux horloges, annule la recherche et l’attente en cours, puis **Reprendre** relance une seule recherche depuis la dernière position jouée avec les temps gelés : la cadence n’est ni réinitialisée ni comptée deux fois. Consulter l’historique ne met jamais la simulation en pause et laisse le coup consulté à l’écran ; reprendre ramène à la tête de partie. Une simulation sans pendule reste jouable après qu’une partie chronométrée a expiré : l’horloge est remise à zéro à l’entrée dans la session, sans effacer le drapeau utilisé par la capture solo. Après la fin d’une simulation, la barre d’action mobile et les commandes de relecture rejouent les coups au lieu de relancer un match terminé, et la barre espace ne déclenche plus de relecture dans les menus, les champs ou une partie humaine en cours. La préparation affichait `gameMode.botVsBot`, clé absente des huit langues : elle utilise désormais `ui.sidebar.modeBotVsBot`.

**Couverture :** `time-control.test.ts` vérifie la remise à zéro de l’horloge ; `game-clock-integration.test.tsx` couvre l’expiration avant l’arrivée du résultat, le plafond du délai par le temps accordé, le délai choisi en préparation solo, la pause pendant la recherche et pendant l’attente, la reprise depuis l’historique, le redémarrage pendant l’attente, la pause d’une simulation sans pendule et une simulation sans pendule lancée après une expiration. `setup-screen.test.tsx` vérifie les deux nouveaux contrôles de préparation. Restent à faire la vérification navigateur et la tenue de la carte de préparation sur les petites hauteurs (`PREF-07`).

### PREF-07 — Valider la refonte avant de relancer le responsive

- [ ] Exécuter typecheck, lint, format, Vitest et build, puis E2E desktop et projets mobiles Chrome/WebKit. Compléter `e2e/mobile-layout.spec.ts` et les parcours d’accessibilité : les cinq modes, les écrans de préparation, desktop peu haut, portrait 320×568 et 390×844, paysage 844×390.
- [ ] Vérifier que plateau et horloges restent visibles, que seules les surfaces internes défilent, et que rotation, zones sûres, focus, textes longs, ouverture/fermeture des panneaux et retour navigateur ne cassent pas l’état de jeu. Vérifier les parcours solo, les bots asymétriques et les aides par mode.
- [ ] Consigner les résultats et écarts ; bloquer la livraison sur une régression critique de jeu ou d’espace. Les résultats Playwright ne valent pas validation sur appareil physique.

**Avancement :** typecheck, lint, format, contrôle des littéraux JSX, Vitest et build passent sur `PREF-05`/`PREF-06`, et la CI exécute sans échec les projets E2E bureau, moteur et mobiles (Chrome/WebKit), y compris les contrôles de non-défilement après l’ajout du délai en préparation. Les navigateurs Playwright ne sont pas installés dans l’environnement de travail local : toute nouvelle campagne passe par la CI ou un poste outillé. Restent les baselines visuelles et le retest sur appareil physique, en commençant par la carte de préparation en portrait 320×568 et paysage 844×390.

### PREF-08 — Passer le relais au chantier responsive

- [ ] Une fois la refonte stabilisée, reprendre la partie automatisée de `W-18` sur les nouveaux écrans. Mettre à jour les scénarios et plans de test existants, sans dupliquer la campagne.
- [ ] Produire puis relire les baselines Linux `W-13` sur l’interface stabilisée (clair/sombre, portrait/paysage), puis clôturer le volet visuel de `W-18` et mener le retest Galaxy S26 / `G0-Android`. Documenter `G0-Auto`, `G0-Android` et `G0-Safari` séparément ; réouvrir le volet physique Safari uniquement si le matériel est disponible.
- [ ] Mettre à jour les statuts et les preuves dans la feuille de route principale. Reprendre la séquence de portage `C-03+` selon les critères de `D20`, sans rouvrir les lots déjà livrés.
