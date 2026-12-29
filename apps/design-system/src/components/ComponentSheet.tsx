/**
 * Shared component sheet container enforcing `.comp-mini-demo` strictly before
 * `.comp-sheet-cols` and displaying the App ↔ Charter {@link ParityBadge}.
 *
 * @packageDocumentation
 */
import React from 'react';
import { parityStatusForId } from '../content/parity-registry';
import { ParityBadge } from './ParityBadge';

/** Props accepted by {@link ComponentSheet}. */
export interface ComponentSheetProps {
  readonly id: string;
  readonly number: string;
  readonly title: string;
  readonly stackedDemo?: boolean;
  readonly demo: React.ReactNode;
  readonly whenToUse: React.ReactNode;
  readonly howToUse: React.ReactNode;
  readonly doItems: readonly React.ReactNode[];
  readonly dontItems: readonly React.ReactNode[];
  readonly extraFullBlock?: React.ReactNode;
}

/**
 * Renders one numbered component usage sheet (§6.6–§6.31).
 *
 * @remarks
 * The parity badge is derived from `PARITY_REGISTRY` by `id` (the single source of truth),
 * so a sheet can never contradict the governance table.
 */
export const ComponentSheet: React.FC<ComponentSheetProps> = ({
  id,
  number,
  title,
  stackedDemo = false,
  demo,
  whenToUse,
  howToUse,
  doItems,
  dontItems,
  extraFullBlock,
}) => (
  <article className="comp-sheet" id={id}>
    <div className="comp-sheet-head">
      <h4>
        {number} {title}
      </h4>
      <ParityBadge status={parityStatusForId(id)} />
    </div>
    <div className={`comp-mini-demo${stackedDemo ? ' comp-mini-demo-stack' : ''}`}>{demo}</div>
    <div className="comp-sheet-cols">
      <div className="comp-sheet-block">
        <h5>Quand l&apos;utiliser ?</h5>
        {whenToUse}
      </div>
      <div className="comp-sheet-block">
        <h5>Comment l&apos;utiliser ?</h5>
        {howToUse}
      </div>
      <div className="comp-sheet-block comp-do">
        <h5>À faire</h5>
        <ul>
          {doItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="comp-sheet-block comp-dont">
        <h5>À ne pas faire</h5>
        <ul>
          {dontItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>
      {extraFullBlock}
    </div>
  </article>
);
