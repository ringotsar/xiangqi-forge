/**
 * Exercises time-control setup and confirms that a player can lose on time.
 *
 * @packageDocumentation
 */

import { type Page } from '@playwright/test';
import { test, expect } from './support/fixtures';
import { XiangqiPage } from './pages/XiangqiPage';

/**
 * Enters the local match setup and only then freezes the fake clock.
 *
 * The screens are fetched on demand, and React resolves a `lazy()` chunk through the
 * scheduler: with the clock paused before the navigation, that retry never runs and the app
 * stays on the loading stand-in (measured: no `data-screen` after five seconds, against a
 * setup screen up in 1.5 s with a running clock). Freezing here keeps the clock exact for
 * the match — the only thing these tests measure — and nothing later needs a new chunk: the
 * board and the shared windows are already resolved by then.
 *
 * The clock is running while the screens mount, so the freeze happens one second after
 * whatever the page's own clock reads: a fixed instant would already be in the past by the
 * time the setup screen is up, and `pauseAt` refuses to go backwards.
 *
 * @param page The page under test.
 * @param xiangqi The page object driving it.
 */
async function openLocalSetupWithFrozenClock(page: Page, xiangqi: XiangqiPage): Promise<void> {
  await xiangqi.selectGameMode('humanVsHumanLocal');
  await expect(page.getByTestId('setup-screen')).toBeVisible();
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1_000);
}

test.describe('Cadences et défaite au temps', () => {
  test.beforeEach(async ({ page }) => {
    // Installed, not paused: a frozen clock stops the lazily loaded screens from mounting.
    await page.clock.install({ time: new Date('2026-11-09T12:00:00Z') });
    await page.goto('/');
    await page.getByTestId('home-action-analysis').click();
    await expect(page.getByTestId('xiangqi-board-svg')).toBeVisible();
  });

  test('le mode analyse ne contient aucune gestion de cadence', async ({ page }) => {
    // En mode analyse (chess.com style: pas de pendule en analyse)
    await expect(page.getByRole('combobox', { name: 'Cadence de jeu' })).toHaveCount(0);
    await expect(page.getByTestId('human-vs-human-local-panel')).toHaveCount(0);
  });

  test('propose les cadences (dont Temps illimité par défaut) et crédite l’incrément après un coup', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await openLocalSetupWithFrozenClock(page, xiangqi);
    const cadence = page.getByRole('combobox', { name: 'Cadence de jeu' });
    await cadence.click();
    const options = page.locator('li[role="option"]');
    await expect(options).toHaveCount(7);
    await expect(options).toHaveText([
      'Temps illimité',
      'Bullet · 1 min + 1 s',
      'Blitz · 3 min + 2 s',
      'Rapide · 10 min + 5 s',
      'Classique · 20 min + 10 s',
      'Tournoi · 45 min + 15 s',
      'Personnalisé',
    ]);
    await page.locator('li[role="option"][data-value="bullet"]').click();
    await page.getByTestId('human-vs-human-local-start-btn').click();
    await expect(page.getByTestId('clock-red')).toHaveAttribute('data-active', 'true');
    await page.clock.runFor(2000);
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('clock-red').getByRole('timer')).toHaveText('00:59');
    await expect(page.getByTestId('clock-black').getByRole('timer')).toHaveText('01:00');
    await expect(page.getByTestId('clock-black')).toHaveAttribute('data-active', 'true');
    // An illegal destination must not change clocks or grant another increment.
    await xiangqi.playMove(1, 7, 2, 6);
    await expect(page.getByTestId('clock-black')).toHaveAttribute('data-active', 'true');
    await expect(page.getByTestId('clock-red').getByRole('timer')).toHaveText('00:59');
  });

  test('la cadence choisie en configuration d’avant-partie s’applique au démarrage et est masquée pendant la partie', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await openLocalSetupWithFrozenClock(page, xiangqi);
    await xiangqi.selectTimeControl('blitz');
    await expect(page.getByTestId('active-time-control')).toContainText('Blitz');
    await xiangqi.selectTimeControl('tournament');
    await expect(page.getByTestId('active-time-control')).toContainText('Tournoi');
    await page.getByTestId('human-vs-human-local-start-btn').click();
    await expect(page.getByTestId('clock-red').getByRole('timer')).toHaveText('45:00');
    // Pendant la partie, le formulaire de sélection de cadence est masqué
    await expect(page.getByRole('combobox', { name: 'Cadence de jeu' })).toHaveCount(0);
  });

  test('valide le personnalisé et déclare la victoire adverse à zéro', async ({ page }) => {
    const xiangqi = new XiangqiPage(page);
    await openLocalSetupWithFrozenClock(page, xiangqi);
    await xiangqi.selectTimeControl('custom');
    await page.getByLabel('Minutes', { exact: true }).fill('0');
    await expect(page.getByLabel('Secondes', { exact: true })).toHaveCount(0);
    await page.getByLabel('Ajout / coup (s)', { exact: true }).fill('0');
    await page.getByRole('button', { name: 'Valider la cadence personnalisée' }).click();
    await expect(page.getByRole('alert')).toContainText('Durée');
    await page.getByLabel('Minutes', { exact: true }).fill('1');
    await page.getByRole('button', { name: 'Valider la cadence personnalisée' }).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await page.getByTestId('human-vs-human-local-start-btn').click();
    await page.clock.runFor(60000);
    await expect(page.getByTestId('game-over-modal')).toHaveAttribute('data-reason', 'timeout');
    await expect(page.getByTestId('game-over-title')).toHaveText('Victoire des Noirs !');
    await expect(page.getByTestId('clock-red').getByRole('timer')).toHaveText('00:00');
    await page.getByTestId('game-over-close-btn').click();
    await xiangqi.playMove(1, 2, 4, 2);
    await expect(page.getByTestId('move-red-1')).toHaveCount(0);
    // A finished match offers no undo at all: the panel proposes a replay instead.
    await expect(page.getByTestId('btn-undo-move')).toHaveCount(0);
    await page.clock.runFor(10000);
    await expect(page.getByTestId('clock-black').getByRole('timer')).toHaveText('01:00');
  });

  test('une reprise restaure la pendule et le trait sans cumuler les incréments', async ({
    page,
  }) => {
    const xiangqi = new XiangqiPage(page);
    await openLocalSetupWithFrozenClock(page, xiangqi);
    await xiangqi.selectTimeControl('bullet');
    await page.getByTestId('human-vs-human-local-start-btn').click();
    await page.clock.runFor(2000);
    await xiangqi.playMove(1, 2, 4, 2);
    await page.getByTestId('btn-undo-move').click();
    await expect(page.getByTestId('clock-red')).toHaveAttribute('data-active', 'true');
    await expect(page.getByTestId('clock-red').getByRole('timer')).toHaveText('01:00');
    await expect(page.getByTestId('clock-black').getByRole('timer')).toHaveText('01:00');
  });
});
