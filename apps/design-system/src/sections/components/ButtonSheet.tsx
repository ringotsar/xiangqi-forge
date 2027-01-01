/**
 * Component usage sheet §6.6 (Button/IconButton).
 *
 * @remarks
 * Extracted from `ActionsSheets.tsx` (issue #347, lot 11); markup and demo
 * state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Flag, Settings, Star, Trash2, Undo2, X } from 'lucide-react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';

/** Renders §6.6. */
export const ButtonSheet: React.FC = () => {
  const [buttonTheme, setButtonTheme] = useState<'light' | 'dark'>('light');
  const [buttonState, setButtonState] = useState('Action prête.');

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
              (<HexSwatch hex="#C81D24" /> / <HexSwatch hex="#B80D14" /> au survol, texte blanc).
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
    </>
  );
};
