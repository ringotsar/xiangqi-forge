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

test('places examples beside their rules and shows the previous comparisons', async ({ page }) => {
  await page.goto(charterUrl, { waitUntil: 'domcontentloaded' });

  await expect(page.locator('#reference .example')).toHaveCount(11);
  const order = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('#reference h3[id], #reference .example')].map(
      (element) => element.id,
    );
    return ['actions', 'champs', 'etats', 'fenetres'].every(
      (id) =>
        ids.indexOf('62-composants-pour-un-nouvel-ecran-choix-valides') < ids.indexOf(id) &&
        ids.indexOf(id) < ids.indexOf('63-iconographie-existant-et-choix-valides'),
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
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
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
  });
});
