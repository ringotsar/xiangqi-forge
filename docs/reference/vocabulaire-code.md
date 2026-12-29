# Vocabulaire du code

Ces noms s'appliquent au code, aux identifiants de test, clés de traduction, noms de fichiers,
commentaires et intitulés de tests. Les textes visibles peuvent dire « ordinateur », « computer »
ou « AI ». Le rappel des règles est dans [AGENTS.md §5.9](../../AGENTS.md).

| Chose | Nom | Exemples |
|---|---|---|
| Joueur machine | `bot` | `BotDifficulty`, `botColor`, `isBotThinking`, `resolveBotMove`, gagnant `'bot'` |
| Joueur humain | `human` | `humanColor`, gagnant `'human'` |
| Humain contre un des quatre bots intégrés | `humanVsBot` | `isHumanVsBotMode`, `ui.sidebar.modeHumanVsBot*`, `HumanVsBotMobileActionBar`, `isHumanVsBotPaused`, identifiants `btn-humanVsBot-*` |
| Humain contre un bot personnalisé avec aides à la demande | `lab` | `isLabMode`, identifiants `lab-*` |
| Deux humains sur le même écran | `humanVsHumanLocal` | `HumanVsHumanLocalPanel`, identifiants `human-vs-human-local-*` |
| Deux bots jouent seuls | `botVsBot` | `startBotVsBotGame` |
| Déroulement commun à `humanVsBot` et `lab` | `solo` | `isSoloMode`, `SoloGamePanel`, `startSoloGame`, identifiants `solo-*`, `solo-game/` |
| Bot choisi : `easy`, `medium`, `hard`, `expert` ou `custom` | `difficulty` | `BotDifficulty`, `botDifficulty`, `BOT_DIFFICULTY_PRESETS`, `opponentDifficultyInMode`, identifiants `solo-difficulty-<difficulty>`, `CustomDifficultyModal` |
| Échelle de 0 à 20 indiquant à quelle fréquence le bot s'écarte du meilleur coup du moteur | `skill level` | `skillLevel`, `pickMoveForLevel`, `FULL_STRENGTH_LEVEL` |
| Résultat d'une partie | `GameResult` | `gameResult` |
| Boîte indiquant nom, état, profondeur et lignes du moteur d'analyse | `engine banner` | `EngineBanner`, aide `engineBanner`, traductions `engineBanner.*` |
| Ligne d'un joueur au-dessus ou au-dessous du plateau | `player row` | traductions `playerRow.*` |
| Ligne indiquant événement, lieu, ronde et date | `game context` | `GameContextBar`, traductions `gameContext.*` |

Ne pas utiliser `ai`, `AI`, `computer`, `pve`, `pvp`, `PlayVsAi` ou `HumanVsComputer` pour ces
notions. `humanVsBot` ne désigne jamais les deux modes solo ; `solo` ne désigne jamais un seul de
ces modes. Ne pas raccourcir `humanVsHumanLocal` : `Local` laisse place à une partie en réseau.

Ne pas appeler `level` une difficulté : `level` est réservé au niveau de compétence, entrée 0–20
de la règle de choix propre à l'application, ou à un réglage d'une difficulté. Le champ et la clé
`skillLevel` restent compatibles ; les libellés visibles ne doivent pas le présenter comme une
option UCI. Il n'y a ni option moteur ni formule issue du moteur pour ce choix.

`opponentEngine` désigne l'instance qui calcule les coups du bot, par opposition à
`engineService` pour l'analyse. `supercomputer` reste une catégorie de l'estimation Elo.
