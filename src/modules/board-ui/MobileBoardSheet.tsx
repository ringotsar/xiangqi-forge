/**
 * Superimposed mobile bottom sheet for secondary board panels (D11 / W-17).
 *
 * Built on {@link ModalShell} (focus trap, Escape, backdrop tap close, body scroll lock)
 * and capped at `78dvh` with strictly internal scrolling (`overscroll-behavior: contain`)
 * so opening move history, evaluation graph/MultiPV, Laboratory aids, game review, or
 * display options never expands or scrolls the underlying `100dvh` board shell.
 *
 * @packageDocumentation
 */

import React from 'react';
import type { EngineEvaluation, EngineSettings, EngineStatus } from '@xiangqi-forge/core/engine';
import type {
  AnalysisAid,
  AnalysisAidSwitches,
  GameMode,
  MatchStatus,
} from '@xiangqi-forge/core/game-mode';
import type { GameReviewData } from '@xiangqi-forge/core/game-review';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { PieceStyleMode } from './types';
import {
  Activity,
  BookOpen,
  Compass,
  Download,
  FastForward,
  Handshake,
  List,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { LabAnalysisPanel } from '../game-mode/LabAnalysisPanel';
import { GameReviewBanner } from '../game-review/GameReviewBanner';
import { useI18n } from '../i18n';
import { useXiangqiAudio } from '../audio';
import { useBoardPieceTheme } from './board-theme-context';
import { DarkModeToggle } from './DarkModeToggle';
import { LanguageSelector } from './LanguageSelector';
import { EngineBanner } from './EngineBanner';
import { EvaluationGraph } from './EvaluationGraph';
import { GameContextBar } from './GameContextBar';
import type { MobileSheetTab } from './MobileBoardActionBar';
import { ModalShell } from './ModalShell';
import { MoveHistoryTable } from './MoveHistoryTable';

export interface MobileBoardSheetProps {
  isOpen: boolean;
  activeTab: MobileSheetTab;
  onSelectTab: (tab: MobileSheetTab) => void;
  onClose: () => void;
  gameMode: GameMode;
  matchStatus: MatchStatus;
  styleMode: PieceStyleMode;
  aids: AnalysisAidSwitches;
  labAids: AnalysisAidSwitches;
  onLabAidChange: (aid: AnalysisAid, on: boolean) => void;
  onOpenAnalysisSettings: () => void;
  onOpenCustomOpponent: () => void;
  onReconfigure: () => void;
  canOfferDraw: boolean;
  canClaim60MovesDraw: boolean;
  onOfferDraw: () => void;
  parsedPgn: ParsedPgn;
  mainLine: PgnMoveNode[];
  currentPly: number;
  totalPlies: number;
  onSelectPly: (ply: number) => void;
  onAnnotateMove: (ply: number, glyph: string | null) => void;
  playbackSpeed: number;
  onSpeedChange: (speedMs: number) => void;
  evaluation: EngineEvaluation | null;
  engineStatus: EngineStatus;
  engineSettings: EngineSettings;
  evalHistory: (number | null)[];
  gameReviewData: GameReviewData | null;
  isGameReviewBannerVisible: boolean;
  isReviewLoading: boolean;
  redName: string;
  blackName: string;
  onStartReview: () => void;
  onOpenReviewSummary: () => void;
  onDismissReviewBanner: () => void;
  onDownloadPgn: () => void;
  onOpenDatabase: () => void;
  onOpenImport: () => void;
  canFlipBoard: boolean;
  isFlipped: boolean;
  onFlipBoard: () => void;
}

const PLAYBACK_SPEEDS = [
  { value: 600, labelKey: 'gameControls.speedFast' },
  { value: 1200, labelKey: 'gameControls.speedNormal' },
  { value: 2000, labelKey: 'gameControls.speedSlow' },
  { value: 3000, labelKey: 'gameControls.speedAnalysis' },
] as const;

/**
 * Tabbed mobile bottom sheet keeping every secondary board feature one tap away.
 */
export const MobileBoardSheet: React.FC<MobileBoardSheetProps> = ({
  isOpen,
  activeTab,
  onSelectTab,
  onClose,
  gameMode,
  matchStatus,
  styleMode,
  aids,
  labAids,
  onLabAidChange,
  onOpenAnalysisSettings,
  onOpenCustomOpponent,
  onReconfigure,
  canOfferDraw,
  canClaim60MovesDraw,
  onOfferDraw,
  parsedPgn,
  mainLine,
  currentPly,
  totalPlies,
  onSelectPly,
  onAnnotateMove,
  playbackSpeed,
  onSpeedChange,
  evaluation,
  engineStatus,
  engineSettings,
  evalHistory,
  gameReviewData,
  isGameReviewBannerVisible,
  isReviewLoading,
  redName,
  blackName,
  onStartReview,
  onOpenReviewSummary,
  onDismissReviewBanner,
  onDownloadPgn,
  onOpenDatabase,
  onOpenImport,
  canFlipBoard,
  isFlipped,
  onFlipBoard,
}) => {
  const { t } = useI18n();
  const {
    showCoordinates,
    toggleCoordinates,
    openPopover: openThemePopover,
  } = useBoardPieceTheme();
  const { soundEnabled, toggleSound } = useXiangqiAudio();

  const hasAnalysisTab = aids.engineBanner || aids.evaluationGraph;
  const hasAidsTab = gameMode === 'lab';
  const availableTabs: Array<{ id: MobileSheetTab; label: string; icon: React.ReactNode }> = [
    { id: 'moves', label: t('ui.board.movesTab'), icon: <List className="w-3.5 h-3.5" /> },
  ];
  if (hasAnalysisTab) {
    availableTabs.push({
      id: 'analysis',
      label: t('ui.board.analysisTab'),
      icon: <Activity className="w-3.5 h-3.5" />,
    });
  }
  if (hasAidsTab) {
    availableTabs.push({
      id: 'aids',
      label: t('ui.board.aidsTab'),
      icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
    });
  }
  availableTabs.push({
    id: 'options',
    label: t('ui.board.optionsTab'),
    icon: <Compass className="w-3.5 h-3.5" />,
  });

  // Fall back safely to 'moves' if the user disables all aids while viewing 'analysis'.
  const resolvedTab = availableTabs.some((tab) => tab.id === activeTab) ? activeTab : 'moves';

  const isSoloOrLab = gameMode === 'humanVsBot' || gameMode === 'lab';
  const isLocal = gameMode === 'humanVsHumanLocal';
  const isInteractiveMatch = isSoloOrLab || isLocal;
  const showSheetReconfigure = isInteractiveMatch && matchStatus === 'playing';
  const showMutualDrawFallback =
    isInteractiveMatch && matchStatus === 'playing' && canClaim60MovesDraw;

  const handleOpenModalAndCloseSheet = (openModal: () => void) => {
    onClose();
    openModal();
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      testId="mobile-board-sheet"
      labelledBy="mobile-board-sheet-title"
      align="responsive"
      backdropClassName="bg-slate-950/60 backdrop-blur-xs"
      panelClassName="w-full sm:max-w-lg max-h-[78dvh] bg-white dark:bg-slate-900 border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden pb-[var(--safe-bottom)]"
    >
      {/* Header */}
      <div className="px-3.5 pt-2.5 pb-2 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-1.5 h-4 rounded-full bg-red-600 dark:bg-red-500 shrink-0"
            aria-hidden="true"
          />
          <h2
            id="mobile-board-sheet-title"
            className="text-sm font-extrabold text-slate-900 dark:text-white truncate"
          >
            {t('ui.board.sheetTitle')}
          </h2>
          <span className="text-xs font-mono text-slate-600 dark:text-slate-400 shrink-0">
            {currentPly}/{totalPlies}
          </span>
        </div>

        <button
          type="button"
          data-testid="btn-close-mobile-sheet"
          onClick={onClose}
          className="w-11 h-11 -mr-1.5 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          aria-label={t('themeModal.close')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode-aware segmented tabs */}
      <div
        role="tablist"
        aria-label={t('ui.board.sheetTitle')}
        className="px-3 py-1.5 bg-slate-50/80 dark:bg-slate-950/50 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-1 shrink-0"
      >
        {availableTabs.map((tab) => {
          const isSelected = tab.id === resolvedTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`mobile-sheet-tab-${tab.id}`}
              data-testid={`mobile-sheet-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`mobile-sheet-panel-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-11 flex-1 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors select-none ${
                isSelected
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Internal-only scroll body */}
      <div
        role="tabpanel"
        id={`mobile-sheet-panel-${resolvedTab}`}
        aria-labelledby={`mobile-sheet-tab-${resolvedTab}`}
        data-testid="mobile-board-sheet-body"
        className="flex-1 min-h-0 overflow-y-auto modal-scroll overscroll-contain p-3 flex flex-col gap-3"
      >
        {resolvedTab === 'moves' && (
          <>
            {!isSoloOrLab && <GameContextBar metadata={parsedPgn.metadata} />}

            {gameMode === 'analysis' && isGameReviewBannerVisible && gameReviewData && (
              <GameReviewBanner
                review={gameReviewData}
                currentPly={currentPly}
                totalPlies={totalPlies}
                onSelectPly={onSelectPly}
                onOpenFullSummary={() => handleOpenModalAndCloseSheet(onOpenReviewSummary)}
                onDismiss={onDismissReviewBanner}
                redName={redName}
                blackName={blackName}
              />
            )}

            {/* Compact utility row: review, PGN export/import, playback speed */}
            <div className="flex flex-wrap items-center gap-2">
              {totalPlies > 0 && (
                <button
                  type="button"
                  data-testid="btn-start-game-review-table"
                  onClick={() => handleOpenModalAndCloseSheet(onStartReview)}
                  disabled={isReviewLoading}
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
                  className="min-h-11 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>PGN</span>
                </button>
              )}

              {gameMode === 'analysis' && (
                <>
                  <button
                    type="button"
                    data-testid="btn-sheet-open-database"
                    onClick={() => handleOpenModalAndCloseSheet(onOpenDatabase)}
                    className="min-h-11 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{t('ui.sidebar.memorableGames')}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="btn-sheet-open-import"
                    onClick={() => handleOpenModalAndCloseSheet(onOpenImport)}
                    className="min-h-11 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" />
                    <span>{t('ui.sidebar.loadPgn')}</span>
                  </button>
                </>
              )}

              {(gameMode === 'analysis' || matchStatus === 'ended') && (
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
                    className="min-h-11 bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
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
                    data-testid={
                      isLocal ? 'human-vs-human-local-reconfigure-btn' : 'solo-start-btn'
                    }
                    onClick={() => handleOpenModalAndCloseSheet(onReconfigure)}
                    className="min-h-11 flex-1 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isLocal ? t('humanVsHumanLocal.newGame') : t('soloGame.changeBot')}
                    </span>
                  </button>
                )}

                {showMutualDrawFallback && (
                  <button
                    type="button"
                    data-testid={isLocal ? 'btn-local-draw' : 'solo-draw-btn'}
                    onClick={() => handleOpenModalAndCloseSheet(onOfferDraw)}
                    disabled={!canOfferDraw}
                    className="min-h-11 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
                  >
                    <Handshake className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isLocal ? t('humanVsHumanLocal.offerDraw') : t('soloGame.offerDraw')}
                    </span>
                  </button>
                )}
              </div>
            )}

            <div className="min-h-[160px] flex flex-col">
              <MoveHistoryTable
                mainLine={mainLine}
                currentPly={currentPly}
                styleMode={styleMode}
                onSelectPly={onSelectPly}
                onAnnotateMove={onAnnotateMove}
              />
            </div>
          </>
        )}

        {resolvedTab === 'analysis' && (
          <>
            {aids.engineBanner && (
              <EngineBanner
                evaluation={evaluation}
                engineStatus={engineStatus}
                settings={engineSettings}
                statusBarTestId="sheet-engine-status-bar"
                onOpenSettings={() => handleOpenModalAndCloseSheet(onOpenAnalysisSettings)}
              />
            )}

            {aids.evaluationGraph && (
              <EvaluationGraph
                evaluations={evalHistory}
                currentPly={currentPly}
                totalPlies={totalPlies}
                onSelectPly={onSelectPly}
              />
            )}
          </>
        )}

        {resolvedTab === 'aids' && gameMode === 'lab' && (
          <>
            <LabAnalysisPanel
              engineMode={engineSettings.engineMode}
              onOpenAnalysisSettings={() => handleOpenModalAndCloseSheet(onOpenAnalysisSettings)}
              aids={labAids}
              onAidChange={onLabAidChange}
            />

            <button
              type="button"
              data-testid="btn-sheet-custom-opponent"
              onClick={() => handleOpenModalAndCloseSheet(onOpenCustomOpponent)}
              className="min-h-11 w-full px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Wrench className="w-4 h-4 shrink-0" />
              <span>{t('ui.lab.opponentSettings')}</span>
            </button>
          </>
        )}

        {resolvedTab === 'options' && (
          <div className="flex flex-col gap-2.5">
            {/* Theme & Piece Style trigger */}
            <button
              type="button"
              data-testid="btn-sheet-open-themes"
              onClick={() => handleOpenModalAndCloseSheet(openThemePopover)}
              className="min-h-11 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                {t('themeModal.title')}
              </span>
              <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                {t('gameControls.themeLabel')}
              </span>
            </button>

            <button
              type="button"
              data-testid="mobile-open-general-settings"
              onClick={() => handleOpenModalAndCloseSheet(onOpenAnalysisSettings)}
              className="min-h-11 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-left text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              {t('ui.sidebar.generalSettings')}
            </button>

            {/* Coordinates switch */}
            <button
              type="button"
              role="switch"
              aria-checked={showCoordinates}
              data-testid="btn-toggle-coordinates"
              onClick={toggleCoordinates}
              className="min-h-11 w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                {t('gameControls.coordinatesLabel')}
              </span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                  showCoordinates
                    ? 'bg-amber-600 dark:bg-amber-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition-transform mt-0.5 ${
                    showCoordinates ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>

            {/* Sound switch */}
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              data-testid="btn-toggle-sound"
              data-sound-enabled={soundEnabled ? 'true' : 'false'}
              onClick={toggleSound}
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
                  soundEnabled
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : 'bg-slate-300 dark:bg-slate-700'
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

            {/* Appearance & Language */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  {t('ui.board.appearanceLabel')}
                </span>
                <DarkModeToggle />
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                  {t('ui.board.languageLabel')}
                </span>
                <LanguageSelector compact />
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
