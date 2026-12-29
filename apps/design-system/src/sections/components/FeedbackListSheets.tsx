/**
 * Component usage sheets §6.20 (Badge/Chip), §6.21 (Tooltip), §6.22
 * (Empty State), §6.23 (Pagination), and §6.24 (Move History Table).
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { MoveTableDemo } from '../../targets/MoveTableDemo';

/** Renders §6.20 through §6.24. */
export const FeedbackListSheets: React.FC = () => {
  const [badgeActive, setBadgeActive] = useState(false);
  const [emptyResetDone, setEmptyResetDone] = useState(false);
  const [page, setPage] = useState(1);
  const [triggerHovered, setTriggerHovered] = useState(false);
  const [tooltipHovered, setTooltipHovered] = useState(false);
  const [tipFocused, setTipFocused] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);

  const tipOpen = (triggerHovered || tooltipHovered || tipFocused) && !tipDismissed;
  useEffect(() => {
    if (!tipOpen) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setTipDismissed(true);
        // Hidden (`display: none`) tooltips do not emit `mouseleave` in browsers.
        setTooltipHovered(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tipOpen]);

  const rangeStart = (page - 1) * 20 + 1;
  const rangeEnd = Math.min(page * 20, 145);

  return (
    <>
      <ComponentSheet
        id="comp-badge"
        number="6.20"
        title="Badge de statut et puce de filtre"
        demo={
          <>
            <span>Hors-ligne</span>
            <button
              type="button"
              className="sample-button"
              aria-pressed={badgeActive}
              id="demo-component-badge"
              onClick={() => setBadgeActive((prev) => !prev)}
            >
              Finales
            </button>
            <span className="small" id="demo-component-badge-state">
              {badgeActive ? 'Filtre actif.' : 'Filtre inactif.'}
            </span>
          </>
        }
        whenToUse={
          <p>
            <strong>Badge</strong> (non cliquable) pour qualifier un élément. <strong>Puce</strong>{' '}
            (cliquable) pour activer ou retirer rapidement un filtre.
          </p>
        }
        howToUse={
          <p>
            Capsule compacte (≥ <code>4,5 : 1</code>). Tons jetonisés : <code>neutral</code> (
            <code>surface.card.muted</code>), <code>warm</code>/<code>accent</code> (
            <code>surface.badge.warm</code>, texte encre ou cinabre), <code>success</code> (
            <code>surface.success</code> / <code>border.success</code> / <code>text.success</code>)
            et <code>danger</code> (<code>surface.danger</code> / <code>border.danger</code> /{' '}
            <code>text.danger</code>) — aucun <code>slate</code>/<code>amber</code>/
            <code>emerald</code> codé en dur. Une puce est un{' '}
            <code>&lt;button aria-pressed&gt;</code> avec coche réservée et largeur fixe pour éviter
            tout décalage.
          </p>
        }
        doItems={[
          'Distinguer visuellement un badge informatif statique d’une puce interactive.',
          'Limiter le texte à 1 ou 2 mots.',
        ]}
        dontItems={[
          'Multiplier plus de 2 ou 3 badges sur une même carte.',
          'Utiliser la couleur seule pour distinguer une puce active.',
        ]}
      />

      <ComponentSheet
        id="comp-infobulle"
        number="6.21"
        title="Infobulle (tooltip)"
        demo={
          <>
            <button
              type="button"
              className="sample-button demo-tooltip-trigger"
              aria-describedby={tipDismissed ? undefined : 'demo-component-tooltip'}
              onMouseEnter={() => {
                setTipDismissed(false);
                setTriggerHovered(true);
              }}
              onMouseLeave={() => {
                setTriggerHovered(false);
              }}
              onFocus={() => {
                setTipDismissed(false);
                setTipFocused(true);
              }}
              onBlur={() => {
                setTipFocused(false);
              }}
            >
              Raccourcis
            </button>
            <span
              className="demo-tooltip"
              role="tooltip"
              id="demo-component-tooltip"
              hidden={tipDismissed}
              onMouseEnter={() => setTooltipHovered(true)}
              onMouseLeave={() => setTooltipHovered(false)}
            >
              Espace : lecture
            </span>
          </>
        }
        whenToUse={
          <p>
            Pour apporter une précision secondaire très courte au survol ou au focus clavier
            d&apos;une commande déjà compréhensible sans elle.
          </p>
        }
        howToUse={
          <p>
            Lier l&apos;infobulle via <code>aria-describedby</code>, la rendre accessible au focus
            clavier et refermable par <code>Échap</code>.
          </p>
        }
        doItems={[
          'Garder le texte en une phrase brève sans lien ni bouton interne.',
          "Veiller à ce que l'interface reste utilisable sur tactile sans infobulle.",
        ]}
        dontItems={[
          'Placer une consigne indispensable uniquement dans une infobulle.',
          'Mettre du contenu interactif dans une infobulle.',
        ]}
      />

      <ComponentSheet
        id="comp-vide"
        number="6.22"
        title="État vide"
        demo={
          <>
            <div id="demo-component-empty-state" hidden={emptyResetDone}>
              <strong>Aucune partie trouvée.</strong>
              <p>Essaie d&apos;effacer les filtres de recherche.</p>
              <button
                type="button"
                className="sample-button discreet"
                id="demo-component-empty-reset"
                onClick={() => setEmptyResetDone(true)}
              >
                Effacer les filtres
              </button>
            </div>
            <span
              className="small"
              role="status"
              id="demo-component-empty-result"
              hidden={!emptyResetDone}
            >
              Les filtres sont effacés ; 12 parties sont disponibles.
            </span>
          </>
        }
        whenToUse={
          <p>
            Lorsqu&apos;une liste, un historique ou un résultat de recherche ne contient aucun
            élément à afficher.
          </p>
        }
        howToUse={
          <p>
            Bloc sobre combinant une explication factuelle et une action de récupération claire («
            Effacer les filtres »).
          </p>
        }
        doItems={[
          'Proposer une porte de sortie immédiate.',
          'Rédiger un message factuel sans ton culpabilisant.',
        ]}
        dontItems={[
          'Laisser une zone totalement blanche sans explication.',
          'Présenter un état vide normal comme une erreur rouge.',
        ]}
      />

      <ComponentSheet
        id="comp-pagination"
        number="6.23"
        title="Pagination et chargement progressif"
        demo={
          <>
            <nav aria-label="Pagination">
              <button
                type="button"
                className="sample-button discreet"
                id="demo-component-page-prev"
                disabled={page === 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              >
                Précédent
              </button>
              <button
                type="button"
                className="sample-button"
                aria-current="page"
                id="demo-component-page-number"
              >
                {page}
              </button>
              <button
                type="button"
                className="sample-button discreet"
                id="demo-component-page-next"
                disabled={page === 8}
                onClick={() => setPage((prev) => Math.min(8, prev + 1))}
              >
                Suivant
              </button>
            </nav>
            <span className="small" id="demo-component-page-status">
              Éléments {rangeStart}–{rangeEnd} sur 145
            </span>
          </>
        }
        whenToUse={
          <p>
            Dès qu&apos;une liste dépasse une vingtaine d&apos;entrées et doit rester rapide à
            parcourir sur mobile comme sur bureau.
          </p>
        }
        howToUse={
          <p>
            Conteneur <code>&lt;nav aria-label=&quot;Pagination&quot;&gt;</code>, cibles{' '}
            <code>44 px</code>, <code>aria-current=&quot;page&quot;</code> et largeurs fixes (
            <code>tabular-nums</code>).
          </p>
        }
        doItems={[
          'Indiquer la position actuelle (« 1–20 sur 145 ») et conserver les filtres actifs.',
          'Réserver la place des numéros et du libellé de position.',
        ]}
        dontItems={[
          'Utiliser un défilement infini incontrôlable.',
          'Désactiver la navigation clavier ou omettre aria-current.',
        ]}
      />

      <ComponentSheet
        id="comp-tableau"
        number="6.24"
        title="Tableau et liste de lignes (historique des coups, liste de parties)"
        demo={<MoveTableDemo />}
        whenToUse={
          <p>
            Pour parcourir l&apos;<strong>historique des coups</strong> et la{' '}
            <strong>liste de parties de la base PGN</strong>.
          </p>
        }
        howToUse={
          <>
            <p>
              Hauteur minimale <code>44 px</code>, notations en <code>JetBrains Mono</code> (
              <code>tabular-nums</code>). Survol <HexSwatch hex="#F4EDE0" /> /{' '}
              <HexSwatch hex="#1E293B" />, ligne courante <HexSwatch hex="#FAF6EE" /> /{' '}
              <HexSwatch hex="#141C2B" />, bordure sélectionnée <HexSwatch hex="#B91C1C" /> /{' '}
              <HexSwatch hex="#F87171" /> + coche.
            </p>
            <p>
              <strong>Écart actuel dans le code :</strong> <code>MoveHistoryTable.tsx</code> et{' '}
              <code>PgnDatabaseBrowser.tsx</code> rendent encore des <code>&lt;div&gt;</code> sans
              rôles de liste ni <code>aria-current</code>.
            </p>
          </>
        }
        doItems={[
          'Confiner le défilement à l’intérieur du conteneur de liste.',
          'Réserver la place de la bordure (2 px) et de la coche.',
        ]}
        dontItems={[
          'Rendre une table large à défilement horizontal sur écran 390 px.',
          'Signaler la ligne courante ou sélectionnée uniquement par la couleur.',
        ]}
      />
    </>
  );
};
