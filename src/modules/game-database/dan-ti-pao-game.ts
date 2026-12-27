/**
 * The reference game loaded by default at startup (Dan Ti Pao vs Zhong Pao).
 *
 * @remarks
 * Kept in its own module, apart from `memorable-games-data.ts`, so the game
 * session can import the default PGN without pulling the whole built-in
 * catalog into the entry chunk: the catalog is only fetched with the lazy
 * database browser. `MEMORABLE_GAMES_DATA` reuses this exact record, so the
 * default game and the catalog entry can never drift apart.
 *
 * @packageDocumentation
 */
import type { GameEntry } from '@xiangqi-forge/core/game-database';

/** Reference Game A: Dan Ti Pao (preserved for backward compatibility at index 0 of samples). */
export const DAN_TI_PAO_GAME: GameEntry = {
  id: 'dan-ti-pao-classic',
  title: 'Dan Ti Pao contre Zhong Pao',
  shortTitle: 'Dan Ti Pao vs Zhong Pao',
  chineseTitle: '单提马对中炮',
  year: 2023,
  period: 'Moderne (2023)',
  category: 'historical-duel',
  categoryLabel: 'Ouverture théorique',
  redPlayer: 'Li Laiqun',
  blackPlayer: 'Hu Ronghua',
  result: '1-0',
  resultLabel: 'Victoire des Rouges (1-0)',
  event: 'Championnat National de Xiangqi',
  site: 'Guangzhou',
  date: '2023.05.12',
  shortDescription: 'Ouverture classique canon central contre défense cheval unilatéral.',
  context: "Duel d'anthologie d'ouverture entre les légendes Li Laiqun et Hu Ronghua.",
  configuration:
    "Canon central rouge (Zhong Pao) contre la défense du cheval isolé sur l'aile (Dan Ti Pao).",
  historicalSignificance:
    "Étude canonique des déséquilibres dynamiques en début de partie entre deux des plus grands théoriciens de l'histoire.",
  longDescription: `### Contexte
Confrontation théorique de haut vol au Championnat National de Xiangqi illustrant le choc d'ouvertures entre le canon central offensif et la défense élastique du cheval unilatéral.

### Configuration
- **Blancs/Rouges** : Li Laiqun (Elo 2610)
- **Noirs** : Hu Ronghua (Elo 2680)

### Portée théorique
Référence absolue pour comprendre la gestion des colonnes semi-ouvertes et l'avance des pions de cavalerie (P3+1 / P7+1) face au déploiement du chariot en 2e traverse.`,
  tags: ['Ouverture', 'Dan Ti Pao', 'Zhong Pao', 'Li Laiqun', 'Hu Ronghua'],
  pgn: `[Event "Championnat National de Xiangqi"]
[Site "Guangzhou"]
[Date "2023.05.12"]
[Round "3"]
[Red "Li Laiqun"]
[WhiteElo "2610"]
[Black "Hu Ronghua"]
[BlackElo "2680"]
[Result "1-0"]

1. C2.5 {Ouverture Zhong Pao (Canon central) attaquant le pion central noir} H8+7
2. H2+3 {Développement naturel du cavalier rouge} R9+1 {Déploiement du chariot noir pour contrôler la 2e traverse}
( 2... H2+3 3. R1+1 )
3. R1.2 R9.4 
4. H8+7 H2+3
5. P3+1 {Avance du pion pour libérer la trajectoire du cavalier} P3+1
6. R2+4 C8.9
7. P7+1 P7+1
8. R2+2 C9+4 {Contre-attaque du canon noir}
9. R2.3 1-0`,
  isMemorable: false,
  featured: false,
};
