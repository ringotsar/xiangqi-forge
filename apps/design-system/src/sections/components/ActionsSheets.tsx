/**
 * Component usage sheets §6.6 (Button/IconButton), §6.7 (Action Card & Theme
 * Selector), and §6.8 (Content Panel).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Bot, Flag, Settings, Star, Trash2, Undo2, X } from 'lucide-react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';
import { DarkHomeCardsDemo } from '../../targets/DarkHomeCardsDemo';
import { ThemeSelectorDemo } from '../../targets/ThemeSelectorDemo';

/** Renders §6.6 through §6.8. */
export const ActionsSheets: React.FC = () => {
  const [buttonTheme, setButtonTheme] = useState<'light' | 'dark'>('light');
  const [buttonState, setButtonState] = useState('Action prête.');
  const [cardSelected, setCardSelected] = useState(false);

  return (
    <>
      <ComponentSheet
        id="comp-bouton"
        number="6.6"
        title="Bouton (principal, secondaire, discret, danger, compact, icône)"
        stackedDemo
        demo={
          <>
            <div className="status-tools" aria-label="Apparence des boutons">
              <button
                className="state-chip button-theme-toggle"
                type="button"
                data-button-theme="light"
                aria-pressed={buttonTheme === 'light'}
                onClick={() => setButtonTheme('light')}
              >
                Clair
              </button>
              <button
                className="state-chip button-theme-toggle"
                type="button"
                data-button-theme="dark"
                aria-pressed={buttonTheme === 'dark'}
                onClick={() => setButtonTheme('dark')}
              >
                Sombre
              </button>
            </div>
            <div className={`preview theme-${buttonTheme}`} id="button-theme-preview">
              <div className="preview-inner">
                <div className="buttons">
                  <button
                    className="sample-button primary"
                    type="button"
                    id="demo-component-button"
                    onClick={() => setButtonState('Exemple : lancement simulé.')}
                  >
                    Lancer une partie
                  </button>
                  <button className="sample-button" type="button">
                    Action secondaire
                  </button>
                  <button className="sample-button discreet" type="button">
                    Action discrète
                  </button>
                  <button
                    className="sample-button danger"
                    type="button"
                    onClick={() => setButtonState('Exemple : abandon simulé.')}
                  >
                    Abandon
                  </button>
                </div>
                <div className="buttons" aria-label="Forme compacte de barre">
                  <button
                    className="sample-button compact"
                    type="button"
                    onClick={() => setButtonState('Exemple : annulation simulée.')}
                  >
                    <Undo2 aria-hidden="true" />
                    <span>Annuler</span>
                  </button>
                  <button
                    className="sample-button compact danger"
                    type="button"
                    onClick={() => setButtonState('Exemple : abandon simulé.')}
                  >
                    <Flag aria-hidden="true" />
                    <span>Abandon</span>
                  </button>
                </div>
                <div className="demo-icon-btn-row" aria-label="Variantes IconButton">
                  <span className="demo-icon-item">
                    <button
                      className="demo-icon-btn demo-icon-btn--neutral"
                      type="button"
                      data-icon-variant="neutral"
                      aria-label="Options (neutral)"
                      onClick={() => setButtonState('Variante IconButton : neutral.')}
                    >
                      <Settings aria-hidden="true" />
                    </button>
                    <span className="small">
                      <code>neutral</code>
                    </span>
                  </span>
                  <span className="demo-icon-item">
                    <button
                      className="demo-icon-btn demo-icon-btn--ghost"
                      type="button"
                      data-icon-variant="ghost"
                      aria-label="Fermer (ghost)"
                      onClick={() => setButtonState('Variante IconButton : ghost.')}
                    >
                      <X aria-hidden="true" />
                    </button>
                    <span className="small">
                      <code>ghost</code>
                    </span>
                  </span>
                  <span className="demo-icon-item">
                    <button
                      className="demo-icon-btn demo-icon-btn--danger"
                      type="button"
                      data-icon-variant="danger"
                      aria-label="Supprimer (danger)"
                      onClick={() => setButtonState('Variante IconButton : danger.')}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                    <span className="small">
                      <code>danger</code>
                    </span>
                  </span>
                  <span className="demo-icon-item">
                    <button
                      className="demo-icon-btn demo-icon-btn--accent"
                      type="button"
                      data-icon-variant="accent"
                      aria-label="Mettre en avant (accent)"
                      onClick={() => setButtonState('Variante IconButton : accent.')}
                    >
                      <Star aria-hidden="true" />
                    </button>
                    <span className="small">
                      <code>accent</code>
                    </span>
                  </span>
                </div>
                <p className="small" role="status" id="demo-component-button-state">
                  {buttonState}
                </p>
              </div>
            </div>
          </>
        }
        whenToUse={
          <p>
            Pour déclencher une action immédiate (lancer une partie, annuler un coup, proposer
            nulle, appliquer des réglages, ouvrir une fenêtre).
          </p>
        }
        howToUse={
          <>
            <p>
              Un seul bouton principal (dégradé rouge) par groupe d&apos;actions. Hauteur minimale{' '}
              <code>44 px</code>, marges horizontales <code>16 px</code>, rayon <code>12 px</code>.
              Secondaire clair : <HexSwatch hex="#E6DDD0" /> ; sombre : <HexSwatch hex="#0B1424" />{' '}
              → <HexSwatch hex="#0E1728" /> avec bordure <HexSwatch hex="#435477" /> →{' '}
              <HexSwatch hex="#314360" /> → <HexSwatch hex="#1C283D" />. Discret sombre :{' '}
              <HexSwatch hex="#091322" /> → <HexSwatch hex="#0B1525" />.
            </p>
            <p>
              <strong>
                Bouton icône (
                <a
                  href={repoFileUrl('packages/ui/src/IconButton.tsx')}
                  target="_blank"
                  rel="noreferrer"
                >
                  <code>IconButton.tsx</code>
                </a>
                ) :
              </strong>{' '}
              cible <code>44 × 44 px</code>, variantes <code>neutral</code> (
              <HexSwatch hex="#FFFDF9" /> bordure <HexSwatch hex="#E6DDD0" /> / sombre{' '}
              <HexSwatch hex="#141C2B" /> bordure <HexSwatch hex="#263145" />
              ), <code>ghost</code>, <code>danger</code> (<HexSwatch hex="#FEF2F2" /> bordure{' '}
              <HexSwatch hex="#FECACA" /> texte <HexSwatch hex="#B91C1C" /> / sombre fond{' '}
              <HexSwatch hex="#33161A" /> texte <HexSwatch hex="#FCA5A5" />) et <code>accent</code>{' '}
              (<HexSwatch hex="#C81D24" /> / <HexSwatch hex="#EF4444" /> au survol, texte blanc).
            </p>
            <p>
              <strong>
                Variante <code>danger</code>
              </strong>{' '}
              (bouton Abandon) : ce n&apos;est pas un second bouton principal — fond teinté{' '}
              <HexSwatch hex="#FEF2F2" /> (sombre <HexSwatch hex="#33161A" />
              ), bordure <HexSwatch hex="#FECACA" /> et texte <HexSwatch hex="#B91C1C" /> (sombre{' '}
              <HexSwatch hex="#FCA5A5" />
              ), jetons <code>surface.danger</code> / <code>border.danger</code> /{' '}
              <code>text.danger</code> de <code>packages/design</code>.{' '}
              <strong>
                Forme <code>compact</code>
              </strong>{' '}
              (barres mobiles denses) : hauteur minimale <code>44 px</code>, icône au-dessus du
              libellé en <code>10 px</code>, marges <code>6 px</code> — la cible tactile reste
              entière.
            </p>
          </>
        }
        doItems={[
          'Hiérarchiser clairement : 1 bouton principal, puis secondaire ou discret pour les actions complémentaires.',
          'Conserver la cible tactile de 44 × 44 px même dans les barres mobiles denses.',
        ]}
        dontItems={[
          'Placer deux boutons principaux côte à côte dans la même boîte de dialogue.',
          'Utiliser un bouton là où un simple lien de navigation interne ou externe convient.',
        ]}
      />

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
