/**
 * Target PGN dropzone prototype (`§6.5.22 #comp-depot`) with full keyboard
 * alternatives and strict file type/size validation.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';

type DropState = 'idle' | 'drag-valid' | 'drag-invalid' | 'reading' | 'success' | 'error';

const MAX_DROP_BYTES = 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set([
  'text/plain',
  'text/pgn',
  'application/x-chess-pgn',
  'application/vnd.chess-pgn',
]);

const DROP_CHIPS: readonly { readonly key: DropState; readonly label: string }[] = [
  { key: 'idle', label: 'Repos' },
  { key: 'drag-valid', label: 'Survol accepté' },
  { key: 'drag-invalid', label: 'Survol refusé' },
  { key: 'reading', label: 'Lecture' },
  { key: 'success', label: 'Succès' },
  { key: 'error', label: 'Erreur' },
];

const DROP_MESSAGES: Readonly<Record<DropState, string>> = {
  idle: "En attente d'un fichier .pgn ou .txt (1 Mo max). Les boutons Parcourir et Coller restent accessibles au clavier.",
  'drag-valid': 'Survol accepté : fichier compatible prêt à être déposé.',
  'drag-invalid': 'Survol refusé : seuls les fichiers .pgn et .txt (1 Mo max) sont acceptés.',
  reading: 'Lecture du fichier en cours…',
  success: 'Fichier importé : ouverture-canon.pgn (4 Ko).',
  error: 'Import refusé : format non pris en charge ou taille supérieure à 1 Mo.',
};

interface TransferInspection {
  readonly valid: boolean;
  readonly reason?: 'type' | 'size' | 'no-file';
  readonly name: string;
}

function inspectTransfer(
  dataTransfer: DataTransfer | null,
  requireFile: boolean,
): TransferInspection {
  const file = dataTransfer?.files?.[0];
  if (file) {
    const name = file.name || 'fichier';
    if (!/\.(pgn|txt)$/i.test(name)) return { valid: false, reason: 'type', name };
    if (file.size > MAX_DROP_BYTES) return { valid: false, reason: 'size', name };
    return { valid: true, name };
  }
  if (!requireFile) {
    const item = dataTransfer?.items?.[0];
    if (item && item.kind === 'file') {
      const mime = (item.type || '').toLowerCase();
      if (mime && !ACCEPTED_MIME_TYPES.has(mime)) {
        return { valid: false, reason: 'type', name: '' };
      }
      return { valid: true, name: '' };
    }
  }
  return { valid: false, reason: 'no-file', name: '' };
}

/** Renders the 6-state PGN dropzone prototype preserving keyboard alternatives. */
export const PgnDropzoneDemo: React.FC = () => {
  const [dropState, setDropState] = useState<DropState>('idle');
  const [statusMessage, setStatusMessage] = useState(DROP_MESSAGES.idle);

  const applyState = (next: DropState, customMessage?: string): void => {
    setDropState(next);
    setStatusMessage(customMessage ?? DROP_MESSAGES[next]);
  };

  return (
    <>
      <div className="demo-drop-controls" role="group" aria-label="État de la zone de dépôt">
        {DROP_CHIPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="state-chip demo-drop-chip"
            data-drop-state={chip.key}
            aria-pressed={dropState === chip.key}
            onClick={() => applyState(chip.key)}
          >
            {chip.label}
          </button>
        ))}
      </div>
      <div
        className="demo-dropzone"
        id="demo-component-dropzone"
        data-drop-state={dropState}
        {...(dropState === 'reading' ? { 'aria-busy': true } : {})}
        onDragOver={(event) => {
          event.preventDefault();
          const result = inspectTransfer(event.dataTransfer, false);
          try {
            if (event.dataTransfer) {
              event.dataTransfer.dropEffect = result.valid ? 'copy' : 'none';
            }
          } catch {
            // Synthetic DragEvent implementations may expose a read-only DataTransfer.
          }
          if (result.valid) {
            applyState(
              'drag-valid',
              result.name
                ? `Survol accepté : ${result.name} prêt à être déposé.`
                : DROP_MESSAGES['drag-valid'],
            );
          } else if (result.reason === 'no-file') {
            applyState(
              'drag-invalid',
              'Survol refusé : aucun fichier détecté (déposer un fichier .pgn ou .txt).',
            );
          } else {
            applyState(
              'drag-invalid',
              result.reason === 'size'
                ? `Survol refusé : ${result.name || 'fichier'} dépasse la limite de 1 Mo.`
                : `Survol refusé : ${result.name || 'format non accepté'} (seuls .pgn et .txt sont acceptés).`,
            );
          }
        }}
        onDragLeave={(event) => {
          if (
            event.relatedTarget instanceof Node &&
            event.currentTarget.contains(event.relatedTarget)
          ) {
            return;
          }
          if (dropState === 'drag-valid' || dropState === 'drag-invalid') {
            applyState('idle');
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          const result = inspectTransfer(event.dataTransfer, true);
          if (result.valid) {
            applyState(
              'success',
              result.name
                ? `Fichier importé : ${result.name} (dépôt accepté).`
                : DROP_MESSAGES.success,
            );
          } else if (result.reason === 'no-file') {
            applyState(
              'error',
              'Import refusé : aucun fichier détecté (déposer un fichier .pgn ou .txt).',
            );
          } else {
            applyState(
              'error',
              result.reason === 'size'
                ? `Import refusé : ${result.name || 'fichier'} dépasse la taille maximale de 1 Mo.`
                : `Import refusé : ${result.name || 'format'} non pris en charge (formats acceptés : .pgn, .txt).`,
            );
          }
        }}
      >
        <div className="demo-dropzone-states">
          <div className="demo-dropzone-item" data-drop-panel="idle">
            <span className="demo-dropzone-head">
              <span aria-hidden="true">↑</span>Glissez-déposez un fichier PGN ici
            </span>
            <span className="demo-dropzone-meta">
              Formats acceptés : .pgn, .txt · taille maximale : 1 Mo
            </span>
          </div>
          <div className="demo-dropzone-item" data-drop-panel="drag-valid">
            <span className="demo-dropzone-head">
              <span aria-hidden="true">↓</span>Relâchez pour importer le fichier
            </span>
            <span className="demo-dropzone-meta">
              Format compatible (.pgn ou .txt) — cible prête à recevoir le dépôt.
            </span>
          </div>
          <div className="demo-dropzone-item" data-drop-panel="drag-invalid">
            <span className="demo-dropzone-head">
              <span aria-hidden="true">✕</span>Survol refusé : fichier non accepté
            </span>
            <span className="demo-dropzone-meta">
              Déposez uniquement un fichier .pgn ou .txt de 1 Mo maximum.
            </span>
          </div>
          <div className="demo-dropzone-item" data-drop-panel="reading">
            <span className="demo-dropzone-head">
              <span className="demo-dropzone-spinner" aria-hidden="true" />
              Lecture du fichier en cours…
            </span>
            <span className="demo-dropzone-meta">
              Extraction de la notation PGN avant validation de la partie.
            </span>
          </div>
          <div className="demo-dropzone-item" data-drop-panel="success">
            <span className="demo-dropzone-head">
              <span aria-hidden="true">✓</span>Import réussi — partie prête
            </span>
            <span className="demo-dropzone-meta">
              Notation PGN validée — le détail du fichier est annoncé ci-dessous.
            </span>
          </div>
          <div className="demo-dropzone-item" data-drop-panel="error">
            <span className="demo-dropzone-head">
              <span aria-hidden="true">✕</span>Import refusé : type ou taille non valide
            </span>
            <span className="demo-dropzone-meta">
              Utilisez un fichier .pgn ou .txt d&apos;au plus 1 Mo, ou collez le texte ci-dessous.
            </span>
          </div>
        </div>
        <div className="demo-dropzone-actions">
          <button
            type="button"
            className="sample-button"
            id="demo-dropzone-browse"
            onClick={() =>
              applyState(
                'success',
                'Parcours clavier activé : ouverture-canon.pgn chargé sans glisser-déposer.',
              )
            }
          >
            Parcourir un fichier
          </button>
          <button
            type="button"
            className="sample-button discreet"
            id="demo-dropzone-paste"
            onClick={() =>
              applyState(
                'success',
                'Collage PGN activé au clavier : notation importée sans glisser-déposer.',
              )
            }
          >
            Coller un PGN
          </button>
        </div>
      </div>
      <span className="small" role="status" aria-live="polite" id="demo-dropzone-status">
        {statusMessage}
      </span>
    </>
  );
};
