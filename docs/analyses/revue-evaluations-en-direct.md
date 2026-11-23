# Ce que vaut la revue quand le moteur d'analyse est éteint

**Date** : 2026-11-23 · **Portée** : lecture du code livré au commit `914de72` ; aucun essai exécuté
· **État** : constat

Cette note répond à une question précise : *si l'analyse en direct est coupée dans les modes où
aucune aide n'est affichée, que devient la revue de partie ?* Elle ne recommande pas l'extinction :
`ADR-022` la repousse explicitement. Elle établit ce qui se passerait.

## 1. Comment la revue obtient ses évaluations

`startGameReview` (`src/modules/game-review/useGameReviewSession.ts`) appelle une fonction **pure et
synchrone** :

```ts
generateGameReview(parsedPgn.mainLine, getEvaluations(), parsedPgn.initialFen, language)
```

Aucun moteur n'est interrogé pendant la revue. `getEvaluations()` renvoie un dictionnaire
`demi-coup → évaluation` construit pendant la partie par `useEngineAnalysis.getReliableEvaluations()`,
lui-même alimenté par les rapports du moteur d'analyse (`engineService.onEvaluation`).

## 2. Les deux sources, coup par coup

Pour chaque demi-coup, `generateGameReview` (`packages/core/src/game-review/accuracy.ts`) cherche une
entrée dans ce dictionnaire :

```ts
const cachedBefore = evalCache[ply - 1];
if (cachedBefore && cachedBefore.score) {
  scoreBeforeCp = Math.round(cachedBefore.score.scoreRed * 100);   // source A : le moteur
} else {
  scoreBeforeCp = evaluateXiangqiStatic(tempGame);                 // source B : le repli
}
```

| | Source A — le moteur d'analyse | Source B — `evaluateXiangqiStatic` |
|---|---|---|
| Nature | recherche (menaces, pièces piégées, attaque) | matériel + quatre bonus de position |
| Coût | `searchTimeSeconds: 4`, `depth: 18` par défaut | quelques microsecondes, sans worker |
| Quand elle existe | si l'analyse a tourné sur la position | toujours |

Source B, textuellement (`packages/core/src/engine/fallback-evaluator.ts`) : valeurs de pièces
(`r: 900`, `c: 450`, `h: 400`, `e: 200`, `a: 200`, `p: 100`), puis pion passé la rivière `+100`,
pion central `+20`, cavalier central `+30`, char actif `+20`.

## 3. Trois conséquences mesurables, déduites des seuils

Les classifications de `classifyMove` : gaffe au-delà de `200` cp, erreur au-delà de `90`,
imprécision à partir de `30`, meilleur coup jusqu'à `10`. La précision vaut
`100 × exp(-0,0032 × perte)`. La perte est bornée par `Math.max(0, lossCp)` et les scores viennent de
soldes de matériel.

1. **Un cavalier laissé en prise n'est pas vu.** La pièce est encore sur l'échiquier : même score
   avant et après, perte nulle, coup classé « meilleur », précision 100 %.
2. **Le camp qui perd la pièce est félicité.** À la capture, pour le camp qui la subit, la perte
   calculée est négative, donc ramenée à zéro : « meilleur coup », précision 100 %.
3. **Un sacrifice réel passe pour une gaffe.** Un cavalier donné pour un mat forcé fait chuter le
   matériel de 400 cp, soit `> 200` : « gaffe », précision `100 × exp(-1,28) ≈ 28 %`.

Le résultat d'ensemble, en source B pure : presque tous les coups « meilleur », précisions proches de
100 %, liste des moments critiques vide. La revue n'est pas seulement moins précise — elle est
**systématiquement flatteuse**, ce qui la rend trompeuse plutôt qu'approximative.

## 4. La comparaison que `ADR-022` demande

`ADR-022` ne compare pas la revue « avec moteur » à une revue « sans moteur » : cette note ne décrit le
repli sur matériel que pour établir ce qui se perd **si l'analyse est coupée sans rien mettre à la
place**, ce qui n'est pas l'option étudiée.

La comparaison à instruire oppose deux façons d'obtenir les mêmes évaluations :

| | Analyse en direct, petit moteur | Analyse unique après la partie, gros moteur |
|---|---|---|
| Quand | pendant la partie, position par position | une passe à la demande, sur toute la ligne principale |
| Moteur | `fairy-stockfish-hce`, réglages de jeu | `fairy-stockfish-nnue`, ou des réglages plus profonds |
| Coût pendant la partie | un worker vivant en permanence | aucun worker pendant la partie |
| Coût après la partie | nul : le dictionnaire est prêt | la durée de la passe, à afficher |

La question posée est donc : **le petit moteur en direct produit-il des évaluations assez justes pour
que la revue de fin de partie soit fiable ?** Y répondre demande une note d'arbitrage plus forte que
les deux candidates, sans quoi l'une des deux conclusions possibles serait indiscernable de l'autre.

## 5. Ce que cette note ne dit pas

* Aucune partie n'a été analysée pour l'écrire : les conséquences du §3 sont déduites des formules et
  des seuils lus dans le code, pas observées sur une sortie réelle.
* Le temps de calcul d'une revue à la demande n'est pas mesuré. Le dépôt documente seulement
  `ANALYSIS_DISPLAY_MIN_DEPTH = 10` à « 0,3 s en moyenne et 1,4 s au pire » sur 2 fils
  (`packages/core/src/engine/analysis-display.ts`).
