/**
 * Component usage sheets §6.5.4 (Input/Search/Textarea/Readonly), §6.5.5
 * (Dropdown), §6.5.6 (Segmented Control), §6.5.7 (Switch), and §6.5.8 (Slider).
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';
import { Monitor, Moon, Search, Sun } from 'lucide-react';
import { SegmentedControl } from '@xiangqi-forge/ui';
import { CharterDropdown } from '../../components/CharterDropdown';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';

const SAMPLE_TITLES = [
  'Wang Tianyi vs Zheng Weitong',
  'Dan Ti Pao contre Zhong Pao',
  'Mat canonique (Tsume)',
] as const;

type SideChoice = 'red' | 'random' | 'black';
type ThemeChoice = 'system' | 'light' | 'dark';

/** Renders §6.5.4 through §6.5.8. */
export const FormSheets: React.FC = () => {
  const [fieldVal, setFieldVal] = useState('Finale de championnat');
  const [searchVal, setSearchVal] = useState('Wang Tianyi');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [textareaVal, setTextareaVal] = useState(
    '[Event "Championnat"]\n1. C2=5 H8+7\n2. H2+3 R9+1',
  );
  const [choiceVal, setChoiceVal] = useState('Standard');
  const [side, setSide] = useState<SideChoice>('red');
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('system');
  const [switchOn, setSwitchOn] = useState(true);
  const [sliderVal, setSliderVal] = useState(14);

  const fieldInvalid = fieldVal.trim() === '';
  const searchTrimmed = searchVal.trim();
  const searchMatches = searchTrimmed
    ? SAMPLE_TITLES.filter((title) => title.toLowerCase().includes(searchTrimmed.toLowerCase()))
        .length
    : 0;
  const searchStatus = !searchTrimmed
    ? '10 parties disponibles (aucun filtre actif).'
    : searchMatches > 0
      ? `${searchMatches} partie${searchMatches > 1 ? 's' : ''} trouvée${searchMatches > 1 ? 's' : ''} pour « ${searchTrimmed} ».`
      : `0 partie trouvée pour « ${searchTrimmed} » — état vide : effacez la recherche pour afficher les 10 parties.`;
  const lineCount = textareaVal.length === 0 ? 0 : textareaVal.split('\n').length;

  return (
    <>
      <ComponentSheet
        id="comp-champ"
        number="6.5.4"
        title="Champ de saisie"
        parity="partial"
        demo={
          <div className="demo-field-grid">
            <div className="demo-field-item">
              <label htmlFor="demo-component-field">Nom de la partie</label>
              <input
                className="field demo-component-field"
                id="demo-component-field"
                type="text"
                value={fieldVal}
                aria-invalid={fieldInvalid}
                aria-describedby="demo-component-field-message"
                onChange={(event) => setFieldVal(event.target.value)}
              />
              <span className="small" id="demo-component-field-message" role="status">
                {fieldInvalid ? 'Le nom de la partie est requis.' : 'Saisie valide.'}
              </span>
            </div>
            <div className="demo-field-item">
              <label htmlFor="demo-component-search">Rechercher une partie</label>
              <div className="demo-search-wrap" id="demo-component-search-wrap">
                <Search className="demo-search-icon" aria-hidden="true" />
                <input
                  ref={searchRef}
                  className="field demo-search-input"
                  id="demo-component-search"
                  type="search"
                  value={searchVal}
                  placeholder="Joueur ou ouverture…"
                  aria-describedby="demo-component-search-status"
                  onChange={(event) => setSearchVal(event.target.value)}
                />
                <button
                  type="button"
                  className="demo-search-clear"
                  id="demo-component-search-clear"
                  aria-label="Effacer la recherche"
                  data-empty={String(!searchTrimmed)}
                  disabled={!searchTrimmed}
                  onClick={() => {
                    setSearchVal('');
                    searchRef.current?.focus();
                  }}
                >
                  ✕
                </button>
              </div>
              <span
                className="small"
                id="demo-component-search-status"
                role="status"
                aria-live="polite"
              >
                {searchStatus}
              </span>
            </div>
            <div className="demo-field-item">
              <label htmlFor="demo-component-textarea">Zone de texte (PGN collé)</label>
              <textarea
                className="field demo-textarea"
                id="demo-component-textarea"
                rows={3}
                value={textareaVal}
                aria-describedby="demo-component-textarea-status"
                onChange={(event) => setTextareaVal(event.target.value)}
              />
              <span className="small" id="demo-component-textarea-status" role="status">
                {`${lineCount} ligne${lineCount > 1 ? 's' : ''} saisie${lineCount > 1 ? 's' : ''}.`}
              </span>
            </div>
            <div className="demo-field-item">
              <label htmlFor="demo-component-readonly">Position FEN (lecture seule)</label>
              <input
                className="field demo-readonly-field"
                id="demo-component-readonly"
                type="text"
                value="rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w"
                readOnly
                aria-readonly="true"
                aria-describedby="demo-component-readonly-note"
              />
              <span className="small" id="demo-component-readonly-note">
                Lecture seule (Proposition) : valeur copiable, figée pendant l&apos;analyse.
              </span>
            </div>
          </div>
        }
        whenToUse={
          <p>
            Pour saisir un texte libre, <strong>rechercher</strong> une partie (
            <code>PgnDatabaseBrowser.tsx</code>), coller un PGN dans une{' '}
            <strong>zone de texte</strong> (<code>PgnImportTab.tsx</code>) ou exposer une donnée en{' '}
            <strong>lecture seule</strong> (Proposition).
          </p>
        }
        howToUse={
          <p>
            Hauteur minimale <code>44 px</code>, rayon <code>12 px</code>, bordure{' '}
            <HexSwatch hex="#64748B" /> (clair) / <HexSwatch hex="#94A3B8" /> (sombre), corps{' '}
            <code>16 px</code>. <strong>Recherche</strong> : loupe décorative + bouton effacer{' '}
            <code>44 × 44 px</code>. <strong>Zone de texte</strong> : <code>JetBrains Mono</code>{' '}
            <code>16 px</code>, <code>resize: vertical</code>. <strong>Lecture seule</strong> :{' '}
            <code>readonly</code> et <code>aria-readonly=&quot;true&quot;</code>.
          </p>
        }
        doItems={[
          'Associer systématiquement un <label> visible et lier le message avec aria-invalid ou aria-describedby.',
          "Réserver l'espace du bouton d'effacement (44 × 44 px) et limiter le redimensionnement à l'axe vertical.",
        ]}
        dontItems={[
          'Remplacer le libellé par un texte indicatif (placeholder) qui disparaît dès la frappe.',
          'Utiliser disabled à la place de readonly sur une donnée copiable.',
        ]}
      />

      <ComponentSheet
        id="comp-liste"
        number="6.5.5"
        title="Liste déroulante"
        parity="partial"
        demo={
          <>
            <span id="demo-component-choice-label" className="small">
              <strong>Affichage :</strong>
            </span>
            <CharterDropdown
              id="demo-component-choice"
              labelId="demo-component-choice-label"
              options={['Standard', 'Compact', 'Étendu', 'Confortable']}
              value={choiceVal}
              onChange={setChoiceVal}
            />
          </>
        }
        whenToUse={
          <p>
            Pour un choix unique parmi une liste fermée d&apos;options (
            <strong>3 à 15 options</strong> ou au-delà). Préférer un sélecteur segmenté pour 2 ou 3
            choix courts visibles côte à côte.
          </p>
        }
        howToUse={
          <p>
            Déclencheur de <code>44 px</code>, chevron <code>16 px</code> à <code>12 px</code> du
            bord intérieur. Sur <strong>écran large (≥ 640 px)</strong> : panneau flottant. Sur{' '}
            <strong>mobile (&lt; 640 px)</strong> : tiroir adaptatif ancré en bas (3–15 options).
            Navigation clavier complète (<code>Flèches</code>, <code>Début</code>, <code>Fin</code>,{' '}
            <code>Entrée</code>, <code>Échap</code>).
          </p>
        }
        doItems={[
          'Faire basculer en tiroir adaptatif en bas sous 640 px pour 3 à 15 options.',
          'Gérer aria-activedescendant et rendre le focus au déclencheur à la fermeture.',
        ]}
        dontItems={[
          'Conserver un étroit panneau flottant sur téléphone pour une liste de 3 à 15 options.',
          'Laisser le menu ouvert repousser le contenu adjacent.',
        ]}
        extraFullBlock={
          <div className="comp-sheet-block comp-full" id="dropdown-migration-backlog">
            <h5>État d&apos;implémentation et listes restant à migrer (règle 3–15 options)</h5>
            <p>
              Le tiroir adaptatif s&apos;appuie sur <code>isAdaptiveDrawerOptionCount</code> et{' '}
              <code>useAnimatedPresence</code> dans <code>@xiangqi-forge/ui</code>.
            </p>
            <ul>
              <li>
                <strong>Alignés :</strong> sélecteur de thème des paramètres (3 options), langue (8
                options), listes de cette charte.
              </li>
              <li>
                <strong>Restant à migrer :</strong> cadence (<code>SetupCadencePicker.tsx</code>),
                cadence de simulation (<code>SimulationSetupFields.tsx</code>), rythme bot (
                <code>ResponsePaceSelect.tsx</code>), vitesse de relecture (
                <code>GameControls.tsx</code>).
              </li>
            </ul>
          </div>
        }
      />

      <ComponentSheet
        id="comp-segmente"
        number="6.5.6"
        title="Sélecteur segmenté / groupe de choix exclusif (radio)"
        parity="aligned"
        demo={
          <>
            <span id="demo-seg-label" className="small">
              <strong>Camp choisi :</strong>
            </span>
            <div id="demo-segmented">
              <SegmentedControl<SideChoice>
                ariaLabel="Camp choisi"
                value={side}
                onValueChange={setSide}
                options={[
                  { value: 'red', label: 'Rouge' },
                  { value: 'random', label: 'Aléatoire' },
                  { value: 'black', label: 'Noir' },
                ]}
              />
            </div>
            <span id="demo-seg-pill-label" className="small" style={{ marginLeft: 12 }}>
              <strong>Thème d&apos;accueil (pilule) :</strong>
            </span>
            <div id="demo-segmented-pill">
              <SegmentedControl<ThemeChoice>
                shape="pill"
                ariaLabel="Thème d'accueil (pilule)"
                value={themeChoice}
                onValueChange={setThemeChoice}
                options={[
                  {
                    value: 'system',
                    label: 'Système',
                    icon: <Monitor className="h-4 w-4" aria-hidden="true" />,
                  },
                  {
                    value: 'light',
                    label: 'Clair',
                    icon: <Sun className="h-4 w-4" aria-hidden="true" />,
                  },
                  {
                    value: 'dark',
                    label: 'Sombre',
                    icon: <Moon className="h-4 w-4" aria-hidden="true" />,
                  },
                ]}
              />
            </div>
          </>
        }
        whenToUse={
          <p>
            Pour un choix exclusif entre 2 et 5 options courtes visibles simultanément (camp,
            difficulté, thème d&apos;en-tête en pilule).
          </p>
        }
        howToUse={
          <p>
            Rendu directement par{' '}
            <a
              href={repoFileUrl('packages/ui/src/SegmentedControl.tsx')}
              target="_blank"
              rel="noreferrer"
            >
              <code>@xiangqi-forge/ui SegmentedControl</code>
            </a>{' '}
            (<code>role=&quot;radiogroup&quot;</code>, pastille coulissante <code>280 ms</code>).
            Variante pilule sombre : piste <HexSwatch hex="#1D293A" /> bordée{' '}
            <HexSwatch hex="#475569" />, pastille ivoire <HexSwatch hex="#F5EFE4" />, icône{' '}
            <HexSwatch hex="#0F172A" />, focus capsule <HexSwatch hex="#B91C1C" /> /{' '}
            <HexSwatch hex="#F87171" />.
          </p>
        }
        doItems={[
          'Rédiger des libellés courts et parallèles (1 à 2 mots) avec poids constant.',
          'Afficher une infobulle au survol et au focus clavier en version icônes seules.',
        ]}
        dontItems={[
          'Dépasser 5 options sur une même rangée.',
          'Laisser un groupe exclusif sans option sélectionnée par défaut.',
        ]}
      />

      <ComponentSheet
        id="comp-interrupteur"
        number="6.5.7"
        title="Interrupteur (role=switch)"
        parity="partial"
        demo={
          <>
            <button
              type="button"
              className="demo-switch"
              role="switch"
              aria-checked={switchOn}
              id="demo-switch"
              onClick={() => setSwitchOn((prev) => !prev)}
            >
              <span className="demo-switch-track" aria-hidden="true">
                <span className="demo-switch-thumb" />
              </span>
              <span>Afficher les coordonnées</span>
            </button>
            <span className="small" id="demo-switch-state">
              État : {switchOn ? 'activé' : 'désactivé'}
            </span>
          </>
        }
        whenToUse={
          <p>
            Pour activer ou désactiver immédiatement une option binaire, sans bouton « Enregistrer »
            séparé.
          </p>
        }
        howToUse={
          <p>
            Bouton portant <code>role=&quot;switch&quot;</code> et <code>aria-checked</code>,
            libellé clair à l&apos;affirmative, piste contrastée et pastille coulissante.
          </p>
        }
        doItems={[
          "Appliquer l'effet immédiatement dès le basculement.",
          "Formuler le libellé à l'affirmative (« Afficher les coordonnées »).",
        ]}
        dontItems={[
          'Utiliser un interrupteur dans un formulaire qui attend une validation finale.',
          'Utiliser une double négation (« Désactiver le masquage… »).',
        ]}
      />

      <ComponentSheet
        id="comp-curseur"
        number="6.5.8"
        title='Curseur de réglage (input[type="range"])'
        parity="target"
        demo={
          <>
            <label htmlFor="demo-slider" style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>
              Profondeur
            </label>
            <input
              id="demo-slider"
              type="range"
              min={4}
              max={24}
              step={2}
              value={sliderVal}
              style={{ accentColor: '#b91c1c', width: 150 }}
              onChange={(event) => setSliderVal(Number(event.target.value))}
            />
            <code id="demo-slider-val">{sliderVal} demi-coups</code>
          </>
        }
        whenToUse={
          <p>
            Pour ajuster une valeur numérique continue ou par paliers bornés (profondeur, temps par
            coup, mémoire, volume, niveau du bot personnalisé).
          </p>
        }
        howToUse={
          <p>
            Afficher la valeur courante avec son unité (<code>JetBrains Mono</code>) à proximité du
            libellé et permettre l&apos;ajustement au clavier (flèches).
          </p>
        }
        doItems={[
          'Afficher la valeur en direct pendant le glissement (« 16 demi-coups », « 4 s »).',
          "Proposer des raccourcis de valeurs courantes sous le curseur si l'échelle est large.",
        ]}
        dontItems={[
          'Masquer la valeur numérique ou omettre son unité.',
          'Utiliser un curseur quand une saisie exacte au chiffre près est indispensable.',
        ]}
      />
    </>
  );
};
