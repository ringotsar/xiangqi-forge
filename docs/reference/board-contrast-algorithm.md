# Algorithme de calcul du contraste des calques de l'échiquier

Ce document décrit le calcul de contraste affiché en direct dans le démonstrateur d'échiquier
de la charte graphique ([`apps/design-system/`](../../apps/design-system/), section `#echiquier`), implémenté dans [`packages/design/src/contrast.ts`](../../packages/design/src/contrast.ts).
Il précise les entrées mesurées, les formules utilisées, le traitement du contour de lisibilité,
le cas des variantes secondaires (Multi-PV) et les limites connues du modèle.

---

## 1. Entrées du calcul

Pour chaque calque ou aide d'analyse, le calcul utilise quatre données :

| Entrée | Provenance | Rôle |
| :--- | :--- | :--- |
| Couleur de fond du plateau (`bg`) | Champ `boardBg` du thème actif dans [`src/modules/board-ui/themes.ts`](../../src/modules/board-ui/themes.ts) | Surface de référence contre laquelle le contraste est mesuré |
| Couleur du calque (`hex`) | Sélecteur de couleur du tableau (initialisé depuis [`BoardHighlights.tsx`](../../src/modules/board-ui/BoardHighlights.tsx) ou les valeurs proposées en feuille de route) | Teinte de base du trait ou de la flèche |
| Opacité du calque (`alpha`) | Curseur d'opacité du tableau (`0,10` à `1,00`) | Transparence appliquée au calque sur le fond |
| Contour de lisibilité (`useCasing`) | Case à cocher *« Contour de lisibilité sous les flèches »* | Active la prise en compte du liseré sous les cinq aides à flèches |

---

## 2. Étapes de calcul

### 2.1 Composition alpha sur le fond du plateau

Un calque semi-transparent ne se lit jamais à sa couleur pure : le navigateur le mélange avec le
fond du plateau. Pour chaque canal rouge, vert, bleu ($C \in \{R, G, B\}$ sur $0\text{–}255$), la
couleur réellement rendue est calculée par mélange linéaire standard (*source-over*) :

$$C_{\text{rendu}} = \operatorname{arrondi}\bigl(C_{\text{calque}} \times \alpha + C_{\text{fond}} \times (1 - \alpha)\bigr)$$

### 2.2 Luminance relative sRGB (WCAG 2.1)

Pour convertir une couleur hexadécimale en luminance relative $L \in [0, 1]$, chaque canal est
normalisé sur $[0, 1]$ ($c = C / 255$), linéarisé puis pondéré :

$$c_{\text{lin}} = \begin{cases} c / 12{,}92 & \text{si } c \le 0{,}03928 \\ \left(\dfrac{c + 0{,}055}{1{,}055}\right)^{2{,}4} & \text{sinon} \end{cases}$$

$$L = 0{,}2126 \times R_{\text{lin}} + 0{,}7152 \times G_{\text{lin}} + 0{,}0722 \times B_{\text{lin}}$$

### 2.3 Rapport de contraste WCAG

Entre deux couleurs de luminances $L_{\text{max}} \ge L_{\text{min}}$ :

$$\text{Contraste} = \frac{L_{\text{max}} + 0{,}05}{L_{\text{min}} + 0{,}05}$$

Le résultat est compris entre `1,0 : 1` (aucun contraste) et `21,0 : 1` (noir sur blanc).

### 2.4 Contraste direct (sans contour, ou calques sans flèche)

Pour les calques de jeu, les pièces menacées et toute flèche lorsque le contour est décoché, le
contraste affiché est directement :

$$R_{\text{direct}} = \text{Contraste}(C_{\text{rendu}},\ C_{\text{fond}})$$

### 2.5 Prise en compte du contour de lisibilité (flèches uniquement)

Lorsque la case *« Contour de lisibilité sous les flèches »* est cochée, les cinq aides à flèches
(*Meilleur coup*, *Variantes secondaires*, *Flèche de menace*, *Réponse attendue*, *Suite
d'ouverture*) reçoivent un liseré sous-jacent dont la couleur s'adapte à la luminance du plateau :

- **Plateau sombre** ($L(C_{\text{fond}}) < 0{,}22$, ex. *Laque Impériale & Or*, *Ardoise Studio*) :
  contour blanc `rgba(255, 255, 255, 0.85)`.
- **Plateau clair ou moyen** ($L(C_{\text{fond}}) \ge 0{,}22$) :
  contour ardoise sombre `rgba(15, 23, 42, 0.55)`.

Comme le contour appartient au même groupe SVG que la flèche, son opacité effective est multipliée
par celle du groupe : $\alpha_{\text{contour}} = a_{\text{base}} \times \alpha$. Sa couleur rendue
$C_{\text{contour}}$ est obtenue par la même formule de composition alpha (§2.1) sur $C_{\text{fond}}$.

Un contour n'améliore la lisibilité que s'il se détache **à la fois** du plateau **et** de la flèche.
Le contraste effectif retenu est donc :

$$R_{\text{effectif}} = \max\Bigl(R_{\text{direct}},\ \min\bigl(\text{Contraste}(C_{\text{rendu}}, C_{\text{contour}}),\ \text{Contraste}(C_{\text{contour}}, C_{\text{fond}})\bigr)\Bigr)$$

#### Exemple résolu : pourquoi un contour blanc ne relève pas l'ambre sur *Laque Impériale & Or*

Sur *Laque Impériale & Or* (`#70102B`, plateau sombre), pour la 3ᵉ variante Multi-PV (`#F59E0B` à
`47 %` d'opacité réelle) :

1. Flèche rendue : `#AE521C` → contraste direct sur `#70102B` = **`2,2 : 1`**.
2. Contour blanc rendu (`0,85 × 0,47 = 40 %` sur `#70102B`) : `#A96F7F` → contraste du contour sur
   le plateau = **`2,9 : 1`**, mais contraste de la flèche sur son contour = **`1,3 : 1`** (les deux
   ont presque la même luminance).
3. Résultat : $\max(2{,}2,\ \min(1{,}3,\ 2{,}9)) = \max(2{,}2,\ 1{,}3) = \mathbf{2{,}2\ :\ 1}$.

À l'inverse, sur *Bois Classique* (`#E9BE78`, plateau clair), le contour sombre contraste fortement
avec la flèche claire (`#06B6D4` ou `#F59E0B`), ce qui fait effectivement monter le score quand la
case est cochée.

### 2.6 Cas particulier : variantes secondaires (Multi-PV)

L'aide *Variantes secondaires* dessine deux flèches d'opacité différente :

- variante `#2` à l'opacité du curseur ($\alpha_2 = \alpha$) ;
- variante `#3` plus discrète ($\alpha_3 = \operatorname{arrondi}(\alpha \times 80) / 100$, soit `80 %` de $\alpha$ arrondi au centième : ex. `0,75 → 0,60`, `0,50 → 0,40`, implémenté par `thirdVariantAlpha` dans `packages/design/src/contrast.ts`).

La pastille du tableau affiche le **cas le plus contraignant** (variante `#3`). L'infobulle au
survol indique les deux valeurs (`Variante #3` et `Variante #2`).

---

## 3. Seuils visuels des pastilles

Les pastilles du tableau reprennent le critère WCAG 2.1 AA pour les composants graphiques non
textuels (`3,0 : 1`) :

| Plage | Pastille | Interprétation |
| :--- | :--- | :--- |
| $\ge 3{,}0\ :\ 1$ | Verte (`ok`) | Conforme au seuil indicatif WCAG 2.1 AA (élément graphique) |
| $2{,}0\ :\ 1$ à $2{,}9\ :\ 1$ | Ambre (`warn`) | Lisible mais sous le seuil WCAG ; à renforcer ou accompagner d'un contour adapté |
| $< 2{,}0\ :\ 1$ | Rouge (`ko`) | Contraste insuffisant sur ce thème à cette opacité |

---

## 4. Limites connues du modèle

- **Fond uni approché** : le plateau réel utilise un dégradé (`bgGradient`) et des lignes de grille ;
  le calcul prend la couleur représentative `boardBg` du thème comme référence unique.
- **Épaisseur non pondérée** : la formule WCAG 2.1 ne dépend pas de l'épaisseur du trait ; un trait
  fin (ex. 2,6 px) peut paraître moins lisible qu'un trait épais (6 px) à rapport identique.
- **Superposition de flèches** : le contraste est mesuré contre le fond du plateau, pas lorsqu'une
  flèche traverse une pièce ou une autre flèche.
