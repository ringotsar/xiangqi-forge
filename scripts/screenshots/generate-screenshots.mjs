#!/usr/bin/env node
/**
 * Captures screenshots of the running Xiangqi Forge application with Playwright and writes them to:
 * - `docs/screenshots/desktop/` (Chromium Desktop 1440×810 @ 2x DPR, light & dark)
 * - `docs/screenshots/mobile-chrome/` (Chromium Pixel 7: 390×844, 320×568, 844×390, light & dark)
 * - `docs/screenshots/mobile-safari/` (WebKit iPhone 14: 390×844, 320×568, 844×390, light & dark)
 *
 * @remarks
 * These are screenshots of the real interface, not design mockups: nothing here is drawn by hand,
 * the production build is served by `vite preview` and driven like a user would.
 *
 * The PNGs are **not versioned** (`docs/screenshots/.gitignore`): they are an output, regenerable at
 * any time, and 74 MB of them in Git would weigh on every clone for a result nobody diff-reads. Only
 * `docs/screenshots/README.md` (what the captures are, how to regenerate them) and its `.gitignore`
 * are tracked. Keep the wording straight in the docs too: *captures*, never *mockups*.
 *
 * Run with `bun run screenshots:generate` or `node scripts/screenshots/generate-screenshots.mjs`.
 * Optional flags:
 * - `--profile <desktop|mobile-chrome|mobile-safari>`: run only one target folder
 * - `--port <number>`: override preview server port (default: 4179)
 *
 * Files outside the three generated folders (such as `docs/screenshots/README.md`) are never
 * modified or deleted by this script.
 *
 * @packageDocumentation
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = fileURLToPath(new URL('../..', import.meta.url));
const require = createRequire(path.join(ROOT_DIR, 'package.json'));
const { chromium, webkit, devices } = require('@playwright/test');

const ROOT_SCREENSHOTS = path.join(ROOT_DIR, 'docs', 'screenshots');
const DIST_INDEX = path.join(ROOT_DIR, 'dist', 'index.html');
const VITE_BIN = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');

function stripBrowserType(deviceDescriptor) {
  const { defaultBrowserType: _ignored, ...contextOptions } = deviceDescriptor;
  return contextOptions;
}

const PROFILES = [
  {
    id: 'desktop',
    browserType: chromium,
    device: {
      ...stripBrowserType(devices['Desktop Chrome']),
      viewport: { width: 1440, height: 810 },
      deviceScaleFactor: 2,
    },
    variants: [{ suffix: '', width: 1440, height: 810, kind: 'desktop' }],
  },
  {
    id: 'mobile-chrome',
    browserType: chromium,
    device: stripBrowserType(devices['Pixel 7']),
    variants: [
      { suffix: '', width: 390, height: 844, kind: 'mobile-portrait' },
      { suffix: '-320x568', width: 320, height: 568, kind: 'mobile-portrait' },
      { suffix: '-landscape', width: 844, height: 390, kind: 'mobile-landscape' },
    ],
  },
  {
    id: 'mobile-safari',
    browserType: webkit,
    device: stripBrowserType(devices['iPhone 14']),
    variants: [
      { suffix: '', width: 390, height: 844, kind: 'mobile-portrait' },
      { suffix: '-320x568', width: 320, height: 568, kind: 'mobile-portrait' },
      { suffix: '-landscape', width: 844, height: 390, kind: 'mobile-landscape' },
    ],
  },
];

const THEMES = ['light', 'dark'];

function parseArgs(argv) {
  let profileFilter = null;
  let port = 4179;

  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--profile' && argv[i + 1]) {
      profileFilter = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--port' && argv[i + 1]) {
      port = Number(argv[i + 1]);
      i += 1;
    }
  }

  return { profileFilter, port };
}

function ensureProductionBuild() {
  if (fs.existsSync(DIST_INDEX)) return;
  console.log('No dist/index.html found — building production bundle with Vite...');
  execFileSync(process.execPath, [VITE_BIN, 'build'], { cwd: ROOT_DIR, stdio: 'inherit' });
}

async function waitForServer(url, timeoutMs = 25_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`Preview server did not respond at ${url} within ${timeoutMs}ms`);
}

async function settlePage(page) {
  await page.evaluate(async () => {
    await document.fonts?.ready;
  });
  await page.waitForTimeout(120);
}

async function snap(page, outDir, baseName, suffix, theme, recorded) {
  await settlePage(page);
  const fileName = `${baseName}${suffix}-${theme}.png`;
  const fullPath = path.join(outDir, fileName);
  await page.screenshot({
    path: fullPath,
    animations: 'disabled',
  });
  const buf = fs.readFileSync(fullPath);
  if (buf.length < 4_000) {
    throw new Error(`Suspiciously small PNG (${buf.length}B): ${fullPath}`);
  }
  const pxW = buf.readUInt32BE(16);
  const pxH = buf.readUInt32BE(20);
  recorded.push({
    file: `${path.basename(outDir)}/${fileName}`,
    pxW,
    pxH,
    bytes: buf.length,
  });
}

async function goHomeFromBoard(page, isMobile) {
  if (isMobile) {
    await page.getByTestId('btn-mobile-menu').click();
    await page.getByTestId('sidebar-go-home').waitFor({ state: 'visible' });
  }
  await page.getByTestId('sidebar-go-home').click();

  const confirmBtn = page.getByTestId('interrupt-game-confirm-btn');
  const appeared = await confirmBtn
    .waitFor({ state: 'visible', timeout: 350 })
    .then(() => true)
    .catch(() => false);
  if (appeared) {
    await confirmBtn.click();
  }
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });
}

async function tapOrClickSquare(page, col, row, isMobile) {
  const intersection = page.getByTestId(`intersection-${col}-${row}`);
  await intersection.waitFor({ state: 'visible' });
  if (isMobile) {
    const box = await intersection.boundingBox();
    if (box) {
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      return;
    }
  }
  await intersection.click({ force: true });
}

async function playIntersectionMove(page, fromCol, fromRow, toCol, toRow, isMobile) {
  const beforePly = Number((await page.getByTestId('board-area').getAttribute('data-ply')) ?? '0');
  await tapOrClickSquare(page, fromCol, fromRow, isMobile);
  await tapOrClickSquare(page, toCol, toRow, isMobile);

  const moved = await page
    .waitForFunction(
      (prevPly) => {
        const current = Number(
          document.querySelector('[data-testid="board-area"]')?.getAttribute('data-ply') ?? '0',
        );
        return current > prevPly;
      },
      beforePly,
      { timeout: 2_000 },
    )
    .then(() => true)
    .catch(() => false);

  if (!moved) {
    // Fallback click if touch tap landed during layout stabilization
    await page.getByTestId(`intersection-${fromCol}-${fromRow}`).click({ force: true });
    await page.getByTestId(`intersection-${toCol}-${toRow}`).click({ force: true });
    await page.waitForFunction(
      (prevPly) => {
        const current = Number(
          document.querySelector('[data-testid="board-area"]')?.getAttribute('data-ply') ?? '0',
        );
        return current > prevPly;
      },
      beforePly,
      { timeout: 5_000 },
    );
  }
}

/**
 * Pick a time control in the setup screen's custom combobox (not a native
 * `<select>` element, so Playwright's option picker cannot drive it). Opens
 * the menu (popover on desktop, bottom-sheet drawer below 640px) and clicks
 * the option carrying the requested `data-value` (`blitz`, `rapid`, ...).
 */
async function selectTimeControl(page, value) {
  await page.locator('#time-control').click();
  await page.locator(`[role="option"][data-value="${value}"]`).click();
}

async function runFullSuite(page, baseUrl, outDir, suffix, theme, isMobile, recorded) {
  // 1. Home & Home "More" sheet/modal
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });
  await snap(page, outDir, 'home', suffix, theme, recorded);

  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-modal').waitFor({ state: 'visible' });
  await snap(page, outDir, 'home-more', suffix, theme, recorded);
  await page.getByTestId('home-more-close').click();
  await page.getByTestId('home-more-modal').waitFor({ state: 'hidden' });

  // 2. Setup screens (all 4 setup modes)
  await page.getByTestId('home-action-humanVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsBot"]')
    .waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-human-vs-bot', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  await page.getByTestId('home-action-lab').click();
  await page.locator('[data-testid="setup-screen"][data-mode="lab"]').waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-lab', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-humanVsHumanLocal').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsHumanLocal"]')
    .waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-human-vs-human', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-botVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="botVsBot"]')
    .waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-bot-vs-bot', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  // 3. Analysis board + settings/database/import/mobile-sheet modals over the board
  await page.getByTestId('home-action-analysis').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  await page
    .waitForFunction(
      () =>
        Boolean(
          document
            .querySelector('[data-testid="evaluation-bar"]')
            ?.getAttribute('data-evaluated-fen'),
        ),
      { timeout: 2_200 },
    )
    .catch(() => {});
  await snap(page, outDir, 'board-analysis', suffix, theme, recorded);

  if (isMobile) {
    // Mobile Options drawer
    await page.getByTestId('btn-mobile-sheet-options').click();
    await page.getByTestId('mobile-board-sheet').waitFor({ state: 'visible' });
    await snap(page, outDir, 'modal-mobile-options', suffix, theme, recorded);

    // Open General Settings from Mobile Options drawer
    await page.getByTestId('mobile-open-general-settings').click();
    await page.getByTestId('general-settings-dialog').waitFor({ state: 'visible' });
    await snap(page, outDir, 'modal-general-settings', suffix, theme, recorded);
  } else {
    await page.getByTestId('btn-open-engine-settings').click();
    await page.getByTestId('general-settings-dialog').waitFor({ state: 'visible' });
    await snap(page, outDir, 'modal-general-settings', suffix, theme, recorded);
  }

  // Engine Settings modal (with advanced settings unfolded)
  await page.getByTestId('settings-analysis-engine').click();
  await page.getByTestId('engine-advanced-settings-toggle').waitFor({ state: 'visible' });
  await page.getByTestId('engine-advanced-settings-toggle').click();
  await snap(page, outDir, 'modal-engine-settings', suffix, theme, recorded);
  await page.getByTestId('engine-settings-cancel').click();
  await page.getByTestId('engine-settings-cancel').waitFor({ state: 'hidden' });

  // Appearance (Board & Piece Themes) modal
  if (isMobile) {
    await page.getByTestId('btn-mobile-sheet-options').click();
    await page.getByTestId('mobile-open-general-settings').waitFor({ state: 'visible' });
    await page.getByTestId('mobile-open-general-settings').click();
  } else {
    await page.getByTestId('btn-open-engine-settings').click();
  }
  await page.getByTestId('settings-appearance').waitFor({ state: 'visible' });
  await page.getByTestId('settings-appearance').click();
  await page.getByTestId('theme-toggle-coordinates').waitFor({ state: 'visible' });
  await snap(page, outDir, 'modal-appearance', suffix, theme, recorded);
  await page.keyboard.press('Escape');
  await page.getByTestId('theme-toggle-coordinates').waitFor({ state: 'hidden' });

  // Database & Import PGN modals + Load memorable game for board-analysis-history
  if (isMobile) {
    await page.getByTestId('btn-mobile-sheet-moves').click();
    await page.getByTestId('btn-sheet-open-database').waitFor({ state: 'visible' });
    await page.getByTestId('btn-sheet-open-database').click();
  } else {
    await page.getByTestId('btn-open-database').click();
  }
  await page.getByTestId('pgn-modal').waitFor({ state: 'visible' });
  await snap(page, outDir, 'modal-database', suffix, theme, recorded);

  await page.getByTestId('tab-import').click();
  await page.getByTestId('pgn-textarea').waitFor({ state: 'visible' });
  await snap(page, outDir, 'modal-import-pgn', suffix, theme, recorded);

  await page.getByTestId('tab-database').click();
  await page.getByTestId('game-item-yang-vs-hu-1960').waitFor({ state: 'visible' });
  await page.getByTestId('game-item-yang-vs-hu-1960').click();
  await page.getByTestId('btn-load-database-game').click();
  await page.getByTestId('pgn-modal').waitFor({ state: 'hidden' });

  // Step forward 6 plies so we are mid-game (reviewing history with future plies ahead)
  for (let i = 0; i < 6; i += 1) {
    await page.getByTestId('btn-next-move').click();
  }
  await page
    .waitForFunction(
      () => document.querySelector('[data-testid="board-area"]')?.getAttribute('data-ply') === '6',
      { timeout: 4_000 },
    )
    .catch(() => {});
  await snap(page, outDir, 'board-analysis-history', suffix, theme, recorded);

  if (isMobile) {
    // Mobile Moves / Analysis drawer with real move list populated
    await page.getByTestId('btn-mobile-sheet-moves').click();
    await page.getByTestId('mobile-board-sheet').waitFor({ state: 'visible' });
    await snap(page, outDir, 'modal-mobile-moves', suffix, theme, recorded);
    await page.getByTestId('btn-close-mobile-sheet').click();
    await page.getByTestId('mobile-board-sheet').waitFor({ state: 'hidden' });
  }

  await goHomeFromBoard(page, isMobile);

  // 4. Board: Human vs Human Local (with Blitz clocks + 1 move played)
  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-humanVsHumanLocal').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsHumanLocal"]')
    .waitFor({ state: 'visible' });
  await selectTimeControl(page, 'blitz');
  await page.getByTestId('human-vs-human-local-start-btn').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  await playIntersectionMove(page, 1, 2, 4, 2, isMobile);
  await page.getByTestId('clock-red').waitFor({ state: 'visible' });
  await snap(page, outDir, 'board-human-vs-human', suffix, theme, recorded);
  await goHomeFromBoard(page, isMobile);

  // 5. Board: Laboratory (with Aids panel / drawer open and switches active)
  await page.getByTestId('home-action-lab').click();
  await page.locator('[data-testid="setup-screen"][data-mode="lab"]').waitFor({ state: 'visible' });
  await page.getByTestId('lab-aid-evaluationBar').click();
  await page.getByTestId('lab-aid-bestMoveArrow').click();
  await selectTimeControl(page, 'rapid');
  await page.getByTestId('solo-start-btn').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  if (isMobile) {
    await page.getByTestId('btn-mobile-sheet-aids').click();
    await page.getByTestId('mobile-board-sheet').waitFor({ state: 'visible' });
  }
  await snap(page, outDir, 'board-lab-aids', suffix, theme, recorded);
  if (isMobile) {
    await page.getByTestId('btn-close-mobile-sheet').click();
    await page.getByTestId('mobile-board-sheet').waitFor({ state: 'hidden' });
  }
  await goHomeFromBoard(page, isMobile);

  // 6. Board: Bot vs Bot simulation (let >= 1 ply play out, then pause)
  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-botVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="botVsBot"]')
    .waitFor({ state: 'visible' });
  await page.getByTestId('simulation-start').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  await page
    .waitForFunction(
      () => {
        const ply = Number(
          document.querySelector('[data-testid="board-area"]')?.getAttribute('data-ply') ?? '0',
        );
        return ply >= 1;
      },
      { timeout: 10_000 },
    )
    .catch(() => {});
  const playPause = page.getByTestId('btn-play-pause');
  if (await playPause.isVisible().catch(() => false)) {
    await playPause.click();
  }
  await snap(page, outDir, 'board-bot-vs-bot', suffix, theme, recorded);
  await goHomeFromBoard(page, isMobile);

  // 7. Board: Human vs Bot (Blitz clocks + 1 exchange -> Undo/Draw/Resign enabled) + Game Over modal
  await page.getByTestId('home-action-humanVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsBot"]')
    .waitFor({ state: 'visible' });
  await page.getByTestId('solo-difficulty-easy').click();
  await page.getByTestId('solo-side-red').click();
  await selectTimeControl(page, 'blitz');
  await page.getByTestId('solo-start-btn').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  await playIntersectionMove(page, 1, 2, 4, 2, isMobile);
  await page.waitForFunction(
    () => {
      const ply = Number(
        document.querySelector('[data-testid="board-area"]')?.getAttribute('data-ply') ?? '0',
      );
      const resignBtn = document.querySelector('[data-testid="solo-resign-btn"]');
      return ply >= 2 && Boolean(resignBtn) && !resignBtn.hasAttribute('disabled');
    },
    { timeout: 20_000 },
  );
  await snap(page, outDir, 'board-human-vs-bot', suffix, theme, recorded);

  await page.getByTestId('solo-resign-btn').click();
  await page.getByTestId('resign-confirm-btn').waitFor({ state: 'visible' });
  await page.getByTestId('resign-confirm-btn').click();
  await page.getByTestId('game-over-modal').waitFor({ state: 'visible', timeout: 8_000 });
  await snap(page, outDir, 'modal-game-over', suffix, theme, recorded);
}

async function runLandscapeSuite(page, baseUrl, outDir, suffix, theme, recorded) {
  // 1. Home landscape (2-column compact layout)
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });
  await snap(page, outDir, 'home', suffix, theme, recorded);

  // 2. Setup screens in landscape
  await page.getByTestId('home-action-humanVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsBot"]')
    .waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-human-vs-bot', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  await page.getByTestId('home-action-lab').click();
  await page.locator('[data-testid="setup-screen"][data-mode="lab"]').waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-lab', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-humanVsHumanLocal').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsHumanLocal"]')
    .waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-human-vs-human', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  await page.getByTestId('home-btn-more').click();
  await page.getByTestId('home-more-botVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="botVsBot"]')
    .waitFor({ state: 'visible' });
  await snap(page, outDir, 'setup-bot-vs-bot', suffix, theme, recorded);
  await page.getByTestId('setup-back-home').click();
  await page.getByTestId('home-screen').waitFor({ state: 'visible' });

  // 3. Analysis board landscape (side rail + compact eval strip)
  await page.getByTestId('home-action-analysis').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  await page
    .waitForFunction(
      () =>
        Boolean(
          document
            .querySelector('[data-testid="evaluation-bar"]')
            ?.getAttribute('data-evaluated-fen'),
        ),
      { timeout: 2_200 },
    )
    .catch(() => {});
  await snap(page, outDir, 'board-analysis', suffix, theme, recorded);
  await goHomeFromBoard(page, true);

  // 4. Human vs Bot board landscape (clocks + side rail action buttons)
  await page.getByTestId('home-action-humanVsBot').click();
  await page
    .locator('[data-testid="setup-screen"][data-mode="humanVsBot"]')
    .waitFor({ state: 'visible' });
  await page.getByTestId('solo-difficulty-easy').click();
  await page.getByTestId('solo-side-red').click();
  await selectTimeControl(page, 'blitz');
  await page.getByTestId('solo-start-btn').click();
  await page.getByTestId('xiangqi-board-svg').waitFor({ state: 'visible' });
  await playIntersectionMove(page, 1, 2, 4, 2, true);
  await page.waitForFunction(
    () => {
      const ply = Number(
        document.querySelector('[data-testid="board-area"]')?.getAttribute('data-ply') ?? '0',
      );
      return ply >= 2;
    },
    { timeout: 20_000 },
  );
  await snap(page, outDir, 'board-human-vs-bot', suffix, theme, recorded);
}

async function main() {
  const { profileFilter, port } = parseArgs(process.argv.slice(2));
  const baseUrl = `http://127.0.0.1:${port}`;

  const selectedProfiles = profileFilter
    ? PROFILES.filter((profile) => profile.id === profileFilter)
    : PROFILES;

  if (selectedProfiles.length === 0) {
    throw new Error(
      `Unknown --profile "${profileFilter}". Expected one of: ${PROFILES.map((p) => p.id).join(', ')}`,
    );
  }

  ensureProductionBuild();

  for (const profile of selectedProfiles) {
    const dir = path.join(ROOT_SCREENSHOTS, profile.id);
    fs.mkdirSync(dir, { recursive: true });
    for (const existing of fs.readdirSync(dir)) {
      if (existing.endsWith('.png')) {
        fs.unlinkSync(path.join(dir, existing));
      }
    }
  }

  const serverStderr = [];
  const server = spawn(
    process.execPath,
    [VITE_BIN, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: ROOT_DIR, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  server.stderr.on('data', (chunk) => {
    serverStderr.push(chunk.toString('utf8'));
    if (serverStderr.length > 25) serverStderr.shift();
  });
  server.unref();

  const recorded = [];
  try {
    await waitForServer(baseUrl);
    console.log(`Preview server ready at ${baseUrl}`);

    for (const profile of selectedProfiles) {
      const outDir = path.join(ROOT_SCREENSHOTS, profile.id);
      const browser = await profile.browserType.launch();
      try {
        for (const variant of profile.variants) {
          for (const theme of THEMES) {
            const context = await browser.newContext({
              ...profile.device,
              viewport: { width: variant.width, height: variant.height },
              colorScheme: theme,
              locale: 'fr-FR',
            });
            await context.addInitScript(
              ({ selectedTheme, enableDesktopBanner }) => {
                window.localStorage.setItem('xiangqi-forge_theme', selectedTheme);
                window.localStorage.setItem('xiangqi-forge_language', 'fr');
                if (enableDesktopBanner) {
                  window.localStorage.setItem('xiangqi-forge_analysis_banner_v1', 'true');
                }
              },
              { selectedTheme: theme, enableDesktopBanner: variant.kind === 'desktop' },
            );

            const page = await context.newPage();
            const pageErrors = [];
            page.on('pageerror', (err) => {
              // WebKit Linux under COEP emits a benign worker script error event when
              // subworkers fail or abort; the app handles it via fallback-evaluator.ts.
              if (
                err.message.includes('engine-worker.js') &&
                err.message.includes('access control')
              ) {
                return;
              }
              pageErrors.push(err.message);
            });

            const beforeCount = recorded.length;
            if (variant.kind === 'mobile-landscape') {
              await runLandscapeSuite(page, baseUrl, outDir, variant.suffix, theme, recorded);
            } else {
              await runFullSuite(
                page,
                baseUrl,
                outDir,
                variant.suffix,
                theme,
                variant.kind !== 'desktop',
                recorded,
              );
            }

            if (pageErrors.length > 0) {
              throw new Error(
                `Runtime page error(s) during ${profile.id} ${variant.width}x${variant.height} (${theme}): ${pageErrors.join(' | ')}`,
              );
            }

            console.log(
              `[ok] ${profile.id} ${variant.width}x${variant.height} (${theme}): ${recorded.length - beforeCount} captures`,
            );
            await context.close();
          }
        }
      } finally {
        await browser.close();
      }
    }
  } catch (error) {
    if (serverStderr.length > 0) {
      console.error('Preview server stderr:\n', serverStderr.join(''));
    }
    throw error;
  } finally {
    server.stderr.destroy();
    server.kill('SIGTERM');
  }

  const countsByFolder = {};
  for (const item of recorded) {
    const folder = item.file.split('/')[0];
    countsByFolder[folder] = (countsByFolder[folder] ?? 0) + 1;
  }
  console.log('Summary:', JSON.stringify({ total: recorded.length, countsByFolder }));
  console.log(
    'Generated output, not versioned: docs/screenshots/.gitignore keeps the PNGs out of Git.',
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
