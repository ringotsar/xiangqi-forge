/**
 * Options tab of the mobile board sheet: match reconfiguration (locked while
 * the humanVsBot match is paused), general settings entry, sound switch and
 * board flip.
 *
 * @remarks
 * Extracted from `MobileBoardSheet.tsx` (issue #347, lot 6). The sound state
 * stays owned by the sheet's audio hook; this panel only renders it.
 *
 * @packageDocumentation
 */
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../i18n';

/** Props of the sheet options panel. */
export interface MobileSheetOptionsPanelProps {
  /** Solo/lab match in progress: the reconfigure button is offered. */
  readonly showReconfigureButton: boolean;
  /** True while the humanVsBot match is paused: match reconfiguration stays locked (PMB-07). */
  readonly isHumanVsBotPaused: boolean;
  readonly soundEnabled: boolean;
  readonly onToggleSound: () => void;
  readonly canFlipBoard: boolean;
  readonly isFlipped: boolean;
  readonly onFlipBoard: () => void;
  readonly onReconfigure: () => void;
  readonly onOpenAnalysisSettings: () => void;
  /** Closes the sheet, then runs the modal opener (order matters). */
  readonly openModalAndCloseSheet: (openModal: () => void) => void;
}

const ROW_CLASS =
  'min-h-11 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-left text-xs font-bold text-slate-800 dark:text-slate-200';

/** Options tab content of the mobile board sheet. */
export function MobileSheetOptionsPanel(props: MobileSheetOptionsPanelProps) {
  const { t } = useI18n();
  const {
    showReconfigureButton,
    isHumanVsBotPaused,
    soundEnabled,
    onToggleSound,
    canFlipBoard,
    isFlipped,
    onFlipBoard,
    onReconfigure,
    onOpenAnalysisSettings,
    openModalAndCloseSheet,
  } = props;

  return (
    <div className="flex flex-col gap-2.5">
      {showReconfigureButton && (
        <>
          <button
            type="button"
            data-testid="solo-start-btn"
            onClick={() => openModalAndCloseSheet(onReconfigure)}
            disabled={isHumanVsBotPaused}
            aria-describedby={isHumanVsBotPaused ? 'options-reconfigure-locked' : undefined}
            className="min-h-11 w-full px-3 rounded-xl text-left text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 disabled:opacity-40"
          >
            {t('humanVsHumanLocal.newGame')}
          </button>
          {isHumanVsBotPaused && (
            <p id="options-reconfigure-locked" className="text-xs text-text-secondary">
              {t('ui.board.pauseSettingsLocked')}
            </p>
          )}
        </>
      )}

      <button
        type="button"
        data-testid="mobile-open-general-settings"
        onClick={() => openModalAndCloseSheet(onOpenAnalysisSettings)}
        className={ROW_CLASS}
      >
        {t('ui.sidebar.generalSettings')}
      </button>

      {/* Sound switch */}
      <button
        type="button"
        role="switch"
        aria-checked={soundEnabled}
        data-testid="btn-toggle-sound"
        data-sound-enabled={soundEnabled ? 'true' : 'false'}
        onClick={onToggleSound}
        className="min-h-11 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
      >
        <span className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" />
          )}
          {soundEnabled ? t('gameControls.soundOn') : t('gameControls.soundOff')}
        </span>
        <span
          aria-hidden="true"
          className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
            soundEnabled ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform mt-0.5 ${
              soundEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>

      {/* Flip board (only in analysis & botVsBot — never during human games) */}
      {canFlipBoard && (
        <button
          type="button"
          data-testid="btn-sheet-flip-board"
          onClick={onFlipBoard}
          className="min-h-11 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            {t('gameControls.flipBoard')}
          </span>
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
            {isFlipped ? t('moveHistory.black') : t('moveHistory.red')}
          </span>
        </button>
      )}
    </div>
  );
}
