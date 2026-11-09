import React, { useState } from 'react';
import { Clock3 } from 'lucide-react';
import { TIME_CONTROLS, TimeControlSchema, formatClockTime, type ClockSnapshot, type TimeControl } from './clock';

const LABELS: Record<TimeControl['id'], string> = {
  bullet: 'Bullet', blitz: 'Blitz', rapid: 'Rapide', classical: 'Classique', tournament: 'Tournoi', custom: 'Personnalisé',
};

function describeControl(control: TimeControl): string {
  const minutes = Math.floor(control.initialSeconds / 60);
  const seconds = control.initialSeconds % 60;
  return `${LABELS[control.id]} · ${minutes ? `${minutes} min` : ''}${seconds ? ` ${seconds} s` : ''} + ${control.incrementSeconds} s`;
}

interface Props {
  value: TimeControl;
  onChange: (control: TimeControl) => void;
  clock: ClockSnapshot;
  showClocks: boolean;
  isFinished: boolean;
  onStart: () => void;
}

export function TimeControlPanel({ value, onChange, clock, showClocks, isFinished, onStart }: Props) {
  const [choice, setChoice] = useState<TimeControl['id']>(value.id);
  const [minutes, setMinutes] = useState('5');
  const [seconds, setSeconds] = useState('0');
  const [increment, setIncrement] = useState('3');
  const [error, setError] = useState('');

  const applyCustom = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: Number(minutes) * 60 + Number(seconds),
      incrementSeconds: Number(increment),
    });
    if (!result.success || minutes.trim() === '' || seconds.trim() === '' || increment.trim() === '' ||
        !Number.isInteger(Number(minutes)) || Number(minutes) < 0 ||
        !Number.isInteger(Number(seconds)) || Number(seconds) < 0 || Number(seconds) > 59) {
      setError('Durée : de 1 seconde à 180 minutes. Incrément : de 0 à 600 secondes (entiers).');
      return;
    }
    onChange(result.data);
    setError('');
  };

  return (
    <section aria-label="Cadence et horloges" className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-3 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-bold"><Clock3 className="h-4 w-4" />Cadence de jeu</div>
      {showClocks && (
        <div>
          <p data-testid="active-time-control" className="text-xs text-slate-500 mb-2">{describeControl(clock.control)}</p>
          <div className="grid grid-cols-2 gap-2">
            {(['red', 'black'] as const).map((color) => {
              const active = clock.activeColor === color;
              const low = clock.remainingMs[color] <= 10000;
              const camp = color === 'red' ? 'Rouges' : 'Noirs';
              return (
                <div key={color} data-testid={`clock-${color}`} data-active={active} data-flagged={clock.flaggedColor === color}
                  className={`rounded-lg border px-3 py-2 ${active ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-400' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'} ${low ? 'text-red-600 dark:text-red-400' : ''}`}>
                  <div className="flex justify-between text-xs"><span>{camp}</span><span>{active ? 'Au trait' : clock.flaggedColor === color ? 'Temps écoulé' : isFinished ? 'Terminé' : 'En attente'}</span></div>
                  <div role="timer" aria-label={`Temps restant des ${camp.toLowerCase()}`} aria-live="off" className="font-mono tabular-nums text-2xl font-bold mt-1">{formatClockTime(clock.remainingMs[color])}</div>
                  <span className="text-[11px] opacity-70">+{clock.control.incrementSeconds} s / coup</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="time-control" className="text-xs font-semibold">Cadence de la prochaine partie</label>
        <select id="time-control" value={choice} onChange={(event) => {
          const id = event.target.value as TimeControl['id'];
          setChoice(id);
          setError('');
          const preset = TIME_CONTROLS.find((control) => control.id === id);
          if (preset) onChange(preset);
        }} className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-sm">
          {TIME_CONTROLS.map((control) => <option key={control.id} value={control.id}>{describeControl(control)}</option>)}
          <option value="custom">Personnalisé</option>
        </select>
      </div>
      {choice === 'custom' && (
        <form onSubmit={applyCustom} className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'custom-minutes', label: 'Minutes', value: minutes, set: setMinutes, max: 180 },
              { id: 'custom-seconds', label: 'Secondes', value: seconds, set: setSeconds, max: 59 },
              { id: 'custom-increment', label: 'Ajout / coup (s)', value: increment, set: setIncrement, max: 600 },
            ].map((field) => <label key={field.id} htmlFor={field.id} className="text-xs flex flex-col gap-1">{field.label}
              <input id={field.id} type="number" min="0" max={field.max} step="1" required value={field.value} onChange={(event) => field.set(event.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2" />
            </label>)}
          </div>
          <button type="submit" className="rounded-lg bg-slate-800 dark:bg-slate-700 text-white px-3 py-2 text-xs font-semibold">Valider la cadence personnalisée</button>
          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        </form>
      )}
      <p data-testid="next-time-control" className="text-xs text-slate-500">Prochaine partie : {describeControl(value)}. L’ajout de temps est crédité après chaque coup joué. La pendule démarre au lancement de la partie et continue en arrière-plan.</p>
      {showClocks && <button type="button" onClick={onStart} className="rounded-lg bg-red-700 hover:bg-red-600 text-white px-3 py-2 text-xs font-bold">{isFinished ? 'Nouvelle partie avec cette cadence' : 'Recommencer avec cette cadence'}</button>}
    </section>
  );
}
