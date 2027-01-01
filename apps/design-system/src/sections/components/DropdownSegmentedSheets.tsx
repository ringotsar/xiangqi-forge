/**
 * Component usage sheets §6.10 (Dropdown) and §6.11 (Segmented Control).
 *
 * @remarks
 * Extracted from `FormSheets.tsx` (issue #347, lot 11); markup and demo
 * state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { SegmentedControl } from '@xiangqi-forge/ui';
import { CharterDropdown } from '../../components/CharterDropdown';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';

type SideChoice = 'red' | 'random' | 'black';
type ThemeChoice = 'system' | 'light' | 'dark';

/** Renders §6.10 and §6.11. */
export const DropdownSegmentedSheets: React.FC = () => {
  const [choiceVal, setChoiceVal] = useState('Standard');
  const [side, setSide] = useState<SideChoice>('red');
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>('system');

  return (
    <>
      <ComponentSheet
        id="comp-liste"
        number="6.10"
        title="Liste déroulante"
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
                <code>PlaybackControls.tsx</code>).
              </li>
            </ul>
          </div>
        }
      />

      <ComponentSheet
        id="comp-segmente"
        number="6.11"
        title="Sélecteur segmenté / groupe de choix exclusif (radio)"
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
    </>
  );
};
