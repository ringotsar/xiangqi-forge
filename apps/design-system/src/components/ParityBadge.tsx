/**
 * Displays the parity tier badge (`Aligné`, `Partiel`, or `Cible charte`)
 * using `@xiangqi-forge/ui`'s `Badge` primitive.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Badge, type BadgeTone } from '@xiangqi-forge/ui';
import type { ParityStatus } from '../content/parity-registry';

const STATUS_META: Readonly<Record<ParityStatus, { label: string; tone: BadgeTone }>> = {
  aligned: { label: 'Aligné', tone: 'success' },
  partial: { label: 'Partiel', tone: 'accent' },
  target: { label: 'Cible charte', tone: 'warm' },
};

/** Props accepted by {@link ParityBadge}. */
export interface ParityBadgeProps {
  /** Sharing tier between the charter entry and the application. */
  readonly status: ParityStatus;
}

/** Accessible status badge showing how a charter entry aligns with the app. */
export const ParityBadge: React.FC<ParityBadgeProps> = ({ status }) => {
  const { label, tone } = STATUS_META[status];
  return <Badge tone={tone}>{label}</Badge>;
};
