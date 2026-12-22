/**
 * Presents the current appearance and actions at the bottom of the theme dialog.
 *
 * @remarks
 * Theme state and translations come from their existing contexts. Invisible
 * alternatives reserve room for every localized board and piece combination.
 *
 * @packageDocumentation
 */
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';
import { useBoardPieceTheme } from './board-theme-context';
import { ThemePreviewMini } from './ThemePreviewMini';
import { ALL_PRESETS, BOARD_THEMES, PIECE_THEMES, getPreset } from './themes';

/** Shows the selected appearance, coordinates switch, and close action. */
export function ThemeSelectorFooter() {
  const { t } = useI18n();
  const {
    themeState,
    currentBoardTheme,
    currentPieceTheme,
    showCoordinates,
    toggleCoordinates,
    closePopover,
  } = useBoardPieceTheme();
  const currentPreset = themeState.presetId ? getPreset(themeState.presetId) : null;
  const boardName = (id: string) => t(`themeModal.boards.${id}.name`);
  const pieceName = (id: string) => t(`themeModal.pieces.${id}.name`);

  return (
    <div
      data-testid="theme-footer"
      className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex w-full items-center gap-3 sm:w-auto sm:flex-1 sm:min-w-0">
        <ThemePreviewMini boardTheme={currentBoardTheme} pieceTheme={currentPieceTheme} size={36} />
        <div className="min-w-0 flex-1 text-xs">
          <div className="grid font-semibold text-slate-800 dark:text-slate-200">
            <span data-testid="theme-footer-status" className="col-start-1 row-start-1">
              {themeState.category === 'personalized'
                ? t('themeModal.personalizedActive')
                : currentPreset
                  ? t(`themeModal.presets.${currentPreset.id}.name`)
                  : ''}
            </span>
            {[
              ...ALL_PRESETS.map((preset) => t(`themeModal.presets.${preset.id}.name`)),
              t('themeModal.personalizedActive'),
            ].map((name, index) => (
              <span key={index} aria-hidden="true" className="invisible col-start-1 row-start-1">
                {name}
              </span>
            ))}
          </div>
          <div className="grid text-[10px] text-slate-500 dark:text-slate-400">
            <span data-testid="theme-footer-details" className="col-start-1 row-start-1">
              {t('themeModal.boardLabel')} :{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {boardName(currentBoardTheme.id)}
              </span>{' '}
              • {t('themeModal.piecesLabel')} :{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {pieceName(currentPieceTheme.id)}
              </span>
            </span>
            {Object.values(BOARD_THEMES).flatMap((board) =>
              Object.values(PIECE_THEMES).map((piece) => (
                <span
                  key={`${board.id}-${piece.id}`}
                  aria-hidden="true"
                  className="invisible col-start-1 row-start-1"
                >
                  {t('themeModal.boardLabel')} :{' '}
                  <span className="font-medium">{boardName(board.id)}</span> •{' '}
                  {t('themeModal.piecesLabel')} :{' '}
                  <span className="font-medium">{pieceName(piece.id)}</span>
                </span>
              )),
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs">
        <button
          type="button"
          data-testid="theme-toggle-coordinates"
          role="switch"
          aria-checked={showCoordinates}
          onClick={toggleCoordinates}
          className={`relative inline-flex h-4 w-7 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${FOCUS_OUTLINE_CLASS} ${
            showCoordinates ? 'bg-red-600' : 'bg-slate-300 dark:bg-slate-600'
          }`}
          title={
            showCoordinates ? t('gameControls.hideCoordinates') : t('gameControls.showCoordinates')
          }
        >
          <span
            className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
              showCoordinates ? 'translate-x-3' : 'translate-x-0'
            }`}
          />
        </button>
        <label
          htmlFor="theme-coordinates-toggle"
          className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 select-none cursor-pointer"
        >
          {t('themeModal.showCoordinates')}
        </label>
      </div>

      <button
        type="button"
        onClick={closePopover}
        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-900/30"
      >
        {t('themeModal.done')}
      </button>
    </div>
  );
}
