/**
 * Verifies the compiled interactive design system app (`apps/design-system/`).
 *
 * @packageDocumentation
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import type { Locator } from '@playwright/test';

// Close the page of a passing test so Playwright takes no screenshot it would discard.
// Copied from `support/fixtures.ts` on purpose: a change under `e2e/support/` does not run the
// design system CI job (`.github/ci/design-scope.ts`). Change both together.
const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    await use(page);
    if (testInfo.status === testInfo.expectedStatus) await page.close();
  },
});

const charterUrl = '/';

/**
 * Waits until the colours and shadows declared on `locator` stop changing.
 *
 * The charter animates its states over 120 ms, so a `getComputedStyle` read taken
 * right after a class swap (theme toggle, hover release) captures an interpolated
 * frame instead of the settled value. Two consecutive animation frames that agree
 * mean the transition is over — a later comparison against that value is then
 * deterministic, and cannot fail on an intermediate colour under load.
 */
async function waitForSettledStyle(locator: Locator): Promise<void> {
  await expect
    .poll(
      () =>
        locator.evaluate((element) => {
          const read = () => {
            const style = getComputedStyle(element);
            return `${style.backgroundImage}|${style.borderColor}|${style.boxShadow}`;
          };
          return new Promise<boolean>((done) => {
            requestAnimationFrame(() => {
              const frame = read();
              requestAnimationFrame(() => done(frame === read()));
            });
          });
        }),
      { intervals: [50] },
    )
    .toBe(true);
}

test('previews dark home buttons with gradient border, hover, press, and keyboard activation', async ({
  page,
}) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#comp-carte [data-card-theme="dark"]').click();
  await expect(page.locator('#card-theme-preview')).toHaveClass(/theme-dark/);
  const button = page.locator('[data-dark-home-action="Analyse"]');
  await button.scrollIntoViewIfNeeded();

  const restStyle = await button.evaluate((element) => {
    const computed = getComputedStyle(element);
    return { backgroundImage: computed.backgroundImage, boxShadow: computed.boxShadow };
  });
  expect(restStyle.backgroundImage.match(/linear-gradient/g)?.length).toBe(2);
  expect(restStyle.boxShadow).not.toBe('none');

  await button.hover();
  await expect
    .poll(() => button.evaluate((element) => getComputedStyle(element, '::after').backgroundColor))
    .toBe('rgba(165, 190, 225, 0.12)');
  await expect
    .poll(() => button.evaluate((element) => getComputedStyle(element, '::after').boxShadow))
    .toContain('inset');

  await page.mouse.down();
  await expect
    .poll(() => button.evaluate((element) => getComputedStyle(element, '::after').backgroundColor))
    .toBe('rgba(165, 190, 225, 0.22)');
  await expect
    .poll(() => button.evaluate((element) => getComputedStyle(element, '::after').boxShadow))
    .toContain('inset');

  await page.mouse.up();
  await expect(page.locator('#dark-home-status')).toHaveText('Bouton activé : Analyse.');

  const more = page.locator('[data-dark-home-action="Plus"]');
  await page.locator('[data-dark-home-action="Analyse"]').focus();
  await page.keyboard.press('Tab');
  await expect(more).toBeFocused();
  await expect(more).toHaveCSS('outline-width', '2px');
  await expect(more).toHaveCSS('outline-style', 'solid');
  await expect(more).toHaveCSS('outline-offset', '2px');
  await expect(more).toHaveCSS('outline-color', 'rgb(248, 113, 113)');
  await page.keyboard.press('Enter');
  await expect(page.locator('#dark-home-status')).toHaveText('Bouton activé : Plus.');
  const size = await more.boundingBox();
  expect(size?.height).toBeGreaterThanOrEqual(44);

  await page.locator('#comp-carte [data-card-theme="light"]').click();
  await page.locator('[data-dark-home-action="Analyse"]').focus();
  await page.keyboard.press('Tab');
  await expect(more).toBeFocused();
  await expect(more).toHaveCSS('outline-color', 'rgb(185, 28, 28)');
});

test('applies hover and press feedback on primary red buttons', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const primary = page.locator('#comp-bouton .sample-button.primary');
  await primary.scrollIntoViewIfNeeded();

  await primary.hover();
  await expect
    .poll(() => primary.evaluate((element) => getComputedStyle(element, '::after').backgroundColor))
    .toBe('rgba(0, 0, 0, 0.09)');
  await expect
    .poll(() => primary.evaluate((element) => getComputedStyle(element, '::after').boxShadow))
    .toContain('inset');

  await page.mouse.down();
  await expect
    .poll(() => primary.evaluate((element) => getComputedStyle(element, '::after').backgroundColor))
    .toBe('rgba(0, 0, 0, 0.22)');
  await expect
    .poll(() => primary.evaluate((element) => getComputedStyle(element).transform))
    .toBe('matrix(1, 0, 0, 1, 0, 1)');
  await page.mouse.up();
});

test('applies hover and press feedback on light secondary and discreet buttons', async ({
  page,
}) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const secondary = page.locator(
    '#comp-bouton .sample-button:not(.primary):not(.discreet):not(.danger):not(.compact)',
  );
  const discreet = page.locator('#comp-bouton .sample-button.discreet');
  await secondary.scrollIntoViewIfNeeded();

  await secondary.hover();
  await expect(secondary).toHaveCSS('background-color', 'rgb(246, 239, 227)');
  await page.mouse.down();
  await expect(secondary).toHaveCSS('background-color', 'rgb(236, 226, 210)');
  await expect(secondary).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
  await page.mouse.up();

  await discreet.hover();
  await expect(discreet).toHaveCSS('background-color', 'rgb(227, 217, 200)');
  await page.mouse.down();
  await expect(discreet).toHaveCSS('background-color', 'rgb(216, 204, 184)');
  await expect(discreet).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
  await page.mouse.up();
});

test('keeps light feedback out of the dark button preview', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#comp-bouton [data-button-theme="dark"]').click();

  const preview = page.locator('#button-theme-preview');
  await expect(preview).toHaveClass(/theme-dark/);
  for (const selector of [
    '.sample-button:not(.primary):not(.discreet):not(.danger):not(.compact)',
    '.sample-button.discreet',
  ]) {
    const button = preview.locator(selector);
    await button.scrollIntoViewIfNeeded();
    // Rest values are only meaningful with the pointer off the button: a hovered
    // capture would make the "hover changes nothing" assertions below trivially true.
    await page.mouse.move(0, 0);
    await expect(button).toHaveCSS('border-color', 'rgba(0, 0, 0, 0)');
    await waitForSettledStyle(button);
    const rest = await button.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        backgroundImage: style.backgroundImage,
        borderColor: style.borderColor,
        boxShadow: style.boxShadow,
      };
    });
    expect(rest.backgroundImage.match(/linear-gradient/g)?.length).toBe(2);

    await button.hover();
    await expect(button).toHaveCSS('background-image', rest.backgroundImage);
    await expect(button).toHaveCSS('border-color', rest.borderColor);
    await expect(button).toHaveCSS('box-shadow', rest.boxShadow);
    await expect
      .poll(() =>
        button.evaluate((element) => getComputedStyle(element, '::after').backgroundColor),
      )
      .toBe('rgba(165, 190, 225, 0.12)');

    await page.mouse.down();
    await expect(button).toHaveCSS('border-color', rest.borderColor);
    await expect(button).toHaveCSS('box-shadow', 'rgba(2, 6, 16, 0.3) 0px 1px 3px 0px');
    await expect(button).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
    await expect
      .poll(() => button.evaluate((element) => getComputedStyle(element).backgroundImage))
      .not.toBe(rest.backgroundImage);
    await expect
      .poll(() =>
        button.evaluate((element) => getComputedStyle(element, '::after').backgroundColor),
      )
      .toBe('rgba(2, 6, 16, 0.28)');
    await expect
      .poll(() => button.evaluate((element) => getComputedStyle(element, '::after').boxShadow))
      .toContain('inset');
    await page.mouse.up();
    await page.mouse.move(0, 0);
  }
});

test('keeps light card feedback out of a dark preview', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-theme="dark"]').click();
  await page.locator('#palette-preview').evaluate((preview) => {
    const card = document.querySelector('#demo-component-card');
    if (!card) throw new Error('Action card not found');
    preview.append(card.cloneNode(true));
  });

  const card = page.locator('#palette-preview .demo-card');
  await card.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await waitForSettledStyle(card);
  const rest = await card.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      boxShadow: style.boxShadow,
    };
  });
  await card.hover();
  await expect(card).toHaveCSS('background-color', rest.backgroundColor);
  await expect(card).toHaveCSS('border-color', rest.borderColor);
  await expect(card).toHaveCSS('box-shadow', rest.boxShadow);
  await page.mouse.down();
  await expect(card).toHaveCSS('background-color', rest.backgroundColor);
  await expect(card).toHaveCSS('border-color', rest.borderColor);
  await expect(card).toHaveCSS('box-shadow', rest.boxShadow);
  await expect(card).toHaveCSS('transform', 'none');
  await page.mouse.up();
});

test('preserves action card feedback in the light and dark charter', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const card = page.locator('#demo-component-card');
  const lightHeight = (await card.boundingBox())?.height ?? 0;

  await card.hover();
  await expect(card).toHaveCSS('background-color', 'rgb(246, 239, 227)');
  await page.mouse.down();
  await expect(card).toHaveCSS('background-color', 'rgb(236, 226, 210)');
  await page.mouse.up();

  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await card.hover();
  await expect(card).toHaveCSS('border-color', 'rgb(185, 28, 28)');
  await expect(card).toHaveCSS('background-color', 'rgb(246, 239, 227)');
  await page.mouse.down();
  await expect(card).toHaveCSS('border-color', 'rgb(185, 28, 28)');
  await expect(card).toHaveCSS('background-color', 'rgb(236, 226, 210)');
  await page.mouse.up();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await page.mouse.move(0, 0);

  await page.locator('#theme-fab').click();
  const darkRestHeight = (await card.boundingBox())?.height ?? 0;
  expect(Math.abs(darkRestHeight - lightHeight)).toBeLessThanOrEqual(1);

  await card.hover();
  await expect
    .poll(() => card.evaluate((element) => getComputedStyle(element, '::after').backgroundColor))
    .toBe('rgba(165, 190, 225, 0.12)');
  await page.mouse.down();
  await expect
    .poll(() => card.evaluate((element) => getComputedStyle(element, '::after').backgroundColor))
    .toBe('rgba(165, 190, 225, 0.22)');
  await expect(card).toHaveCSS('transform', 'none');
  await page.mouse.up();

  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(card).toHaveCSS('border-top-width', '2px');
  await expect(card).toHaveCSS('border-color', 'rgb(248, 113, 113)');
  const darkSelectedHeight = (await card.boundingBox())?.height ?? 0;
  // Sub-pixel layout rounding shifts the box by ~4e-6 px between reads: the
  // selection must not resize the card, but exact float equality cannot say so.
  expect(Math.abs(darkSelectedHeight - darkRestHeight)).toBeLessThanOrEqual(0.5);

  const staticCard = page.locator('#comp-carte div.demo-card');
  await staticCard.scrollIntoViewIfNeeded();
  await staticCard.hover();
  await expect
    .poll(() => staticCard.evaluate((element) => getComputedStyle(element, '::after').content))
    .toBe('none');
  await page.mouse.down();
  await expect
    .poll(() => staticCard.evaluate((element) => getComputedStyle(element, '::after').content))
    .toBe('none');
  await page.mouse.up();
});

test('disables press movement when reduced motion is preferred', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  for (const locator of [
    page.locator('#comp-bouton .sample-button.primary'),
    page.locator(
      '#comp-bouton .sample-button:not(.primary):not(.discreet):not(.danger):not(.compact)',
    ),
    page.locator('#comp-bouton .sample-button.discreet'),
    page.locator('#demo-component-card'),
  ]) {
    await locator.scrollIntoViewIfNeeded();
    await locator.hover();
    await page.mouse.down();
    await expect(locator).toHaveCSS('transform', 'none');
    await page.mouse.up();
  }
  await page.locator('#comp-bouton [data-button-theme="dark"]').click();
  for (const locator of [
    page.locator(
      '#comp-bouton .sample-button:not(.primary):not(.discreet):not(.danger):not(.compact)',
    ),
    page.locator('#comp-bouton .sample-button.discreet'),
  ]) {
    await locator.hover();
    await page.mouse.down();
    await expect(locator).toHaveCSS('transform', 'none');
    await page.mouse.up();
  }

  await page.locator('#etats button[data-state="pressed"]').click();
  await expect(page.locator('#state-action')).toHaveCSS('transform', 'none');
  await page.locator('#etats button[data-state="busy"]').click();
  await expect(page.locator('.state-busy-spinner')).toHaveCSS('animation-name', 'none');
  await page.locator('#comp-bandeau .demo-banner-chip[data-banner-state="loading"]').click();
  await expect(page.locator('#demo-component-banner .demo-banner-spinner').first()).toHaveCSS(
    'animation-name',
    'none',
  );
  await page.locator('#comp-depot .demo-drop-chip[data-drop-state="reading"]').click();
  await expect(page.locator('#demo-component-dropzone .demo-dropzone-spinner')).toHaveCSS(
    'animation-name',
    'none',
  );
  await page.locator('#etats button[data-state="indeterminate"]').click();
  await expect(page.locator('#state-indeterminate-bar .state-indeterminate-fill')).toHaveCSS(
    'animation-name',
    'none',
  );
  await page
    .locator('#comp-progression .demo-progress-chip[data-progress-mode="indeterminate"]')
    .click();
  await expect(page.locator('#demo-fullscreen-loader .demo-loader-spinner')).toHaveCSS(
    'animation-name',
    'none',
  );
  await expect(
    page.locator('#demo-progress-indeterminate .demo-progress-fill-indeterminate'),
  ).toHaveCSS('animation-name', 'none');
  await expect(page.locator('#demo-fullscreen-loader')).toContainText("Chargement de l'écran");
});

test('shows three ranked analysis arrows with a shared colour and connected heads', async ({
  page,
}) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-board-scenario="multipv"]').click();

  const board = page.locator('#board-lab-svg');
  for (const [rank, opacity, width] of [
    [1, '0.9', '6'],
    [2, '0.75', '5'],
    [3, '0.6', '4'],
  ] as const) {
    const arrow = board.locator(`[data-analysis-arrow="${rank}"]`);
    await expect(arrow).toHaveAttribute('opacity', opacity);
    await expect(arrow.locator('path').last()).toHaveAttribute('stroke', '#06b6d4');
    await expect(arrow.locator('path').last()).toHaveAttribute('stroke-width', width);
    await expect(arrow.locator('polygon').first()).not.toHaveAttribute('stroke');
    await expect(arrow.locator('polyline')).toHaveCount(1);
  }
  const badge = board.locator('[data-analysis-badge="1"]');
  await expect(badge.locator('circle')).toHaveAttribute('r', '9.5');
  await expect(badge.locator('text')).toHaveText('1');
  await expect(board.locator('[data-analysis-badge]')).toHaveCount(1);

  const bestColour = page.getByLabel('Couleur : Meilleur coup (PV #1)');
  const alternativesColour = page.getByLabel('Couleur : Variantes secondaires (Multi-PV)');
  await alternativesColour.fill('#123456');
  await expect(bestColour).toHaveValue('#123456');
  for (const rank of [1, 2, 3]) {
    await expect(board.locator(`[data-analysis-arrow="${rank}"] path`).last()).toHaveAttribute(
      'stroke',
      '#123456',
    );
  }
  await bestColour.fill('#abcdef');
  await expect(alternativesColour).toHaveValue('#abcdef');
  await page.getByLabel('Opacité : Variantes secondaires (Multi-PV)').fill('0.5');
  await expect(board.locator('[data-analysis-arrow="2"]')).toHaveAttribute('opacity', '0.5');
  await expect(board.locator('[data-analysis-arrow="3"]')).toHaveAttribute('opacity', '0.4');
  await expect(page.locator('[data-board-ratio="multiPv"] span')).toHaveAttribute(
    'title',
    /Variante #3 \(40 %\).*Variante #2 \(50 %\)/,
  );
  await page.locator('#board-lab-reset-all').click();
  await expect(bestColour).toHaveValue('#06b6d4');
  await expect(alternativesColour).toHaveValue('#06b6d4');
});

test('previews legal, illegal, and capture targets while dragging', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const board = page.locator('#board-lab-svg');
  await board.scrollIntoViewIfNeeded();
  const point = async (col: number, row: number) =>
    board.evaluate(
      (svg, { col, row }) => {
        const boardSvg = svg as SVGSVGElement;
        const point = boardSvg.createSVGPoint();
        point.x = 68 + col * 56;
        point.y = 68 + row * 56;
        const matrix = boardSvg.getScreenCTM();
        if (!matrix) throw new Error('Board transformation is unavailable');
        const screen = point.matrixTransform(matrix);
        return { x: screen.x, y: screen.y };
      },
      { col, row },
    );
  const moveTo = async (col: number, row: number) => {
    const position = await point(col, row);
    await page.mouse.move(position.x, position.y);
  };

  await moveTo(7, 9);
  await page.mouse.down();
  await moveTo(7, 8);
  await expect(board.locator('[data-drag-target="illegal"] line')).toHaveCount(2);
  await expect(board.locator('[data-drag-ghost]')).toHaveCount(0);
  await page.mouse.up();
  await expect(board.locator('[data-id="r-horse"]')).toHaveAttribute(
    'transform',
    'translate(460,572)',
  );

  await moveTo(7, 9);
  await page.mouse.down();
  await moveTo(6, 7);
  await expect(board.locator('[data-drag-target="legal"] path')).toBeVisible();
  await expect(board.locator('[data-drag-ghost]')).toHaveAttribute('opacity', '0.5');
  await page.mouse.up();
  await expect(board.locator('[data-drag-target]')).toHaveCount(0);
  await expect(board.locator('[data-id="r-horse"]')).toHaveAttribute(
    'transform',
    'translate(404,460)',
  );

  await moveTo(1, 7);
  await page.mouse.down();
  await moveTo(1, 2);
  await expect(board.locator('[data-drag-target="capture"] circle')).toHaveCount(2);
  await expect(board.locator('[data-drag-ghost]')).toHaveAttribute('opacity', '0.65');
  await page.mouse.up();
  await expect(board.locator('[data-id="b-pawn"]')).toHaveCount(0);
  await expect(board.locator('[data-id="r-cannon"]')).toHaveAttribute(
    'transform',
    'translate(124,180)',
  );

  await page.locator('#board-lab-reset-pieces').click();
  for (const row of [6, 5, 4]) {
    await moveTo(4, row + 1);
    await page.mouse.down();
    await moveTo(4, row);
    await expect(board.locator('[data-drag-target="legal"]')).toBeVisible();
    await page.mouse.up();
  }
  await moveTo(4, 4);
  await page.mouse.down();
  await moveTo(3, 4);
  await expect(board.locator('[data-drag-target="illegal"]')).toBeVisible();
  await page.mouse.up();
  await expect(board.locator('[data-id="r-pawn"]')).toHaveAttribute(
    'transform',
    'translate(292,292)',
  );
});

test('shows the chosen last-move and selection layers in the board example', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  const board = page.locator('#board-lab-svg');
  const departure = board.locator('[data-layer="lastFrom"]');
  const ghost = board.locator('[data-layer="lastFromPiece"]');
  const arrival = board.locator('[data-layer="lastTo"]');
  const captureArrival = board.locator('[data-layer="lastCapture"]');
  const trail = board.locator('[data-layer="lastTrail"]');
  const selection = board.locator('[data-layer="selection"]');

  await expect(departure).toHaveAttribute('stroke', '#007f9a');
  await expect(ghost).toHaveAttribute('opacity', '0.35');
  await expect(arrival.locator('circle').last()).toHaveAttribute('stroke', '#10b981');
  await expect(captureArrival.locator('circle').last()).toHaveAttribute('stroke', '#f59e0b');
  await expect(captureArrival.locator('[data-capture-spark]')).toHaveCount(4);
  await expect(trail.locator('path').first()).toHaveAttribute('stroke', '#007f9a');
  await expect(trail.locator('path').last()).toHaveAttribute('stroke', '#fff9e6');
  await expect(selection.locator('circle').first()).toHaveAttribute('stroke', '#fff9e6');
  await expect(selection.locator('circle').last()).toHaveAttribute('stroke', '#334155');

  for (const [label, layer] of [
    ['Dernier coup, départ', 'lastFrom'],
    ['Dernier coup, arrivée', 'lastTo'],
    ['Dernier coup, arrivée (capture)', 'lastCapture'],
    ['Trajet du dernier coup', 'lastTrail'],
    ['Sélection', 'selection'],
  ] as const) {
    const control = page.getByRole('checkbox', { name: `Afficher : ${label}`, exact: true });
    await control.uncheck();
    await expect(board.locator(`[data-layer="${layer}"]`)).toHaveCount(0);
    if (layer === 'lastFrom') await expect(ghost).toHaveCount(0);
    await control.check();
    await expect(board.locator(`[data-layer="${layer}"]`)).toHaveCount(1);
    if (layer === 'lastFrom') await expect(ghost).toHaveCount(1);
  }

  await page.getByLabel('Couleur : Sélection').fill('#123456');
  await expect(selection.locator('circle').last()).toHaveAttribute('stroke', '#123456');
  await page.locator('#board-lab-reset-all').click();
  await expect(selection.locator('circle').last()).toHaveAttribute('stroke', '#334155');
});

test('places examples beside their rules and shows the previous comparisons', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  await expect(page.locator('#reference .example')).toHaveCount(9);
  const order = await page.evaluate(() => {
    const ids = [
      ...document.querySelectorAll(
        '#reference h3[id], #reference .example, #reference .comp-sheet',
      ),
    ].map((element) => element.id);
    return [
      'etats',
      'comp-bouton',
      'comp-carte',
      'comp-champ',
      'comp-liste',
      'comp-dialogue',
    ].every(
      (id) =>
        ids.indexOf('65-fiches-usage-composants') < ids.indexOf(id) &&
        ids.indexOf(id) < ids.indexOf('71-espacements-et-composition-choix-valides'),
    );
  });
  expect(order).toBe(true);
  await expect(page.getByText('Donner un avis complémentaire, règle par règle')).toHaveCount(0);
  await expect(page.locator('#bilan')).toHaveCount(0);

  await page.locator('[data-tab="action"]').click();
  await expect(page.getByRole('heading', { name: 'Dégradé rouge' })).toBeVisible();
  await expect(page.locator('#comparison .option').first()).toContainText('Choix retenu');
  await expect(page.locator('#comparison .option').last()).toContainText('Variante non retenue');
  await page.locator('[data-tab="background"]').click();
  await expect(page.getByRole('heading', { name: 'Accueil et écrans d’entrée' })).toBeVisible();
  await expect(page.locator('#comparison .option').last()).toContainText('Choix retenu');
  await page.locator('[data-tab="spacing"]').click();
  await expect(page.locator('#comparison .option').first()).toContainText('Choix retenu');

  await page.locator('[data-theme="dark"]').click();
  await expect(page.locator('#palette-preview')).toHaveClass(/theme-dark/);
  await page.locator('button[data-state="error"]').click();
  await expect(page.locator('#state-field')).toHaveAttribute('aria-invalid', 'true');

  // Charter self-compliance: no duplicate top nav, no native <select> dropdowns
  await expect(page.locator('.charter-nav')).toHaveCount(0);
  await expect(page.locator('select')).toHaveCount(0);

  // Living board & layers demonstrator (§6.4)
  const bestMoveRatio = page.locator('[data-board-ratio="bestMove"]');
  const ratioWithCasing = await bestMoveRatio.textContent();
  await page.locator('#board-lab-arrow-casing').uncheck();
  await expect(bestMoveRatio).not.toHaveText(ratioWithCasing ?? '');
  await page.locator('#board-lab-arrow-casing').check();
  await expect(bestMoveRatio).toHaveText(ratioWithCasing ?? '');

  // Dropdown menus overlay content below instead of pushing layout down
  // (position: fixed — the popover anchors to its trigger since 2026-12-29)
  const sourceYBefore = (await page.locator('#board-lab-hl-source').boundingBox())?.y ?? 0;
  await page.locator('#board-lab-board-theme button[role="combobox"]').click();
  await expect(page.locator('#board-lab-board-theme .dropdown-popover')).toHaveCSS(
    'position',
    'fixed',
  );
  const sourceYWhileOpen = (await page.locator('#board-lab-hl-source').boundingBox())?.y ?? 0;
  expect(sourceYWhileOpen).toBeCloseTo(sourceYBefore, 1);
  await page.locator('#board-lab-board-theme [role="option"][data-value="red-lacquer"]').click();

  const selectBoardTheme = async (value: string) => {
    await page.locator('#board-lab-board-theme button[role="combobox"]').click();
    await page.locator(`#board-lab-board-theme [role="option"][data-value="${value}"]`).click();
  };

  const multiPvRatio = page.locator('[data-board-ratio="multiPv"]');
  // PV #3 on red-lacquer at 60% opacity has an effective contrast around 2.2:1.
  await expect(multiPvRatio).toContainText('2,2 : 1');
  await selectBoardTheme('slate-dark');
  await expect(page.locator('#board-lab-bg-info')).toContainText('#0F172A');
  await page.locator('[data-board-scenario="threat"]').click();
  await expect(page.locator('[data-board-scenario="threat"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.locator('#board-lab-reset-all').click();
  await expect(page.locator('#board-lab-board-theme button[role="combobox"]')).toContainText(
    'Bois Classique',
  );
  await expect(page.locator('#board-lab-bg-info')).toContainText('#E9BE78');
  await expect(page.locator('[data-board-scenario="all"]')).toHaveAttribute('aria-pressed', 'true');

  // Sidebar TOC marks the currently visible subsection with aria-current="location" and auto-expands its group
  await page
    .locator('[id="64-echiquier-et-calques"]')
    .evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await expect(page.locator('#toc-sub-6')).toBeVisible();
  await expect(page.locator('#charter-toc a[href="#64-echiquier-et-calques"]')).toHaveAttribute(
    'aria-current',
    'location',
  );
  // Other sections can be expanded manually via their chevron button
  await expect(page.locator('#toc-sub-3')).toBeHidden();
  await page.locator('button[aria-controls="toc-sub-3"]').click();
  await expect(page.locator('#toc-sub-3')).toBeVisible();

  // Sidebar TOC scrolls inside its rounded card using the charter scrollbar style (light and dark)
  await page.mouse.move(0, 0);
  const sidebar = page.locator('.charter-sidebar');
  const tocCard = page.locator('.charter-sidebar .section-index');
  await expect(sidebar).toHaveCSS('overflow-y', 'visible');
  await expect(tocCard).toHaveCSS('overflow-y', 'auto');
  await expect(tocCard).toHaveCSS('overscroll-behavior-y', 'contain');
  const lightTocScrollbar = await tocCard.evaluate((element) => ({
    width: getComputedStyle(element, '::-webkit-scrollbar').width,
    trackMarginTop: getComputedStyle(element, '::-webkit-scrollbar-track').marginTop,
    thumbBg: getComputedStyle(element, '::-webkit-scrollbar-thumb').backgroundColor,
    thumbRadius: getComputedStyle(element, '::-webkit-scrollbar-thumb').borderRadius,
    buttonDisplay: getComputedStyle(element, '::-webkit-scrollbar-button').display,
  }));
  expect(lightTocScrollbar).toEqual({
    width: '6px',
    trackMarginTop: '12px',
    thumbBg: 'rgb(207, 195, 178)',
    thumbRadius: '999px',
    buttonDisplay: 'none',
  });
  await page.locator('#theme-fab').click();
  await expect
    .poll(() =>
      tocCard.evaluate(
        (element) => getComputedStyle(element, '::-webkit-scrollbar-thumb').backgroundColor,
      ),
    )
    .toBe('rgb(71, 85, 105)');
  await page.locator('#theme-fab').click();

  // Component usage sheets (§6.6–§6.31 after the flattening) have one example before each description.
  await expect(page.locator('[id="6-composants-hierarchie-dinterface"]')).toBeVisible();
  const componentSheets = page.locator('#reference .comp-sheet');
  await expect(componentSheets).toHaveCount(26);
  await expect(componentSheets.locator('.comp-mini-demo')).toHaveCount(26);
  const numberedSubsections = await componentSheets.evaluateAll((sheets) =>
    sheets.every((sheet, index) => {
      const heading = sheet.querySelector('.comp-sheet-head h4')?.textContent?.trim() ?? '';
      return heading.startsWith(`6.${index + 6} `);
    }),
  );
  expect(numberedSubsections).toBe(true);
  await expect(page.locator('#toc-sub-6-5')).toBeHidden();
  await expect(page.locator('#toc-sub-6 a')).toHaveCount(31);
  const brokenTocTargets = await page
    .locator('#charter-toc a[href^="#"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute('href') ?? '')
        .filter((href) => document.getElementById(href.slice(1)) === null),
    );
  expect(brokenTocTargets).toEqual([]);
  // The §6 panel tracks the scrollspy: with the §6 heading in view it is
  // auto-expanded, so the toggle first collapses it, then reopens it
  // (2026-12-29 ready run: a blind click left it hidden).
  await page
    .locator('[id="6-composants-hierarchie-dinterface"]')
    .evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await expect(page.locator('#toc-sub-6')).toBeVisible();
  await page.locator('button[aria-controls="toc-sub-6"]').click();
  await expect(page.locator('#toc-sub-6')).toBeHidden();
  await page.locator('button[aria-controls="toc-sub-6"]').click();
  await expect(page.locator('#toc-sub-6')).toBeVisible();
  await page.locator('#charter-toc a[href="#comp-vide"]').click();
  await expect(page.locator('#comp-vide')).toBeInViewport();
  await page
    .locator('#comp-bouton')
    .evaluate((element) => element.scrollIntoView({ block: 'start' }));
  await expect(page.locator('#toc-sub-6')).toBeVisible();
  await expect(page.locator('#charter-toc a[href="#comp-bouton"]')).toHaveAttribute(
    'aria-current',
    'location',
  );
  await expect(
    page.locator('#charter-toc a[href="#6-composants-hierarchie-dinterface"]'),
  ).toHaveAttribute('data-active-branch', 'true');
  const examplesPrecedeDescriptions = await componentSheets.evaluateAll((sheets) =>
    sheets.every((sheet) => {
      const example = sheet.querySelector('.comp-mini-demo');
      const description = sheet.querySelector('.comp-sheet-cols');
      return (
        example !== null &&
        description !== null &&
        Boolean(example.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING)
      );
    }),
  );
  expect(examplesPrecedeDescriptions).toBe(true);

  await page.locator('#demo-component-button').click();
  await expect(page.locator('#demo-component-button-state')).toHaveText(
    'Exemple : lancement simulé.',
  );
  const iconVariants = page.locator('#comp-bouton .demo-icon-btn');
  await expect(iconVariants).toHaveCount(4);
  for (const variant of ['neutral', 'ghost', 'danger', 'accent']) {
    const iconBtn = page.locator(`#comp-bouton .demo-icon-btn[data-icon-variant="${variant}"]`);
    const box = await iconBtn.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44 - 0.5);
    expect(box?.height).toBeGreaterThanOrEqual(44 - 0.5);
  }
  await page.locator('#comp-bouton .demo-icon-btn[data-icon-variant="danger"]').click();
  await expect(page.locator('#demo-component-button-state')).toHaveText(
    'Variante IconButton : danger.',
  );
  await page.locator('#demo-component-card').click();
  await expect(page.locator('#demo-component-card')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#demo-component-field').fill('');
  await expect(page.locator('#demo-component-field')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#demo-component-field').fill('Finale');
  await expect(page.locator('#demo-component-field')).toHaveAttribute('aria-invalid', 'false');

  const componentSearch = page.locator('#demo-component-search');
  const componentSearchClear = page.locator('#demo-component-search-clear');
  const componentSearchStatus = page.locator('#demo-component-search-status');
  await expect(componentSearch).toHaveValue('Wang Tianyi');
  await expect(componentSearchClear).toBeVisible();
  await componentSearchClear.click();
  await expect(componentSearch).toHaveValue('');
  await expect(componentSearch).toBeFocused();
  await expect(componentSearchClear).toBeDisabled();
  await expect(componentSearchStatus).toContainText('10 parties disponibles');
  await componentSearch.fill('zzz');
  await expect(componentSearchStatus).toContainText('0 partie trouvée');
  await expect(componentSearchStatus).toContainText('état vide');
  await expect(componentSearchClear).toBeEnabled();
  await componentSearchClear.click();
  await expect(componentSearch).toHaveValue('');

  const componentTextarea = page.locator('#demo-component-textarea');
  await expect(componentTextarea).toHaveCSS('resize', 'vertical');
  await expect(componentTextarea).toHaveCSS('font-family', /JetBrains Mono|monospace/i);
  const multiLinePgn = '[Event "Coupe"]\n1. C2=5 H8+7\n2. H2+3 R9+1\n3. R1=2 C8=6';
  await componentTextarea.fill(multiLinePgn);
  await expect(componentTextarea).toHaveValue(multiLinePgn);
  await expect(page.locator('#demo-component-textarea-status')).toHaveText('4 lignes saisies.');

  const componentReadonly = page.locator('#demo-component-readonly');
  await expect(componentReadonly).toHaveAttribute('readonly', '');
  await expect(componentReadonly).toHaveAttribute('aria-readonly', 'true');
  await expect(componentReadonly).toHaveAttribute(
    'aria-describedby',
    'demo-component-readonly-note',
  );
  const componentChoiceTrigger = page.locator('#demo-component-choice .dropdown-trigger');
  const choiceBefore = await componentChoiceTrigger.boundingBox();
  if (!choiceBefore) throw new Error('Component dropdown example is not visible');
  await componentChoiceTrigger.click();
  await page.locator('#demo-component-choice .dropdown-option', { hasText: 'Confortable' }).click();
  await expect(page.locator('#demo-component-choice-value')).toHaveText('Confortable');
  const choiceAfter = await componentChoiceTrigger.boundingBox();
  expect(choiceAfter?.width).toBeCloseTo(choiceBefore.width, 1);
  expect(choiceAfter?.height).toBeCloseTo(choiceBefore.height, 1);
  await page.locator('#demo-component-accordion summary').click();
  await expect(page.locator('#demo-component-accordion')).toHaveAttribute('open', '');
  await page.locator('#demo-component-dialog-open').click();
  await expect(page.locator('#demo-component-dialog')).toBeVisible();
  await page.locator('#demo-component-dialog-close').click();
  await expect(page.locator('#demo-component-dialog')).not.toBeVisible();
  await page.locator('.demo-component-checkbox').first().check();
  await expect(page.locator('#demo-component-checkbox-state')).toHaveText('Filtres : mat.');
  const componentBadge = page.locator('#demo-component-badge');
  const badgeBefore = await componentBadge.boundingBox();
  if (!badgeBefore) throw new Error('Component badge example is not visible');
  await componentBadge.click();
  await expect(componentBadge).toHaveAttribute('aria-pressed', 'true');
  const badgeAfter = await componentBadge.boundingBox();
  expect(badgeAfter?.width).toBeCloseTo(badgeBefore.width, 1);
  expect(badgeAfter?.height).toBeCloseTo(badgeBefore.height, 1);
  await page.getByRole('button', { name: 'Raccourcis' }).hover();
  await expect(page.locator('#demo-component-tooltip')).toBeVisible();
  await page.locator('#demo-component-empty-reset').click();
  await expect(page.locator('#demo-component-empty-result')).toBeVisible();
  await page.locator('#demo-component-page-next').click();
  await expect(page.locator('#demo-component-page-number')).toHaveText('2');
  await page.locator('#demo-component-alert-dismiss').click();
  await expect(page.locator('#demo-component-alert')).toBeHidden();
  await page.locator('#demo-component-alert-show').click();
  await expect(page.locator('#demo-component-alert')).toHaveText('Confirmation : FEN copié.');

  await page.locator('#demo-switch').click();
  await expect(page.locator('#demo-switch')).toHaveAttribute('aria-checked', 'false');
  const segmented = page.locator('#demo-segmented');
  const segmentedGroup = segmented.locator('[role="radiogroup"]');
  const segThumb = segmented.locator('.ui-segmented-thumb');
  await expect(segmentedGroup).toHaveAttribute('data-animated', 'true');
  await expect(segThumb).toHaveCSS('transition-duration', '0.28s, 0.25s, 0.25s');
  await expect(segThumb).toHaveCSS(
    'transition-timing-function',
    /cubic-bezier\(0\.22, 1\.22, 0\.36, 1\)/,
  );
  const noirBtn = segmented.locator('button[role="radio"]', { hasText: 'Noir' });
  await noirBtn.click();
  await expect(noirBtn).toHaveAttribute('aria-checked', 'true');
  await expect
    .poll(async () => {
      const box = await noirBtn.boundingBox();
      const thumbBox = await segThumb.boundingBox();
      return box && thumbBox
        ? Math.abs(box.x - thumbBox.x) <= 1 && Math.abs(box.width - thumbBox.width) <= 1
        : false;
    })
    .toBe(true);
  await noirBtn.focus();
  await page.keyboard.press('ArrowLeft');
  const randomBtn = segmented.locator('button[role="radio"]', { hasText: 'Aléatoire' });
  await expect(randomBtn).toHaveAttribute('aria-checked', 'true');
  await expect(randomBtn).toBeFocused();
  await page.keyboard.press('Home');
  await expect(segmented.locator('button[role="radio"]', { hasText: 'Rouge' })).toHaveAttribute(
    'aria-checked',
    'true',
  );

  const segmentedPill = page.locator('#demo-segmented-pill');
  const pillGroup = segmentedPill.locator('[role="radiogroup"]');
  const pillThumb = segmentedPill.locator('.ui-segmented-thumb');
  await expect(pillGroup).toHaveAttribute('data-animated', 'true');
  await expect(pillGroup).toHaveCSS('border-radius', '9999px');
  await expect(pillThumb).toHaveCSS('transition-duration', '0.28s, 0.25s, 0.25s');
  const pillButtons = segmentedPill.locator('button[role="radio"]');
  await expect(pillButtons).toHaveCount(3);
  for (const button of await pillButtons.all()) {
    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44 - 0.5);
    expect(box?.height).toBeGreaterThanOrEqual(44 - 0.5);
  }
  const darkPillBtn = segmentedPill.getByRole('radio', { name: 'Sombre' });
  await darkPillBtn.click();
  await expect(darkPillBtn).toHaveAttribute('aria-checked', 'true');
  await expect
    .poll(async () => {
      const box = await darkPillBtn.boundingBox();
      const thumbBox = await pillThumb.boundingBox();
      return box && thumbBox
        ? Math.abs(box.x - thumbBox.x) <= 1 && Math.abs(box.width - thumbBox.width) <= 1
        : false;
    })
    .toBe(true);
  await darkPillBtn.focus();
  await page.keyboard.press('ArrowLeft');
  const lightPillBtn = segmentedPill.getByRole('radio', { name: 'Clair' });
  await expect(lightPillBtn).toHaveAttribute('aria-checked', 'true');
  await expect(lightPillBtn).toBeFocused();
  await expect(lightPillBtn).toHaveCSS('outline-style', 'none');
  const pillFocusCapsule = await lightPillBtn.evaluate((el) => {
    const style = getComputedStyle(el, '::after');
    return {
      borderColor: style.borderTopColor,
      borderWidth: style.borderTopWidth,
      width: style.width,
      height: style.height,
      borderRadius: style.borderTopLeftRadius,
    };
  });
  expect(pillFocusCapsule).toEqual({
    borderColor: 'rgb(185, 28, 28)',
    borderWidth: '2px',
    width: '52px',
    height: '44px',
    borderRadius: '9999px',
  });
  await page.keyboard.press('Home');
  const systemPillBtn = segmentedPill.getByRole('radio', { name: 'Système' });
  const systemPillTip = segmentedPill.getByRole('tooltip', { name: 'Système' });
  await expect(systemPillBtn).toHaveAttribute('aria-checked', 'true');
  await expect(systemPillTip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(systemPillTip).toBeHidden();
  await page.keyboard.press('ArrowRight');
  await expect(segmentedPill.getByRole('tooltip', { name: 'Clair' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(systemPillTip).toBeVisible();

  await systemPillBtn.hover();
  await expect(systemPillTip).toBeVisible();
  await systemPillTip.hover();
  await expect(systemPillTip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(systemPillTip).toBeHidden();
  await page.mouse.move(0, 0);
  await systemPillBtn.hover();
  await expect(systemPillTip).toBeVisible();
  await page.mouse.move(0, 0);
  await page.locator('#demo-tabs button[role="tab"]', { hasText: 'Analyse' }).click();
  await expect(page.locator('#demo-tab-panel')).toContainText('Multi-PV');

  const progressStage = page.locator('#demo-progress-stage');
  const progressDeterminate = page.locator('#demo-progress');
  const progressIndeterminate = page.locator('#demo-progress-indeterminate');
  const fullscreenLoader = page.locator('#demo-fullscreen-loader');
  await expect(progressStage).toHaveAttribute('data-progress-mode', 'determinate');
  await expect(progressDeterminate).toHaveAttribute('role', 'progressbar');
  await expect(progressDeterminate).toHaveAttribute('aria-valuenow', '65');
  await page.locator('#demo-progress-step').click();
  await expect(progressDeterminate).toHaveAttribute('aria-valuenow', '80');
  await expect(page.locator('#demo-progress-text')).toHaveText('80 %');
  await page
    .locator('#comp-progression .demo-progress-chip[data-progress-mode="indeterminate"]')
    .click();
  await expect(progressStage).toHaveAttribute('data-progress-mode', 'indeterminate');
  await expect(fullscreenLoader).toBeVisible();
  await expect(fullscreenLoader).toHaveAttribute('aria-busy', 'true');
  await expect(progressIndeterminate).toHaveAttribute('role', 'progressbar');
  await expect(progressIndeterminate).not.toHaveAttribute('aria-valuenow');
  await expect(page.locator('#demo-progress-step')).toBeDisabled();
  await expect(page.locator('#demo-progress-status')).toContainText('aria-valuenow absent');
  await page
    .locator('#comp-progression .demo-progress-chip[data-progress-mode="determinate"]')
    .click();
  await expect(progressStage).toHaveAttribute('data-progress-mode', 'determinate');
  await expect(fullscreenLoader).not.toHaveAttribute('aria-busy');
  await expect(page.locator('#demo-progress-step')).toBeEnabled();

  const componentTable = page.locator('#demo-component-table');
  await expect(componentTable).toHaveAttribute('role', 'list');
  await expect(componentTable.getByRole('listitem')).toHaveCount(3);
  const firstMoveNotation = componentTable.locator('.demo-move-notation').first();
  await expect(firstMoveNotation).toHaveCSS('font-family', /JetBrains Mono|monospace/i);
  const thirdPly = componentTable.locator('.demo-move-btn[data-ply="3"]');
  await thirdPly.focus();
  await page.keyboard.press('Enter');
  await expect(thirdPly).toHaveAttribute('aria-current', 'step');
  await expect(componentTable.locator('.demo-move-btn[data-ply="1"]')).not.toHaveAttribute(
    'aria-current',
  );
  await expect(componentTable.locator('.demo-row[data-row="2"]')).toHaveAttribute(
    'data-current',
    'true',
  );
  await expect(page.locator('#demo-component-table-status')).toContainText('2. H2+3 (Rouge)');

  const componentToolbar = page.locator('#demo-component-toolbar');
  await expect(componentToolbar).toHaveAttribute('role', 'toolbar');
  await expect(page.locator('#demo-toolbar-first')).toBeDisabled();
  await expect(page.locator('#demo-toolbar-prev')).toBeDisabled();
  await expect(page.locator('#demo-toolbar-next')).toBeEnabled();
  await expect(page.locator('#demo-toolbar-last')).toBeEnabled();
  await page.locator('#demo-toolbar-play').focus();
  await expect(page.locator('#demo-toolbar-tip-play')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#demo-toolbar-tip-play')).toBeHidden();
  await page.locator('#demo-toolbar-play').click();
  await expect(page.locator('#demo-toolbar-play')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#demo-toolbar-play')).toHaveAttribute('aria-label', 'Mettre en pause');
  await page.locator('#demo-toolbar-play').click();
  await expect(page.locator('#demo-toolbar-play')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#demo-toolbar-last').click();
  await expect(page.locator('#demo-toolbar-first')).toBeEnabled();
  await expect(page.locator('#demo-toolbar-next')).toBeDisabled();
  await expect(page.locator('#demo-toolbar-last')).toBeDisabled();
  await expect(page.locator('#demo-component-toolbar-status')).toContainText('fin atteinte');
  await page.locator('#demo-toolbar-first').click();
  await expect(page.locator('#demo-toolbar-first')).toBeDisabled();

  await expect(page.locator('#comp-alerte')).toContainText(
    "cible non implémentée dans l'application",
  );
  const componentBanner = page.locator('#demo-component-banner');
  await expect(componentBanner).toHaveAttribute('role', 'status');
  await expect(componentBanner).toHaveAttribute('aria-live', 'polite');
  await page.locator('#comp-bandeau .demo-banner-chip[data-banner-state="loading"]').click();
  await expect(componentBanner).toHaveAttribute('aria-busy', 'true');
  await page.locator('#comp-bandeau .demo-banner-chip[data-banner-state="offline"]').click();
  await expect(componentBanner).not.toHaveAttribute('aria-busy');
  await expect(
    componentBanner.locator('.demo-banner-item[data-state-panel="offline"]'),
  ).toBeVisible();
  await expect(page.locator('#demo-banner-settings')).toBeEnabled();
  await page.locator('#comp-bandeau .demo-banner-chip[data-banner-state="error"]').click();
  await expect(page.locator('#demo-banner-settings')).toBeEnabled();
  await page.locator('#demo-banner-settings').click();
  await expect(page.locator('#demo-banner-action-note')).toContainText('error');
  await page.locator('#comp-bandeau .demo-banner-chip[data-banner-state="ready"]').click();

  const componentDropzone = page.locator('#demo-component-dropzone');
  const dropzoneStatus = page.locator('#demo-dropzone-status');
  await expect(dropzoneStatus).toHaveAttribute('role', 'status');
  await expect(dropzoneStatus).toHaveAttribute('aria-live', 'polite');
  const dispatchDropEvent = async (
    type: 'dragover' | 'drop',
    fileName: string,
    fileContent: string,
    fileType: string,
  ) => {
    const dataTransfer = await page.evaluateHandle(
      ({ name, content, mime }) => {
        const transfer = new DataTransfer();
        transfer.items.add(new File([content], name, { type: mime }));
        return transfer;
      },
      { name: fileName, content: fileContent, mime: fileType },
    );
    try {
      await componentDropzone.dispatchEvent(type, { dataTransfer });
    } finally {
      await dataTransfer.dispose();
    }
  };
  await dispatchDropEvent('dragover', 'partie.pgn', '[Event "Test"]\n1. C2=5 H8+7', 'text/plain');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'drag-valid');
  await dispatchDropEvent('drop', 'partie.pgn', '[Event "Test"]\n1. C2=5 H8+7', 'text/plain');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'success');
  await expect(dropzoneStatus).toContainText('partie.pgn');
  await dispatchDropEvent('dragover', 'rapport.pdf', '%PDF-1.4', 'application/pdf');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'drag-invalid');
  await dispatchDropEvent('drop', 'rapport.pdf', '%PDF-1.4', 'application/pdf');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'error');
  await expect(dropzoneStatus).toContainText('rapport.pdf');
  await dispatchDropEvent('dragover', 'archive.pgn', 'a'.repeat(1024 * 1024 + 1), 'text/plain');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'drag-invalid');
  await dispatchDropEvent('drop', 'archive.pgn', 'a'.repeat(1024 * 1024 + 1), 'text/plain');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'error');
  await expect(dropzoneStatus).toContainText('1 Mo');
  const dispatchTextTransfer = async (type: 'dragover' | 'drop') => {
    const dataTransfer = await page.evaluateHandle(() => {
      const transfer = new DataTransfer();
      transfer.items.add('https://example.test/partie', 'text/plain');
      return transfer;
    });
    try {
      await componentDropzone.dispatchEvent(type, { dataTransfer });
    } finally {
      await dataTransfer.dispose();
    }
  };
  await dispatchTextTransfer('dragover');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'drag-invalid');
  await dispatchTextTransfer('drop');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'error');
  await expect(dropzoneStatus).toContainText('aucun fichier détecté');
  await dispatchDropEvent('dragover', 'partie.pgn', '1. C2=5', 'text/plain');
  await componentDropzone.dispatchEvent('dragleave');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'idle');

  await page.locator('#comp-depot .demo-drop-chip[data-drop-state="reading"]').click();
  await expect(componentDropzone).toHaveAttribute('aria-busy', 'true');
  const dropErrorChip = page.locator('#comp-depot .demo-drop-chip[data-drop-state="error"]');
  await dropErrorChip.click();
  await expect(componentDropzone).not.toHaveAttribute('aria-busy');
  await dropErrorChip.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#demo-dropzone-browse')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'success');
  await expect(dropzoneStatus).toContainText('Parcours clavier');
  await page.keyboard.press('Tab');
  await expect(page.locator('#demo-dropzone-paste')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(componentDropzone).toHaveAttribute('data-drop-state', 'success');
  await expect(dropzoneStatus).toContainText('Collage PGN');
  await page.locator('#comp-depot .demo-drop-chip[data-drop-state="idle"]').click();

  const componentNav = page.locator('#demo-component-nav');
  const navStatus = page.locator('#demo-nav-status');
  await expect(componentNav).toHaveAttribute('aria-label', 'Exemple de navigation latérale');
  await expect(componentNav.getByRole('group')).toHaveCount(2);
  await expect(navStatus).toHaveAttribute('role', 'status');
  await expect(navStatus).toHaveAttribute('aria-live', 'polite');
  const analysisNavItem = componentNav.locator('.demo-nav-item[data-nav-mode="analysis"]');
  const labNavItem = componentNav.locator('.demo-nav-item[data-nav-mode="lab"]');
  const humanVsBotNavItem = componentNav.locator('.demo-nav-item[data-nav-mode="humanVsBot"]');
  await expect(analysisNavItem).toHaveAttribute('aria-current', 'page');
  await expect(analysisNavItem.locator('.demo-nav-marker')).toBeVisible();
  await labNavItem.click();
  await expect(labNavItem).toHaveAttribute('aria-current', 'page');
  await expect(analysisNavItem).not.toHaveAttribute('aria-current');
  await expect(navStatus).toContainText('Laboratoire');
  await page.locator('#demo-nav-action-pgn').click();
  await expect(page.locator('#demo-nav-action-pgn')).not.toHaveAttribute('aria-current');
  await expect(labNavItem).toHaveAttribute('aria-current', 'page');
  await expect(navStatus).toContainText('Charger PGN');
  await page.locator('#demo-nav-toggle').click();
  await expect(componentNav).toHaveAttribute('data-collapsed', 'true');
  await expect(page.locator('#demo-nav-toggle')).toHaveAttribute('aria-pressed', 'true');
  await expect(labNavItem.locator('.demo-nav-marker')).toBeVisible();
  await humanVsBotNavItem.focus();
  await expect(page.locator('#demo-nav-tip-humanVsBot')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#demo-nav-tip-humanVsBot')).toBeHidden();
  await page.locator('#demo-nav-toggle').click();
  await expect(componentNav).toHaveAttribute('data-collapsed', 'false');
  await analysisNavItem.click();

  const sheetTrigger = page.locator('#demo-sheet-open');
  const mobileSheet = page.locator('#demo-mobile-sheet');
  const sheetStatus = page.locator('#demo-sheet-status');
  const sheetMovesTab = page.locator('#demo-sheet-tab-moves');
  const sheetAnalysisTab = page.locator('#demo-sheet-tab-analysis');
  const sheetOptionsTab = page.locator('#demo-sheet-tab-options');
  await expect(sheetTrigger).toHaveAttribute('aria-expanded', 'false');
  await sheetTrigger.click();
  await expect(mobileSheet).toBeVisible();
  await expect(sheetTrigger).toHaveAttribute('aria-expanded', 'true');
  await expect(sheetMovesTab).toBeFocused();
  await expect(sheetMovesTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#demo-sheet-panel-moves')).toBeVisible();
  await expect(page.locator('#demo-sheet-panel-analysis')).toBeHidden();
  await expect(sheetStatus).toContainText('raccourcis clavier du plateau neutralisés');
  await page.keyboard.press('ArrowRight');
  await expect(sheetAnalysisTab).toBeFocused();
  await expect(sheetAnalysisTab).toHaveAttribute('aria-selected', 'true');
  await expect(sheetMovesTab).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator('#demo-sheet-panel-analysis')).toBeVisible();
  await expect(page.locator('#demo-sheet-panel-moves')).toBeHidden();
  await page.keyboard.press('End');
  await expect(sheetOptionsTab).toBeFocused();
  await expect(sheetOptionsTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#demo-sheet-panel-options')).toBeVisible();
  await page.keyboard.press('Home');
  await expect(sheetMovesTab).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(mobileSheet).not.toBeVisible();
  await expect(sheetTrigger).toBeFocused();
  await expect(sheetTrigger).toHaveAttribute('aria-expanded', 'false');
  await expect(sheetStatus).toContainText('raccourcis clavier du plateau actifs');
  await sheetTrigger.click();
  await page.locator('#demo-sheet-handle').click();
  await expect(mobileSheet).not.toBeVisible();
  await expect(sheetTrigger).toBeFocused();
  await sheetTrigger.click();
  await page.locator('#demo-sheet-close').click();
  await expect(mobileSheet).not.toBeVisible();
  await expect(sheetTrigger).toBeFocused();

  const themeRadiogroup = page.locator('#demo-theme-radiogroup');
  const themeBois = themeRadiogroup.locator('[data-theme-preset="bois-imperial"]');
  const themeJade = themeRadiogroup.locator('[data-theme-preset="jade-nocturne"]');
  const themeIvoire = themeRadiogroup.locator('[data-theme-preset="ivoire-classique"]');
  const themePreview = page.locator('#demo-theme-preview');
  await expect(themeBois).toHaveAttribute('aria-checked', 'true');
  await expect(themePreview).toHaveAttribute('data-theme-preset', 'bois-imperial');
  await themeBois.focus();
  await page.keyboard.press('ArrowRight');
  await expect(themeJade).toBeFocused();
  await expect(themeJade).toHaveAttribute('aria-checked', 'true');
  await expect(themePreview).toHaveAttribute('data-theme-preset', 'jade-nocturne');
  await expect(page.locator('#demo-theme-status')).toContainText('Jade nocturne');
  await themeIvoire.click();
  await expect(themeIvoire).toHaveAttribute('aria-checked', 'true');
  await expect(themePreview).toHaveAttribute('data-theme-preset', 'ivoire-classique');
  await themeBois.click();

  const evalPreview = page.locator('#demo-eval-preview');
  const evalBadge = page.locator('#demo-eval-strip-badge');
  const evalPill = page.locator('#demo-eval-bar-pill');
  const evalDot = page.locator('#demo-eval-cursor-dot');
  await expect(evalPreview).toHaveAttribute('data-eval-side', 'red');
  await expect(evalBadge).toHaveText('+2.4');
  await expect(evalBadge).toHaveAttribute('data-eval-tone', 'red');
  await page.locator('#comp-evaluation .demo-eval-chip[data-eval-side="even"]').click();
  await expect(evalPreview).toHaveAttribute('data-eval-side', 'even');
  await expect(evalPill).toHaveText('0.0');
  await expect(evalBadge).toHaveText('0.0');
  await expect(evalDot).toHaveAttribute('cx', '116');
  await page.locator('#comp-evaluation .demo-eval-chip[data-eval-side="black"]').click();
  await expect(evalPreview).toHaveAttribute('data-eval-side', 'black');
  await expect(evalPill).toHaveText('-2.8');
  await expect(evalBadge).toHaveAttribute('data-eval-tone', 'black');
  await expect(evalDot).toHaveAttribute('cx', '194');
  await expect(page.locator('#demo-eval-status')).toContainText('Avantage Noir (-2.8)');
  await page.locator('#comp-evaluation .demo-eval-chip[data-eval-side="red"]').click();

  // Floating theme toggle switches the charter between light and dark themes
  const themeFab = page.locator('#theme-fab');
  await expect(themeFab).toHaveAttribute('aria-pressed', 'false');
  await themeFab.click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expect(themeFab).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#demo-eval-graph .demo-eval-curve')).toHaveCSS(
    'stroke',
    'rgb(239, 68, 68)',
  );
  await themeFab.click();
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  await expect(themeFab).toHaveAttribute('aria-pressed', 'false');
});

for (const width of [1280, 390]) {
  test(`keeps pagination controls stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    const example = page.locator('#comp-pagination .comp-mini-demo');
    await example.scrollIntoViewIfNeeded();
    const selectors = [
      '#demo-component-page-prev',
      '#demo-component-page-number',
      '#demo-component-page-next',
      '#demo-component-page-status',
    ];
    const geometry = () =>
      example.evaluate((container, targets) => {
        const origin = container.getBoundingClientRect();
        return targets.map((selector) => {
          const element = container.querySelector(selector);
          if (!element) throw new Error(`Missing pagination element: ${selector}`);
          const rect = element.getBoundingClientRect();
          return {
            x: rect.x - origin.x,
            y: rect.y - origin.y,
            width: rect.width,
            height: rect.height,
          };
        });
      }, selectors);
    const initial = await geometry();
    await expect(page.locator('#demo-component-page-prev')).toBeDisabled();
    for (let number = 2; number <= 8; number += 1) {
      await page.locator('#demo-component-page-next').click();
      await expect(page.locator('#demo-component-page-number')).toHaveText(String(number));
      expect(await geometry()).toEqual(initial);
    }
    await expect(page.locator('#demo-component-page-next')).toBeDisabled();
    await expect(page.locator('#demo-component-page-status')).toHaveText(
      'Éléments 141–145 sur 145',
    );
    for (let number = 7; number >= 1; number -= 1) {
      await page.locator('#demo-component-page-prev').click();
      await expect(page.locator('#demo-component-page-number')).toHaveText(String(number));
      expect(await geometry()).toEqual(initial);
    }
    await expect(page.locator('#demo-component-page-status')).toHaveText('Éléments 1–20 sur 145');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

  test(`keeps interactive examples stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    const geometry = (selector: string) =>
      page.locator(selector).evaluate((container) => {
        const origin = container.getBoundingClientRect();
        return [container, ...container.children].map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            x: rect.x - origin.x,
            y: rect.y - origin.y,
            width: rect.width,
            height: rect.height,
          };
        });
      });

    const tabs = '#demo-tabs';
    const tabGeometry = await geometry(tabs);
    for (const name of ['Analyse', 'Ouvertures', 'Coups']) {
      await page.locator(tabs).getByRole('tab', { name }).click();
      expect(await geometry(tabs)).toEqual(tabGeometry);
    }

    const searchWrap = '#demo-component-search-wrap';
    const searchInput = page.locator('#demo-component-search');
    const searchClear = page.locator('#demo-component-search-clear');
    const searchGeometry = await geometry(searchWrap);
    const clearBox = await searchClear.boundingBox();
    expect(clearBox?.width).toBeGreaterThanOrEqual(44);
    expect(clearBox?.height).toBeGreaterThanOrEqual(44);
    await searchClear.click();
    await expect(searchInput).toHaveValue('');
    expect(await geometry(searchWrap)).toEqual(searchGeometry);
    await searchInput.fill('Dan Ti Pao');
    expect(await geometry(searchWrap)).toEqual(searchGeometry);
    await searchClear.click();
    await expect(searchInput).toHaveValue('');
    expect(await geometry(searchWrap)).toEqual(searchGeometry);

    const filters = '#comp-checkbox .comp-mini-demo';
    const filterGeometry = await geometry(filters);
    const firstFilter = page.locator('.demo-component-checkbox').first();
    await firstFilter.check();
    await expect(page.locator('#demo-component-checkbox-state')).toHaveText('Filtres : mat.');
    expect(await geometry(filters)).toEqual(filterGeometry);
    await firstFilter.uncheck();
    expect(await geometry(filters)).toEqual(filterGeometry);

    const cardFilter = page.locator('#comp-checkbox .demo-checkbox-card').first();
    const cardGeometry = await geometry('#comp-checkbox .demo-checkbox-cards-options');
    await cardFilter.getByText('Attaques de mat').click();
    await expect(cardFilter.locator('input')).toBeChecked();
    expect(await geometry('#comp-checkbox .demo-checkbox-cards-options')).toEqual(cardGeometry);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );

    const motionButtons = '#motion-zone .buttons';
    const motionGeometry = await geometry(motionButtons);
    await page.locator('#reduce-toggle').click();
    await expect(page.locator('#reduce-toggle')).toHaveAttribute('aria-pressed', 'true');
    expect(await geometry(motionButtons)).toEqual(motionGeometry);
    await page.locator('#reduce-toggle').click();
    expect(await geometry(motionButtons)).toEqual(motionGeometry);

    const stateExample = '#state-demo';
    const stateGeometry = await geometry(stateExample);
    const allStates = await page
      .locator('#etats .state-chip[data-state]')
      .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('data-state') ?? ''));
    expect(allStates.length).toBeGreaterThan(0);
    for (const state of [...allStates, 'rest']) {
      await page.locator(`#etats button[data-state="${state}"]`).click();
      expect(await geometry(stateExample)).toEqual(stateGeometry);
      if (width < 640 && state === 'open') {
        await expect(page.locator('#state-dropdown')).toHaveAttribute('data-open', 'true');
        await page.locator('#state-dropdown .dropdown-backdrop').click({ force: true });
        await expect(page.locator('#state-dropdown')).toHaveAttribute('data-open', 'false');
      }
    }

    const progressStage = '#demo-progress-stage';
    const progressGeometry = await geometry(progressStage);
    for (const chip of await page.locator('#comp-progression .demo-progress-chip').all()) {
      const box = await chip.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    await page.locator('#demo-progress-step').click();
    expect(await geometry(progressStage)).toEqual(progressGeometry);
    for (const mode of ['indeterminate', 'determinate'] as const) {
      await page
        .locator(`#comp-progression .demo-progress-chip[data-progress-mode="${mode}"]`)
        .click();
      await expect(page.locator(progressStage)).toHaveAttribute('data-progress-mode', mode);
      expect(await geometry(progressStage)).toEqual(progressGeometry);
    }

    const tableExample = '#demo-component-table';
    const tableGeometry = await geometry(tableExample);
    for (const ply of ['2', '3', '6', '1']) {
      const moveButton = page.locator(`#demo-component-table .demo-move-btn[data-ply="${ply}"]`);
      const box = await moveButton.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      await moveButton.focus();
      await page.keyboard.press('Enter');
      await expect(moveButton).toHaveAttribute('aria-current', 'step');
      expect(await geometry(tableExample)).toEqual(tableGeometry);
    }

    const toolbarExample = '#demo-component-toolbar';
    const toolbarGeometry = await geometry(toolbarExample);
    for (const button of await page.locator('#demo-component-toolbar .demo-toolbar-btn').all()) {
      const box = await button.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    for (const id of [
      'demo-toolbar-play',
      'demo-toolbar-play',
      'demo-toolbar-last',
      'demo-toolbar-prev',
      'demo-toolbar-first',
    ]) {
      await page.locator(`#${id}`).click();
      expect(await geometry(toolbarExample)).toEqual(toolbarGeometry);
    }

    const bannerExample = '#demo-component-banner';
    const bannerGeometry = await geometry(bannerExample);
    for (const state of ['loading', 'analyzing', 'offline', 'error', 'ready']) {
      const chip = page.locator(`#comp-bandeau .demo-banner-chip[data-banner-state="${state}"]`);
      const box = await chip.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      await chip.click();
      await expect(page.locator(bannerExample)).toHaveAttribute('data-banner-state', state);
      expect(await geometry(bannerExample)).toEqual(bannerGeometry);
    }

    const dropzoneExample = '#demo-component-dropzone';
    const dropzoneLocator = page.locator(dropzoneExample);
    const dropzoneGeometry = await geometry(dropzoneExample);
    for (const button of await page
      .locator('#comp-depot .demo-drop-chip, #demo-dropzone-browse, #demo-dropzone-paste')
      .all()) {
      const box = await button.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    for (const [type, name, content, mime, expectedState] of [
      ['dragover', 'partie.pgn', '1. C2=5', 'text/plain', 'drag-valid'],
      ['drop', 'partie.pgn', '1. C2=5', 'text/plain', 'success'],
      ['dragover', 'rapport.pdf', '%PDF-1.4', 'application/pdf', 'drag-invalid'],
      ['drop', 'rapport.pdf', '%PDF-1.4', 'application/pdf', 'error'],
    ] as const) {
      const dataTransfer = await page.evaluateHandle(
        ({ fileName, fileContent, fileMime }) => {
          const transfer = new DataTransfer();
          transfer.items.add(new File([fileContent], fileName, { type: fileMime }));
          return transfer;
        },
        { fileName: name, fileContent: content, fileMime: mime },
      );
      try {
        await dropzoneLocator.dispatchEvent(type, { dataTransfer });
      } finally {
        await dataTransfer.dispose();
      }
      await expect(dropzoneLocator).toHaveAttribute('data-drop-state', expectedState);
      expect(await geometry(dropzoneExample)).toEqual(dropzoneGeometry);
    }
    for (const state of ['reading', 'drag-valid', 'drag-invalid', 'success', 'error', 'idle']) {
      await page.locator(`#comp-depot .demo-drop-chip[data-drop-state="${state}"]`).click();
      await expect(dropzoneLocator).toHaveAttribute('data-drop-state', state);
      expect(await geometry(dropzoneExample)).toEqual(dropzoneGeometry);
    }

    const navExample = '#demo-component-nav';
    const navGeometry = await geometry(navExample);
    for (const button of await page
      .locator('#demo-nav-toggle, #demo-component-nav .demo-nav-item')
      .all()) {
      const box = await button.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    for (const mode of ['humanVsBot', 'lab', 'analysis']) {
      const modeButton = page.locator(
        `#demo-component-nav .demo-nav-item[data-nav-mode="${mode}"]`,
      );
      await modeButton.click();
      await expect(modeButton).toHaveAttribute('aria-current', 'page');
      expect(await geometry(navExample)).toEqual(navGeometry);
    }
    await page.locator('#demo-nav-action-settings').click();
    expect(await geometry(navExample)).toEqual(navGeometry);
    await page.locator('#demo-nav-toggle').click();
    await expect(page.locator(navExample)).toHaveAttribute('data-collapsed', 'true');
    const navCollapsedGeometry = await geometry(navExample);
    for (const button of await page.locator('#demo-component-nav .demo-nav-item').all()) {
      const box = await button.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    for (const mode of ['humanVsBot', 'analysis']) {
      const modeButton = page.locator(
        `#demo-component-nav .demo-nav-item[data-nav-mode="${mode}"]`,
      );
      await modeButton.click();
      await expect(modeButton).toHaveAttribute('aria-current', 'page');
      expect(await geometry(navExample)).toEqual(navCollapsedGeometry);
    }
    await page.locator('#demo-nav-toggle').click();

    const themeSelector = '#demo-theme-selector';
    const themeGeometry = await geometry(themeSelector);
    for (const card of await page.locator('#demo-theme-radiogroup .demo-theme-card').all()) {
      const box = await card.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    for (const preset of ['jade-nocturne', 'ivoire-classique', 'bois-imperial'] as const) {
      await page.locator(`#demo-theme-radiogroup [data-theme-preset="${preset}"]`).click();
      await expect(page.locator('#demo-theme-preview')).toHaveAttribute(
        'data-theme-preset',
        preset,
      );
      expect(await geometry(themeSelector)).toEqual(themeGeometry);
    }

    const evalPreviewSelector = '#demo-eval-preview';
    const evalGeometry = await geometry(evalPreviewSelector);
    for (const chip of await page.locator('#comp-evaluation .demo-eval-chip').all()) {
      const box = await chip.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    for (const side of ['even', 'black', 'red'] as const) {
      await page.locator(`#comp-evaluation .demo-eval-chip[data-eval-side="${side}"]`).click();
      await expect(page.locator(evalPreviewSelector)).toHaveAttribute('data-eval-side', side);
      expect(await geometry(evalPreviewSelector)).toEqual(evalGeometry);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test('keeps command state chips aligned with the §6.5 table and drives every state', async ({
  page,
}) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  const tableRows = page.locator('#command-states-table tr');
  const stateChips = page.locator('#etats .state-chip[data-state]');
  const rowCount = await tableRows.count();
  expect(rowCount).toBe(13);
  await expect(stateChips).toHaveCount(rowCount);
  await expect(page.locator('#reference')).toContainText("le survol n'existe pas au doigt");

  const states = await stateChips.evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute('data-state') ?? ''),
  );
  const demo = page.locator('#state-demo');
  for (const state of states) {
    const chip = page.locator(`#etats button[data-state="${state}"]`);
    const box = await chip.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await chip.click();
    await expect(demo).toHaveAttribute('data-state', state);
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    for (const other of states) {
      if (other !== state) {
        await expect(page.locator(`#etats button[data-state="${other}"]`)).toHaveAttribute(
          'aria-pressed',
          'false',
        );
      }
    }
  }

  await page.locator('#etats button[data-state="open"]').click();
  await expect(page.locator('#state-dropdown')).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#state-dropdown .dropdown-menu')).toBeVisible();

  await page.locator('#etats button[data-state="busy"]').click();
  await expect(page.locator('#state-dropdown')).toHaveAttribute('data-open', 'false');
  await expect(page.locator('#state-action')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#state-action')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('.state-action-label-busy')).toBeVisible();
  await expect(page.locator('#state-feedback-busy')).toBeVisible();

  await page.locator('#etats button[data-state="success"]').click();
  await expect(page.locator('#state-action')).not.toHaveAttribute('aria-busy');
  await expect(page.locator('#state-action')).not.toHaveAttribute('aria-disabled');
  await expect(page.locator('#state-feedback-success')).toBeVisible();

  await page.locator('#etats button[data-state="readonly"]').click();
  await expect(page.locator('#state-field')).toHaveAttribute('readonly', '');
  await expect(page.locator('#state-field')).toHaveAttribute('aria-readonly', 'true');
  await expect(page.locator('#state-field')).toHaveAttribute(
    'aria-describedby',
    'state-readonly-note',
  );
  await expect(page.locator('#state-readonly-note')).toBeVisible();

  await page.locator('#etats button[data-state="offline"]').click();
  await expect(page.locator('#state-field')).not.toHaveAttribute('readonly');
  await expect(page.locator('#state-field')).not.toHaveAttribute('aria-readonly');
  await expect(page.locator('#state-field')).not.toHaveAttribute('aria-describedby');
  await expect(page.locator('#state-action')).not.toBeDisabled();
  await expect(page.locator('#state-feedback-offline')).toBeVisible();

  await page.locator('#etats button[data-state="indeterminate"]').click();
  await expect(page.locator('#state-feedback-indeterminate')).toBeVisible();
  await expect(page.locator('#state-feedback-indeterminate')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#state-indeterminate-bar')).toHaveAttribute('role', 'progressbar');
  await expect(page.locator('#state-indeterminate-bar')).not.toHaveAttribute('aria-valuenow');

  await page.locator('#etats button[data-state="disabled"]').click();
  await expect(page.locator('#state-feedback-indeterminate')).not.toHaveAttribute('aria-busy');
  await expect(page.locator('#state-action')).toBeDisabled();
  await expect(page.locator('#state-feedback-disabled')).toBeVisible();

  await page.locator('#etats button[data-state="error"]').click();
  await expect(page.locator('#state-field')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#state-field')).toHaveAttribute(
    'aria-describedby',
    'state-error-note',
  );
  await expect(page.locator('#state-error-note')).toBeVisible();

  await page.locator('#etats button[data-state="rest"]').click();
  await expect(page.locator('#state-action')).not.toBeDisabled();
  await expect(page.locator('#state-field')).toHaveAttribute('aria-invalid', 'false');
});

test('presents both checkbox variants with independent, keyboard-accessible selection', async ({
  page,
}) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const sheet = page.locator('#comp-checkbox');
  const short = sheet.getByRole('checkbox', { name: 'Mat', exact: true });
  const card = sheet.getByRole('checkbox', { name: /Attaques de mat/ });
  const otherCard = sheet.getByRole('checkbox', { name: /Finales/ });
  const cardLabel = sheet.locator('.demo-checkbox-card').first();

  await expect(short).toHaveCSS('width', '24px');
  await expect(card).toHaveCSS('width', '24px');
  await expect(short).toHaveCSS('border-top-color', 'rgb(100, 116, 139)');
  await expect(card).toHaveCSS('border-top-color', 'rgb(100, 116, 139)');
  await expect(cardLabel).toHaveCSS('background-color', 'rgb(244, 237, 224)');
  const before = await cardLabel.boundingBox();
  await cardLabel.getByText('Retrouve les positions', { exact: false }).click();
  await expect(card).toBeChecked();
  await expect(otherCard).toBeChecked();
  await expect(cardLabel).toHaveCSS('background-color', 'rgb(255, 243, 239)');
  const after = await cardLabel.boundingBox();
  expect(after?.width).toBe(before?.width);
  expect(after?.height).toBe(before?.height);

  await card.focus();
  await page.keyboard.press('Space');
  await expect(card).not.toBeChecked();
  await expect(otherCard).toBeChecked();
  await short.focus();
  await page.keyboard.press('Space');
  await expect(short).toBeChecked();

  await page.locator('#theme-fab').click();
  await expect(card).toHaveCSS('border-top-color', 'rgb(148, 163, 184)');
  await expect(cardLabel).toHaveCSS('background-color', 'rgb(30, 41, 59)');
  await card.check();
  await expect(cardLabel).toHaveCSS('border-top-color', 'rgb(248, 113, 113)');
  await expect(cardLabel).toHaveCSS('background-color', 'rgb(15, 23, 42)');
});

test('shows an accurate swatch for every displayed hexadecimal colour', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(() => {
    const pattern = /(?<![\w#])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/i;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const missing: string[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const parent = node.parentElement;
      if (!parent || parent.closest('script, style') || !pattern.test(node.textContent ?? '')) {
        continue;
      }
      if (!parent.closest('.hex-value')) missing.push(node.textContent ?? '');
    }
    const wrong = [...document.querySelectorAll('.hex-value')].flatMap((element) => {
      const swatch = element.querySelector<HTMLElement>('.hex-swatch');
      const value = element.textContent?.trim() ?? '';
      const expected = document.createElement('span');
      expected.style.backgroundColor = value;
      return !swatch || swatch.style.backgroundColor !== expected.style.backgroundColor
        ? [value]
        : [];
    });
    return { count: document.querySelectorAll('.hex-value').length, missing, wrong };
  });
  expect(result.count).toBeGreaterThan(0);
  expect(result.missing).toEqual([]);
  expect(result.wrong).toEqual([]);
});

test('supports the list, modal and reduced motion on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  const list = page.locator('#demo-component-choice');
  const trigger = list.locator('.dropdown-trigger');
  const listbox = list.locator('[role="listbox"]');
  const menu = list.locator('.dropdown-menu');
  const clearance = await list.evaluate((element) => {
    const triggerEl = element.querySelector('.dropdown-trigger');
    const icon = element.querySelector('svg');
    if (!triggerEl || !icon) throw new Error('Missing dropdown trigger or chevron');
    return (
      triggerEl.getBoundingClientRect().right -
      Number.parseFloat(getComputedStyle(triggerEl).borderRightWidth) -
      icon.getBoundingClientRect().right
    );
  });
  expect(clearance).toBeCloseTo(12, 1);
  await expect(menu).toHaveCSS('opacity', '0');
  await expect(menu).toHaveCSS('visibility', 'hidden');
  await expect(menu).toHaveCSS('transition-duration', '0.28s, 0.168s, 0s');
  await expect(menu).toHaveCSS('transition-timing-function', /cubic-bezier\(0\.16, 1, 0\.3, 1\)/);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(list).toHaveAttribute('data-open', 'true');
  await expect(list).toHaveAttribute('data-mobile-drawer', 'true');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(listbox).toBeFocused();
  for (const option of await listbox.locator('.dropdown-option').all()) {
    await expect(option).toHaveAttribute('tabindex', '-1');
  }
  await expect(menu).toHaveCSS('position', 'fixed');
  await expect(menu).toHaveCSS('border-radius', '20px 20px 0px 0px');
  await expect(menu).toHaveCSS('opacity', '1');
  await expect(menu).toHaveCSS('visibility', 'visible');
  await expect
    .poll(async () => {
      const box = await menu.boundingBox();
      return box
        ? Math.abs(box.width - 390) <= 1 && Math.abs(box.y + box.height - 844) <= 1
        : false;
    })
    .toBe(true);
  await page.keyboard.press('ArrowDown');
  await expect(listbox).toHaveAttribute('aria-activedescendant', 'demo-component-choice-opt-1');
  await page.keyboard.press('Enter');
  await expect(page.locator('#demo-component-choice-value')).toHaveText('Compact');
  await expect(trigger).toBeFocused();
  await expect(list).toHaveAttribute('data-open', 'false');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toHaveCSS('opacity', '0');

  const iconState = () =>
    list.evaluate((element) => {
      const triggerRect = element.querySelector('.dropdown-trigger')?.getBoundingClientRect();
      const icon = element.querySelector('svg');
      const iconRect = icon?.getBoundingClientRect();
      if (!triggerRect || !icon || !iconRect)
        throw new Error('Missing dropdown trigger or chevron');
      return {
        x: iconRect.x + iconRect.width / 2 - triggerRect.x,
        y: iconRect.y + iconRect.height / 2 - triggerRect.y,
        transform: getComputedStyle(icon).transform,
      };
    });
  const closed = await iconState();
  await trigger.click();
  await expect(list).toHaveAttribute('data-open', 'true');
  // Wait until the CSS rotation transition actually starts or completes before checking pivot stability.
  await expect.poll(async () => (await iconState()).transform).not.toBe(closed.transform);
  const turning = await iconState();
  expect(turning.x).toBeCloseTo(closed.x, 1);
  expect(turning.y).toBeCloseTo(closed.y, 1);

  // While mobile drawer is open, Tab stays inside the drawer and clicking over the covered trigger closes without reopening
  await expect(listbox).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(listbox).toBeFocused();
  const triggerBox = await trigger.boundingBox();
  expect(triggerBox).not.toBeNull();
  if (!triggerBox) throw new Error('Missing mobile trigger box');
  await page.mouse.move(triggerBox.x + triggerBox.width / 2, triggerBox.y + triggerBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.mouse.up();
  await expect(list).toHaveAttribute('data-open', 'false');
  await expect(menu).toHaveCSS('visibility', 'hidden');

  // Re-open drawer and verify clicking over a background button closes the drawer without activating the button
  await trigger.click();
  await expect(list).toHaveAttribute('data-open', 'true');
  const dialogBtnBox = await page.locator('#demo-component-dialog-open').boundingBox();
  expect(dialogBtnBox).not.toBeNull();
  if (!dialogBtnBox) throw new Error('Missing background button box');
  await page.mouse.move(
    dialogBtnBox.x + dialogBtnBox.width / 2,
    dialogBtnBox.y + dialogBtnBox.height / 2,
  );
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.mouse.up();
  await expect(list).toHaveAttribute('data-open', 'false');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.locator('#demo-component-dialog-open').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#demo-component-dialog')).toHaveCSS('padding', '16px');
  await expect(page.locator('#demo-component-dialog')).toHaveCSS('margin-bottom', '0px');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('#demo-component-dialog-open')).toBeFocused();

  expect(
    await page
      .locator('#comp-panneau .panel-preview-pair')
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);

  const sheetTrigger = page.locator('#demo-sheet-open');
  const mobileSheet = page.locator('#demo-mobile-sheet');
  await sheetTrigger.scrollIntoViewIfNeeded();
  await sheetTrigger.click();
  await expect(mobileSheet).toBeVisible();
  for (const control of await mobileSheet
    .locator('#demo-sheet-handle, #demo-sheet-close, .demo-sheet-tab')
    .all()) {
    const box = await control.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#demo-sheet-tab-analysis')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#demo-sheet-panel-analysis')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(mobileSheet).not.toBeVisible();
  await expect(sheetTrigger).toBeFocused();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#demo-segmented .ui-segmented-thumb')).toHaveCSS(
    'transition-duration',
    '0s',
  );
  await expect(page.locator('#demo-segmented-pill .ui-segmented-thumb')).toHaveCSS(
    'transition-duration',
    '0s',
  );
  await trigger.click();
  await expect(list.locator('.dropdown-menu')).toHaveCSS('border-radius', '20px 20px 0px 0px');
  await expect(list.locator('.dropdown-menu')).toHaveCSS('transition-duration', '0s');
  await expect(list.locator('.dropdown-chevron')).toHaveCSS('transition-duration', '0s');
  await expect(list.locator('.dropdown-chevron')).toHaveCSS(
    'transform',
    'matrix(-1, 0, 0, -1, 0, 0)',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('exposes accessible reference and example controls', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const choiceMenu = page.locator('#demo-component-choice .dropdown-menu');
  await page.locator('#demo-component-choice .dropdown-trigger').click();
  await expect(choiceMenu).toHaveCSS('opacity', '1');
  const { violations: lightViolations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    lightViolations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
  ).toEqual([]);

  // Also verify WCAG 2.1 AA contrast and landmarks in dark mode via the FAB
  await page.locator('#theme-fab').click();
  await expect(choiceMenu).toHaveCSS('visibility', 'hidden');
  const darkPanel = page.locator('#comp-panneau .theme-dark .content-panel-demo');
  await expect(darkPanel).toHaveCSS('color', 'rgb(248, 250, 252)');
  await expect(darkPanel.locator('p')).toHaveCSS('color', 'rgb(194, 208, 230)');
  await expect(darkPanel).toHaveCSS('background-image', /rgb\(21, 32, 51\).*rgb\(59, 77, 109\)/);
  await expect(darkPanel).toHaveCSS('box-shadow', /inset/);
  await page.locator('#comp-bouton [data-button-theme="dark"]').click();
  await page.locator('#comp-carte [data-card-theme="dark"]').click();
  await page.locator('#couleurs [data-theme="dark"]').click();
  const canvasSelectors = [
    'body',
    '.charter-sidebar .section-index',
    '#reference',
    '#comp-panneau .theme-dark',
    '#button-theme-preview',
    '#card-theme-preview',
    '#palette-preview',
    '.dark-home-demo',
    '#etats .preview',
    '#comp-bouton .comp-mini-demo',
  ];
  await expect
    .poll(() =>
      page.evaluate((selectors) => {
        return selectors.map((selector) => {
          const matches = document.querySelectorAll(selector);
          const element = matches[0];
          if (matches.length !== 1 || !element) {
            return { selector, count: matches.length, bg: null, token: null };
          }
          const style = getComputedStyle(element);
          return {
            selector,
            count: matches.length,
            bg: style.backgroundColor,
            token: style.getPropertyValue('--color-surface-canvas').trim().toLowerCase(),
          };
        });
      }, canvasSelectors),
    )
    .toEqual(
      canvasSelectors.map((selector) => ({
        selector,
        count: 1,
        bg: 'rgb(30, 41, 59)',
        token: '#1e293b',
      })),
    );
  for (const labSelectId of [
    '#board-lab-board-theme',
    '#board-lab-piece-theme',
    '#board-lab-hl-source',
  ]) {
    const trigger = page.locator(`${labSelectId} button[role="combobox"]`);
    await trigger.click();
    const listbox = page.locator(`${labSelectId} [role="listbox"]`);
    await expect(listbox).toBeVisible();
    for (const option of await listbox.locator('[role="option"]').all()) {
      await expect(option).not.toHaveAttribute('tabindex', /^(?!-1)/);
    }
    if (labSelectId === '#board-lab-board-theme') {
      await listbox.locator('[role="option"]').nth(1).click();
    } else {
      await page.keyboard.press('Escape');
    }
  }
  await page.locator('#demo-component-choice .dropdown-trigger').click();
  await expect(choiceMenu).toHaveCSS('opacity', '1');
  const { violations: darkViolations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    darkViolations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
  ).toEqual([]);
});

test('tooltip hover bridges stay continuous for real pointer movement (WCAG 1.4.13)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  async function verifyHoverBridge(
    trigger: ReturnType<typeof page.locator>,
    tooltip: ReturnType<typeof page.locator>,
  ): Promise<void> {
    await trigger.scrollIntoViewIfNeeded();
    await trigger.hover();
    await expect(tooltip).toBeVisible();

    const triggerBox = await trigger.boundingBox();
    const tooltipBox = await tooltip.boundingBox();
    if (!triggerBox || !tooltipBox) {
      throw new Error('Expected visible bounding boxes for tooltip hover bridge test');
    }

    const startX = triggerBox.x + triggerBox.width / 2;
    const startY = triggerBox.y + triggerBox.height / 2;
    const endX = tooltipBox.x + tooltipBox.width / 2;
    const endY = tooltipBox.y + tooltipBox.height / 2;
    const steps = 12;

    for (let i = 1; i <= steps; i += 1) {
      const ratio = i / steps;
      await page.mouse.move(startX + (endX - startX) * ratio, startY + (endY - startY) * ratio);
      await expect(tooltip).toBeVisible();
    }

    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    // Move away so subsequent checks start from a clean pointer state.
    await page.mouse.move(0, 0);
  }

  await verifyHoverBridge(
    page.locator('#comp-infobulle .demo-tooltip-trigger'),
    page.locator('#demo-component-tooltip'),
  );

  await verifyHoverBridge(
    page.locator('#demo-toolbar-last'),
    page.locator('#demo-toolbar-tip-last'),
  );

  await page.locator('#demo-nav-toggle').click();
  await expect(page.locator('#demo-component-nav')).toHaveAttribute('data-collapsed', 'true');
  await verifyHoverBridge(
    page.locator('#demo-component-nav .demo-nav-item[data-nav-mode="humanVsBot"]'),
    page.locator('#demo-nav-tip-humanVsBot'),
  );
});

test('serves self-hosted fonts from design-dist without third-party requests', async ({
  page,
}, testInfo) => {
  const allowedOrigin = new URL(testInfo.project.use.baseURL ?? 'http://127.0.0.1:5174').origin;
  const externalRequests: string[] = [];
  const fontResponseErrors: string[] = [];
  const loadedWoff2Urls: string[] = [];
  let fontsCssLoaded = false;

  page.on('request', (request) => {
    const url = request.url();
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return;
    }
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.origin !== allowedOrigin
    ) {
      externalRequests.push(url);
    }
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    let pathname: string;
    try {
      pathname = new URL(url).pathname;
    } catch {
      return;
    }
    if (!pathname.startsWith('/fonts/')) return;
    fontResponseErrors.push(
      `request failed (${request.failure()?.errorText ?? 'unknown'}) for ${pathname}`,
    );
  });
  page.on('response', (response) => {
    const url = response.url();
    let pathname: string;
    try {
      pathname = new URL(url).pathname;
    } catch {
      return;
    }
    if (!pathname.startsWith('/fonts/')) return;
    if (response.status() !== 200) {
      fontResponseErrors.push(`${response.status()} ${pathname}`);
      return;
    }
    if (pathname === '/fonts/fonts.css') {
      const contentType = response.headers()['content-type'] ?? '';
      if (!contentType.includes('text/css')) {
        fontResponseErrors.push(`unexpected content-type "${contentType}" for ${pathname}`);
      } else {
        fontsCssLoaded = true;
      }
      return;
    }
    if (pathname.endsWith('.woff2')) {
      const contentType = response.headers()['content-type'] ?? '';
      if (!contentType.includes('font/woff2')) {
        fontResponseErrors.push(`unexpected content-type "${contentType}" for ${pathname}`);
      } else {
        loadedWoff2Urls.push(pathname);
      }
    }
  });

  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('body')).toHaveCSS('font-family', /^"?Outfit"?,/);

  const initialLoadedFamilies = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(document.fonts)
      .filter((face) => face.status === 'loaded')
      .map((face) => face.family.replace(/["']/g, ''));
  });
  expect(initialLoadedFamilies, 'Outfit font face should load from rendered DOM').toContain(
    'Outfit',
  );
  expect(initialLoadedFamilies, 'JetBrains Mono font face should load from rendered DOM').toContain(
    'JetBrains Mono',
  );

  // BoardLab currently hardcodes `serif`/`Outfit` instead of `pieceTheme.fontFamily` /
  // `--font-chinese`, so exercise the remaining three self-hosted families directly.
  const allLoadedFamilies = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('600 16px "Cinzel"', 'K'),
      document.fonts.load('400 16px "Inter"', 'K'),
      document.fonts.load('600 16px "Noto Serif SC"', '象'),
    ]);
    await document.fonts.ready;
    return Array.from(document.fonts)
      .filter((face) => face.status === 'loaded')
      .map((face) => face.family.replace(/["']/g, ''));
  });

  for (const family of ['Outfit', 'JetBrains Mono', 'Cinzel', 'Inter', 'Noto Serif SC']) {
    expect(allLoadedFamilies, `${family} font face should be loaded`).toContain(family);
  }
  expect(fontsCssLoaded, '/fonts/fonts.css should load with text/css').toBe(true);
  expect(fontResponseErrors, 'all self-hosted /fonts/ responses should succeed').toEqual([]);
  expect(loadedWoff2Urls.length, 'all 5 self-hosted families should fetch .woff2').toBeGreaterThan(
    4,
  );
  expect(externalRequests, 'no third-party cross-origin request should be made').toEqual([]);
});
