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

## 2. Le seul lien qui remonte le courant

Un lien seulement va du déclaré vers le déclarant : l'action « réinitialiser l'état auxiliaire » du
contrôleur de modes doit atteindre le moteur (`engineAnalysis.clearEvalCache`) et la revue
(`gameReviewSession.resetGameReview`), déclarés **après** lui. Ce lien passe par un support unique,
`auxiliaryResetRef`, rempli par un `useEffect` dont la liste de dépendances nomme les deux rappels :

```ts
const auxiliaryResetRef = useRef<{ clearEvaluations: () => void; resetReview: () => void } | null>(
  null,
);
// …
useEffect(() => {
  auxiliaryResetRef.current = {
    clearEvaluations: engineAnalysis.clearEvalCache,
    resetReview: gameReviewSession.resetGameReview,
  };
}, [engineAnalysis.clearEvalCache, gameReviewSession.resetGameReview]);
```

Trois propriétés rendent ce support acceptable, et chacune est vérifiable :

- **rien n'est écrit pendant le rendu** — un rendu abandonné ne laisse donc aucun rappel périmé ;
- **la liste de dépendances est explicite** — le compilateur et `react-hooks/exhaustive-deps`
  refusent un support qui pointerait sur un rappel périmé après une reconstruction ;
- **il n'est invoqué que sur action de l'utilisateur** (changer de mode, lancer une partie), jamais
  pendant un rendu ni dans un effet de montage.

**Pourquoi pas `useEffectEvent` ?** React 19.3.1 l'exporte bien — vérifié dans les deux builds
(`node_modules/react/cjs/react.production.js` et `react.development.js`) et dans les types — mais un
*effect event* ne s'appelle que depuis les effets du composant qui l'a créé : il ne se transmet ni à
un composant ni à un hook. Or ce lien doit précisément traverser `useGameModeController`. Le support
reste donc une référence, avec les trois garanties ci-dessus.

En ajoutant une session ou un rappel croisé, on suit le même schéma : déclarer dans l'ordre de
dépendance, et ne remonter le courant que par ce support unique.

Couvert par `src/tests/app-wiring.test.tsx`, qui monte la vraie `App` et charge une autre partie par
la fenêtre d'import.

## 3. Les miroirs de référence

Une référence n'est écrite que dans trois situations, toutes hors du rendu :

| Situation | Où la remplir | Exemple |
|---|---|---|
| Un rappel ou un minuteur doit lire la dernière valeur | `useLayoutEffect` | `modeRef`, `matchStatusRef`, `onTimeoutRef` |
| Un gestionnaire choisit la valeur *puis* agit dans le même tick | le setter qui change aussi l'état | `useMirroredState` (cadence solo, offre de nulle), `setTimeControl` |
| Un « rendu précédent » doit survivre au rendu courant | pendant le rendu, exception assumée | `heldEvaluationRef` dans `useEngineAnalysis` |

`src/tests/module-boundaries.test.ts` parcourt le corps de chaque composant et de chaque hook et
nomme la seule exception autorisée : écrire une référence pendant le rendu fait échouer la suite.

Le contrat `GameModeController` (`game-mode-controller-types.ts`) reste écrit à la main — il dit ce
que les appelants ont le droit d'utiliser, indépendamment de la forme du hook — et
`src/tests/game-mode-controller-contract.test.ts` vérifie par `expectTypeOf` que l'interface et
`ReturnType<typeof useGameModeController>` sont identiques, jusqu'aux clés.
