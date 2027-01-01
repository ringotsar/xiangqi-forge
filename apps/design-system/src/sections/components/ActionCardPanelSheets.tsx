/**
 * Component usage sheets §6.7 (Action Card & Theme Selector) and §6.8 (Content Panel).
 *
 * @remarks
 * Extracted from `ActionsSheets.tsx` (issue #347, lot 11); markup and demo
 * state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Bot } from 'lucide-react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { DarkHomeCardsDemo } from '../../targets/DarkHomeCardsDemo';
import { ThemeSelectorDemo } from '../../targets/ThemeSelectorDemo';

/** Renders §6.7 and §6.8. */
export const ActionCardPanelSheets: React.FC = () => {
  const [cardSelected, setCardSelected] = useState(false);

  return (
    <>
      <ComponentSheet
        id="comp-carte"
        number="6.7"
        title="Carte d'action et sélecteur de thème"
        stackedDemo
        demo={
          <>
            <DarkHomeCardsDemo />
            <div className="comp-mini-demo-row">
              <button
                className="demo-card"
                type="button"
                aria-pressed={cardSelected}
                id="demo-component-card"
                onClick={() => setCardSelected((prev) => !prev)}
              >
                <span aria-hidden="true">♟</span>
                <span>
                  <strong>Analyser une partie</strong>
                  <br />
                  <span className="small">Importer ou choisir une partie.</span>
                </span>
              </button>
              <span className="small" id="demo-component-card-state">
                {cardSelected ? 'Activité sélectionnée.' : 'Aucune activité sélectionnée.'}
              </span>
            </div>
            <div>
              <div className="demo-card">
                <span className="badge">
                  <Bot aria-hidden="true" />
                </span>
                <span className="card-main">
                  <span className="card-title">Titre de carte</span>
                  <br />
                  <span className="card-detail">Description de l’action</span>
                </span>
              </div>
              <p className="mini">
                Bordure secondaire : 1 px, <HexSwatch hex="#E6DDD0" /> en clair ; en sombre, bordure
                dégradée <HexSwatch hex="#435477" /> → <HexSwatch hex="#314360" /> →{' '}
                <HexSwatch hex="#1C283D" /> sur fond <HexSwatch hex="#0B1424" /> →{' '}
                <HexSwatch hex="#0E1728" />.
              </p>
            </div>
            <ThemeSelectorDemo />
          </>
        }
        whenToUse={
          <p>
            Pour présenter un choix d&apos;activité ou un{' '}
            <strong>préréglage visuel avec vignette d&apos;aperçu</strong> (
            <code>ThemeSelector.tsx</code> + <code>ThemePreviewMini.tsx</code>).
          </p>
        }
        howToUse={
          <>
            <p>
              Hauteur minimale <code>56 px</code>, marge <code>12 px</code>, rayon{' '}
              <code>16 px</code>. Médaillon <code>40 px</code> (<HexSwatch hex="#FDF0DA" /> en
              clair, <HexSwatch hex="#FDEBD3" /> avec icône <HexSwatch hex="#0E1929" /> en sombre).
            </p>
            <p>
              <strong>
                Variante sélecteur de thème (« Existant » — <code>ThemeSelector.tsx</code>) :
              </strong>{' '}
              regrouper les cartes en <code>role=&quot;radiogroup&quot;</code> avec{' '}
              <code>role=&quot;radio&quot;</code> et <code>aria-checked</code>.
            </p>
          </>
        }
        doItems={[
          'Limiter le contenu à un titre court et une ligne de description.',
          "Distinguer l'état sélectionné par une bordure renforcée et une coche, jamais par la couleur seule.",
        ]}
        dontItems={[
          "Imbriquer d'autres boutons cliquables à l'intérieur d'une carte déjà cliquable.",
          "Donner l'apparence d'une carte cliquable à un simple panneau informatif statique.",
        ]}
      />

      <ComponentSheet
        id="comp-panneau"
        number="6.8"
        title="Panneau de contenu"
        demo={
          <div className="panel-preview-pair">
            <div className="preview theme-light panel-preview-box">
              <span className="small">
                <strong>Clair</strong>
              </span>
              <div className="content-panel-demo">
                <strong>Informations de la partie</strong>
                <p>Regrouper ici les éléments liés à cette partie.</p>
              </div>
            </div>
            <div className="preview theme-dark panel-preview-box">
              <span className="small">
                <strong>Sombre</strong>
              </span>
              <div className="content-panel-demo">
                <strong>Informations de la partie</strong>
                <p>Regrouper ici les éléments liés à cette partie.</p>
              </div>
            </div>
          </div>
        }
        whenToUse={
          <p>Pour regrouper des éléments liés sans suggérer que le groupe est cliquable.</p>
        }
        howToUse={
          <p>
            Rayon <code>16 px</code> et marge <code>16 px</code>. En sombre : dégradé bleu-nuit (
            <HexSwatch hex="#152033" /> → <HexSwatch hex="#111A2B" />
            ), bordure biseautée (
            <HexSwatch hex="#3B4D6D" /> → <HexSwatch hex="#283752" /> → <HexSwatch hex="#1D283C" />
            ), reflet intérieur supérieur, titre <HexSwatch hex="#F8FAFC" /> et texte{' '}
            <HexSwatch hex="#C2D0E6" />, sans ombre portée extérieure.
          </p>
        }
        doItems={[
          'Garder une hiérarchie claire entre le titre du panneau et son contenu.',
          'Conserver en sombre un rendu posé à plat pour préserver le contraste avec les cartes.',
        ]}
        dontItems={["Donner l'apparence d'un bouton à un panneau qui ne se clique pas."]}
      />
    </>
  );
};
