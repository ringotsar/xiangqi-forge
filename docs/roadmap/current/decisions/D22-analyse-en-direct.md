# Décision `D22` — Garder l'analyse en direct pour peupler les évaluations de la revue

**Date** : 2026-11-23 · **Statut** : ✅ Accepté · **Portée** : comportement actuel conservé ;
l'extinction de l'analyse hors mode `analysis` est **repoussée**, pas annulée.

## 1. Décision

Le moteur d'analyse continue d'évaluer la position affichée pendant une partie, **dans tous les
modes de jeu**, y compris ceux où aucune aide n'est affichée (`humanVsBot`, `humanVsHumanLocal`).
La raison n'est pas l'affichage : c'est le dictionnaire d'évaluations que la revue de partie lit
ensuite (`getReliableEvaluations()`, transmis à `generateGameReview`).

L'extinction de l'analyse dans ces modes, avec une revue calculée à la demande après la partie,
reste une **option ouverte**, subordonnée à une mesure de qualité (§3).

## 2. Ce qui a été écarté, et pourquoi

| Option | Pourquoi elle n'est pas retenue aujourd'hui |
|---|---|
| **Éteindre l'analyse hors mode `analysis`** | La revue retomberait entièrement sur `evaluateXiangqiStatic`, qui ne voit que le matériel déjà capturé (voir `docs/analyses/revue-evaluations-en-direct.md`). Les coups sont alors presque tous classés « meilleur coup » et les précisions frôlent 100 % : une mesure fausse présentée comme un résultat. |
| **Revue à la demande : une passe unique avec un gros moteur** | Non écartée sur le fond : c'est l'alternative à instruire : elle devient la cible si le petit moteur en direct ne donne pas une revue fiable, ou si le gros moteur en une passe fait mieux à coût acceptable. Écartée **maintenant**, faute de donnée pour trancher. |
| **Repli sur les évaluations du bot** | Ne couvre que les positions où le bot a réfléchi, avec ses réglages et non ceux de l'analyse. Insuffisant comme source principale. |

## 3. Condition de révision

La décision est réexaminée quand **la qualité des évaluations d'un petit moteur en direct aura été
comparée à celle d'une analyse unique après la partie avec un gros moteur**. La question est de savoir
si un petit moteur en direct produit une analyse suffisante pour une revue de fin de partie fiable ;
si la réponse est non, ou si le coût mémoire de l'analyse permanente l'emporte, la passe unique
après la partie devient la cible.

La forme de cette mesure n'est pas arrêtée par cette décision, et l'échéance non plus : elle sera
prise plus tard, quand le reste du plan sera livré.

## 4. Ce que cette décision ne tranche pas

* Le nombre d'instances vivantes en fin de partie, ni leur libération : voir `D23` (proposé).
* Le sort de l'analyse en `humanVsHumanLocal` au-delà de la revue : aucune aide n'y est affichée,
  mais le dictionnaire est aussi rempli par le même chemin.
* Le coût mémoire de ce choix. Il est réel (128 Mio réservés par instance, plus la table de
  hachage, plus un worker par binaire après une bascule) et documenté dans
  [`memoire-moteurs-wasm.md`](../../../analyses/memoire-moteurs-wasm.md) ; il n'est pas arbitré ici.

## 5. Références

* Code : `src/App.tsx` (montage de `useEngineAnalysis`, `enabled` lié à l'écran seul),
  `src/modules/engine/useEngineAnalysis.ts` (`reliableByFenRef`, `getReliableEvaluations`),
  `packages/core/src/game-review/accuracy.ts` (`generateGameReview`, repli `evaluateXiangqiStatic`).
* Comportement historique : masquage des aides décidé en `6c412591` (« positions are still
  evaluated in the background in those modes, because the end-of-game review and the bot's draw
  decisions read those evaluations »).
