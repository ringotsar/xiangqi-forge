/**
 * Renders the side picker (red, black or random) of the pre-game setup screen.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (roadmap D11 / W-16); keeps ≥44 px touch targets.
 *
 * @packageDocumentation
 */
import React, { useId } from 'react';
import { Dices } from 'lucide-react';
import { type PlayerSideChoice } from '@xiangqi-forge/core/solo-game';
import { useI18n } from '../i18n';
import { SegmentedControl, type SegmentedControlOption } from '@xiangqi-forge/ui';

interface SidePickerProps {
  readonly playerSide: PlayerSideChoice;
  readonly onSideChange: (side: PlayerSideChoice) => void;
  readonly compactLabel?: boolean;
}

export const SidePicker: React.FC<SidePickerProps> = ({
  playerSide,
  onSideChange,
  compactLabel = false,
}) => {
  const { t } = useI18n();
  const labelId = useId();
  const options: ReadonlyArray<SegmentedControlOption<PlayerSideChoice>> = [
    {
      value: 'red',
      testId: 'solo-side-red',
      label: t('soloGame.sideRed'),
      icon: (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full bg-[#b91c1c] dark:bg-red-400 shrink-0"
        />
      ),
    },
    {
      value: 'random',
      testId: 'solo-side-random',
      label: t('soloGame.sideRandom'),
      icon: <Dices aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      value: 'black',
      testId: 'solo-side-black',
      label: t('soloGame.sideBlack'),
      icon: (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full bg-slate-800 dark:bg-slate-200 shrink-0"
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-1.5">
      <span
        id={labelId}
        className={`text-xs font-bold text-text-primary truncate ${
          compactLabel ? 'setup-compact-label' : ''
        }`}
      >
        {t('soloGame.chooseSide')}
      </span>
      <SegmentedControl
        options={options}
        value={playerSide}
        onValueChange={onSideChange}
        ariaLabelledBy={labelId}
        className="w-full [&>button]:flex-1 [&>button]:min-h-11 [&>button]:justify-center [&>button]:gap-1.5"
      />
    </div>
  );
};
