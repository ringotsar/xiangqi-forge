/**
 * `§6.5` common command rules, 13-row `#command-states-table`, and interactive
 * `#etats` state preview lab.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { CharterDropdown } from '../components/CharterDropdown';
import { HexSwatch } from '../components/HexSwatch';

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
      <h3 id="65-fiches-usage-composants">6.5 Fiches d&apos;usage des composants</h3>
      <p>
        Chaque fiche décrit un composant du système, indépendamment de son implémentation :{' '}
        <strong>quand l&apos;utiliser</strong>, <strong>comment l&apos;utiliser</strong>, puis les
        règles <strong>à faire</strong> et <strong>à ne pas faire</strong>. Les dimensions sont en
        pixels CSS ; les couleurs d&apos;état renvoient au tableau §3.5.
      </p>

      <h4>Règles communes des commandes</h4>
      <p>
        <strong>Stabilité :</strong> à largeur d&apos;écran identique, un changement d&apos;état ou
        de valeur ne doit pas redimensionner une commande ni déplacer ses voisines par accident.
        Réserver la place des libellés, coches et bordures nécessaires. Les ouvertures et fermetures
        voulues, comme un accordéon, restent possibles.
      </p>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>État</th>
              <th>Apparence et comportement</th>
            </tr>
          </thead>
          <tbody id="command-states-table">
            <tr>
              <td>Repos</td>
              <td>Appliquer les couleurs et la composition de la fiche du composant.</td>
            </tr>
            <tr>
              <td>Survol</td>
              <td>
                Bouton principal : voile noir à 9 %, contour intérieur <HexSwatch hex="#FFE2E2" /> à
                50 %, ombre renforcée (<code>120 ms</code>). Secondaire clair :{' '}
                <HexSwatch hex="#F6EFE3" />, bordure <HexSwatch hex="#D5C8B5" /> ; sombre : voile{' '}
                <HexSwatch hex="#A5BEE1" /> à 12 %, contour <HexSwatch hex="#AFC6E7" /> à 55 %.
                Discret clair : <HexSwatch hex="#E3D9C8" />, bordure <HexSwatch hex="#CBBDA7" />. Le
                survol n&apos;existe pas au doigt : aucune information ni action essentielle ne doit
                y être enfermée.
              </td>
            </tr>
            <tr>
              <td>Pressé</td>
              <td>
                Bouton principal : voile noir à 22 %, ombre intérieure à 45 %, translation{' '}
                <code>1 px</code>. Secondaire clair : <HexSwatch hex="#ECE2D2" />, bordure{' '}
                <HexSwatch hex="#C7B8A1" /> ; discret clair : <HexSwatch hex="#D8CCB8" />, bordure{' '}
                <HexSwatch hex="#BCA98F" /> ; sombre : bordure inversée (<HexSwatch hex="#070E1B" />{' '}
                → <HexSwatch hex="#0B1424" /> / <HexSwatch hex="#182234" /> →{' '}
                <HexSwatch hex="#263752" /> → <HexSwatch hex="#3B4D6D" /> ; discret{' '}
                <HexSwatch hex="#060C18" /> → <HexSwatch hex="#091322" /> /{' '}
                <HexSwatch hex="#162030" /> → <HexSwatch hex="#202E46" /> →{' '}
                <HexSwatch hex="#2F405D" />
                ).
              </td>
            </tr>
            <tr>
              <td>Sélectionné</td>
              <td>
                Bordure de <code>2 px</code> <HexSwatch hex="#B91C1C" /> en clair ou{' '}
                <HexSwatch hex="#F87171" /> en sombre, accompagnée d&apos;une coche et d&apos;un
                libellé. Préserver les dimensions extérieures.
              </td>
            </tr>
            <tr>
              <td>Ouvert</td>
              <td>
                Pour une liste, tourner le chevron vers le haut et afficher les options sans masquer
                la valeur choisie.
              </td>
            </tr>
            <tr>
              <td>Sélection au clavier</td>
              <td>
                Ajouter le contour extérieur de §3.6, y compris à une commande déjà sélectionnée ou
                ouverte.
              </td>
            </tr>
            <tr>
              <td>Indisponible</td>
              <td>
                Appliquer les couleurs discrètes de §3.5, conserver le libellé et expliquer la
                raison à proximité si nécessaire.
              </td>
            </tr>
            <tr>
              <td>Erreur de saisie</td>
              <td>
                Appliquer la bordure et le texte d&apos;erreur de §3.5 ; afficher un message
                explicite sous le champ, à <code>8 px</code>.
              </td>
            </tr>
            <tr>
              <td>Occupé</td>
              <td>
                <strong>Proposition</strong> (<code>ScreenFallback.tsx</code>,{' '}
                <code>EngineBanner.tsx</code>). Exposer <code>aria-busy=&quot;true&quot;</code>,
                bloquer toute double activation, texte <HexSwatch hex="#0F172A" /> sur{' '}
                <HexSwatch hex="#EDE6DA" /> (clair) ; <HexSwatch hex="#F8FAFC" /> sur{' '}
                <HexSwatch hex="#1E293B" /> (sombre).
              </td>
            </tr>
            <tr>
              <td>Succès transitoire</td>
              <td>
                <strong>Proposition</strong> (<code>EngineSettingsModal.tsx</code>). Retour positif
                bref <HexSwatch hex="#166534" /> sur <HexSwatch hex="#FFFDF9" /> (clair) ;{' '}
                <HexSwatch hex="#CBD5E1" /> sur <HexSwatch hex="#141C2B" /> (sombre), annoncé via{' '}
                <code>role=&quot;status&quot;</code>.
              </td>
            </tr>
            <tr>
              <td>Lecture seule</td>
              <td>
                <strong>Proposition</strong> : <code>readonly</code> et{' '}
                <code>aria-readonly=&quot;true&quot;</code>, fond <HexSwatch hex="#F4EDE0" /> /{' '}
                <HexSwatch hex="#1E293B" /> et bordure pointillée <HexSwatch hex="#64748B" /> /{' '}
                <HexSwatch hex="#94A3B8" />.
              </td>
            </tr>
            <tr>
              <td>Hors-ligne / dégradé</td>
              <td>
                <strong>Proposition</strong> : avertissement <HexSwatch hex="#78350F" /> sur{' '}
                <HexSwatch hex="#FDF8EE" /> (accent <HexSwatch hex="#B45309" />) en clair ;{' '}
                <HexSwatch hex="#FDE68A" /> sur <HexSwatch hex="#1E293B" /> (accent{' '}
                <HexSwatch hex="#FBBF24" />) en sombre.
              </td>
            </tr>
            <tr>
              <td>Indéterminé</td>
              <td>
                <strong>Proposition</strong> : <code>aria-busy=&quot;true&quot;</code> et{' '}
                <code>role=&quot;progressbar&quot;</code> sans <code>aria-valuenow</code>, sans faux
                pourcentage, lisible sous <code>prefers-reduced-motion</code>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>
        La bordure chaude des cartes est décorative. Un état ne se transmet jamais par la couleur
        seule. <strong>Tactile :</strong> le survol n&apos;existe pas au doigt ; aucune information
        utile, aide ou commande ne doit dépendre du seul survol.
      </p>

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
