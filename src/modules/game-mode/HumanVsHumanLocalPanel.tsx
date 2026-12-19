/**
 * Configures local player details and time control before a local human-vs-human game.
 *
 * @remarks
 * The panel owns only setup form state; the application coordinates game
 * creation and clock lifecycle.
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { Users, Clock3, Download, Flag, Handshake, RefreshCw, Scale } from 'lucide-react';
import {
  TIME_CONTROLS,
  TimeControlSchema,
  UNLIMITED_TIME_CONTROL,
  describeLocalizedControl,
  isUnlimitedTimeControl,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '../ui-primitives';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { MatchStatus } from '@xiangqi-forge/core/game-mode';

/** Player names and actions for a local player-versus-player game. */
export interface HumanVsHumanLocalPanelProps {
  readonly matchStatus?: MatchStatus | undefined;
  readonly isGameStarted?: boolean | undefined;
  readonly timeControl: TimeControl;
  readonly onTimeControlChange: (control: TimeControl) => void;
  readonly onStartGame: () => void;
  readonly onResign: () => void;
  readonly onOfferDraw: () => void;
  readonly onDownloadPgn: () => void;
  readonly currentTurn: PieceColor;
  readonly currentPly: number;
  readonly hasEndedGame?: boolean | undefined;
  readonly drawNotification: string | null;
  readonly onConfigureNewGame: () => void;
  readonly canClaim60MovesDraw?: boolean | undefined;
  readonly onClaim60MovesDraw?: (() => void) | undefined;
}

/** Configures the two local players before starting a game. */
export const HumanVsHumanLocalPanel: React.FC<HumanVsHumanLocalPanelProps> = ({
  matchStatus,
  isGameStarted,
  timeControl,
  onTimeControlChange,
  onStartGame,
  onResign,
  onOfferDraw,
  onDownloadPgn,
  currentTurn,
  currentPly,
  hasEndedGame,
  drawNotification,
  onConfigureNewGame,
  canClaim60MovesDraw = false,
  onClaim60MovesDraw,
}) => {
  const { t } = useI18n();
  const [selectedTimeControlId, setSelectedTimeControlId] = useState<TimeControl['id']>(
    timeControl.id,
  );

  const isSetup = matchStatus ? matchStatus === 'setup' : !isGameStarted;
  const isEnded = matchStatus ? matchStatus === 'ended' : Boolean(hasEndedGame);

  useEffect(() => {
    setSelectedTimeControlId(timeControl.id);
  }, [timeControl.id]);

  // Custom cadence form inputs state
  const [customMinutes, setCustomMinutes] = useState<string>('5');
  const [customSeconds, setCustomSeconds] = useState<string>('0');
  const [customIncrement, setCustomIncrement] = useState<string>('3');
  const [customError, setCustomError] = useState<string>('');

  const handleCadenceChange = (id: TimeControl['id']) => {
    setSelectedTimeControlId(id);
    setCustomError('');
    const preset = TIME_CONTROLS.find((c) => c.id === id);
    if (preset) {
      onTimeControlChange(preset);
    }
  };

  const handleApplyCustomCadence = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: Number(customMinutes) * 60 + Number(customSeconds),
      incrementSeconds: Number(customIncrement),
    });

    if (
      !result.success ||
      customMinutes.trim() === '' ||
      customSeconds.trim() === '' ||
      customIncrement.trim() === '' ||
      !Number.isInteger(Number(customMinutes)) ||
      Number(customMinutes) < 0 ||
      !Number.isInteger(Number(customSeconds)) ||
      Number(customSeconds) < 0 ||
      Number(customSeconds) > 59
    ) {
      setCustomError(t('humanVsHumanLocal.customError'));
      return;
    }

    onTimeControlChange(result.data);
    setCustomError('');
  };

  // -------------------------------------------------------------
  // 1. PRE-GAME LOBBY VIEW (Before game is launched)
  // -------------------------------------------------------------
  if (isSetup) {
    return (
      <div
        data-testid="human-vs-human-local-panel"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-md dark:shadow-xl flex flex-col gap-4 text-slate-800 dark:text-slate-100 transition-colors"
      >
        {/* Lobby Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-red-600 text-white font-bold shadow-sm">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t('humanVsHumanLocal.title')}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('humanVsHumanLocal.subtitle')}
              </p>
            </div>
          </div>
        </div>

        {/* Cadence de jeu (Pre-game parameters) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <Clock3 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <label htmlFor="time-control">{t('humanVsHumanLocal.timeControlTitle')}</label>
            </div>
            <span
              data-testid="active-time-control"
              className="text-[11px] text-slate-500 font-mono"
            >
              {describeLocalizedControl(timeControl, t)}
            </span>
          </div>

          <select
            id="time-control"
            aria-label={t('ui.timeControl.nextGameLabel')}
            value={selectedTimeControlId}
            onChange={(e) => handleCadenceChange(e.target.value as TimeControl['id'])}
            className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs font-medium text-slate-800 dark:text-slate-200 ${FOCUS_OUTLINE_CLASS}`}
          >
            <option value={UNLIMITED_TIME_CONTROL.id}>
              {describeLocalizedControl(UNLIMITED_TIME_CONTROL, t)}
            </option>
            {TIME_CONTROLS.filter((ctrl) => !isUnlimitedTimeControl(ctrl)).map((ctrl) => (
              <option key={ctrl.id} value={ctrl.id}>
                {describeLocalizedControl(ctrl, t)}
              </option>
            ))}
            <option value="custom">{t('ui.timeControl.custom')}</option>
          </select>

          {selectedTimeControlId === 'custom' && (
            <form onSubmit={handleApplyCustomCadence} className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    id: 'custom-minutes',
                    label: t('humanVsHumanLocal.customMinutes'),
                    value: customMinutes,
                    set: setCustomMinutes,
                    max: 180,
                  },
                  {
                    id: 'custom-seconds',
                    label: t('humanVsHumanLocal.customSeconds'),
                    value: customSeconds,
                    set: setCustomSeconds,
                    max: 59,
                  },
                  {
                    id: 'custom-increment',
                    label: t('humanVsHumanLocal.customIncrement'),
                    value: customIncrement,
                    set: setCustomIncrement,
                    max: 600,
                  },
                ].map((field) => (
                  <label
                    key={field.id}
                    htmlFor={field.id}
                    className="text-[11px] flex flex-col gap-1"
                  >
                    <span>{field.label}</span>
                    <input
                      id={field.id}
                      type="number"
                      min="0"
                      max={field.max}
                      step="1"
                      required
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-1.5 text-xs"
                    />
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="rounded-lg bg-slate-800 dark:bg-slate-700 text-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
              >
                {t('humanVsHumanLocal.validateCustom')}
              </button>
              {customError && (
                <p role="alert" className="text-xs text-red-600">
                  {customError}
                </p>
              )}
            </form>
          )}

          <p
            data-testid="next-time-control"
            className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5"
          >
            {t('ui.timeControl.nextGame')} {describeLocalizedControl(timeControl, t)}.{' '}
            {t('ui.timeControl.nextGameDetails')}
          </p>
        </div>

        {/* Start Game Action Button */}
        <button
          data-testid="human-vs-human-local-start-btn"
          type="button"
          onClick={onStartGame}
          className="w-full py-2.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider bg-red-600 hover:bg-red-500 text-white shadow-md shadow-red-950/20 active:scale-98 transition-all flex items-center justify-center gap-2"
        >
          <span>{t('humanVsHumanLocal.startGame')}</span>
        </button>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 2. IN-GAME VIEW (During active local human-vs-human match)
  // -------------------------------------------------------------
  return (
    <div
      data-testid="human-vs-human-local-panel"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-md dark:shadow-xl flex flex-col gap-3.5 text-slate-800 dark:text-slate-100 transition-colors"
    >
      {/* Header during live game */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t('humanVsHumanLocal.inGameTitle')}
          </h2>
        </div>
        <button
          data-testid="human-vs-human-local-download-pgn-btn"
          onClick={onDownloadPgn}
          disabled={currentPly === 0 && !hasEndedGame}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title={t('ui.common.downloadPgnTitle')}
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t('ui.common.pgn')}</span>
        </button>
      </div>

      {/* Turn Status Card */}
      <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`w-3 h-3 rounded-full border ${
              currentTurn === 'red'
                ? 'bg-red-500 border-red-200 dark:border-red-400 shadow-sm shadow-red-500/50'
                : 'bg-slate-900 dark:bg-slate-100 border-slate-400 dark:border-slate-600'
            }`}
          />
          <span className="font-extrabold text-slate-900 dark:text-white leading-tight">
            {currentTurn === 'red'
              ? t('humanVsHumanLocal.turnRed')
              : t('humanVsHumanLocal.turnBlack')}
          </span>
        </div>
        <span className="text-[10px] text-slate-500 dark:text-slate-400">
          {describeLocalizedControl(timeControl, t)}
        </span>
      </div>

      {/* Draw Notification banner if any */}
      {drawNotification && (
        <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200 animate-in fade-in">
          {drawNotification}
        </div>
      )}

      {/* Revendiquer la nulle (60 coups sans prise - 自然限着) */}
      {canClaim60MovesDraw && onClaim60MovesDraw && (
        <button
          data-testid="human-vs-human-local-claim-draw-60-btn"
          type="button"
          onClick={onClaim60MovesDraw}
          disabled={hasEndedGame}
          className="w-full py-2.5 px-3 rounded-xl font-black text-xs bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-slate-950 shadow-md shadow-amber-950/30 flex items-center justify-center gap-1.5 transition-all"
          title={t('humanVsHumanLocal.claimDrawTooltip')}
        >
          <Scale className="w-4 h-4 text-slate-950" />
          <span>{t('humanVsHumanLocal.claimDraw60')}</span>
        </button>
      )}

      {/* Match Actions */}
      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <button
          type="button"
          onClick={onResign}
          disabled={isEnded}
          className="py-2 px-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:pointer-events-none"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>{t('humanVsHumanLocal.resign')}</span>
        </button>

        <button
          type="button"
          onClick={onOfferDraw}
          disabled={isEnded}
          className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:pointer-events-none"
        >
          <Handshake className="w-3.5 h-3.5" />
          <span>{t('humanVsHumanLocal.offerDraw')}</span>
        </button>
      </div>

      {/* New Game Button when game is finished */}
      {isEnded && (
        <button
          type="button"
          data-testid="human-vs-human-local-reconfigure-btn"
          onClick={() => onConfigureNewGame()}
          className="w-full py-2 px-3 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{t('humanVsHumanLocal.newGame')}</span>
        </button>
      )}
    </div>
  );
};
