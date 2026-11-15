/**
 * Renders player, game-mode, and current-position context above the board.
 *
 * @remarks
 * Game status and player data are supplied by the application coordinator;
 * this component does not decide game outcomes.
 *
 * @packageDocumentation
 */
import React from 'react';
import { PgnMetadata } from '../xiangqi-core/types';
import { Award, Calendar } from 'lucide-react';
import { useI18n } from '../i18n';

/** Game metadata and status displayed above the board. */
export interface GameContextBarProps {
  metadata: PgnMetadata;
  className?: string | undefined;
}

/** Displays the active game's mode, players, and contextual status. */
export const GameContextBar: React.FC<GameContextBarProps> = ({
  metadata,
  className = '',
}) => {
  const { t } = useI18n();

  const eventName = metadata.event && metadata.event !== '?' ? metadata.event : 'Partie de Xiangqi';
  const hasSite = metadata.site && metadata.site !== '?';
  const hasRound = metadata.round && metadata.round !== '?';
  const hasDate = metadata.date && metadata.date !== '????.??.??';
  const hasResult = metadata.result && metadata.result !== '?';

  return (
    <div
      data-testid="game-context-bar"
      className={`w-full bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 transition-colors ${className}`}
    >
      {/* Event, Site, Round Details */}
      <div className="flex items-center gap-2 flex-wrap min-w-0">
        <Award className="w-4 h-4 text-amber-500 flex-shrink-0" />
        <span className="font-bold text-slate-800 dark:text-slate-100 truncate max-w-[280px] sm:max-w-none">
          {eventName}
        </span>
        {hasSite && (
          <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <span>•</span>
            <span>{metadata.site}</span>
          </span>
        )}
        {hasRound && (
          <span className="text-slate-500 dark:text-slate-400">
            {`(${t('gameContext.round', 'Ronde {round}').replace('{round}', metadata.round)})`}
          </span>
        )}
      </div>

      {/* Date & Game Result Tag */}
      <div className="flex items-center gap-2.5 font-mono text-[11px] flex-shrink-0 ml-auto">
        {hasDate && (
          <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Calendar className="w-3 h-3 text-slate-400" />
            <span>{metadata.date}</span>
          </span>
        )}
        {hasResult && (
          <span
            data-testid="game-context-result"
            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border border-slate-200 dark:border-slate-700 shadow-2xs tracking-wider"
          >
            {metadata.result}
          </span>
        )}
      </div>
    </div>
  );
};
