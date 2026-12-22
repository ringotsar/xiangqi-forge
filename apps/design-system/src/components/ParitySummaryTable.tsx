/**
 * Governance table rendering the live parity matrix between the target design
 * charter and the current application implementation (`PARITY_REGISTRY`).
 *
 * @packageDocumentation
 */
import React from 'react';
import { PARITY_REGISTRY, type ParityStatus } from '../content/parity-registry';
import { repoFileUrl } from '../lib/repo-links';
import { ParityBadge } from './ParityBadge';

function countByStatus(status: ParityStatus): number {
  return PARITY_REGISTRY.filter((entry) => entry.status === status).length;
}

/** Summarizes alignment counts and lists every divergence awaiting the app redesign. */
export const ParitySummaryTable: React.FC = () => (
  <div className="space-y-4">
    <div className="flex flex-wrap gap-3 text-sm text-text-secondary">
      <span>
        <strong className="text-text-primary">{countByStatus('aligned')}</strong> alignés
      </span>
      <span>
        <strong className="text-text-primary">{countByStatus('partial')}</strong> partiels
      </span>
      <span>
        <strong className="text-text-primary">{countByStatus('target')}</strong> cibles charte
      </span>
    </div>

    <div className="table-scroll">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border-warm bg-surface-card">
            <th className="px-3 py-2 font-semibold text-text-primary">Section</th>
            <th className="px-3 py-2 font-semibold text-text-primary">Composant</th>
            <th className="px-3 py-2 font-semibold text-text-primary">Statut</th>
            <th className="px-3 py-2 font-semibold text-text-primary">Sources liées</th>
            <th className="px-3 py-2 font-semibold text-text-primary">Écarts conservés</th>
          </tr>
        </thead>
        <tbody>
          {PARITY_REGISTRY.map((entry) => (
            <tr key={entry.id} className="border-b border-border-warm last:border-b-0 align-top">
              <td className="px-3 py-2.5 font-mono text-xs text-text-secondary">
                §{entry.section}
              </td>
              <td className="px-3 py-2.5 font-medium text-text-primary">{entry.title}</td>
              <td className="px-3 py-2.5 whitespace-nowrap">
                <ParityBadge status={entry.status} />
              </td>
              <td className="px-3 py-2.5">
                <ul className="space-y-1 font-mono text-xs">
                  {entry.appFiles.map((file) => (
                    <li key={file}>
                      <a
                        href={repoFileUrl(file)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-accent underline-offset-2 hover:underline"
                      >
                        {file}
                      </a>
                    </li>
                  ))}
                </ul>
              </td>
              <td className="px-3 py-2.5 text-xs text-text-secondary">
                {entry.divergences.length === 0
                  ? 'Aucun écart : partage direct.'
                  : entry.divergences.join(' ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);
