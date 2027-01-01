/**
 * Action rows of the moves tab of the mobile board sheet: game review and PGN
 * export/import, playback speed selector, and the match-management shortcuts
 * (reconfigure, mutual draw fallback) shown while playing.
 *
 * @remarks
 * Extracted from `MobileBoardSheet.tsx` (issue #347, lot 6). Every visible
 * condition (analysis mode, ended match, …) is resolved by the sheet and
 * passed as a plain boolean; this component only lays the buttons out.
 *
 * @packageDocumentation
 */
import { BookOpen, Download, FastForward, Handshake, Sparkles, Upload, Wrench } from 'lucide-react';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';
import { useI18n } from '../i18n';

/** Props of the moves-tab action rows. */
export interface MobileSheetMovesActionsProps {
  readonly isLocal: boolean;
  readonly totalPlies: number;
  readonly isReviewLoading: boolean;
  /** True while the humanVsBot match is paused: review stays locked too. */
  readonly isHumanVsBotPaused: boolean;
  readonly showDatabaseAndImport: boolean;
  readonly showPlaybackSpeed: boolean;
  readonly showSheetReconfigure: boolean;
  readonly showMutualDrawFallback: boolean;
  readonly canOfferDraw: boolean;
  readonly playbackSpeed: number;
  readonly onSpeedChange: (speedMs: number) => void;
  readonly onStartReview: () => void;
  readonly onDownloadPgn: () => void;
  readonly onOpenDatabase: () => void;
  readonly onOpenImport: () => void;
  readonly onReconfigure: () => void;
  readonly onOfferDraw: () => void;
  /** Closes the sheet, then runs the modal opener (order matters). */
  readonly openModalAndCloseSheet: (openModal: () => void) => void;
}

const PLAYBACK_SPEEDS = [
  { value: 600, labelKey: 'gameControls.speedFast' },
  { value: 1200, labelKey: 'gameControls.speedNormal' },
  { value: 2000, labelKey: 'gameControls.speedSlow' },
  { value: 3000, labelKey: 'gameControls.speedAnalysis' },
] as const;

const UTILITY_BUTTON_CLASS =
  'min-h-11 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors';

/** Utility row and match-management shortcuts of the sheet moves tab. */
export function MobileSheetMovesActions(props: MobileSheetMovesActionsProps) {
  const { t } = useI18n();
  const {
    isLocal,
    totalPlies,
    isReviewLoading,
    isHumanVsBotPaused,
    showDatabaseAndImport,
    showPlaybackSpeed,
    showSheetReconfigure,
    showMutualDrawFallback,
    canOfferDraw,
    playbackSpeed,
    onSpeedChange,
    onStartReview,
    onDownloadPgn,
    onOpenDatabase,
    onOpenImport,
    onReconfigure,
    onOfferDraw,
    openModalAndCloseSheet,
  } = props;

  return (
    <>
      {/* Compact utility row: review, PGN export/import, playback speed */}
      <div className="flex flex-wrap items-center gap-2">
        {totalPlies > 0 && (
          <button
            type="button"
            data-testid="btn-start-game-review-table"
            onClick={() => openModalAndCloseSheet(onStartReview)}
            disabled={isReviewLoading || isHumanVsBotPaused}
            className="min-h-11 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{t('ui.app.review')}</span>
          </button>
        )}

        {totalPlies > 0 && (
          <button
            type="button"
            data-testid="btn-sheet-download-pgn"
            onClick={onDownloadPgn}
            className={UTILITY_BUTTON_CLASS}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>PGN</span>
          </button>
        )}

        {showDatabaseAndImport && (
          <>
            <button
              type="button"
              data-testid="btn-sheet-open-database"
              onClick={() => openModalAndCloseSheet(onOpenDatabase)}
              className={UTILITY_BUTTON_CLASS}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t('ui.sidebar.memorableGames')}</span>
            </button>
            <button
              type="button"
              data-testid="btn-sheet-open-import"
              onClick={() => openModalAndCloseSheet(onOpenImport)}
              className={UTILITY_BUTTON_CLASS}
            >
              <Upload className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" />
              <span>{t('ui.sidebar.loadPgn')}</span>
            </button>
          </>
        )}

        {showPlaybackSpeed && (
          <div className="ml-auto flex items-center gap-1.5 min-h-11 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <FastForward
              className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0"
              aria-hidden="true"
            />
            <select
              data-testid="select-playback-speed"
              value={playbackSpeed}
              onChange={(event) => onSpeedChange(Number(event.target.value))}
              aria-label={t('gameControls.speedTooltip')}
              className={`min-h-11 bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 ${FOCUS_OUTLINE_CLASS} cursor-pointer`}
            >
              {PLAYBACK_SPEEDS.map((speed) => (
                <option
                  key={speed.value}
                  value={speed.value}
                  className="bg-white dark:bg-slate-900"
                >
                  {t(speed.labelKey)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Match management shortcuts when playing (reconfigure -> setup, mutual draw fallback) */}
      {(showSheetReconfigure || showMutualDrawFallback) && (
        <div className="flex flex-wrap items-center gap-2">
          {showSheetReconfigure && (
            <button
              type="button"
              data-testid="human-vs-human-local-reconfigure-btn"
              onClick={() => openModalAndCloseSheet(onReconfigure)}
              className="min-h-11 flex-1 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>{t('humanVsHumanLocal.newGame')}</span>
            </button>
          )}

          {showMutualDrawFallback && (
            <button
              type="button"
              data-testid={isLocal ? 'btn-local-draw' : 'solo-draw-btn'}
              onClick={() => openModalAndCloseSheet(onOfferDraw)}
              disabled={!canOfferDraw}
              className="min-h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
            >
              <Handshake className="w-3.5 h-3.5 shrink-0" />
              <span>{isLocal ? t('humanVsHumanLocal.offerDraw') : t('soloGame.offerDraw')}</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
