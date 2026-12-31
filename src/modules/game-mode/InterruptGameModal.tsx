/**
 * Confirms mode changes that would interrupt an active match.
 *
 * @remarks
 * This dialog only gathers the user's decision; the game-mode controller owns
 * the transition and game-reset behavior.
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  AlertTriangle,
  X,
  Bot,
  Sparkles,
  Users,
  Swords,
  ArrowRight,
  FlaskConical,
  Home,
} from 'lucide-react';
import type { GameMode, NavigationTarget } from '@xiangqi-forge/core/game-mode';
import { useI18n } from '../i18n';
import { ModalShell } from '@xiangqi-forge/ui';

/** Properties controlling the interrupt or leave-game confirmation dialog. */
export interface InterruptGameModalProps {
  readonly isOpen: boolean;
  readonly currentMode: GameMode;
  readonly targetMode: NavigationTarget | null;
  readonly draftingHumanVsBot?: boolean;
  readonly humanVsBotSave?: 'save' | 'replace' | 'failed' | undefined;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

const getTargetIcon = (target: NavigationTarget, className = 'w-4 h-4'): React.ReactElement => {
  switch (target) {
    case 'home':
      return <Home className={className} />;
    case 'humanVsBot':
      return <Bot className={className} />;
    case 'analysis':
      return <Sparkles className={className} />;
    case 'humanVsHumanLocal':
      return <Users className={className} />;
    case 'botVsBot':
      return <Swords className={className} />;
    case 'lab':
      return <FlaskConical className={className} />;
    default: {
      const _exhaustiveCheck: never = target;
      throw new Error(`Unhandled navigation target: ${String(_exhaustiveCheck)}`);
    }
  }
};

/** Confirms whether the current live game should be interrupted. */
export const InterruptGameModal: React.FC<InterruptGameModalProps> = ({
  isOpen,
  currentMode,
  targetMode,
  humanVsBotSave,
  draftingHumanVsBot,
  onConfirm,
  onCancel,
}) => {
  const { t } = useI18n();

  if (!isOpen) return null;

  const getTargetName = (target: NavigationTarget): string => {
    switch (target) {
      case 'home':
        return t('ui.home.navLabel');
      case 'analysis':
        return t('ui.sidebar.modeAnalysis');
      case 'humanVsBot':
        return t('ui.sidebar.modeHumanVsBot');
      case 'humanVsHumanLocal':
        return t('ui.sidebar.modeHumanVsHumanLocal');
      case 'botVsBot':
        return t('ui.sidebar.modeBotVsBot');
      case 'lab':
        return t('ui.sidebar.modeLab');
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onCancel}
      testId="interrupt-game-modal"
      labelledBy="interrupt-modal-title"
      describedBy="interrupt-modal-desc"
      align="responsive"
      panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-5 text-slate-800 dark:text-slate-100 text-center relative max-h-[92dvh] overflow-y-auto modal-scroll"
    >
      {/* Close button */}
      <button
        type="button"
        data-testid="interrupt-game-close-btn"
        onClick={onCancel}
        className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        title={t('interruptModal.cancelButton')}
        aria-label={t('ui.common.close')}
      >
        <X className="w-5 h-5" />
      </button>

      {/* Top Warning Icon */}
      <div className="flex flex-col items-center justify-center pt-2">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-lg shadow-amber-500/20">
          <AlertTriangle className="w-9 h-9" />
        </div>

        <h2
          id="interrupt-modal-title"
          data-testid="interrupt-game-title"
          className="text-xl font-black mt-3 tracking-tight text-slate-900 dark:text-white"
        >
          {t('interruptModal.title')}
        </h2>

        <p
          id="interrupt-modal-desc"
          className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed"
        >
          {t(
            humanVsBotSave === 'save'
              ? 'interruptModal.suspendHumanVsBot'
              : humanVsBotSave === 'replace'
                ? 'interruptModal.replaceSuspendedHumanVsBot'
                : humanVsBotSave === 'failed'
                  ? 'interruptModal.suspendHumanVsBotError'
                  : draftingHumanVsBot
                    ? 'interruptModal.prepareHumanVsBot'
                    : 'interruptModal.description',
          )}
        </p>
      </div>

      {/* Mode transition card */}
      {targetMode && (
        <div
          data-testid="interrupt-game-target-badge"
          className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-left text-xs"
        >
          {/* Current mode */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              {getTargetIcon(currentMode, 'w-3.5 h-3.5')}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                {t('ui.common.current')}
              </span>
              <span className="font-bold truncate block text-slate-700 dark:text-slate-300">
                {getTargetName(currentMode)}
              </span>
            </div>
          </div>

          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

          {/* Target mode */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
              {getTargetIcon(targetMode, 'w-3.5 h-3.5')}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-semibold text-amber-600 dark:text-amber-400 block">
                {t('interruptModal.targetModeLabel')}
              </span>
              <span className="font-bold truncate block text-slate-900 dark:text-white">
                {getTargetName(targetMode)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
        <button
          type="button"
          data-testid="interrupt-game-cancel-btn"
          onClick={onCancel}
          className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all shadow-2xs hover:shadow-xs active:scale-[0.99]"
        >
          {t('interruptModal.cancelButton')}
        </button>

        <button
          type="button"
          data-testid="interrupt-game-confirm-btn"
          onClick={onConfirm}
          className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white text-xs font-bold shadow-md shadow-amber-600/30 transition-all active:scale-[0.99] flex items-center justify-center gap-1.5"
        >
          <span>{t('interruptModal.confirmButton')}</span>
        </button>
      </div>
    </ModalShell>
  );
};
