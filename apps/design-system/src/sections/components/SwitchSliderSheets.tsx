/**
 * Component usage sheets §6.12 (Switch) and §6.13 (Slider).
 *
 * @remarks
 * Extracted from `FormSheets.tsx` (issue #347, lot 11); markup and demo
 * state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';

/** Renders §6.12 and §6.13. */
export const SwitchSliderSheets: React.FC = () => {
  const [switchOn, setSwitchOn] = useState(true);
  const [sliderVal, setSliderVal] = useState(14);

  return (
    <>
      <ComponentSheet
        id="comp-interrupteur"
        number="6.12"
        title="Interrupteur (role=switch)"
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
        number="6.13"
        title='Curseur de réglage (input[type="range"])'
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
