import { test, expect, type Page } from '@playwright/test';

/** Temporary diagnostic used to explain the chromium-ui setup-screen failures. */

async function snapshot(page: Page, errors: string[]) {
  const dom = await page.evaluate(() => {
    const shell = document.querySelector('[data-screen]');
    const setup = document.querySelector('[data-testid="setup-screen"]');
    return {
      screen: shell?.getAttribute('data-screen') ?? null,
      setupMode: setup?.getAttribute('data-mode') ?? null,
      home: document.querySelector('[data-testid="home-screen"]') !== null,
      board: document.querySelector('[data-testid="board-area"]') !== null,
      loading:
        document.querySelector('[data-testid="screen-loading"]') !== null ||
        document.querySelector('[data-testid="windows-loading"]') !== null,
      selects: Array.from(document.querySelectorAll('select')).map(
        (s) => s.getAttribute('aria-label') ?? s.id,
      ),
      panel: document.querySelector('[data-testid="human-vs-human-local-panel"]') !== null,
      homeBtn: document.querySelector('[data-testid="btn-mobile-menu"]') !== null,
      sidebarOption:
        document.querySelector('[data-testid="sidebar-mode-humanVsHumanLocal"]') !== null,
    };
  });
  return { ...dom, errors: errors.slice(0, 5) };
}

async function run(page: Page, withClock: boolean) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  if (withClock) {
    await page.clock.install({ time: new Date('2026-11-09T12:00:00Z') });
    await page.clock.pauseAt(new Date('2026-11-09T12:00:01Z'));
  }
  await page.goto('/');
  await page.getByTestId('home-action-analysis').click();
  await expect(page.getByTestId('xiangqi-board-svg')).toBeVisible();
  const before = await snapshot(page, errors);
  await page.getByTestId('sidebar-mode-humanVsHumanLocal').click();
  const t0 = await snapshot(page, errors);
  await page.waitForTimeout(1500);
  const t1 = await snapshot(page, errors);
  await page.waitForTimeout(4000);
  const t2 = await snapshot(page, errors);
  console.log(JSON.stringify({ withClock, before, t0, t1, t2 }));
  return { withClock, before, t0, t1, t2 };
}

test('diag with clock', async ({ page }) => {
  const report = await run(page, true);
  expect(JSON.stringify(report)).toBe('DIAG');
});

test('diag without clock', async ({ page }) => {
  const report = await run(page, false);
  expect(JSON.stringify(report)).toBe('DIAG');
});
