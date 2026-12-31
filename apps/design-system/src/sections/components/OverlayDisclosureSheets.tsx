/**
 * Component usage sheets §6.14 (Accordion), §6.15 (Progress/Loading),
 * §6.16 (Dialog/ModalShell), §6.17 (Checkbox), §6.18 (Tabs), and
 * §6.19 (Alert & Toast).
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';
import { CheckboxDemo } from '../../targets/CheckboxDemo';

const TAB_ITEMS = [
  { label: 'Coups', panel: 'Coups : liste chronologique des demi-coups joués.' },
  {
    label: 'Analyse',
    panel: 'Analyse : meilleures variantes Multi-PV et menaces détectées.',
  },
  {
    label: 'Ouvertures',
    panel: 'Ouvertures : fréquences statistiques des suites de référence.',
  },
] as const;

/** Renders §6.14 through §6.19. */
export const OverlayDisclosureSheets: React.FC = () => {
  const [progressMode, setProgressMode] = useState<'determinate' | 'indeterminate'>('determinate');
  const [progressVal, setProgressVal] = useState(65);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogOpenRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [alertState, setAlertState] = useState<'warning' | 'hidden' | 'toast'>('warning');
  const isIndeterminate = progressMode === 'indeterminate';

  return (
    <>
      <ComponentSheet
        id="comp-accordeon"
        number="6.14"
        title="Accordéon / bloc dépliable (<details>)"
        demo={
          <details id="demo-component-accordion">
            <summary>Paramètres avancés</summary>
            <p>Profondeur : 16 demi-coups · Mémoire : 512 Mo</p>
          </details>
        }
        whenToUse={
          <p>
            Pour garder une vue principale simple en repliant des paramètres avancés ou des groupes
            de navigation secondaires.
          </p>
        }
        howToUse={
          <p>
            Utiliser un élément natif <code>&lt;details&gt;</code> / <code>&lt;summary&gt;</code>{' '}
            (ou <code>aria-expanded</code> + <code>aria-controls</code>), muni d&apos;un chevron
            pivotant en <code>200 ms</code>.
          </p>
        }
        doItems={[
          "Garder les réglages avancés repliés par défaut à l'ouverture d'une fenêtre.",
          'Nommer précisément ce qui est masqué (« Paramètres avancés »).',
        ]}
        dontItems={[
          "Imbriquer un lien cliquable ou un bouton à l'intérieur d'un <summary>.",
          'Cacher une action indispensable ou un message d’erreur bloquant dans un bloc replié.',
        ]}
      />

      <ComponentSheet
        id="comp-progression"
        number="6.15"
        title="Barre de progression et état de chargement"
        demo={
          <>
            <div className="demo-progress-controls" role="group" aria-label="Mode de progression">
              <button
                type="button"
                className="state-chip demo-progress-chip"
                data-progress-mode="determinate"
                aria-pressed={!isIndeterminate}
                onClick={() => setProgressMode('determinate')}
              >
                Déterminée (%)
              </button>
              <button
                type="button"
                className="state-chip demo-progress-chip"
                data-progress-mode="indeterminate"
                aria-pressed={isIndeterminate}
                onClick={() => setProgressMode('indeterminate')}
              >
                Indéterminée (plein écran)
              </button>
            </div>
            <div
              className="demo-progress-stage"
              id="demo-progress-stage"
              data-progress-mode={progressMode}
            >
              <div className="demo-progress-panel" data-progress-panel="determinate">
                <div className="demo-progress-wrap">
                  <div className="small demo-progress-header">
                    <span>Revue de partie en cours</span>
                    <code id="demo-progress-text">{progressVal} %</code>
                  </div>
                  <div
                    className="demo-progress-bar"
                    role="progressbar"
                    aria-label="Avancement de la revue de partie"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressVal}
                    id="demo-progress"
                  >
                    <div
                      className="demo-progress-fill"
                      id="demo-progress-fill"
                      style={{ width: `${progressVal}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="sample-button discreet"
                  id="demo-progress-step"
                  disabled={isIndeterminate}
                  onClick={() =>
                    setProgressVal((prev) => (prev >= 100 ? 20 : Math.min(100, prev + 15)))
                  }
                >
                  Avancer (+15 %)
                </button>
              </div>
              <div
                className="demo-progress-panel demo-fullscreen-loader"
                id="demo-fullscreen-loader"
                data-progress-panel="indeterminate"
                {...(isIndeterminate ? { 'aria-busy': true } : {})}
              >
                <div className="demo-fullscreen-head">
                  <span className="demo-loader-spinner" aria-hidden="true" />
                  <strong>Chargement de l&apos;écran de jeu…</strong>
                  <span className="demo-loader-badge">Durée inconnue</span>
                </div>
                <div
                  className="demo-progress-bar"
                  role="progressbar"
                  aria-label="Chargement de l'écran de jeu"
                  id="demo-progress-indeterminate"
                >
                  <div className="demo-progress-fill-indeterminate" />
                </div>
                <span className="small">
                  Aperçu miniature d&apos;un écran de chargement plein écran : fond neutre sans
                  flash de thème, aucun faux pourcentage, lisible même sans animation.
                </span>
              </div>
            </div>
            <span className="small" role="status" aria-live="polite" id="demo-progress-status">
              {isIndeterminate
                ? 'Mode indéterminé (plein écran) : aria-busy="true", aucun faux pourcentage (aria-valuenow absent).'
                : `Mode déterminé : ${progressVal} % (aria-valuenow renseigné).`}
            </span>
          </>
        }
        whenToUse={
          <p>
            Pour indiquer une opération longue mesurable ou couvrir une attente de durée inconnue (
            <code>ScreenFallback.tsx</code>, démarrage WASM).
          </p>
        }
        howToUse={
          <>
            <p>
              <strong>Déterminée :</strong> <code>role=&quot;progressbar&quot;</code> avec{' '}
              <code>aria-valuenow</code>. <strong>Indéterminée :</strong>{' '}
              <code>aria-busy=&quot;true&quot;</code> et <code>role=&quot;progressbar&quot;</code>{' '}
              sans <code>aria-valuenow</code>.
            </p>
            <p>
              <strong>
                Écart actuel dans le code (décision <code>DS-08</code>) :
              </strong>{' '}
              aucun composant de <code>src/</code> n&apos;expose encore{' '}
              <code>role=&quot;progressbar&quot;</code>.
            </p>
          </>
        }
        doItems={[
          'Afficher aria-valuenow uniquement si la progression est mesurable.',
          'Garantir une lecture statique sous prefers-reduced-motion.',
        ]}
        dontItems={[
          'Inventer un faux pourcentage ou laisser une barre bloquée à 99 %.',
          "Rendre l'attente illisible sans animation.",
        ]}
      />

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

      <ComponentSheet
        id="comp-onglets"
        number="6.18"
        title="Onglets (role=tablist)"
        demo={
          <>
            <div
              className="demo-tabs"
              role="tablist"
              aria-label="Vues du panneau d'analyse"
              id="demo-tabs"
            >
              {TAB_ITEMS.map((item, idx) => (
                <button
                  key={item.label}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  id={`demo-tab-${idx}`}
                  role="tab"
                  aria-selected={activeTab === idx}
                  aria-controls="demo-tab-panel"
                  tabIndex={activeTab === idx ? 0 : -1}
                  data-label={item.label}
                  onClick={() => setActiveTab(idx)}
                  onKeyDown={(event) => {
                    let next = -1;
                    if (event.key === 'ArrowRight') next = (idx + 1) % TAB_ITEMS.length;
                    else if (event.key === 'ArrowLeft')
                      next = (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
                    else if (event.key === 'Home') next = 0;
                    else if (event.key === 'End') next = TAB_ITEMS.length - 1;
                    if (next >= 0) {
                      event.preventDefault();
                      setActiveTab(next);
                      tabRefs.current[next]?.focus();
                    }
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div
              className="demo-tab-panel"
              role="tabpanel"
              id="demo-tab-panel"
              aria-labelledby={`demo-tab-${activeTab}`}
            >
              {TAB_ITEMS[activeTab]?.panel}
            </div>
          </>
        }
        whenToUse={
          <p>
            Pour alterner entre 2 à 4 vues complémentaires d&apos;un même écran sans changer de
            page.
          </p>
        }
        howToUse={
          <p>
            Barre horizontale avec <code>role=&quot;tablist&quot;</code>, boutons{' '}
            <code>role=&quot;tab&quot;</code> (<code>aria-selected</code>) et panneau{' '}
            <code>role=&quot;tabpanel&quot;</code>.
          </p>
        }
        doItems={[
          "Limiter chaque libellé d'onglet à 1 ou 2 mots.",
          'Permettre la navigation au clavier entre onglets.',
        ]}
        dontItems={[
          "Empiler deux rangées d'onglets l'une sur l'autre.",
          'Utiliser des onglets pour un parcours séquentiel par étapes.',
        ]}
      />

      <ComponentSheet
        id="comp-alerte"
        number="6.19"
        title="Bandeau d'alerte et notification temporaire (toast)"
        demo={
          <>
            <div
              className={alertState === 'toast' ? 'demo-toast' : 'demo-alert'}
              role="status"
              id="demo-component-alert"
              hidden={alertState === 'hidden'}
            >
              {alertState === 'toast' ? (
                'Confirmation : FEN copié.'
              ) : (
                <>
                  <strong>Avertissement :</strong> le fournisseur distant est indisponible ;
                  l&apos;analyse poursuit avec le moteur local hors-ligne.
                </>
              )}
            </div>
            <button
              type="button"
              className="sample-button discreet"
              id="demo-component-alert-dismiss"
              onClick={() => setAlertState('hidden')}
            >
              Masquer l&apos;avertissement
            </button>
            <button
              type="button"
              className="sample-button"
              id="demo-component-alert-show"
              onClick={() => setAlertState('toast')}
            >
              Afficher une confirmation
            </button>
          </>
        }
        whenToUse={
          <p>
            <strong>Bandeau d&apos;alerte ponctuel</strong> pour un avertissement ou erreur
            refermable.{' '}
            <strong>
              Notification temporaire (toast) — cible non implémentée dans l&apos;application
            </strong>{' '}
            (seul un bandeau intégré de 3,5 s existe dans <code>EngineSettingsModal.tsx</code>).
          </p>
        }
        howToUse={
          <p>
            Bordure latérale colorée, icône sémantique et message court. Utiliser{' '}
            <code>role=&quot;status&quot;</code> pour une information et{' '}
            <code>role=&quot;alert&quot;</code> uniquement pour une erreur urgente.
          </p>
        }
        doItems={[
          "Laisser un message d'erreur affiché jusqu'à correction ou fermeture volontaire.",
          "Placer une notification temporaire hors de l'échiquier.",
        ]}
        dontItems={[
          "Faire disparaître automatiquement un message d'erreur.",
          'Empiler plusieurs notifications simultanées couvrant la barre mobile.',
        ]}
      />
    </>
  );
};
