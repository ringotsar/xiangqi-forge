/**
 * `§6.5` États des commandes: common command rules, 13-row
 * `#command-states-table`, and interactive `#etats` state preview lab.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { CharterDropdown } from '../components/CharterDropdown';
import { HexSwatch } from '../components/HexSwatch';
import { CommandStatesRules } from './CommandStatesRules';

type CommandStateKey =
  | 'rest'
  | 'hover'
  | 'pressed'
  | 'selected'
  | 'open'
  | 'keyboard'
  | 'disabled'
  | 'error'
  | 'busy'
  | 'success'
  | 'readonly'
  | 'offline'
  | 'indeterminate';

const STATE_CHIPS: readonly { readonly key: CommandStateKey; readonly label: string }[] = [
  { key: 'rest', label: 'Repos' },
  { key: 'hover', label: 'Survol' },
  { key: 'pressed', label: 'Appuyé' },
  { key: 'selected', label: 'Sélectionné' },
  { key: 'open', label: 'Ouvert' },
  { key: 'keyboard', label: 'Clavier' },
  { key: 'disabled', label: 'Indisponible' },
  { key: 'error', label: 'Erreur' },
  { key: 'busy', label: 'Occupé' },
  { key: 'success', label: 'Succès transitoire' },
  { key: 'readonly', label: 'Lecture seule' },
  { key: 'offline', label: 'Hors-ligne / dégradé' },
  { key: 'indeterminate', label: 'Indéterminé' },
];

/** Renders the common command rules table and interactive 13-state lab (`#etats`). */
export const CommandStatesSection: React.FC = () => {
  const [state, setState] = useState<CommandStateKey>('rest');
  const [dropdownValue, setDropdownValue] = useState('Standard');
  const [fieldValue, setFieldValue] = useState('Exemple');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const selectState = (next: CommandStateKey): void => {
    setState(next);
    setDropdownOpen(next === 'open');
  };

  const isDisabled = state === 'disabled';
  const isBusy = state === 'busy';
  const isError = state === 'error';
  const isReadonly = state === 'readonly';
  const isIndeterminate = state === 'indeterminate';

  return (
    <>
      <h3 id="65-etats-des-commandes">6.5 États des commandes</h3>
      <p>
        Les règles suivantes s&apos;appliquent à <strong>toutes les commandes</strong> des fiches
        composants (§6.6–§6.31), par-dessus les règles propres à chaque composant : stabilité des
        dimensions, apparence des treize états et aperçu interactif.
      </p>

      <CommandStatesRules />

      <section id="etats" className="example">
        <h4>Aperçu : états des commandes</h4>
        <div className="preview preview-inner">
          <div className="status-tools" aria-label="État à montrer">
            {STATE_CHIPS.map((chip) => (
              <button
                key={chip.key}
                type="button"
                className="state-chip"
                data-state={chip.key}
                aria-pressed={state === chip.key}
                onClick={() => selectState(chip.key)}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="state-demo" id="state-demo" data-state={state}>
            <div className="state-action-row">
              <button
                className="sample-button primary"
                type="button"
                id="state-action"
                disabled={isDisabled}
                {...(isBusy ? { 'aria-busy': true, 'aria-disabled': true } : {})}
                onClick={(event) => {
                  if (isBusy) event.preventDefault();
                }}
              >
                <span className="state-action-label state-action-label-default">Enregistrer</span>
                <span className="state-action-label state-action-label-busy">
                  <span className="state-busy-spinner" aria-hidden="true" />
                  Enregistrement…
                </span>
              </button>
            </div>

            <div className="selected-example">
              Choix proposé <span className="selected-mark">✓ Sélectionné</span>
            </div>

            <div className="state-dropdown-row">
              <span className="state-dropdown-label" id="state-dropdown-label">
                Affichage
              </span>
              <CharterDropdown
                id="state-dropdown"
                labelId="state-dropdown-label"
                options={['Standard', 'Compact', 'Étendu']}
                value={dropdownValue}
                onChange={setDropdownValue}
                controlledOpen={dropdownOpen}
                onOpenChange={(nextOpen) => {
                  setDropdownOpen(nextOpen);
                  if (!nextOpen && state === 'open') {
                    setState('rest');
                  }
                }}
              />
            </div>

            <div className="state-field-row">
              <label htmlFor="state-field">Champ</label>
              <input
                className="field"
                id="state-field"
                value={fieldValue}
                onChange={(event) => setFieldValue(event.target.value)}
                aria-invalid={isError}
                readOnly={isReadonly}
                {...(isReadonly ? { 'aria-readonly': true } : {})}
                aria-describedby={
                  isError ? 'state-error-note' : isReadonly ? 'state-readonly-note' : undefined
                }
              />
              <div className="state-field-messages">
                <p className="error-label" id="state-error-note">
                  Merci de vérifier ce champ.
                </p>
                <p className="readonly-label" id="state-readonly-note">
                  Lecture seule : valeur figée pendant la partie.
                </p>
              </div>
            </div>

            <div className="state-feedback-stack">
              <div
                className="state-feedback state-feedback-disabled"
                id="state-feedback-disabled"
                role="status"
              >
                Indisponible : terminer l&apos;action en cours avant d&apos;enregistrer.
              </div>
              <div
                className="state-feedback state-feedback-busy"
                id="state-feedback-busy"
                role="status"
              >
                Traitement en cours : nouvelle activation bloquée jusqu&apos;à la fin.
              </div>
              <div
                className="state-feedback state-feedback-success"
                id="state-feedback-success"
                role="status"
              >
                ✓ Confirmation : réglages enregistrés.
              </div>
              <div
                className="state-feedback state-feedback-offline"
                id="state-feedback-offline"
                role="status"
              >
                ⚠ Hors-ligne : fournisseur distant indisponible, moteur local de secours actif.
              </div>
              <div
                className="state-feedback state-feedback-indeterminate"
                id="state-feedback-indeterminate"
                role="status"
                {...(isIndeterminate ? { 'aria-busy': true } : {})}
              >
                <span className="state-indeterminate-head">
                  Indéterminé : chargement de durée inconnue (aucun faux pourcentage).
                </span>
                <div
                  className="state-indeterminate-bar"
                  id="state-indeterminate-bar"
                  role="progressbar"
                  aria-label="Chargement de durée inconnue"
                >
                  <span className="state-indeterminate-fill" />
                </div>
              </div>
            </div>
          </div>

          <p className="mini">
            Contour et sélection : <HexSwatch hex="#B91C1C" /> en clair, <HexSwatch hex="#F87171" />{' '}
            en sombre. Le survol n&apos;existe pas au doigt : n&apos;y enfermer aucune information
            essentielle.
          </p>
        </div>
      </section>
    </>
  );
};
