# Aides visuelles d'analyse sur l'échiquier

> Chantier ajourné, non encore planifié pour une version précise. Il prolonge les aides
> d'analyse existantes (flèche du meilleur coup, barre et graphique d'évaluation, bandeau moteur)
> décrites dans [`docs/reference/engine-boundary.md`](../../reference/engine-boundary.md).

## Objectif

Enrichir le mode analyse (et, sur activation explicite, le laboratoire) avec six aides visuelles
affichées directement sur l'échiquier, afin de rendre lisibles en un coup d'œil les variantes du
moteur, les menaces adverses et la théorie d'ouverture.

## Aides visuelles prévues

1. **Flèche de meilleur coup (variante principale)** — flèche principale indiquant le coup jugé
   optimal par le moteur d'analyse (déjà présente sous forme simple, à harmoniser avec les aides
   ci-dessous).
2. **Flèches de variantes secondaires (Multi-PV)** — flèches supplémentaires, plus fines, plus
   transparentes ou de couleur distincte (par exemple orange/ambre), montrant les 2ᵉ et 3ᵉ
   meilleurs coups proposés par le moteur, avec numérotation de rang (`2`, `3`).
3. **Flèche de menace** — flèche indiquant le meilleur coup de l'adversaire s'il avait le trait
   immédiatement, visuellement distincte des coups du camp au trait (par exemple en trait tireté
   rouge).
4. **Flèches de réponse attendue** — double flèche associant le coup envisagé et la réplique
   optimale attendue de l'adversaire dans une couleur dédiée, avec indication de l'ordre
   (`1` → `2`).
5. **Flèches de suite d'ouverture** — flèches dont l'épaisseur et l'opacité varient selon la
   fréquence statistique des coups joués dans une base de parties de référence, avec pourcentage
   optionnel.
6. **Pièces menacées** — signalement des pièces attaquées par l'adversaire, visuellement distinct
   de l'aura d'échec sur le général et des cibles de capture légale de la pièce sélectionnée.

## Points de conception à trancher avant implémentation

- **Lisibilité sur tous les thèmes de plateau** : les thèmes sombres ou saturés (notamment
  *Laque Impériale & Or* et *Ardoise Studio* dans `src/modules/board-ui/themes.ts`) exigent soit
  un contour contrastant sous les flèches, soit une adaptation par thème.
- **Surcharge visuelle et priorité des calques** : définir quelles aides peuvent être affichées
  simultanément et dans quel ordre elles s'empilent avec les calques de jeu (dernier coup, échec,
  sélection, coups légaux).
- **Dépendances techniques** :
  - *Variantes secondaires* et *réponse attendue* : exploitation directe des lignes Multi-PV et du
    second demi-coup de la variante principale déjà renvoyés par le moteur.
  - *Flèche de menace* : demande une recherche dédiée sur la position avec trait inversé (sans
    polluer l'évaluation ni le cache de la position courante).
  - *Suite d'ouverture* : dépend d'une base ou d'un livre d'ouvertures disposant d'une fiche de
    provenance conforme à [`docs/reference/provenance.md`](../../reference/provenance.md).
  - *Pièces menacées* : calcul pur dans `packages/core/src/xiangqi-core` des cases attaquées par
    le camp adverse.
