# Cours d'une partie

Ce document décrit **qui coordonne quoi** pendant une partie : les hooks du contrôleur, l'ordre
dans lequel ils sont montés, ce qui annule une requête, et la règle de l'abandon. Les consignes
associées restent dans [`AGENTS.md` §5.7](../../AGENTS.md).

**Origine.** Ce texte occupait la section §5.7 de `AGENTS.md` ; il en est extrait pour la même
raison que [`engine-boundary.md`](./engine-boundary.md). Aucune règle n'a été perdue.

---

## 1. Les hooks et leur ordre

`useGameModeController` coordonne le mode, l'horloge, la session et la sélection. Ses hooks :

| Hook | Ce qu'il possède |
|---|---|
| `useModeSwitch.ts` | confirmation en attente et transitions protégées |
| `useGameOverController.ts` | garde du résultat immédiat, en-têtes PGN de résultat, minuterie de la fenêtre différée |
| `useBotMoveScheduler.ts` | requête à l'adversaire, cadence, annulation |
| `useMatchSetup.ts` | réinitialisation commune de session, mise en place du relevé localisé, reprise, transition vers l'analyse |
| `useMatchLobbies.ts` | salons et démarrages `humanVsHumanLocal` et `botVsBot` et salon solo (`setupSoloLobby`), composés sur la réinitialisation commune ; le démarrage solo (`startSoloGame`, modes `humanVsBot` et `lab`) reste dans `useMatchSetup.ts` (issue #347, lot 7) |
| `useMatchActions.ts` | annulation d'un coup (`undo`), redémarrage, abandon, contrôles de nulle |
| `useHumanVsBotPauseState.ts` | indicateur de pause d'une partie `humanVsBot` en cours (PMB-06) |
| `useHumanVsBotPauseControls.ts` | pause/reprise de la partie en cours (gel de l'horloge, annulation du bot) |
| `useMatchPauseControls.ts` | compose, dans cet ordre, `useSimulationControls`, `useHumanVsBotPauseControls` puis `useResignationControls` (issue #347, lot 3) |
| `game-mode-controller-result.ts` | assemblage de l'objet retourné par le contrôleur, accesseurs lisant les miroirs compris ; aucun état propre (issue #347, lot 3) |
| `useModeResetState.ts` | réinitialisation du mode et démontage du contrôleur (`resetModeState`) |
| `useSoloSelectionState.ts` | sélections de préparation solo (camp humain, couleur effective, persona et cadence choisis) |
| `useTimeControlState.ts` | sélection de cadence et drapeaux d'horloge du contrôleur |

Le redémarrage passe par ces mêmes démarrages de session ; `undo` restaure l'horloge avant de
modifier le PGN.

**L'ordre de montage est une contrainte, pas une préférence** : `useBotRequestGate` avant le hook de
résultat, pour que la fin de partie puisse annuler le bot ; `useBotMoveScheduler` après le hook de
résultat, pour que le bot puisse signaler une fin ; `useMatchSetup` après le planificateur, pour
qu'une nouvelle partie de bot puisse demander un coup ; `useModeSwitch` après la mise en place,
pour qu'il puisse appeler ses démarrages. Aucune dépendance circulaire de rappel.

## 2. Ce qui survit au sein d'un même tick

Les références synchrones du mode, du match, de la couleur, du ply, du changement en attente, du
résultat et de la pause de simulation sont préservées à travers les actions d'un même tick. Les
requêtes anciennes sont annulées sur expiration, `undo`, redémarrage, réinitialisation, changement de
mode ou démontage.

## 3. L'attente d'un coup trouvé tôt

Un coup trouvé tôt par le bot est retenu par une minuterie possédée par `useBotRequestGate`
(`waitForHold` / `releaseHold`), jamais par un `setTimeout` laissé dans le planificateur : une pause,
un redémarrage, une expiration, un changement de mode ou un démontage le règle immédiatement au lieu
de jouer un coup dans la partie suivante. L'attente court depuis le début du tour du bot, est
plafonnée par le temps de réflexion accordé au coup (qui laisse déjà une marge avant l'expiration),
et ne retarde jamais l'humain. L'état gelé de la pendule vit dans `MatchClock`
(`isFrozen()`, soldes gelés dans la capture) : aucun état React ne le duplique. La pause `humanVsBot`
(`useHumanVsBotPauseControls`) règle l'attente de la même façon : horloge
gelée, requête du bot annulée, reprise explicite par le dialogue de pause.

## 4. Les sessions sans pendule

Une session sans pendule n'appelle jamais `MatchClock.start` : y entrer appelle `MatchClock.reset`,
ce qui efface le drapeau de la partie précédente. `stop` le conserve, si bien qu'une capture refuse
toujours une partie terminée.

Le contrôleur garde `executeMove`, la gestion du clic et du dépôt sur le plateau, l'intégration de
l'horloge, `resetModeState` et son API publique.

## 5. Ce qu'un coup signifie pour la partie

C'est décidé par des fonctions pures de `game-mode/`, qui reçoivent la position et les faits de la
partie et renvoient une valeur :

- `game-flow.ts` — `recordMove` (ajoute un coup à la ligne), `outcomeAfterMove` (mat, pat, nulle
  obligatoire après 80 coups sans capture : **le seul endroit** qui dit si un coup a terminé la
  partie, pour un coup humain comme pour celui du bot), les résultats d'une action du joueur
  (`resignationResult`, `agreedDrawResult`, `claimedDrawResult`, `timeoutResult`) et
  `drawStanceFromScore` (la seule règle par laquelle le bot accepte une nulle, proposée ou
  revendicable ; `botDrawStance` l'enveloppe pour un rapport d'analyse, mais le bot lui-même est jugé
  par son propre moteur — voir [`engine-boundary.md`](./engine-boundary.md) §1) ;
- `game-records.ts` — le relevé vide (en-têtes PGN et métadonnées) de chaque genre de partie ; les
  chaînes destinées à l'utilisateur (titres d'événement, noms de joueurs, étiquettes de camp) sont
  passées en `RecordLabels` déjà localisés par `useMatchSetup`, qui les construit avec `t()` — les
  constructeurs restent purs et ne portent aucun texte d'interface ; `BOT_ENGINE_NAME` est un vrai
  nom de moteur, pas du texte d'interface ;
- `bot-move.ts` — `resolveBotMove` : la réponse du moteur quand elle est légale, sinon un
  remplacement, pour qu'une partie ne s'arrête jamais sur une réponse vide ou illégale.

Une fin, un résultat ou un en-tête s'ajoutent là, jamais en ligne dans le hook, et un `GameResult`
ne se construit jamais à la main.

## 6. Le code de terminaison

Un résultat porte un `terminationCode` machine stable, l'une des valeurs de `TerminationCode` :
`checkmate`, `stalemate`, `timeout`, `resignation`, `draw_agreed`, `draw_claim_60`, `draw_auto_80`,
`repetition`. S'y ajoutent des `terminationParams` optionnels (`player`, le nom affiché du bot, pour
une nulle revendiquée ou acceptée) — jamais une phrase déjà rendue.

Le code est écrit dans l'en-tête PGN `Termination` et sert de clé dans `ui.gameOver.reasons.*` quand
la fenêtre de fin de partie le rend ; les sélecteurs `data-reason` gardent le `reason` du domaine.
Couvert par `game-flow.test.tsx`.

## 7. L'abandon est demandé avant d'être appliqué

La règle vit dans le contrôleur, une seule fois : `canResign` (partie en cours, tour du joueur, un
coup joué en partie solo), `pendingResign`, `requestResign` (n'ouvre rien quand l'abandon est
impossible), `confirmResign` (appelle `handleResign`) et `cancelResign`. Le panneau desktop, la barre
mobile et le panneau local reçoivent tous `requestResign`, et la coque rend une seule
`ResignConfirmModal` pour eux.

**La question est un état d'interface, jamais une pause** : l'horloge continue de tourner dessous,
annuler laisse la partie et son horloge intactes, et la question se referme d'elle-même si la partie
se termine entre-temps (expiration, capture, changement de mode). Couvert par
`game-clock-integration.test.tsx` (« resignation confirmation ») et `resign-confirm-modal.test.tsx`.
