/**
 * Personalized tab of the appearance window: independent board and piece pickers.
 *
 * @remarks
 * Presentational sub-panel of the theme selector. It reads and writes the
 * theme context directly and owns no popover state; the parent keeps tab
 * selection and dialog behavior.
 *
 * @packageDocumentation
 */
import { Check, CircleDot, Compass, Layers, Sparkles } from 'lucide-react';
import { BOARD_THEMES, PIECE_THEMES } from './themes';
import { useBoardPieceTheme } from './board-theme-context';
import { ThemePreviewMini } from './ThemePreviewMini';
import { useThemeLabels } from './theme-selector-labels';
import { useI18n } from '../i18n';

/** Lets the user mix a board theme and a piece theme independently. */
export function ThemePersonalizedPanel() {
  const { themeState, currentBoardTheme, currentPieceTheme, setBoardTheme, setPieceTheme } =
    useBoardPieceTheme();
  const { t } = useI18n();
  const { getBoardName, getPieceName } = useThemeLabels();
  const boardThemesList = Object.values(BOARD_THEMES);
  const pieceThemesList = Object.values(PIECE_THEMES);

  return (
    <div className="space-y-5">
      <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex items-center gap-2.5">
        <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
        <p className="text-xs text-amber-900 dark:text-amber-200 leading-snug">
          {t('themeModal.personalizedHelp')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Column 1: Board Theme Picker */}
        <div data-testid="theme-picker-board" className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              <span>{t('themeModal.boardTheme')}</span>
            </h4>
            <span
              data-testid="theme-board-current"
              className="text-[11px] font-semibold text-red-600 dark:text-red-400"
            >
              {getBoardName(currentBoardTheme)}
            </span>
          </div>

          <div className="space-y-1.5">
            {boardThemesList.map((board) => {
              const isCurrent = themeState.boardThemeId === board.id;
              return (
                <button
                  type="button"
                  data-testid={`theme-board-${board.id}`}
                  key={board.id}
                  onClick={() => setBoardTheme(board.id)}
                  className={`w-full text-left p-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                    isCurrent
                      ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 dark:border-amber-600 text-slate-900 dark:text-white font-medium shadow-xs'
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Color Swatch Pill */}
                    <div
                      className="w-7 h-7 rounded-md border flex-shrink-0 shadow-xs"
                      style={{
                        background: `linear-gradient(135deg, ${board.bgGradient[0]} 0%, ${board.bgGradient[2]} 100%)`,
                        borderColor: board.boardBorder,
                      }}
                    />
                    <div>
                      <div data-testid="theme-board-name" className="text-xs font-semibold">
                        {getBoardName(board)}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {board.category === 'chinese'
                          ? t('themeModal.styleChinese')
                          : board.category === 'western'
                            ? t('themeModal.styleWestern')
                            : t('themeModal.styleFantasy')}
                      </div>
                    </div>
                  </div>

                  {isCurrent ? (
                    <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 stroke-[2.5]" />
                  ) : (
                    <CircleDot className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Column 2: Piece Theme Picker */}
        <div data-testid="theme-picker-piece" className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-red-500" />
              <span>{t('themeModal.pieceTheme')}</span>
            </h4>
            <span
              data-testid="theme-piece-current"
              className="text-[11px] font-semibold text-red-600 dark:text-red-400"
            >
              {getPieceName(currentPieceTheme)}
            </span>
          </div>

          <div className="space-y-1.5">
            {pieceThemesList.map((piece) => {
              const isCurrent = themeState.pieceThemeId === piece.id;
              return (
                <button
                  type="button"
                  data-testid={`theme-piece-${piece.id}`}
                  key={piece.id}
                  onClick={() => setPieceTheme(piece.id)}
                  className={`w-full text-left p-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between ${
                    isCurrent
                      ? 'bg-red-50/80 dark:bg-red-950/40 border-red-500 dark:border-red-600 text-slate-900 dark:text-white font-medium shadow-xs'
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Dual piece token preview */}
                    <ThemePreviewMini
                      boardTheme={currentBoardTheme}
                      pieceTheme={piece}
                      size={36}
                      showDualPiece={true}
                    />
                    <div>
                      <div data-testid="theme-piece-name" className="text-xs font-semibold">
                        {getPieceName(piece)}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {piece.styleMode === 'traditional'
                          ? t('themeModal.traditionalChars')
                          : piece.styleMode === 'western'
                            ? t('themeModal.wxfNotation')
                            : piece.iconSet === 'child-drawing'
                              ? t('themeModal.childDrawing')
                              : t('themeModal.chessIcons')}
                      </div>
                    </div>
                  </div>

                  {isCurrent ? (
                    <Check className="w-4 h-4 text-red-600 dark:text-red-400 stroke-[2.5]" />
                  ) : (
                    <CircleDot className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
