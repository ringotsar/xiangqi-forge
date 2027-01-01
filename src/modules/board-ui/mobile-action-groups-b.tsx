/**
 * Mobile action bar button groups: lab aids, draw offer and ended/active match controls (issue #347, lot 5).
 *
 * @packageDocumentation
 */
import {
  Flag,
  Handshake,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Wrench,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { MovesButton, BarSettingsButton } from './HumanVsBotMobileActionBar';
import type { MobileButtonsProps } from './mobile-action-groups-a';
import {
  ACTION_BTN_BASE,
  ACTION_BTN_DANGER,
  ACTION_BTN_NEUTRAL,
  ACTION_BTN_PRIMARY,
  LABEL_SMALL_HIDDEN,
} from './mobile-bar-classes';

/** Bouton d'ouverture de la feuille d'aides du laboratoire, avec compteur d'aides actives. */
export function LabAidsButton(props: MobileButtonsProps) {
  const { t } = useI18n();
  const { activeLabAidCount, onOpenSheet } = props;
  const hasActiveAids = activeLabAidCount > 0;
  const aidClasses = hasActiveAids
    ? `${ACTION_BTN_BASE} relative bg-surface-badge-warm border-border-badge-warm text-text-primary hover:bg-surface-card-hover`
    : `${ACTION_BTN_NEUTRAL} relative`;

  return (
    <button
      type="button"
      data-testid="btn-mobile-sheet-aids"
      onClick={() => onOpenSheet('aids')}
      className={aidClasses}
      title={t('ui.board.openAidsSheet')}
    >
      <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>{t('ui.board.aidsTab')}</span>
      <span
        data-testid="mobile-lab-aids-count"
        className={`absolute top-1 right-1 px-1 min-w-4 h-4 rounded-full text-[9px] font-mono font-extrabold flex items-center justify-center leading-none ${
          hasActiveAids
            ? 'bg-brand-cinnabar text-white'
            : 'bg-surface-card-muted text-text-secondary'
        }`}
      >
        {activeLabAidCount}
      </span>
    </button>
  );
}

/** Bouton de proposition de nulle ou de demande de nulle en 60 coups, selon le modèle. */
export function DrawActionButton(props: MobileButtonsProps) {
  const { t } = useI18n();
  const { gameMode, can, onClaim60MovesDraw, onOfferDraw } = props;
  const isLocal = gameMode === 'humanVsHumanLocal';
  const claimTestId = isLocal ? 'human-vs-human-local-claim-draw-60-btn' : 'solo-claim-draw-60-btn';
  const drawTestId = isLocal ? 'btn-local-draw' : 'solo-draw-btn';
  const claimLabel = isLocal ? t('humanVsHumanLocal.claimDraw60') : t('soloGame.claimDraw60');
  const drawLabel = isLocal ? t('humanVsHumanLocal.offerDraw') : t('soloGame.offerDraw');

  if (can('claimDraw')) {
    return (
      <button
        type="button"
        data-testid={claimTestId}
        onClick={onClaim60MovesDraw}
        className={`${ACTION_BTN_BASE} bg-surface-success border-border-success text-text-success hover:bg-surface-success-hover`}
        title={claimLabel}
      >
        <Scale className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
          {t('ui.board.shortClaimDraw')}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-testid={drawTestId}
      onClick={onOfferDraw}
      disabled={!can('draw')}
      className={ACTION_BTN_NEUTRAL}
      title={drawLabel}
    >
      <Handshake className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>{t('ui.board.shortDraw')}</span>
    </button>
  );
}

/** Boutons d'une partie terminée : rejouer, reconfigurer, revue ou aides, réglages, coups. */
export function EndedMobileButtons(props: MobileButtonsProps) {
  const { t } = useI18n();
  const {
    gameMode,
    totalPlies,
    isReviewLoading,
    onRestart,
    onReconfigure,
    onStartReview,
    onOpenSheet,
  } = props;
  const isLocal = gameMode === 'humanVsHumanLocal';
  const reconfigureTestId = isLocal ? 'human-vs-human-local-reconfigure-btn' : 'solo-start-btn';
  const reconfigureLabel = isLocal ? t('humanVsHumanLocal.newGame') : t('soloGame.changeBot');

  return (
    <>
      <button
        type="button"
        data-testid="btn-restart-game"
        onClick={onRestart}
        className={ACTION_BTN_PRIMARY}
        title={t('soloGame.restart')}
      >
        <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="max-w-full truncate">{t('ui.board.shortReplay')}</span>
      </button>
      <button
        type="button"
        data-testid={reconfigureTestId}
        onClick={onReconfigure}
        className={ACTION_BTN_NEUTRAL}
        title={reconfigureLabel}
      >
        <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="max-w-full truncate">{t('ui.board.shortSetup')}</span>
      </button>
      {gameMode === 'lab' ? (
        <LabAidsButton {...props} />
      ) : (
        <button
          type="button"
          data-testid="btn-mobile-review"
          onClick={onStartReview}
          disabled={totalPlies === 0 || isReviewLoading}
          className={ACTION_BTN_NEUTRAL}
          title={t('ui.app.reviewTitle')}
        >
          <Sparkles className="w-4 h-4 shrink-0 text-brand-cinnabar" aria-hidden="true" />
          <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>{t('ui.app.review')}</span>
        </button>
      )}
      <BarSettingsButton className={ACTION_BTN_NEUTRAL} onOpenSheet={onOpenSheet} />
      <MovesButton totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
    </>
  );
}

/** Boutons d'une partie en cours hors modes dédiés : annuler, nulle, abandon, réglages, coups. */
export function ActiveMatchMobileButtons(props: MobileButtonsProps) {
  const { t } = useI18n();
  const { gameMode, totalPlies, offers, can, onUndo, onResign, onOpenSheet } = props;
  const isLocal = gameMode === 'humanVsHumanLocal';
  const resignTestId = isLocal ? 'btn-local-resign' : 'solo-resign-btn';
  const resignLabel = isLocal ? t('humanVsHumanLocal.resign') : t('soloGame.resign');

  return (
    <>
      {offers('undo') && (
        <button
          type="button"
          data-testid="btn-undo-move"
          onClick={onUndo}
          disabled={!can('undo')}
          className={ACTION_BTN_NEUTRAL}
          title={t('ui.common.undoTitle')}
        >
          <Undo2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
            {t('ui.board.shortUndo')}
          </span>
        </button>
      )}
      {gameMode === 'lab' && <LabAidsButton {...props} />}
      <DrawActionButton {...props} />
      {offers('resign') && (
        <button
          type="button"
          data-testid={resignTestId}
          onClick={onResign}
          disabled={!can('resign')}
          className={ACTION_BTN_DANGER}
          title={resignLabel}
        >
          <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
            {t('ui.board.shortResign')}
          </span>
        </button>
      )}
      <BarSettingsButton className={ACTION_BTN_NEUTRAL} onOpenSheet={onOpenSheet} />
      <MovesButton totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
    </>
  );
}
