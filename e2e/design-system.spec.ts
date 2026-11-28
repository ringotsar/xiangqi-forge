/**
 * Verifies the local interactive design reference independently of the application.
 *
 * @packageDocumentation
 */
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const charterUrl = pathToFileURL(resolve('docs/reference/design-system.html')).href;

test('previews dark home buttons with gradient border, hover, press, and keyboard activation', async ({
  page,
}) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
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
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#dark-home-status')).toHaveText('Bouton activé : Plus.');
  const size = await more.boundingBox();
  expect(size?.height).toBeGreaterThanOrEqual(44);
});

test('applies hover and press feedback on primary red buttons', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  const primary = page.locator('#actions .sample-button.primary');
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
  const secondary = page.locator('#actions .sample-button:not(.primary):not(.discreet)');
  const discreet = page.locator('#actions .sample-button.discreet');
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

test('keeps light feedback out of the dark palette preview', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-theme="dark"]').click();

  const preview = page.locator('#palette-preview');
  for (const selector of [
    '.sample-button:not(.primary):not(.discreet)',
    '.sample-button.discreet',
  ]) {
    const button = preview.locator(selector);
    await button.scrollIntoViewIfNeeded();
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
    await expect(button).toHaveCSS('background-image', rest.backgroundImage);
    await expect(button).toHaveCSS('border-color', rest.borderColor);
    await expect(button).toHaveCSS('box-shadow', rest.boxShadow);
    await expect(button).toHaveCSS('transform', 'none');
    await expect
      .poll(() =>
        button.evaluate((element) => getComputedStyle(element, '::after').backgroundColor),
      )
      .toBe('rgba(165, 190, 225, 0.22)');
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
  expect(darkSelectedHeight).toBe(darkRestHeight);

  const staticCard = page.locator('#actions .demo-card');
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
    page.locator('#actions .sample-button.primary'),
    page.locator('#actions .sample-button:not(.primary):not(.discreet)'),
    page.locator('#actions .sample-button.discreet'),
    page.locator('#demo-component-card'),
  ]) {
    await locator.scrollIntoViewIfNeeded();
    await locator.hover();
    await page.mouse.down();
    await expect(locator).toHaveCSS('transform', 'none');
    await page.mouse.up();
  }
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

  await expect(page.locator('#reference .example')).toHaveCount(12);
  const order = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#reference h3[id], #reference .example')].map(
      (element) => element.id,
    );
    return ['actions', 'champs', 'etats', 'fenetres'].every(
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
  const sourceYBefore = (await page.locator('#board-lab-hl-source').boundingBox())?.y ?? 0;
  await page.locator('#board-lab-board-theme > summary').click();
  await expect(page.locator('#board-lab-board-theme .dropdown-menu')).toHaveCSS(
    'position',
    'absolute',
  );
  const sourceYWhileOpen = (await page.locator('#board-lab-hl-source').boundingBox())?.y ?? 0;
  expect(sourceYWhileOpen).toBeCloseTo(sourceYBefore, 1);
  await page.locator('#board-lab-board-theme .dropdown-option[data-value="red-lacquer"]').click();

  const selectBoardTheme = async (value: string) => {
    await page.locator('#board-lab-board-theme > summary').click();
    await page.locator(`#board-lab-board-theme .dropdown-option[data-value="${value}"]`).click();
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
  await expect(page.locator('#board-lab-board-theme-value')).toHaveText('Bois Classique');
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

  // Component usage sheets (§6.5) have one example before each description.
  await expect(page.locator('[id="65-fiches-usage-composants"]')).toBeVisible();
  const componentSheets = page.locator('#reference .comp-sheet');
  await expect(componentSheets).toHaveCount(18);
  await expect(componentSheets.locator('.comp-mini-demo')).toHaveCount(18);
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
  await page.locator('#demo-component-card').click();
  await expect(page.locator('#demo-component-card')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#demo-component-field').fill('');
  await expect(page.locator('#demo-component-field')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#demo-component-field').fill('Finale');
  await expect(page.locator('#demo-component-field')).toHaveAttribute('aria-invalid', 'false');
  const componentChoiceTrigger = page.locator('#demo-component-choice summary');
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
  await page.locator('#demo-segmented button[role="radio"]', { hasText: 'Noir' }).click();
  await expect(
    page.locator('#demo-segmented button[role="radio"]', { hasText: 'Noir' }),
  ).toHaveAttribute('aria-checked', 'true');
  await page.locator('#demo-tabs button[role="tab"]', { hasText: 'Analyse' }).click();
  await expect(page.locator('#demo-tab-panel')).toContainText('Multi-PV');

  // Floating theme toggle switches the charter between light and dark themes
  const themeFab = page.locator('#theme-fab');
  await expect(themeFab).toHaveAttribute('aria-pressed', 'false');
  await themeFab.click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expect(themeFab).toHaveAttribute('aria-pressed', 'true');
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
    for (const state of ['selected', 'error', 'rest']) {
      await page.locator(`button[data-state="${state}"]`).click();
      expect(await geometry(stateExample)).toEqual(stateGeometry);
    }
  });
}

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

  const list = page.locator('#demo-choice');
  const trigger = list.locator('summary');
  const clearance = await list.evaluate((element) => {
    const trigger = element.querySelector('summary');
    const icon = element.querySelector('svg');
    if (!trigger || !icon) throw new Error('Missing dropdown trigger or chevron');
    return (
      trigger.getBoundingClientRect().right -
      Number.parseFloat(getComputedStyle(trigger).borderRightWidth) -
      icon.getBoundingClientRect().right
    );
  });
  expect(clearance).toBeCloseTo(12, 1);
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(list).toHaveAttribute('open', '');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#demo-choice-value')).toHaveText('Compact');
  await expect(trigger).toBeFocused();
  await expect(list).not.toHaveAttribute('open', '');

  const iconOffset = () =>
    list.evaluate((element) => {
      const triggerRect = element.querySelector('summary')?.getBoundingClientRect();
      const iconRect = element.querySelector('svg')?.getBoundingClientRect();
      if (!triggerRect || !iconRect) throw new Error('Missing dropdown trigger or chevron');
      return {
        x: iconRect.x + iconRect.width / 2 - triggerRect.x,
        y: iconRect.y + iconRect.height / 2 - triggerRect.y,
      };
    });
  const closedCenter = await iconOffset();
  await trigger.click();
  await page.waitForTimeout(100);
  const turningCenter = await iconOffset();
  expect(turningCenter.x).toBeCloseTo(closedCenter.x, 1);
  expect(turningCenter.y).toBeCloseTo(closedCenter.y, 1);
  await page.keyboard.press('Escape');

  await page.locator('#dialog-toggle').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('#dialog-toggle')).toBeFocused();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await trigger.click();
  await expect(list.locator('.dropdown-menu')).toHaveCSS('border-radius', '12px');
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
  await page.locator('#demo-choice summary').click();
  const { violations: lightViolations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    lightViolations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
  ).toEqual([]);

  // Also verify WCAG 2.1 AA contrast and landmarks in dark mode via the FAB
  await page.locator('#theme-fab').click();
  const { violations: darkViolations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    darkViolations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
  ).toEqual([]);
});

test.describe('reference without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('retains the typography and validated rules as readable text', async ({ page }) => {
    await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });
    await expect(
      page.locator('#reference').getByRole('heading', { name: '4. Typographie' }),
    ).toBeVisible();
    await expect(page.locator('#reference')).toContainText('Où apparaît JetBrains Mono');
    await expect(page.locator('#reference')).toContainText('rotation du chevron en 200 ms');
    const card = page.locator('#comp-checkbox .demo-checkbox-card').first();
    await card.getByText('Attaques de mat').click();
    await expect(card.locator('input')).toBeChecked();
  });
});
