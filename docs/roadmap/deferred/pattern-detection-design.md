# Note de conception — Détection de motifs tactiques, d'ouverture et de finale

> **Statut :** `⬜ Planifié` — chantier programmé **après** l'exécution de la feuille de route
> multi-plateforme ([`docs/roadmap/current/multi-platform-roadmap.md`](../current/multi-platform-roadmap.md)), sans blocage
> sur les portes `G0` → `G4`.
>
> **Base d'analyse :** commit `e829b79` de `main`, état au 2026-11-18.
>
> **Rôle de ce document :**
> 1. fixer l'architecture cible, les contrats TypeScript, les algorithmes spécifiques au Xiangqi et
>    les règles d'intégration UX/modes pour la recherche de **motifs tactiques**, **d'ouverture**
>    et **de finale** ;
> 2. lister les **garde-fous anti-dette technique** (§5) répercutés dès maintenant dans
>    `docs/roadmap/current/multi-platform-roadmap.md` afin qu'aucun choix des phases 0 à 4 n'oblige à réécrire le
>    cœur, les thèmes, le plateau ou la conformité licences au moment d'implémenter ces fonctions.
>
> **Documents liés :** [`AGENTS.md`](../../../AGENTS.md) ·
> [`docs/roadmap/current/multi-platform-roadmap.md`](../current/multi-platform-roadmap.md) ·
> [`docs/roadmap/deferred/architecture-improvement-plans.md`](./architecture-improvement-plans.md) ·
> [`docs/how-to/mobile-test-plan.md`](../../how-to/mobile-test-plan.md).

---

## 0. Décisions structurantes et périmètre

### 0.1 Principes directeurs

1. **Trois familles, trois moteurs complémentaires, un seul module pur.** Les ouvertures relèvent
   d'un index de positions canoniques + schémas de formation, les tactiques d'une analyse
   géométrique validée par échange statique (SEE) et évaluation moteur, et les finales de
   signatures matérielles + prédicats positionnels. Les trois partagent le même socle dans
   `packages/core/patterns` (TypeScript strict, zéro dépendance UI/DOM/React Native).
2. **Écrire une fois pour les cinq cibles.** Toute la détection, les traductions (8 langues) et la
   géométrie des surbrillances vivent dans `packages/core` et `packages/design`. Seule la couche de
   présentation est propre à `apps/web` (Desktop, Chrome Android, Safari iOS) et `apps/mobile`
   (Android natif, iOS natif optionnel).
3. **Indépendance complète vis-à-vis du moteur actif.** La détection fonctionne de façon cohérente
   sur les cinq modes moteurs de la roadmap (`rust`, `fairy-hce`, `fairy-nnue`, `chessdb`,
   `custom-api`) ainsi qu'en mode dégradé (`fallback-evaluator`), sans étendre le protocole UCI
   standard ni lancer de recherches UCI dédiées.
4. **100 % hors-ligne par défaut, zéro backend.** Aucune dépendance runtime ajoutée, aucune
   télémétrie, aucun appel réseau implicite (conformité `AGENTS.md` §1 et déclarations stores).
5. **Respect strict de l'équité en partie humaine.** Conformément à `AGENTS.md` §5.2, aucune aide
   tactique ou stratégique n'est affichée pendant une partie `humanVsBot` ou `humanVsHumanLocal` ;
   `aidsShownInMode` reste l'unique point de décision.
6. **Zéro dette de licence.** Toutes les tables embarquées (livre ECCO, signatures de finales,
   exemples) sont constituées en *clean-room* ou issues du domaine public / licences permissives
   auditées (MIT, BSD, CC0), garantissant zéro contamination GPL dans `packages/core` et dans
   l'IPA iOS.

### 0.2 Hors périmètre (v1)

- Embarquement de tablebases de finales (EGTB) volumineuses dans le bundle web ou les binaires
  mobiles (les verdicts exacts de niveau tablebase en ligne passent par l'intégration optionnelle
  `chessdb` prévue en `P-12`).
- Modification du code source de Fairy-Stockfish ou ajout de commandes non standard dans
  `packages/rust-engine/src/uci.rs`.
- Implémentation de la détection de motifs en Kotlin (y compris Kotlin Multiplatform) ou Swift :
  sur un plateau 9×10, les calculs de motifs sont linéaires (~1 ms en TypeScript, du même ordre
  qu'un aller-retour de pont JS ↔ natif), tandis que KMP ajouterait une troisième chaîne d'outillage
  à côté de TypeScript et Rust et que Kotlin/Wasm repose sur WasmGC (indisponible sur Safari iOS
  16.4–18.1, qui fait partie de la cible web mobile). La recherche arborescente profonde étant déjà
  déléguée aux moteurs UCI, `packages/rust-engine` (WASM classique universel + Android JNI + iOS
  `xcframework`) reste la seule soupape native si un traitement massif apparaît ultérieurement
  (indexation de milliers de PGN à la volée ou solveur de *paiju* longs).
- Apprentissage automatique côté client ou service serveur d'annotation.
- Pré-câblage spéculatif d'interfaces vides ou de code mort pendant les phases 0 à 4 de la
  roadmap multi-plateforme (on protège les frontières, on ne pré-implémente pas).

---

## 1. Architecture cible dans le monorepo

### 1.1 Répartition par paquet

L'arborescence ci-dessous s'aligne sur le découpage post-Phase 1 de
`docs/roadmap/current/multi-platform-roadmap.md` (§1.1 et Annexe C) :

```text
xiangqi-forge/
├── packages/
│   ├── core/
│   │   ├── xiangqi-core/
│   │   │   ├── material.ts          # Valeurs matérielles canoniques (cp & points) + comptes initiaux
│   │   │   ├── fen-symmetry.ts      # FEN canonique (sans compteurs), miroir G/D, inversion de camp
│   │   │   └── attacks.ts           # Cases contrôlées, attaquants/défenseurs, rayons 0/1/2 écrans, SEE
│   │   ├── patterns/
│   │   │   ├── index.ts             # Barrel public (types, détecteurs purs, hook)
│   │   │   ├── types.ts             # Contrats typés : codes machines + coordonnées, zéro texte UI
│   │   │   ├── phase.ts             # Classification opening / middlegame / endgame
│   │   │   ├── analyze.ts           # Façade pure d'analyse d'une position / d'une transition de coup
│   │   │   ├── openings/
│   │   │   │   ├── book.ts          # Recherche par FEN canonique + suivi de sortie de théorie
│   │   │   │   ├── ecco-data.ts     # Catalogue ECCO compact (chargé à la demande via import() ES)
│   │   │   │   └── formations.ts    # Détection géométrique des formations par camp
│   │   │   ├── tactics/
│   │   │   │   ├── rays.ts          # Clouages, enfilades, canon vide, Général volant
│   │   │   │   ├── blocks.ts        # Clouage/blocage de jambe de Cavalier et d'œil d'Éléphant
│   │   │   │   ├── move-motifs.ts   # Fourchettes, découvertes, échecs doubles, sacrifices, pièces enfermées
│   │   │   │   ├── checkmates.ts    # Mats classiques nommés du Xiangqi (殺法 / Shafa)
│   │   │   │   └── validate.ts      # Arbitrage anti-faux-positifs (SEE + évaluation moteur fiable)
│   │   │   ├── endgames/
│   │   │   │   ├── signatures.ts    # Signatures matérielles canoniques & verdicts théoriques
│   │   │   │   ├── endgame-data.ts  # Catalogue théorique de 殘局 (chargé à la demande)
│   │   │   │   └── predicates.ts    # Prédicats positionnels (vieux pion, palais, écran, colonne e)
│   │   │   └── usePositionPatterns.ts # Hook léger (React 18/19) : cache par FEN + chargement lazy
│   │   ├── game-mode/
│   │   │   └── analysis-aids.ts     # Ajout de l'aide 'patternHints' (pilotée par données)
│   │   ├── game-review/
│   │   │   └── accuracy.ts          # Enrichissement structuré de ReviewedMove (book, tactiques, finales)
│   │   ├── game-database/
│   │   │   └── game-database.ts     # Filtrage optionnel par code ECCO / motif / type de finale
│   │   └── i18n/
│   │       └── patterns/            # Sous-catalogue typé 8 langues (séparé du dictionnaire UI critique)
│   ├── design/
│   │   ├── themes.ts                # Tokens sémantiques d'annotations/overlays (clair, sombre, thèmes)
│   │   └── geometry/
│   │       └── overlays.ts          # Primitives pures : flèche droite/L/voûte, rayon, anneau de cible
│   └── test-support/
│       └── tactical-fixtures.ts     # Corpus FEN/coups de référence (positifs, faux positifs, SEE TS↔Rust)
└── apps/
    ├── web/                         # Badges/panneau responsive, switch Lab, calque SVG BoardHighlights
    └── mobile/                      # Puces/fiche tactile, switch Lab, calque react-native-svg
```

### 1.2 Contrats de données de référence (`packages/core/patterns/types.ts`)

Les identifiants, types et commentaires sont en anglais, compatibles `strict` +
`exactOptionalPropertyTypes` (`AGENTS.md` §8), et ne transportent **jamais** de chaîne traduite
(même discipline que `TerminationCode` en `AGENTS.md` §5.7) :

```ts
import type { PieceColor, PieceType, Position } from '../xiangqi-core/types';

export const PATTERN_CATEGORIES = ['opening', 'tactic', 'endgame'] as const;
export type PatternCategory = (typeof PATTERN_CATEGORIES)[number];

export type GamePhase = 'opening' | 'middlegame' | 'endgame';

/** Role of a square highlighted when the user inspects a detected pattern. */
export type PatternHighlightRole =
  | 'attacker'
  | 'target'
  | 'pinned'
  | 'screen'
  | 'blocker'
  | 'matingNet'
  | 'keySquare';

export interface PatternSquareHighlight {
  readonly position: Position;
  readonly role: PatternHighlightRole;
}

export interface PatternVectorHighlight {
  readonly from: Position;
  readonly to: Position;
  readonly kind: 'ray' | 'attack' | 'move';
  readonly pieceType?: PieceType;
}

/** Verification level attached to a tactical detection. */
export type PatternConfidence =
  | 'exact' // Pure rule/geometry truth (delivered mate, absolute pin, book match)
  | 'see-verified' // Validated by static exchange evaluation without deep engine PV
  | 'engine-verified'; // Confirmed by a reliable engine evaluation

export interface DetectedPattern {
  /** Stable machine identifier, also used as i18n key into the pattern catalog. */
  readonly id: string;
  readonly category: PatternCategory;
  /** Side benefiting from the pattern, or 'both' for neutral opening classifications. */
  readonly side: PieceColor | 'both';
  readonly confidence: PatternConfidence;
  /** Whether the pattern was mirrored left-right during canonical matching. */
  readonly mirrored?: boolean;
  readonly squares: readonly PatternSquareHighlight[];
  readonly vectors: readonly PatternVectorHighlight[];
  /** Structured interpolation parameters (e.g. ECCO code, piece type), never UI copy. */
  readonly params?: Readonly<Record<string, string | number>>;
}

export interface OpeningClassification {
  readonly openingId: string;
  readonly eccoCode: string; // e.g. 'B20', 'C50', 'D12'
  readonly lastBookPly: number;
  readonly isInBook: boolean;
  readonly redFormations: readonly DetectedPattern[];
  readonly blackFormations: readonly DetectedPattern[];
}

export type EndgameVerdict = 'win' | 'draw' | 'conditional';

export interface EndgameClassification {
  readonly signatureId: string; // e.g. 'R_vs_KAAE', 'CP_vs_KAAE', 'HP_vs_KAAE'
  readonly advantagedSide: PieceColor | 'equal';
  readonly verdict: EndgameVerdict;
  readonly activeFactors: readonly DetectedPattern[]; // e.g. 'aged_pawn', 'full_palace', 'no_cannon_screen'
  /** Suggests optional cloud tablebase lookup (ChessDB, P-12) when position is sharp. */
  readonly recommendsTablebaseCheck?: boolean;
}

export interface PositionPatternReport {
  readonly fen: string;
  readonly phase: GamePhase;
  readonly opening?: OpeningClassification;
  /** Static patterns holding in the current position (pins, hollow cannon, delivered mate). */
  readonly positionTactics: readonly DetectedPattern[];
  /** Tactical motifs achieved by the move that just led to this position. */
  readonly playedMoveTactics: readonly DetectedPattern[];
  /** Tactical motifs contained in the engine's best move (only surfaced when aids allow). */
  readonly bestMoveTactics: readonly DetectedPattern[];
  /** Tactical motif missed when the played move lost significant cp against bestMove. */
  readonly missedTactics: readonly DetectedPattern[];
  readonly endgame?: EndgameClassification;
}
```

### 1.3 Câblage des sessions et attribution des évaluations

- **Ordre de déclaration acyclique (`AGENTS.md` §5.10)** :
  `gameSession` → `engineAnalysis` → `positionPatterns` → `gameModeController` →
  `gameReviewSession` → `usePgnExport`.
  Aucune référence avant déclaration ; `gameReviewSession` consomme directement les fonctions pures
  de `packages/core/patterns` lors de `startGameReview()`.
- **Indexation par FEN (`AGENTS.md` §5.2)** : les rapports statiques sont mis en cache par FEN
  canonique (borné en LRU simple). Les motifs liés à une transition de coup sont indexés par
  `(fenBefore, moveUci)`.
- **Source d'évaluation moteur (`AGENTS.md` §5.2)** : la validation tactique lit exclusivement les
  rapports **fiables** (`getReliableEvaluations` / `getReliableEvaluationUpTo`, filtrés par
  `eval.fen === targetFen`), **jamais** `displayedEvaluation` (qui maintient volontairement
  l'évaluation d'une position antérieure pendant l'attente initiale).
- **Court-circuit d'inactivité** : en `humanVsBot` et `humanVsHumanLocal` pendant
  `MatchStatus.PLAYING`, `usePositionPatterns` ne calcule rien (ni chargement des catalogues, ni
  analyse géométrique) ; l'analyse complète ne s'exécute que si l'utilisateur lance une revue de
  partie après `MatchStatus.ENDED`.

---

## 2. Spécification des trois moteurs de détection

### 2.1 Socle commun (`xiangqi-core`)

#### a) Normalisation FEN et symétries (`fen-symmetry.ts`)

- `toPositionKey(fen)` : conserve uniquement `<placement> <side>` (`w`/`b`) et retire
  `halfMoveClock` et `fullMoveNumber` pour absorber les transpositions à nombre de coups différent.
- `mirrorBoardHorizontal(board)` / `mirrorPositionHorizontal(pos)` : applique `col → 8 - col`.
  Le Xiangqi n'ayant ni roque ni asymétrie roi/dame, toute position et son miroir gauche-droite
  sont strictement équivalents en théorie des ouvertures et des finales. La forme canonique retient
  le minimum lexicographique de `(key, mirroredKey)` ainsi qu'un booléen `mirrored` permettant de
  reprojeter les cases surlignées sur le plateau réel.
- `invertBoardColors(board, turn)` : applique `row → 9 - row`, échange `red` ↔ `black` et inverse
  le trait. Utilisé pour les signatures de finales afin qu'une règle unique (`CP_vs_KAAE`) couvre
  aussi bien l'avantage Rouge que l'avantage Noir.

#### b) Primitives d'attaque, de défense et de rayons (`attacks.ts`)

`getPseudoLegalMoves` (`rules.ts`) exclut les cases occupées par une pièce alliée et ne suffit donc
pas à savoir si une pièce est défendue ni à inspecter les pièces interposées sur une ligne. Le
module `attacks.ts` ajoute :

- `getControlledSquares(board, from)` : cases attaquées ou défendues par la pièce en `from` selon
  les règles exactes du Xiangqi, en respectant trois invariants critiques (alignés sur l'audit
  `co-tuong` de `docs/roadmap/current/multi-platform-roadmap.md` §2.5.2, point 6) :
  1. les Conseillers (`a`) ne contrôlent que les intersections situées dans leur palais
     (`isInPalace`) et les Éléphants (`e`) ne contrôlent jamais au-delà de la rivière ni à travers
     un œil occupé ;
  2. le Général (`k`) ne contrôle à distance que le Général adverse sur la même colonne sans
     obstacle (règle du Général volant), jamais une autre pièce ;
  3. un Canon (`c`) contrôle les cases **vides** avant le premier écran pour le déplacement (et
     pour l'interposition), mais ne **menace/défend** que la première pièce située exactement après
     **un** écran.
- `getAttackers(board, target, byColor, options?)` : liste les pièces de `byColor` capables de
  capturer ou reprendre en `target`, avec option `legalOnly: true` filtrant les attaquants eux-mêmes
  cloués (auto-échec ou violation du Général volant).
- `scanOrthogonalRay(board, from, direction)` : retourne les 3 premières pièces rencontrées sur la
  demi-droite avec leurs positions — suffisant pour détecter en un seul passage les clouages/enfilades
  de Tour (1 obstacle), le canon vide (0 obstacle), l'attaque de Canon (1 écran) et le clouage de
  Canon (2 écrans).
- `evaluateStaticExchange(board, from, to)` (SEE Xiangqi) : simule la séquence optimale de prises et
  reprises sur `to` avec les valeurs canoniques (`material.ts` : `P=100` [+100 après rivière],
  `A=200`, `E=200`, `H=400`, `C=450`, `R=900`, `K=10000`), en recalculant dynamiquement les
  batteries orthogonales (une prise retire ou déplace un écran, ce qui active ou désactive un Canon
  ou une Tour située derrière, ou révèle un Général volant).
- **Discipline zéro allocation en boucle chaude (adaptée à Hermes)** : sur React Native / Expo,
  **Hermes** est retenu pour son démarrage à froid rapide (bytecode AOT) et sa faible empreinte
  mémoire (et parce qu'iOS interdit le JIT aux apps tierces), mais l'absence de JIT le rend sensible
  aux allocations répétées de `cloneBoard` et d'objets `Piece` en boucle serrée. Les simulations
  internes d'`attacks.ts`, du SEE et du filtre de réfutation à 1 pli convertissent donc une seule
  fois la grille d'entrée en un tampon plat **`Int8Array(90)`** (codes signés `±1..7` par
  couleur/type, `0` = vide) et opèrent par **`make` / `unmake` sur place**, sans cloner le plateau
  ni allouer d'objets intermédiaires (cible : ≤ 2 ms par position et ≤ 250 ms pour une revue
  complète sur Android milieu de gamme ; API publique inchangée en `Position` / `Piece`).

#### c) Détection de phase (`patterns/phase.ts`)

Fonction pure déterministe combinant trois signaux :
1. **`opening`** : position présente dans le livre ECCO, ou `ply <= 16` avec au moins 10 pièces
   offensives majeures (`r`, `c`, `h` sur 12 au départ) encore en jeu et structure de palais peu
   entamée.
2. **`endgame`** : somme du matériel offensif (hors Généraux, Conseillers, Éléphants) inférieure ou
   égale à un seuil calibré (ex. ≤ 1 800 cp par camp en moyenne, ou absence des deux Tours d'au
   moins un camp avec ≤ 3 pièces offensives restantes), ou correspondance exacte avec une signature
   du catalogue `endgames/signatures.ts`.
3. **`middlegame`** : tous les autres cas. Les détecteurs tactiques restent actifs dans les **trois**
   phases (pièges d'ouverture, combinaisons de milieu de jeu, tactiques et mats de finale).

---

### 2.2 Motifs d'ouverture (`patterns/openings/`)

#### a) Livre ECCO par FEN canonique (`book.ts` + `ecco-data.ts`)

Au Xiangqi, les interversions de coups sont constantes (ex. `1. C2.5 H8+7 2. H2+3 R9.8` vs
`1. C2.5 H8+7 2. H2+3 P7+1 3. R1.2 R9.8`). Un index de positions absorbe toutes les transpositions :

- Couverture des 5 grandes familles **ECCO** (*Encyclopedia of Chinese Chess Openings*) :
  - **A** : ouvertures de flanc et irrégulières (*Pion 3/7 — Voie de l'Immortel* 仙人指路,
    *Vol de l'éléphant* 飛相局, *Cheval de palais* 士角炮 / 過宮炮, *Démarrage du cavalier* 起馬局) ;
  - **B** : Canon central contre défenses asymétriques / actives (*Cheval solitaire / Dan Ti Ma*
    單提馬, *Cheval de palais / Sandwich* 反宮馬, *Trois pas du tigre* 三步虎, *Contre-canon décalé*
    龜背炮 / 鴛鴦炮) ;
  - **C** : Canon central contre *Paravent de cavaliers* (中炮對屏風馬 : pion 3 ou 7 avancé,
    *Canon de rive* 巡河炮, *Cavalier de rive* 河口馬, *Chariot traversant* 橫車 / *direct* 直車,
    *Canons des cinq-sept / cinq-huit* 五七炮 / 五八炮 / 五六炮) ;
  - **D** : Canon central contre *Canons même direction* (順炮 : chariot direct vs transversal,
    développement différé du chariot) ;
  - **E** : Canon central contre *Canons direction opposée* (列炮 : grande et petite variantes,
    demi-paravent).
- Algorithme : parcours de `positionFens[0..currentPly]`, normalisation canonique avec symétrie G/D,
  mémorisation du dernier `ply` reconnu (`lastBookPly`) et de l'entrée la plus spécifique.
  Complexité : `O(ply)` recherches `Map` (< 0,2 ms sur une partie de 100 coups).
- Taille cible v1 : 300 à 800 positions canoniques (équivalent à ~600–1 600 positions avec
  symétrie), soit ~15–35 Ko brut, chargé dynamiquement via `import('./ecco-data')`.

#### b) Formations structurelles par camp (`formations.ts`)

Complète le livre ECCO quand les joueurs sortent tôt de la théorie (fréquent contre les bots de
difficulté `easy`/`medium` ou en partie locale) en identifiant les structures géométriques de
chaque camp pendant les ~24 premiers demi-coups :

| ID machine | Terme traditionnel | Critère géométrique résumé (côté Rouge, inversé pour Noir) |
|---|---|---|
| `central_cannon` | 中炮 | Un Canon en `(col: 4, row: 2)` soutenu et non immédiatement perdant |
| `screen_horses` | 屏風馬 | Les deux Cavaliers développés en `(2, 2)` et `(6, 2)` protégeant le pion central |
| `sandwich_horses` | 反宮馬 | Cavaliers en `(2, 2)` et `(6, 2)` avec un Canon intercalé en `(3, 2)` ou `(5, 2)` |
| `single_horse` | 單提馬 | Un Cavalier au centre `(2, 2)`/`(6, 2)` et l'autre à l'aile `(0, 2)`/`(8, 2)` |
| `linked_cannons` | 担子炮 | Deux Canons se protégeant mutuellement sur la même rangée (souvent `row: 2`) |
| `palace_corner_cannon` | 士角炮 | Canon placé à l'angle du palais `(3, 2)` ou `(5, 2)` |
| `cross_palace_cannon` | 過宮炮 | Canon transféré d'une aile à `(3, 2)` (depuis `col: 7`) ou `(5, 2)` (depuis `col: 1`) |
| `three_step_tiger` | 三步虎 | Séquence aile coordonnée `H` + `C` d'aile + sortie rapide de `R` sur la même aile |
| `riverbank_chariot` | 巡河車 | Tour postée sur la rive alliée (`row: 4`) contrôlant la ligne horizontale |
| `pawn_rank_chariot` | 騎河車 | Tour postée sur la rangée des pions adverses (`row: 6`) comprimant le développement |
| `five_seven_cannons` | 五七炮 | Canons coordonnés sur les colonnes WXF 5 et 7 (ou 5 et 3 par symétrie) |

---

### 2.3 Motifs tactiques (`patterns/tactics/`)

#### a) Motifs statiques de position (`rays.ts`, `blocks.ts`)

| ID machine | Mécanique Xiangqi | Confiance |
|---|---|---|
| `absolute_rook_pin` | Tour alignée sur le Général adverse avec exactement 1 pièce adverse interposée | `exact` |
| `relative_rook_pin` | Tour alignée sur une pièce adverse de valeur supérieure ou non défendue (1 pièce interposée) | `see-verified` |
| `absolute_cannon_pin` | Canon aligné sur le Général adverse avec exactement **2 pièces** interposées (la pièce adverse parmi les deux ne peut quitter l'axe) | `exact` |
| `relative_cannon_pin` | Canon aligné sur une Tour (ou pièce non défendue) avec 2 pièces interposées | `see-verified` |
| `flying_general_pin` | Pièce unique entre les deux Généraux sur la même colonne (`d`, `e` ou `f`) | `exact` |
| `horse_leg_pin` | Pièce bloquant la jambe d'un Cavalier adverse qui donnerait échec (absolu) ou gagnerait une Tour (relatif) si la case se libérait | `exact` / `see-verified` |
| `elephant_eye_block` | Pièce occupant l'œil d'un Éléphant défenseur (`塞象眼`) et l'empêchant de défendre une cible attaquée | `see-verified` |
| `hollow_cannon` | *Canon vide* (`空頭炮`) : Canon installé sur la colonne du Général adverse sans aucune pièce entre eux | `exact` |
| `trapped_piece` | Pièce majeure (`r`, `c`, `h`) n'ayant aucune case de fuite à SEE ≥ 0 (`困子`) | `see-verified` |

#### b) Motifs dynamiques de coup (`move-motifs.ts`)

Calculés sur une paire `(boardBefore, move)` :

- `fork` (*Fourchette / double attaque* `捉雙`) : la pièce arrivée en `move.to` crée au moins deux
  menaces nouvelles distinctes (échec au Général, capture d'une pièce plus chère, ou capture d'une
  pièce non défendue de valeur ≥ 200 cp) tout en survivant à la riposte immédiate sur `move.to`
  (SEE ≥ 0, ou échec forçant une parade).
- `discovered_check` / `discovered_attack` (*Échec / attaque à la découverte* `閃將` / `閃擊`) :
  une pièce alliée **autre** que `move.piece` acquiert une attaque gagnante ou donne échec grâce à :
  1. la libération de `move.from` (retrait devant une Tour, retrait du 2ᵉ écran d'un Canon, ou
     **libération de la jambe d'un Cavalier**), ou
  2. l'occupation de `move.to` (**création de l'écran d'un Canon allié** — motif typique du Xiangqi
     sans équivalent aux échecs occidentaux).
- `double_check` (*Échec double* `雙將`) : au moins deux pièces attaquent simultanément le Général
  adverse (ex. Cavalier + Canon, Tour + Canon, Canon + Général volant).
- `skewer` (*Enfilade* `串打`) : attaque directe d'une pièce précieuse (Général ou Tour) qui, en
  s'écartant, expose une pièce derrière elle sur le rayon d'une Tour ou d'un Canon (y compris
  *canon enfilant deux pièces* `炮串打`).
- `sacrifice` (*Sacrifice* `棄子`) : factorisation et déplacement de `isRealPieceSacrifice`
  (actuellement dans `src/modules/game-review/accuracy.ts`) dans `packages/core/patterns/tactics`,
  réutilisé à la fois par la détection de motifs et par la classification `brilliant` (`!!`).
- `deflection` (*Déviation* `調虎離山`) : échec ou capture forcée obligeant l'unique défenseur
  d'une pièce majeure ou d'une case de mat à abandonner sa garde.

#### c) Mats classiques du Xiangqi — *Shafa* (`checkmates.ts`)

Testés uniquement lorsque `isCheckmate === true` (ou à la fin d'une PV de mat forcé), donc coût
d'exécution nul le reste du temps et précision `exact` :

| ID machine | Nom traditionnel | Signature géométrique |
|---|---|---|
| `double_cannon_mate` | 重炮 | Deux Canons alignés sur le Général (le premier sert d'écran au second, ou coupe la reprise) |
| `horse_after_cannon_mate` | 馬後炮 | Cavalier devant un Canon aligné sur le Général : sert d'écran et contrôle les cases de fuite |
| `iron_bolt_mate` | 鐵門栓 | Canon central clouant le Conseiller central + Tour (ou Pion) matant sur la colonne du Général aidé du Général volant |
| `smothered_palace_mate` | 悶宮 | Canon matant un Général enfermé par ses propres deux Conseillers |
| `elbow_horse_mate` | 臥槽馬 | Cavalier en `(3, 8)`/`(5, 8)` (ou `(3, 1)`/`(5, 1)`) donnant échec, combiné à une Tour/Canon sur la colonne ou la rangée libérée |
| `corner_horse_mate` | 掛角馬 | Cavalier à l'angle du palais `(3, 7)`/`(5, 7)` (ou `(3, 2)`/`(5, 2)`) donnant échec avec soutien orthogonal |
| `fishing_horse_mate` | 釣魚馬 | Cavalier en `(2, 7)`/`(6, 7)` contrôlant le palais tandis qu'une Tour mate |
| `double_rook_mate` | 雙車錯 | Deux Tours alternant/contrôlant deux rangées ou colonnes adjacentes du palais |
| `heaven_earth_cannon_mate` | 天地炮 | Un Canon central + un Canon sur la rangée de fond verrouillant tout le palais |
| `flying_general_mate` | 白臉將 | Mat par Tour/Pion rendu légal uniquement parce que le Général allié interdit la case de fuite ou la reprise |
| `sea_bottom_moon_mate` | 海底月 | Tour/Canon opérant depuis la rangée de fond adverse derrière le Général |
| `sandwich_cannon_rook_mate` | 夾車炮 | Coordination Tour + deux Canons (ou Tour + Canon) sur les rangées du palais |

#### d) Pipeline anti-faux-positifs multi-moteur (`validate.ts`)

Pour fonctionner sans dégradation sur les 5 modes moteurs de la roadmap :

1. **Niveau 1 — Vérité géométrique (`exact`)** : mat sur le plateau, échec double, clouage absolu
   (Tour, Canon double écran, Général volant, jambe de Cavalier sur le Général), canon vide. Aucun
   moteur requis.
2. **Niveau 2 — Filtre SEE (`see-verified`)** : toute fourchette, découverte, enfilade ou clouage
   relatif exige :
   - que la pièce attaquante ne soit pas capturable avec perte nette immédiate (`SEE(to) >= 0`),
     sauf si elle donne échec ;
   - qu'en cas de double menace, l'adversaire ne dispose pas d'un **seul coup légal simple**
     (testé à 1 pli : contre-échec gagnant, capture de l'attaquant, ou fuite d'une cible qui
     défend simultanément l'autre). Ce filtre à 1 pli élimine l'essentiel des faux positifs en
     < 1 ms, y compris hors-ligne avec `fallback-evaluator` ou `chessdb` (dont la réponse ne
     contient qu'un seul demi-coup par ligne, cf. `chess-db-response.ts`).
3. **Niveau 3 — Confirmation moteur (`engine-verified`, opportuniste)** : si une évaluation fiable
   existe déjà en cache pour la position :
   - un motif attribué à un coup joué est rejeté si le coup est lui-même classé `mistake` ou
     `blunder` (`lossCp > 90`) — une « fourchette » qui perd la partie n'est jamais célébrée ;
   - les sacrifices exigent toujours la confirmation moteur (`lossCp <= 15` et maintien du gain ou
     sauvetage de nulle, seuil légèrement assoupli selon la famille de moteur si `rust` à profondeur
     modérée) ;
   - si `pvMoves.length >= 3` (`fairy-hce`, `fairy-nnue`, `rust`, `custom-api`), la PV sert aussi à
     repérer un mat classique imminent (`score.type === 'mate'`) ou une combinaison en 2 coups ;
   - si `pvMoves.length === 1` (`chessdb`, `fallback`), la validation s'appuie sur le différentiel
     de score et le filtre SEE à 1 pli sans jamais échouer.

---

### 2.4 Motifs de finale — *Canju* (`patterns/endgames/`)

#### a) Signatures matérielles canoniques (`signatures.ts` + `endgame-data.ts`)

En phase `endgame`, les pièces restantes de chaque camp sont triées dans l'ordre canonique
`R > C > H > P > A > E`, normalisées avec le camp le plus fort à gauche (`invertBoardColors` si
Noir a l'avantage matériel) :

| Signature canonique | Finale classique | Verdict théorique de base | Facteurs décisifs (`predicates.ts`) |
|---|---|---|---|
| `P_vs_K` | Pion contre Général seul | `conditional` | `win` sauf si `aged_pawn` (`老兵` sur rangée de fond) → `draw` |
| `P_vs_KA` | Pion contre 1 Conseiller | `draw` | `conditional` si pion haut + Général central bloquant le Conseiller |
| `H_vs_KA` | Cavalier contre 1 Conseiller | `win` | Gain technique (séparation Général / Conseiller) |
| `H_vs_KAA` / `H_vs_KEE` | Cavalier contre 2 Conseillers ou 2 Éléphants | `draw` | Sauf défenseurs mal placés / capturables de force |
| `C_vs_KAA` | Canon seul contre 2 Conseillers | `draw` | `no_cannon_screen` si le camp du Canon n'a aucun Conseiller/Éléphant |
| `C_with_A_vs_KE` | Canon (+ Conseiller écran) contre 1 Éléphant | `win` | Nécessite au moins 1 pièce-écran (`has_cannon_screen`) |
| `CP_vs_KAA` | Canon + Pion haut contre 2 Conseillers | `win` | `conditional` si `aged_pawn` sans Conseiller allié |
| `CP_vs_KAAE` | Canon + Pion contre palais complet (`士象全`) | `conditional` | Dépend de `has_cannon_screen`, `high_pawn` vs `aged_pawn`, position du Général |
| `HP_vs_KAAE` | Cavalier + Pion haut contre palais complet | `win` | `draw`/`conditional` si `aged_pawn` + défenseurs bien placés |
| `R_vs_KAAE` | Tour contre palais complet (`單車對士象全`) | `draw` | `win` si un Conseiller/Éléphant est isolé ou hors liaison |
| `R_vs_KAA` / `R_vs_KEE` | Tour contre palais incomplet | `win` | Gain forcé standard |
| `R_vs_CH` / `R_vs_CC` / `R_vs_HH` | Tour contre deux pièces mineures (+ défenseurs) | `draw` | `conditional` si palais brisé |
| `RP_vs_R` | Tour + Pion contre Tour | `conditional` | Hauteur du pion, `central_king`, manœuvre `sea_bottom_moon_endgame` (`海底撈月`) |
| `RC_vs_R_KAAE` | Tour + Canon contre Tour + palais complet | `draw` | Nulle théorique de référence sauf position tactique immédiate |

#### b) Prédicats positionnels (`predicates.ts`)

- `aged_pawn` (`老兵` / `底兵`) : Pion ayant atteint la rangée de fond adverse (`row === 9` pour
  Rouge, `row === 0` pour Noir) — ne peut plus reculer ni contrôler le centre du palais.
- `high_pawn` (`高兵`) : Pion aux rangées `6` ou `7` (Rouge) / `3` ou `2` (Noir), zone optimale de
  coordination avec Cavalier, Canon ou Tour.
- `full_palace` (`士象全`) vs `broken_palace` (`缺士` / `缺象`) et `linked_elephants` (`連環象`).
- `has_cannon_screen` / `no_cannon_screen` : présence ou absence d'un Conseiller/Éléphant allié (ou
  écran exploitable) permettant au Canon de donner échec.
- `central_general` (`佔中` / `帥助攻`) : Général occupant la colonne `e` (`col === 4`) et utilisant
  la règle du Général volant pour interdire la colonne centrale au Général adverse.

#### c) Complémentarité avec `rust` et `chessdb`

- Le verdict de `endgames/` est toujours présenté comme **cadre théorique** (jamais confondu avec
  le score concret de la position : une finale théoriquement nulle peut être perdante en 2 coups si
  un Éléphant est en prise).
- Sur mobile hors-ligne avec le moteur `rust` (~1650–1900 Elo, notamment sur iOS où Fairy-Stockfish
  est absent), `recommendsTablebaseCheck: true` permet d'afficher un raccourci discret vers
  l'analyse en ligne **ChessDB** (`P-12`), soumis au consentement explicite d'envoi de position à
  un service tiers (`docs/roadmap/current/multi-platform-roadmap.md` §6).

---

## 3. Intégration par mode de jeu et ergonomie multi-plateforme

### 3.1 Matrice de visibilité par mode

L'affichage est gouverné par `aidsShownInMode(gameMode, labSwitches)` (`analysis-aids.ts`) via une
cinquième aide **`patternHints`** :

| Mode / surface | `patternHints` | Ouvertures | Tactiques (position / coup joué / PV) | Finales | Notes |
|---|---|---|---|---|---|
| **`analysis`** | `true` | ✅ | ✅ (y compris `bestMoveTactics` si `bestMoveArrow` ou `engineBanner` actif) | ✅ | Badges dans le panneau d'analyse + surbrillance plateau au tap |
| **`lab`** | Switch joueur (`false` au départ) | Selon switch | Selon switch (`bestMoveTactics` masqué tant que `bestMoveArrow` et `engineBanner` sont off, ou filtré sur état/coup joué) | Selon switch | Interrupteur `lab-aid-patternHints` (`role="switch"`) dans `LabAnalysisPanel` |
| **`botVsBot`** | `true` | ✅ | ✅ (commentaire spectateur compact) | ✅ | Aucun humain ne joue ; enrichit le suivi de la partie |
| **`humanVsBot`** (en cours) | `false` | ❌ | ❌ | ❌ | Aucun élément dans le DOM (contrat `AGENTS.md` §5.2 & §5.4) |
| **`humanVsHumanLocal`** (en cours) | `false` | ❌ | ❌ | ❌ | Idem |
| **Revue de partie (`game-review`)** | Toujours actif en revue | ✅ (étiquette `book` + sortie de théorie) | ✅ (justifie `!!`/`!` et explique `??`/`?` par la tactique manquée ou subie) | ✅ (signale le passage d'une nulle théorique à une finale perdante) | Disponible après toute partie terminée (`MatchStatus.ENDED`) |
| **Base de parties (`game-database`)** | Toujours actif dans la modale | ✅ (filtre ECCO) | ✅ (tags de *Shafa* / motifs) | ✅ (filtre *Canju*) | Prolonge `tactical-puzzle` et `ancient-study` sans changer le format PGN |

> **Évolution ultérieure possible :** un mode d'entraînement dédié (résolution de tactiques /
> finales contre le moteur) pourra réutiliser `packages/core/patterns` tel quel, en suivant la
> procédure d'ajout de `GameMode` décrite dans `AGENTS.md` §5.8. Il fait l'objet d'un chantier
> séparé.

### 3.2 Contraintes UX Web responsive et Mobile natif

1. **Budget vertical du plateau intact (`W-04`)** : aucun bandeau permanent n'est inséré au-dessus
   ni au-dessous du plateau afin de ne pas augmenter `--board-chrome` et de conserver le plateau
   complet sans scroll vertical en paysage (`844 × 390`). Les motifs s'affichent dans le panneau
   latéral (desktop) et dans la zone d'analyse secondaire en accordéon/onglet (mobile web et natif,
   décision `ADR-011`).
2. **Interaction 100 % tactile, zéro survol seul (`F6`, `W-07`)** : chaque motif est rendu comme
   une puce actionnable (`min-h-11` / ≥ 44 px sur pointeur grossier), avec troncature propre à
   320 px dans les 8 langues (dont `de` et `ru`). Un tap sur la puce :
   - déplie une explication courte (1–2 phrases + nom traditionnel chinois optionnel, ex. `馬後炮`) ;
   - active la surbrillance correspondante sur le plateau (un second tap la désactive).
3. **Surbrillances de plateau à la demande et compatibles `react-native-svg` (`ADR-005`, `W-05`, `W-11`)** :
   - par défaut, **aucun nœud SVG supplémentaire** n'est rendu tant qu'aucun motif n'est inspecté
     (préserve la lisibilité à 320 px où une intersection fait ~27 px, ainsi que la parité des
     tests de structure et des captures visuelles) ;
   - tous les calques portent `pointer-events: none` (web) / `pointerEvents="none"` (RNSVG) et se
     placent sous les cibles d'interaction (`r = 28`) pour ne jamais perturber le tap ni le drag
     décalé de 44 px ;
   - uniquement des primitives vectorielles légères (`line`, `path`, `circle`, `strokeDasharray`,
     opacité) issues de `packages/design/geometry/overlays.ts` et colorées par les tokens de
     `packages/design/themes.ts` — **aucun `<filter>` SVG obligatoire** ni animation infinie, afin
     de respecter `prefers-reduced-motion` et le budget **p95 < 16 ms/frame** sur mobile.
4. **Accessibilité (`W-07`, `P-08`)** : les puces sont de vrais `<button>` / `Pressable` avec
   `aria-pressed` (web) / `accessibilityState={{ selected }}` (natif), et le détail déplié est
   annoncé proprement par les lecteurs d'écran sans dépendre uniquement de la couleur sur le
   plateau (les coordonnées WXF/UCI des cases clés figurent dans le texte).

### 3.3 Stratégie i18n (8 langues, sans alourdir le bundle initial)

- Conformément à `AGENTS.md` §5.3, chaque libellé utilisateur est traduit réellement dans les
  8 langues (`fr`, `en`, `de`, `es`, `ru`, `zh-CN`, `zh-TW`, `vi`), vérifié à la compilation par
  un type strict `Record<SupportedLanguage, PatternTranslationCatalog>`.
- Pour ne pas grossir le dictionnaire UI principal (~308 Ko cumulés aujourd'hui) avec plusieurs
  centaines d'entrées ECCO/tactiques/finales, le catalogue de traductions des motifs vit dans un
  sous-module dédié `packages/core/i18n/patterns/`, chargé uniquement pour la langue active via un
  `switch (language)` d'`import()` ES statiques explicites (pattern supporté à la fois par **Vite**
  et par **Metro**, sans chemin dynamique ni `import.meta.glob`).
- Les quelques chaînes de structure UI (libellé du switch `ui.lab.aids.patternHints`, titres de
  section) restent dans `TranslationDictionary` principal.

---

## 4. Hygiène licences, provenance des données et conformité stores

Ce point conditionne directement la non-régression de la publication Google Play et de l'option
App Store (`docs/roadmap/current/multi-platform-roadmap.md` §0.3 et §7.2) :

1. **Interdictions strictes dans `packages/core/patterns`** :
   - aucun import ni conversion de `BOOK.DAT` (`xqbase/xqwlight`, GPL-2.0+), d'`opening_book.bin`
     sans licence, de fichiers `.obk`/`.xqf` issus de logiciels propriétaires (CCBridge, XieXie,
     Intella, Pikafish/Fairy-Stockfish) ou de recueils d'études contemporaines sous droit d'auteur ;
   - aucune copie de code GPL pour le SEE, les détecteurs de clouage ou les tablebases.
2. **Sources autorisées et traçabilité** :
   - **Coups d'ouverture et signatures de finales** : séquences de coups théoriques classiques et
     codes factuels ECCO (faits de jeu non protégeables), générés et vérifiés par script de tests
     sur `XiangqiGame` (`parsePgn` → `boardToFen` → `toPositionKey`), avec noms et descriptions
     rédigés originalement pour Xiangqi Forge ;
   - **Études et finales classiques** : traités historiques du domaine public (*Juzhizhong* 橘中秘
     1632, *Meihuapu* 梅花譜 XVIIᵉ s., *Shiqing Yamei* 適情雅趣 1570, *Baijupu* 百局象棋譜 1801) ;
   - **Référence algorithmique SEE** : implémentation propre en TypeScript ; si une portion de
     `packages/rust-engine/src/see.rs` (`co-tuong/engine` v0.8.2, licence MIT) est traduite
     directement, conserver l'attribution MIT déjà affichée dans `LicenseModal` ;
   - **En-tête de provenance obligatoire** dans `ecco-data.ts` et `endgame-data.ts` documentant la
     source exacte et le statut juridique de chaque jeu de données (contrôlable en revue et en CI).
3. **Confidentialité et taille des builds (`R-02`, §6.3)** :
   - zéro collecte de données, zéro appel réseau automatique → aucune modification du *Privacy
     Manifest* iOS ni de la fiche *Data Safety* Google Play ;
   - empreinte totale estimée (code + livre ECCO v1 + catalogue finales + locale active) :
     < 120 Ko brut (< 45 Ko gzip), mémoire vive < 2 Mo → impact négligeable sur les cibles §0.5 et
     §6.3 (< 60 Mo iOS, < 80 Mo Android, < 200 Mo RAM, bundle web initial inchangé grâce au
     chargement à la demande).

---

## 5. Contrat anti-dette avec la feuille de route multi-plateforme

Les contraintes ci-dessous sont intégrées dans `docs/roadmap/current/multi-platform-roadmap.md` pour être
respectées **pendant** les phases 0 à 4, sans implémenter les motifs à l'avance :

| Réf. roadmap | Décision à respecter pendant la refonte multi-plateforme | Dette technique évitée |
|---|---|---|
| **Phase 0 (`W-04`, `W-13`)** | Ne pas figer `--board-chrome` au pixel près sans prévoir que toute info d'analyse vit hors du cadre plateau ; ne rien ajouter aux motifs avant `G0`. | Refonte du layout paysage `844×390` et invalidation des captures `mobile-visual.spec.ts`. |
| **`C-00`** | Étendre la règle de provenance *clean-room* / licences permissives à toute donnée théorique embarquée dans `packages/*` (livres, finales, études). | Retrait d'urgence d'un catalogue contaminé GPL avant build Android/iOS. |
| **`C-02` (matériel)** | Unifier les constantes matérielles dans `packages/core/xiangqi-core` au lieu du doublon actuel `engine/fallback-evaluator.ts` (`PIECE_VALUES`) / `board-ui/captured-pieces.ts` (`PIECE_MATERIAL_VALUES`, `STARTING_PIECE_COUNTS`). | Import inversé ou divergence d'échelle entre SEE, finales, revue et UI. |
| **`C-02` (aides)** | Conserver `ANALYSIS_AIDS` et `aidsShownInMode` pilotés par données (tableau déclaratif + visibilité par mode), sans coder en dur « les 4 aides » dans les vues web/mobiles. | Modification en cascade des écrans `lab`, `analysis` et `botVsBot` sur deux apps. |
| **`C-02` (revue)** | Garder `ReviewedMove` extensible par codes structurés + paramètres (sur le modèle de `terminationCode`) plutôt que d'enfermer toute l'annotation dans une seule chaîne pré-rendue. | Réécriture de `game-review` web + mobile pour afficher `book`, tactiques et finales. |
| **`C-02` (i18n)** | Structurer `packages/core/i18n` pour autoriser des sous-catalogues typés par domaine chargés via `switch (lang)` d'`import()` ES statiques (compatible Vite **et** Metro). | Gonflement du bundle initial (`G1` ±5 %) ou incompatibilité avec le bundler Metro d'Expo. |
| **`C-03`** | Faire passer toute future préférence d'affichage persistée par le port `KeyValueStorage` + schéma Zod (les switches du `lab` restant en mémoire de session). | Accès direct à `localStorage` non portable sur MMKV. |
| **`C-06` / `C-17`** | Garder `UciTransport` strictement limité à l'UCI texte standard ; exposer sur `EngineEvaluation` la provenance utile (mode/famille de moteur ou indicateur fallback, sans supposer `pvMoves.length > 1`). Cette provenance doit permettre le **code couleur d'affichage du moteur qui calcule** : vert = moteur standard, rouge = évaluateur fallback, **orange = moteur Rust** (badge « réflexion », icône CPU et liseré de l'horloge — roadmap multiplateforme §2.5.1). | Couplage des motifs à un moteur particulier ou crash/faux négatifs sur `chessdb` et `rust`. |
| **`C-07`** | Conserver sur le contrat de session partagé `positionFens: readonly string[]` et un accès `O(1)` à l'état/coup par `ply` (déjà calculé par le cache incrémental de `useXiangqiGameSession`), ainsi que `getReliableEvaluations` / `getReliableEvaluationUpTo` séparés de `displayedEvaluation`. | Re-parsing PGN à chaque coup ou lecture erronée d'une évaluation d'affichage retardée. |
| **`C-08`** | Lors de l'extraction de `pv-arrow.ts` dans `packages/design/geometry`, découpler la fonction géométrique du type `EnginePvMove` (accepter `from`, `to`, trajectoire droite/L/voûte et style de rayon/anneau). | Duplication des calculs de trajectoire Cavalier/Canon/Tour pour les calques de motifs. |
| **`C-09`** | Ajouter dans `packages/design/themes.ts` une palette sémantique de tokens d'overlays/annotations au lieu des couleurs hexadécimales aujourd'hui codées en dur dans `BoardHighlights.tsx`. | Couleurs illisibles sur certains thèmes et double maintenance web / RNSVG. |
| **`C-11` & `N-05`** | Prévoir dans les renderers plateau web et `react-native-svg` un calque d'annotations générique `pointer-events: none`, vide par défaut (0 nœud rendu), sans dépendance obligatoire à `<filter>` SVG ni animation CSS continue. | Refactoring des deux plateaux, régression de `board-markup-parity` ou dépassement des 16 ms/frame RNSVG. |
| **`C-12`** | Interdire dans `packages/*` à la fois les imports UI/DOM/RN et les API spécifiques à un seul bundler (`import.meta.glob`, `require.context`). | Code de `packages/core` qui compile sous Vite mais casse sous Metro (ou l'inverse). |
| **`C-13` & `C-16`** | Déposer dans `packages/test-support` les positions de référence des cas limites Xiangqi (conseillers au palais, Général volant, écrans de canon, clouages, SEE) validées sur `packages/rust-engine`. | Divergence subtile de règles/SEE entre le moteur Rust et les futurs détecteurs TS. |
| **`ADR-011`, `P-03`–`P-06`** | Choisir sur mobile une architecture d'information (onglets ou accordéons + fiche repliable) extensible à une section « Motifs », 100 % tactile (≥ 44 px, zéro hover-only). | Écran d'analyse mobile figé sans place pour afficher ouvertures, tactiques ou finales. |
| **`P-12`** | Concevoir le mécanisme de consentement d'envoi de position à un service tiers de façon réutilisable par tout raccourci contextuel (dont la vérification ChessDB en finale). | Second flux de consentement divergent ou oubli de conformité confidentialité. |

---

## 6. Plan d'implémentation incrémental (post-roadmap)

Une fois la feuille de route multi-plateforme stabilisée (socle `G1` et application Android `G2`/`G4`
en place), livrer en **6 PRs courtes et indépendantes**, chacune verte sur Vitest, frontières,
lint/format, 8 langues et E2E :

1. **PR 1 — Socle `xiangqi-core` (`material`, `fen-symmetry`, `attacks`, SEE)**
   - Primitives pures, tests unitaires exhaustifs (dont symétries et cas limites Xiangqi) et
     validation croisée du SEE contre le corpus de `packages/test-support` / `packages/rust-engine`.
   - Aucun changement d'UI.
2. **PR 2 — Squelette `packages/core/patterns`, `phase.ts` et ouvertures (ECCO + formations)**
   - Livre ECCO v1 (provenance documentée, test d'intégrité de chaque entrée via `XiangqiGame`),
     formations par camp, sous-catalogue i18n 8 langues chargé à la demande, hook
     `usePositionPatterns`.
3. **PR 3 — Câblage des modes et UI Ouvertures (web puis mobile)**
   - Ajout de `patternHints` dans `analysis-aids.ts` et `LabAnalysisPanel`, affichage des puces
     d'ouverture en `analysis` / `lab` / `botVsBot`, absence vérifiée en `humanVsBot` et
     `humanVsHumanLocal`, tests Playwright (desktop, mobile, axe) et Maestro.
4. **PR 4 — Détecteur tactique (rayons, blocages, coups, *Shafa*, validation SEE/moteur) + overlays**
   - Factorisation de `isRealPieceSacrifice`, catalogue v1 des mats classiques, pipeline
     `validate.ts` testé sur les 5 profils de réponse moteur (dont PV à 1 coup), surbrillances à la
     demande via `packages/design/geometry` et `packages/design/themes.ts`.
   - Suite dédiée de **non-faux-positifs** (fausses fourchettes sur case défendue, clouages illégaux
     par Général volant, fausses découvertes réfutées par contre-échec).
5. **PR 5 — Détecteur de finales (*Canju*)**
   - Signatures matérielles canoniques (avec invariance G/D et inversion de camp), prédicats
     positionnels, verdicts théoriques traduits en 8 langues et raccourci optionnel vers ChessDB
     (`P-12`).
6. **PR 6 — Intégration `game-review` et `game-database`**
   - Étiquetage des coups théoriques (`book` + sortie de théorie), explications structurées des
     coups `!!`/`!`/`?`/`??` par les motifs détectés/manqués, signalement des bascules de verdict
     théorique en finale, et filtres dans le navigateur de parties.

---

## 7. Arbitrages produit ouverts (à trancher au lancement de la PR 2/3)

Ces questions n'ont **aucun impact** sur la feuille de route multi-plateforme tant que les
garde-fous du §5 sont respectés :

1. **Sous-filtres dans le Laboratoire** : un seul switch `patternHints` suffit-il en v1, ou faut-il
   un tiroir secondaire optionnel permettant de filtrer `opening` / `tactic` / `endgame` une fois
   le switch activé ?
2. **Profondeur du livre ECCO v1** : viser un premier palier resserré (~300 positions canoniques,
   grandes lignes sur 6–10 demi-coups, facile à traduire finement en 8 langues) puis enrichir par
   paliers, ou couvrir d'emblée ~800+ sous-variantes avec nommage hiérarchique composé ?
3. **Mode d'entraînement dédié (post-PR 6)** : opportunité d'un mode « Problèmes tactiques &
   Finales » interactif (séries de *Shafa* et de *Canju* classiques à résoudre contre le moteur)
   comme évolution produit ultérieure sur web et stores.
