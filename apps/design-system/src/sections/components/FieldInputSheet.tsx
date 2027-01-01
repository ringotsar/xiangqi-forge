/**
 * Component usage sheet §6.9 (Input/Search/Textarea/Readonly).
 *
 * @remarks
 * Extracted from `FormSheets.tsx` (issue #347, lot 11); markup and demo
 * state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';

const SAMPLE_TITLES = [
  'Wang Tianyi vs Zheng Weitong',
  'Dan Ti Pao contre Zhong Pao',
  'Mat canonique (Tsume)',
] as const;

/** Renders §6.9. */
export const FieldInputSheet: React.FC = () => {
  const [fieldVal, setFieldVal] = useState('Finale de championnat');
  const [searchVal, setSearchVal] = useState('Wang Tianyi');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [textareaVal, setTextareaVal] = useState(
    '[Event "Championnat"]\n1. C2=5 H8+7\n2. H2+3 R9+1',
  );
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
        number="6.9"
        title="Champ de saisie"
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
    </>
  );
};
