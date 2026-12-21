/**
 * Interactive layer toggle, colour, opacity, and WCAG contrast table for the
 * target board lab (`§6.4 #echiquier`).
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  classifyContrastRating,
  computeBoardLayerContrast,
  formatContrastRatioFr,
  thirdVariantAlpha,
} from '@xiangqi-forge/design';
import type { BoardLabState, LayerDefinition, LayerKey } from './board-lab-data';

/** Props accepted by {@link BoardLabContrastTable}. */
export interface BoardLabContrastTableProps<K extends LayerKey> {
  readonly tbodyId: string;
  readonly headingLabel: string;
  readonly layers: readonly LayerDefinition<K>[];
  readonly state: BoardLabState;
  readonly boardBg: string;
  readonly useCasing: boolean;
  readonly onToggle: (key: K, on: boolean) => void;
  readonly onColorChange: (key: K, color: string) => void;
  readonly onAlphaChange: (key: K, alpha: number) => void;
}

function buildPillMeta(
  layer: LayerDefinition,
  color: string,
  alpha: number,
  boardBg: string,
  useCasing: boolean,
): { readonly className: string; readonly title: string; readonly text: string } {
  if (layer.key === 'multiPv') {
    const a2 = alpha;
    const a3 = thirdVariantAlpha(alpha);
    const r2 = computeBoardLayerContrast({
      boardBg,
      colorHex: color,
      alpha: a2,
      isArrow: true,
      useCasing,
    });
    const r3 = computeBoardLayerContrast({
      boardBg,
      colorHex: color,
      alpha: a3,
      isArrow: true,
      useCasing,
    });
    return {
      className: `contrast-pill ${classifyContrastRating(r3.effective)}`,
      title: `Variante #3 (${Math.round(a3 * 100)} %) : ${formatContrastRatioFr(r3.effective)} · Variante #2 (${Math.round(a2 * 100)} %) : ${formatContrastRatioFr(r2.effective)}`,
      text: formatContrastRatioFr(r3.effective),
    };
  }

  const res = computeBoardLayerContrast({
    boardBg,
    colorHex: color,
    alpha,
    isArrow: layer.isArrow,
    useCasing,
  });
  const title =
    res.onCasing !== undefined && res.casingOnBoard !== undefined
      ? `Opacité ${Math.round(alpha * 100)} % · avec contour : flèche / contour ${formatContrastRatioFr(res.onCasing)}, contour / fond ${formatContrastRatioFr(res.casingOnBoard)} (sans contour : ${formatContrastRatioFr(res.direct)})`
      : `Opacité ${Math.round(alpha * 100)} % · contraste sur le fond : ${formatContrastRatioFr(res.direct)}`;
  return {
    className: `contrast-pill ${classifyContrastRating(res.effective)}`,
    title,
    text: formatContrastRatioFr(res.effective),
  };
}

/** Renders editable layer controls paired with live WCAG 2.1 contrast badges. */
export function BoardLabContrastTable<K extends LayerKey>({
  tbodyId,
  headingLabel,
  layers,
  state,
  boardBg,
  useCasing,
  onToggle,
  onColorChange,
  onAlphaChange,
}: BoardLabContrastTableProps<K>): React.ReactElement {
  return (
    <div className="table-scroll">
      <table className="board-lab-table">
        <thead>
          <tr>
            <th>Actif</th>
            <th>{headingLabel}</th>
            <th>Couleur</th>
            <th>Opacité</th>
            <th>Contraste</th>
          </tr>
        </thead>
        <tbody id={tbodyId}>
          {layers.map((layer) => {
            const cfg = state[layer.key];
            const pill = buildPillMeta(layer, cfg.color, cfg.alpha, boardBg, useCasing);
            return (
              <tr key={layer.key}>
                <td>
                  <input
                    type="checkbox"
                    checked={cfg.on}
                    aria-label={`Afficher : ${layer.label}`}
                    onChange={(event) => onToggle(layer.key, event.target.checked)}
                  />
                </td>
                <td>{layer.label}</td>
                <td>
                  <input
                    type="color"
                    value={cfg.color}
                    data-layer-color={layer.key}
                    aria-label={`Couleur : ${layer.label}`}
                    onChange={(event) => onColorChange(layer.key, event.target.value)}
                  />
                </td>
                <td>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={String(cfg.alpha)}
                    disabled={!layer.fillable}
                    aria-label={`Opacité : ${layer.label}`}
                    onChange={(event) =>
                      onAlphaChange(layer.key, Number.parseFloat(event.target.value))
                    }
                  />
                </td>
                <td data-board-ratio={layer.key}>
                  <span className={pill.className} title={pill.title}>
                    {pill.text}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
