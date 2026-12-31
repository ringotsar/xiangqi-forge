# Modes de jeu

Ce document décrit les cinq modes, ce que partagent les deux modes solo et ce qui les distingue, et
qui décide quel bot joue. Les consignes restent dans [`AGENTS.md` §5.8](../../AGENTS.md).

**Origine.** Extrait de `AGENTS.md` §5.8, comme [`engine-boundary.md`](./engine-boundary.md).

---

## 1. Les cinq modes

`GameMode` (`game-mode/types.ts`) a cinq valeurs : `analysis`, `humanVsBot`, `humanVsHumanLocal`,
`botVsBot` et `lab` (le laboratoire).

Ajouter un mode implique : une entrée `GAME_MODES`, les deux `switch` de tour, l'entrée de barre
latérale, `GameModeSelector`, `InterruptGameModal` et les chaînes `ui.sidebar.mode*`.

## 2. Une partie solo, c'est deux modes et une seule partie

`humanVsBot` et `lab` se déroulent de la même façon : une couleur chacun, le bot répond à chaque
coup, résultats énoncés en `human` / `bot`, `undo` par paires de coups, lobby avant la partie.

**Tout ce qui concerne le déroulement d'une telle partie teste `isSoloMode(mode)`, jamais
`mode === 'humanVsBot'`.** `startSoloGame` et `setupSoloLobby` restent dans celui des deux qui est à
l'écran ; appelés depuis un autre mode, ils ouvrent celui de la dernière partie de ce genre.

## 3. Ils diffèrent par l'adversaire

`opponentDifficultyInMode` (`game-mode/opponent-choice.ts`, pur) est le seul endroit qui dise quel bot
joue un mode : le bot personnalisé dans `lab`, la difficulté choisie parmi les bots partout ailleurs
(`botVsBot` inclus). Le contrôleur garde la difficulté choisie tant que le laboratoire est à l'écran.

`SoloGamePanel` est le panneau des deux : `opponentChoice="difficulties"` propose les bots,
`"settings"` montre le bot personnalisé avec ses réglages de recherche et le bouton qui ouvre
`CustomDifficultyModal`.

## 4. Le bot personnalisé ne joue qu'au laboratoire

Les difficultés parmi lesquelles un joueur choisit sont les quatre de `BOT_PRESET_DIFFICULTIES`
(type `BotPresetDifficulty`) ; `custom` est une difficulté (`BotDifficulty`) mais ne peut pas être
choisie, si bien que les types refusent `setBotDifficulty('custom')`.

`humanVsBot` n'affiche aucun réglage de recherche de l'adversaire : on n'en ajoute pas là, on l'ajoute
au laboratoire. Ni la pause ni la mise de côté (« Quitter ») n'existent au laboratoire :
les commandes `pause` et `leave` ne sont ajoutées qu'en `humanVsBot`, où la difficulté est
toujours un bot prédéfini — une partie en difficulté sur-mesure ne se met donc ni en pause
ni en sauvegarde, par construction. Son seul choix lié à l'adversaire est le délai minimal de réponse
(`ResponsePaceSelect`, `setSoloResponsePaceMs`), qui ne règle que la cadence d'un coup déjà trouvé par
le bot et est stocké avec l'instantané de la partie ; la préparation simulée partage un tel délai entre les
deux camps.

## 5. Une partie en cours garde l'adversaire avec lequel elle a commencé

Le build du moteur, le nombre de threads et la taille de la table de hachage d'un bot solo sont lus
**une fois**, au démarrage de la partie ou à la reprise d'une partie sauvegardée (`soloResourcesRef`,
`opponentResourcesFrom`), puis réutilisés pour chaque recherche de cette partie.

Appliquer de nouveaux réglages de moteur — ou basculer vers un fournisseur distant — change donc la
partie **suivante**, jamais le bot déjà en train de jouer : reconfigurer des threads ou une table de
hachage sous une recherche vivante l'invaliderait. Une partie restaurée garde le build enregistré
dans son instantané mais regèle les ressources d'après les réglages en vigueur au moment de la
reprise. Une simulation se fige de la même façon, par camp (`simulationRef`).

## 6. Le laboratoire a un côté analyse

`LabAnalysisPanel` nomme le moteur d'analyse, ouvre ses réglages (le même `EngineSettingsModal` que
partout) et tient les quatre interrupteurs d'aides. Il reste à l'écran avant, pendant et après la
partie.

## 7. La fenêtre de réglages du moteur ne demande que le moteur

`EngineSettingsModal` épingle le choix du moteur (`engine-choice`, `engine-mode-<mode>`). Tout autre
réglage (`engine-setting-multipv|depth|search-time|threads|hash`) et l'estimation de force
(`engine-elo-*`) sont dans le `<details data-testid="engine-advanced-settings">` en dessous, replié à
chaque ouverture de la fenêtre ; **ils restent dans le DOM repliés**, donc on vérifie leur visibilité,
pas leur présence. Un nouveau réglage de recherche va dans ce repli.

La licence et la distribution des sources du moteur ont leur propre fenêtre (`LicenseModal`), ouverte
depuis la barre latérale (`btn-open-license`).

Couvert par `lab-mode.test.tsx`, `analysis-aids.test.tsx`, `engine-settings-modal.test.ts`,
`game-mode.test.ts` et `e2e/laboratory.spec.ts`.
