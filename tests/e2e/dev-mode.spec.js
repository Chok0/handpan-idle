// Mode dev (outillage d'équilibrage) : invisible pour un joueur, activable par `?dev`,
// exporte les données de la partie et applique des réglages au redémarrage.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dismissModals } from './helpers.js';

async function freshDevGame(page) {
  await page.goto('/?dev');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/?dev');
  await dismissModals(page);
  await page.waitForFunction(() => window.PanIdle?.devPanel);
}

test('sans ?dev, aucun panneau ni bouton DEV', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await dismissModals(page);
  await expect(page.locator('.dev-fab')).toHaveCount(0);
  expect(await page.evaluate(() => window.PanIdle.devPanel)).toBeUndefined();
});

test('le panneau enregistre la partie et l\'exporte en JSON', async ({ page }) => {
  await freshDevGame(page);
  for (let i = 0; i < 12; i++) await page.locator('.note-group').nth(i % 3).click({ force: true });

  await page.locator('.dev-fab').click();
  await expect(page.locator('#dev-panel')).toBeVisible();
  await expect(page.locator('.dev-stat').filter({ has: page.locator('dt', { hasText: /^Frappes$/ }) })).toContainText('12');

  await page.locator('[data-tab="rentabilite"]').click();
  await expect(page.locator('.dev-table')).toContainText('Apprenti');

  await page.locator('[data-tab="donnees"]').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-export="json"]').click(),
  ]);
  const data = JSON.parse(readFileSync(await download.path(), 'utf8'));
  expect(data.format).toBe('panidle-dev-export');
  expect(data.summary.clicks).toBe(12);
  expect(data.save.totalClicks).toBe(12);
  expect(data.run.snapshots.length).toBeGreaterThan(0);
});

test('« Appliquer et recommencer » archive la partie et relance avec les réglages', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await freshDevGame(page);
  for (let i = 0; i < 5; i++) await page.locator('.note-group').first().click({ force: true });

  await page.locator('.dev-fab').click();
  await page.locator('[data-tab="reglages"]').click();
  await page.locator('[data-family="employes"]').fill('0.5');
  await page.locator('[data-global="activeMult"]').fill('3');
  await Promise.all([page.waitForEvent('load'), page.locator('[data-apply-reset]').click()]);
  await dismissModals(page);
  await page.waitForFunction(() => window.PanIdle?.devPanel);

  const state = await page.evaluate(() => ({
    made: window.PanIdle.engine.state.totalHandpansMade,
    apprentiCost: window.PanIdle.purchasesEngine.employeeDirectCost(window.PanIdle.engine.state, 'apprenti'),
    history: JSON.parse(localStorage.getItem('panidle_dev_history')),
  }));
  expect(state.made).toBe(0); // nouvelle partie
  expect(state.apprentiCost).toBe(50); // 100 × 0.5
  expect(state.history).toHaveLength(1);
  expect(state.history[0].clicks).toBe(5);

  await page.locator('.note-group').first().click({ force: true });
  await expect.poll(() => page.evaluate(() => window.PanIdle.engine.state.totalHandpansMade)).toBe(3);
});
