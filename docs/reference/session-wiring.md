# Câblage des sessions dans `App.tsx`

Ce document décrit l'ordre de déclaration des sessions de la coque et la paire mutuellement
dépendante qui l'oblige à passer par des références. La consigne reste dans
[`AGENTS.md` §5.10](../../AGENTS.md).

**Origine.** Extrait de `AGENTS.md` §5.10, comme [`engine-boundary.md`](./engine-boundary.md).

---

## 1. L'ordre est une dépendance, pas une convention

`App.tsx` déclare ses sessions dans l'ordre de dépendance :

`gameSession` → `gameModeController` → `engineAnalysis` → `gameReviewSession` → `usePgnExport`.

(`gameModeController` précède `engineAnalysis` : l'écran actif `appScreen`, qui n'autorise le
moteur que sur l'écran plateau, se calcule à partir du contrôleur. La liste d'`AGENTS.md` §5.10
donne la même règle en abrégé.)

**Aucun hook ne peut capturer une `const` déclarée plus bas dans le fichier.** Une fermeture sur une
déclaration ultérieure compile, mais tout réordonnancement la transforme en `ReferenceError` à
l'exécution.

Depuis le lot 10 du cliquet `max-lines`, les écrans et les fenêtres sont extraits dans
`src/modules/app-shell/` et reçoivent les sessions en props ; seule `App.tsx` les déclare et les
câble.

## 2. La seule paire mutuellement dépendante

`gameModeController` ↔ `gameReviewSession` passent par `reviewResetRef` / `modeResetRef` : les
références sont créées avant l'une et l'autre session, remplies dans un `useEffect` qui s'exécute
après que les deux existent, et invoquées uniquement sur action de l'utilisateur (charger un PGN,
lancer une revue) — jamais pendant le rendu.

En ajoutant une session ou un rappel croisé, on suit le même schéma : déclarer dans l'ordre de
dépendance, câbler le retour par une référence remplie dans un effet, et ne jamais référencer un hook
avant sa déclaration.

Couvert par `src/tests/app-wiring.test.tsx`, qui monte la vraie `App` et charge une autre partie par
la fenêtre d'import.
