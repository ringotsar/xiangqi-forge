/**
 * Dual-variant checkbox prototype (`§6.5.12 #comp-checkbox`): short labels
 * and card descriptions with full keyboard accessibility.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';

/** Renders both short-label and descriptive card checkbox variants. */
export const CheckboxDemo: React.FC = () => {
  const [shortChecks, setShortChecks] = useState<{ mat: boolean; finale: boolean }>({
    mat: false,
    finale: false,
  });
  const [cardChecks, setCardChecks] = useState<{ mat: boolean; finale: boolean }>({
    mat: false,
    finale: true,
  });

  const selectedFilters = [
    ...(shortChecks.mat ? ['mat'] : []),
    ...(shortChecks.finale ? ['finale'] : []),
  ];

  return (
    <>
      <fieldset className="demo-checkbox-fieldset">
        <legend className="small">
          <strong>Libellés courts : filtres de problèmes</strong>
        </legend>
        <div className="demo-checkbox-short-options">
          <label className="demo-checkbox-short">
            <input
              type="checkbox"
              className="demo-checkbox demo-component-checkbox"
              value="mat"
              checked={shortChecks.mat}
              onChange={(event) =>
                setShortChecks((prev) => ({ ...prev, mat: event.target.checked }))
              }
            />{' '}
            Mat
          </label>
          <label className="demo-checkbox-short">
            <input
              type="checkbox"
              className="demo-checkbox demo-component-checkbox"
              value="finale"
              checked={shortChecks.finale}
              onChange={(event) =>
                setShortChecks((prev) => ({ ...prev, finale: event.target.checked }))
              }
            />{' '}
            Finale
          </label>
        </div>
      </fieldset>
      <span className="small" role="status" id="demo-component-checkbox-state">
        {selectedFilters.length > 0
          ? `Filtres : ${selectedFilters.join(', ')}.`
          : 'Aucun filtre sélectionné.'}
      </span>
      <fieldset className="demo-checkbox-fieldset demo-checkbox-cards">
        <legend className="small">
          <strong>Descriptions longues : thèmes de problèmes</strong>
        </legend>
        <div className="demo-checkbox-cards-options">
          <label className="demo-checkbox-card">
            <input
              type="checkbox"
              className="demo-checkbox"
              aria-label="Attaques de mat"
              aria-describedby="demo-checkbox-mat-description"
              checked={cardChecks.mat}
              onChange={(event) =>
                setCardChecks((prev) => ({ ...prev, mat: event.target.checked }))
              }
            />
            <span className="demo-checkbox-card-text">
              <strong>Attaques de mat</strong>
              <span id="demo-checkbox-mat-description">
                Retrouve les positions où il faut coordonner plusieurs pièces pour mettre le général
                adverse en échec et mat.
              </span>
            </span>
          </label>
          <label className="demo-checkbox-card">
            <input
              type="checkbox"
              className="demo-checkbox"
              aria-label="Finales"
              aria-describedby="demo-checkbox-finale-description"
              checked={cardChecks.finale}
              onChange={(event) =>
                setCardChecks((prev) => ({ ...prev, finale: event.target.checked }))
              }
            />
            <span className="demo-checkbox-card-text">
              <strong>Finales</strong>
              <span id="demo-checkbox-finale-description">
                Travaille les positions avec peu de pièces, où chaque déplacement peut changer
                l&apos;issue de la partie.
              </span>
            </span>
          </label>
        </div>
      </fieldset>
    </>
  );
};
