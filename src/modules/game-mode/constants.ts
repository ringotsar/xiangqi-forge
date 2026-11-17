/**
 * Defines labels and capabilities for supported application game modes.
 *
 * @remarks
 * This is static mode metadata; runtime transition logic belongs to the
 * game-mode controller.
 *
 * @packageDocumentation
 */
import { GameMode, GameModeDefinition } from './types';

/** Labels and capabilities associated with each supported game mode. */
export const GAME_MODES: Record<GameMode, GameModeDefinition> = {
  analysis: {
    id: 'analysis',
    nameKey: 'gameMode.analysis',
    defaultName: 'Mode Analyse',
    badgeLabel: 'Analyse',
    description:
      'Revue de parties, navigation libre, importation PGN et étude avec Fairy-Stockfish',
    isLiveGame: false,
    hasBot: false,
    showsAnalysisAids: true,
  },
  humanVsBot: {
    id: 'humanVsBot',
    nameKey: 'gameMode.humanVsBot',
    defaultName: 'Joueur vs Ordinateur (PvE)',
    badgeLabel: 'vs IA',
    description: 'Partie en direct contre le moteur Fairy-Stockfish avec difficulté réglable',
    isLiveGame: true,
    hasBot: true,
    showsAnalysisAids: false,
  },
  humanVsHumanLocal: {
    id: 'humanVsHumanLocal',
    nameKey: 'gameMode.humanVsHumanLocal',
    defaultName: 'Joueur vs Joueur (PvP)',
    badgeLabel: 'PvP Local',
    description: 'Affrontement à deux joueurs en local sur le même échiquier',
    isLiveGame: true,
    hasBot: false,
    showsAnalysisAids: false,
  },
  botVsBot: {
    id: 'botVsBot',
    nameKey: 'gameMode.botVsBot',
    defaultName: 'Ordinateur vs Ordinateur (IA vs IA)',
    badgeLabel: 'IA vs IA',
    description: "Démonstration autonome où deux moteurs Fairy-Stockfish s'affrontent",
    isLiveGame: true,
    hasBot: true,
    showsAnalysisAids: true,
  },
  lab: {
    id: 'lab',
    nameKey: 'gameMode.lab',
    defaultName: 'Laboratoire',
    badgeLabel: 'Labo',
    description: 'Partie contre un adversaire dont on règle soi-même la recherche',
    isLiveGame: true,
    hasBot: true,
    showsAnalysisAids: false,
  },
};
