/**
 * Component usage sheets §6.16 (Dialog/ModalShell) and §6.17 (Checkbox).
 *
 * @remarks
 * Extracted from `OverlayDisclosureSheets.tsx` (issue #347, lot 11);
 * markup and demo state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';
import { CheckboxDemo } from '../../targets/CheckboxDemo';

/** Renders §6.16 and §6.17. */
export const DialogCheckboxSheets: React.FC = () => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogOpenRef = useRef<HTMLButtonElement | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      <ComponentSheet
        id="comp-dialogue"
        number="6.16"
        title="Fenêtre de dialogue et feuille mobile (ModalShell)"
        demo={
          <>
            <button
              ref={dialogOpenRef}
              type="button"
              className="sample-button"
              id="demo-component-dialog-open"
              aria-expanded={dialogOpen}
              onClick={() => {
                const dialog = dialogRef.current;
                if (dialog && !dialog.open) {
                  dialog.showModal();
                }
                setDialogOpen(true);
              }}
            >
              Ouvrir les réglages
            </button>
            <dialog
              ref={dialogRef}
              id="demo-component-dialog"
              aria-labelledby="demo-component-dialog-title"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  event.currentTarget.close();
                }
              }}
              onClose={() => {
                setDialogOpen(false);
                dialogOpenRef.current?.focus();
              }}
            >
              <h4 id="demo-component-dialog-title">Réglages du moteur</h4>
              <p>Choisissez le moteur à utiliser pour l&apos;analyse.</p>
              <div className="buttons">
                <button
                  type="button"
                  className="sample-button"
                  id="demo-component-dialog-close"
                  onClick={() => dialogRef.current?.close()}
                >
                  Fermer
                </button>
                <button
                  type="button"
                  className="sample-button primary"
                  id="demo-component-dialog-confirm"
                  onClick={() => dialogRef.current?.close()}
                >
                  Confirmer
                </button>
              </div>
            </dialog>
            <span className="small">
              La fenêtre est ancrée en bas sur téléphone et centrée sur grand écran ;{' '}
              <code>Échap</code> la ferme et rend le clavier au bouton d&apos;ouverture.
            </span>
          </>
        }
        whenToUse={
          <p>
            Pour une tâche dédiée (importer un PGN, configurer le moteur, licence) ou une
            confirmation critique sans quitter le contexte de la partie.
          </p>
        }
        howToUse={
          <p>
            Rayon <code>24 px</code>, largeur <code>448 px</code> max pour un dialogue simple.
            Comportement centralisé dans{' '}
            <a
              href={repoFileUrl('packages/ui/src/ModalShell.tsx')}
              target="_blank"
              rel="noreferrer"
            >
              <code>ModalShell.tsx</code>
            </a>
            . La variante feuille basse mobile — tiroir collé au bord inférieur, coins du bas
            droits, réservée aux téléphones (sur grand écran, les dialogues restent centrés) — est{' '}
            <a
              href={repoFileUrl('packages/ui/src/BottomSheetDialog.tsx')}
              target="_blank"
              rel="noreferrer"
            >
              <code>BottomSheetDialog.tsx</code>
            </a>
            .
          </p>
        }
        doItems={[
          'Piéger le focus dans la fenêtre et le restituer au bouton déclencheur à la fermeture.',
          "Garder l'en-tête et le bouton de fermeture toujours visibles.",
        ]}
        dontItems={[
          'Empiler deux fenêtres de dialogue l’une par-dessus l’autre.',
          'Laisser les raccourcis clavier du plateau se déclencher derrière une fenêtre ouverte.',
        ]}
      />

      <ComponentSheet
        id="comp-checkbox"
        number="6.17"
        title="Case à cocher"
        demo={<CheckboxDemo />}
        whenToUse={
          <p>
            Pour sélectionner zéro, une ou plusieurs options indépendantes dans un formulaire validé
            par un bouton.
          </p>
        }
        howToUse={
          <p>
            Case carrée <code>24 × 24 px</code>, bordure <HexSwatch hex="#64748B" /> (clair) /{' '}
            <HexSwatch hex="#94A3B8" /> (sombre), fond coché <HexSwatch hex="#B91C1C" /> /{' '}
            <HexSwatch hex="#F87171" />. Carte : fond <HexSwatch hex="#F4EDE0" /> →{' '}
            <HexSwatch hex="#FFF3EF" /> (clair), <HexSwatch hex="#1E293B" /> →{' '}
            <HexSwatch hex="#0F172A" /> (sombre).
          </p>
        }
        doItems={[
          'Rendre tout le libellé cliquable grâce à <label>.',
          'Regrouper les cases liées dans un <fieldset> avec une <legend>.',
        ]}
        dontItems={[
          'Utiliser des cases à cocher pour un choix exclusif.',
          'Déclencher une navigation ou suppression irréversible au simple cochage.',
        ]}
      />
    </>
  );
};
