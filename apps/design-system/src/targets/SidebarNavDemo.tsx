/**
 * Target sidebar navigation prototype (`§6.28 #comp-navigation`).
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { Bot, FlaskConical, SlidersHorizontal, Sparkles, Upload } from 'lucide-react';

type NavMode = 'humanVsBot' | 'analysis' | 'lab';

/** Renders the accessible collapsible sidebar navigation prototype. */
export const SidebarNavDemo: React.FC = () => {
  const [activeMode, setActiveMode] = useState<NavMode>('analysis');
  const [collapsed, setCollapsed] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);
  const [tooltipHovered, setTooltipHovered] = useState(false);
  const [tipFocused, setTipFocused] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [status, setStatus] = useState('Mode actif : Analyse et revue.');

  // Only listen for Escape while the sidebar is collapsed (no tooltips exist when expanded).
  const tipOpen = collapsed && (buttonHovered || tooltipHovered || tipFocused) && !tipDismissed;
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

  // Attach hover/focus handlers per button (not bubbling `pointerover` on `<nav>`) so
  // moving inside a button after Escape never reopens its tooltip.
  const itemTooltipHandlers = {
    onMouseEnter: (): void => {
      setTipDismissed(false);
      setButtonHovered(true);
    },
    onMouseLeave: (): void => {
      setButtonHovered(false);
    },
    onFocus: (): void => {
      setTipDismissed(false);
      setTipFocused(true);
    },
    onBlur: (): void => {
      setTipFocused(false);
    },
  };

  // Hovering the tooltip itself keeps the Escape listener active without clearing dismissal.
  const tooltipHoverHandlers = {
    onMouseEnter: (): void => setTooltipHovered(true),
    onMouseLeave: (): void => setTooltipHovered(false),
  };

  const modes: readonly {
    readonly id: NavMode;
    readonly label: string;
    readonly Icon: typeof Bot;
  }[] = [
    { id: 'humanVsBot', label: "Jouer contre l'IA", Icon: Bot },
    { id: 'analysis', label: 'Analyse et revue', Icon: Sparkles },
    { id: 'lab', label: 'Laboratoire', Icon: FlaskConical },
  ];

  const actions = [
    { id: 'pgn', domId: 'demo-nav-action-pgn', label: 'Charger PGN', Icon: Upload },
    {
      id: 'settings',
      domId: 'demo-nav-action-settings',
      label: 'Réglages',
      Icon: SlidersHorizontal,
    },
  ] as const;

  return (
    <>
      <div className="demo-nav-controls">
        <button
          type="button"
          className="state-chip demo-nav-toggle"
          id="demo-nav-toggle"
          aria-pressed={collapsed}
          aria-controls="demo-component-nav"
          onClick={() => {
            const next = !collapsed;
            setCollapsed(next);
            setTipDismissed(false);
            if (!next) {
              setButtonHovered(false);
              setTooltipHovered(false);
              setTipFocused(false);
            }
            setStatus(
              next
                ? 'Barre repliée (68 px) : survoler ou cibler au clavier une icône affiche son libellé.'
                : 'Barre étendue : les modes et les outils sont groupés avec leur libellé complet.',
            );
          }}
        >
          Aperçu replié
        </button>
      </div>
      <nav
        className={`demo-nav${tipDismissed ? ' tip-dismissed' : ''}`}
        id="demo-component-nav"
        aria-label="Exemple de navigation latérale"
        data-collapsed={String(collapsed)}
      >
        <div className="demo-nav-group" role="group" aria-label="Modes de jeu">
          <span className="demo-nav-heading" aria-hidden="true">
            Modes de jeu
          </span>
          {modes.map(({ id, label, Icon }) => (
            <div key={id} className="demo-nav-row">
              <button
                type="button"
                className="demo-nav-item"
                data-nav-mode={id}
                data-nav-label={label}
                aria-label={label}
                aria-current={activeMode === id ? 'page' : undefined}
                aria-describedby={collapsed && !tipDismissed ? `demo-nav-tip-${id}` : undefined}
                {...itemTooltipHandlers}
                onClick={() => {
                  setActiveMode(id);
                  setStatus(`Mode actif : ${label}.`);
                }}
              >
                <Icon aria-hidden="true" />
                <span className="demo-nav-label">{label}</span>
                <span className="demo-nav-marker" aria-hidden="true" />
              </button>
              <span
                className="demo-tooltip demo-nav-tip"
                id={`demo-nav-tip-${id}`}
                role="tooltip"
                {...tooltipHoverHandlers}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
        <div className="demo-nav-group demo-nav-group-secondary" role="group" aria-label="Outils">
          <span className="demo-nav-heading" aria-hidden="true">
            Outils
          </span>
          {actions.map(({ id, domId, label, Icon }) => (
            <div key={id} className="demo-nav-row">
              <button
                type="button"
                className="demo-nav-item"
                id={domId}
                data-nav-action={id}
                data-nav-label={label}
                aria-label={label}
                aria-describedby={collapsed && !tipDismissed ? `demo-nav-tip-${id}` : undefined}
                {...itemTooltipHandlers}
                onClick={() =>
                  setStatus(`Action secondaire ouverte : ${label} (le mode actif reste inchangé).`)
                }
              >
                <Icon aria-hidden="true" />
                <span className="demo-nav-label">{label}</span>
              </button>
              <span
                className="demo-tooltip demo-nav-tip"
                id={`demo-nav-tip-${id}`}
                role="tooltip"
                {...tooltipHoverHandlers}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </nav>
      <span className="small" role="status" aria-live="polite" id="demo-nav-status">
        {status}
      </span>
    </>
  );
};
