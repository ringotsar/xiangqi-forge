/**
 * Tests sidebar mode navigation, responsive controls, and translated settings panels.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import ReactDOMServer from 'react-dom/server';
import { Sidebar } from '../modules/app-shell/Sidebar';
import { LOGO_SVG_URL } from '../modules/app-shell/brand-assets';
import { LanguageProvider } from '../modules/i18n';
import { ThemeProvider } from '../modules/theme';

describe('Sidebar Component (Chess.com / Xiangqi.com style lateral navigation)', () => {
  const defaultProps = {
    currentMode: 'analysis' as const,
    onSelectMode: vi.fn(),
    onOpenDatabase: vi.fn(),
    onOpenImport: vi.fn(),
    onOpenEngineSettings: vi.fn(),
    onOpenLicense: vi.fn(),
    isCollapsed: false,
    onToggleCollapse: vi.fn(),
    mobileOpen: false,
    onCloseMobile: vi.fn(),
  };

  const renderSidebar = (props = {}) => {
    return ReactDOMServer.renderToString(
      <ThemeProvider>
        <LanguageProvider>
          <Sidebar {...defaultProps} {...props} />
        </LanguageProvider>
      </ThemeProvider>,
    );
  };

  it.each([false, true])('omits language and theme controls when isCollapsed=%s', (isCollapsed) => {
    const html = renderSidebar({ isCollapsed });
    expect(html).not.toContain('data-testid="language-selector-trigger"');
    expect(html).not.toContain('data-testid="dark-mode-toggle"');
  });

  describe('Expanded Mode Rendering', () => {
    it('should render the brand and development version in the footer when expanded', () => {
      const html = renderSidebar({ isCollapsed: false });
      expect(html).toContain('Xiangqi Forge');
      expect(html).toContain('象棋分析器');
      expect(html).toContain('w-64');
      expect(html).toContain('logo_circle.svg');
      expect(html).toContain(`src="${LOGO_SVG_URL}"`);
      expect(html).not.toContain('Xiangqi Forge v1.0');
      expect(html).not.toContain('WASM NNUE');
      expect(html).toContain('Version dev');
      expect(html).toContain('data-testid="dev-version"');
      expect(html.includes('data-testid="dev-version-changes"')).toBe(
        __APP_HAS_UNCOMMITTED_CHANGES__,
      );
      expect(html).toMatch(
        /data-testid="dev-commit-timestamp"[^>]*>\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} [+-]\d{2}:\d{2}<\/span>/,
      );
      expect(html).toMatch(/data-testid="dev-version"[\s\S]*?>[a-f0-9]{7,40}</);
    });

    it('should render all 5 game mode buttons with their identifiers', () => {
      const html = renderSidebar({ isCollapsed: false });
      expect(html).toContain('data-testid="sidebar-mode-humanVsBot"');
      expect(html).toContain('data-testid="sidebar-mode-analysis"');
      expect(html).toContain('data-testid="sidebar-mode-humanVsHumanLocal"');
      expect(html).toContain('data-testid="sidebar-mode-botVsBot"');
      expect(html).toContain('data-testid="sidebar-mode-lab"');
      expect(html).toContain('Laboratoire');
      expect(html).toContain('Jouer contre l’ordinateur');
      expect(html).toContain('Analyse et revue');
    });

    it('should render action buttons for database, import, engine settings and license', () => {
      const html = renderSidebar({ isCollapsed: false });
      expect(html).toContain('data-testid="btn-open-database"');
      expect(html).toContain('data-testid="btn-open-import"');
      expect(html).toContain('data-testid="btn-open-engine-settings"');
      expect(html).toContain('data-testid="btn-open-license"');
      expect(html).toContain('Bibliothèque');
      expect(html).toContain('Charger PGN');
      expect(html).toContain('Licence');
    });

    it('should not render a redundant mode popover toggle next to the mode list', () => {
      const html = renderSidebar({ isCollapsed: false });
      expect(html).not.toContain('data-testid="game-mode-toggle"');
    });
  });

  describe('Collapsed Mode Rendering', () => {
    it('should apply compact width (w-[68px]) when collapsed', () => {
      const html = renderSidebar({ isCollapsed: true });
      expect(html).toContain('w-[68px]');
      // Brand title should be hidden in compact mode
      expect(html).not.toContain(
        'font-extrabold text-sm tracking-tight text-slate-900 dark:text-white truncate',
      );
    });

    it('should render compact mode buttons and action buttons', () => {
      const html = renderSidebar({ isCollapsed: true });
      expect(html).toContain('logo_circle.svg');
      expect(html).toContain(`src="${LOGO_SVG_URL}"`);
      expect(html).toContain('data-testid="sidebar-mode-humanVsBot"');
      expect(html).toContain('data-testid="sidebar-mode-analysis"');
      expect(html).toContain('data-testid="btn-open-database"');
      expect(html).toContain('data-testid="btn-open-import"');
      expect(html).toContain('data-testid="btn-open-engine-settings"');
      expect(html).toContain('data-testid="btn-open-license"');
    });

    it('should not render the removed mode popover toggle when collapsed either', () => {
      const html = renderSidebar({ isCollapsed: true });
      expect(html).not.toContain('data-testid="game-mode-toggle"');
    });
  });

  describe('Mobile Overlay Behavior', () => {
    it('should render backdrop overlay when mobileOpen is true', () => {
      const html = renderSidebar({ mobileOpen: true });
      expect(html).toContain('fixed inset-0 bg-slate-950/60');
      expect(html).toContain('translate-x-0 shadow-2xl');
    });

    it('should hide mobile drawer off-screen when mobileOpen is false', () => {
      const html = renderSidebar({ mobileOpen: false });
      expect(html).not.toContain('fixed inset-0 bg-slate-950/60');
      expect(html).toContain('-translate-x-full lg:translate-x-0');
    });
  });

  describe('Desktop Viewport Height & Layout Pinning (prevents height stretching with move table)', () => {
    it('should constrain sidebar height to viewport with sticky positioning and self-start alignment', () => {
      const html = renderSidebar({ isCollapsed: false });
      expect(html).toContain('lg:sticky');
      expect(html).toContain('lg:top-0');
      expect(html).toContain('lg:h-dvh');
      expect(html).toContain('lg:max-h-dvh');
      expect(html).toContain('lg:self-start');
    });

    it('should have min-h-0 on the scrollable navigation container to allow internal scroll without expanding', () => {
      const html = renderSidebar({ isCollapsed: false });
      expect(html).toContain('min-h-0');
      expect(html).toContain('overflow-y-auto');
    });
  });
});
