// V2 — critères « Done si » vérifiés dans un vrai navigateur (SPEC_V2 §14).
import { test, expect } from '@playwright/test';

async function demarrerV2(page) {
  await page.goto('/v2/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/v2/');
  await page.waitForFunction(() => window.PanIdleV2?.moteur);
  if (await page.locator('#modale').isVisible()) await page.locator('#modale-ok').click();
}

const pans = (page) => page.evaluate(() => window.PanIdleV2.moteur.etat.pans);
const donner = (page, n) => page.evaluate((n) => { window.PanIdleV2.moteur.etat.pans += n; }, n);

test.describe('V2-0 / V2-1 — Socle et instrument', () => {
  test('le handpan a 10 notes, une frappe rapporte, la partie survit au rechargement', async ({ page }) => {
    await demarrerV2(page);
    await expect(page.locator('.v2-note')).toHaveCount(10);
    // Le handpan illustré par l'artisan : image de la finition + 10 zones calées sur ses champs.
    await expect(page.locator('.v2-note[data-champ]')).toHaveCount(10);
    await expect(page.locator('.v2-pan__image')).toHaveAttribute('href', /handpan-nitrure\.webp$/);
    // Le décor de la rue est le dessin de l'artisan, avec son herbe animée par-dessus.
    await expect(page.locator('.decor__dessin > image').first()).toHaveAttribute('href', /rue_miteuse\/decor\.webp$/);
    await expect(page.locator('.decor__anime--vent')).toHaveCount(1);
    // Le pan flotte devant le pied du mur, son ombre (dessin de l'artisan) posée au sol dessous.
    const [pan, ombre] = await Promise.all(['.pan-lev', '.pan-ombre'].map((s) => page.locator(s).boundingBox()));
    expect(ombre.y + ombre.height / 2).toBeGreaterThan(pan.y + pan.height * 0.95);
    expect(await page.locator('.pan-ombre').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('ombre.webp');
    expect(await page.evaluate(async () => {
      const img = document.querySelector('.decor__dessin > image');
      const r = await fetch(img.href.baseVal);
      return r.ok;
    })).toBe(true);
    await page.locator('.v2-note--ding').click({ force: true });
    await expect.poll(() => pans(page)).toBeGreaterThan(0);
    // La plaque du compteur : le bandeau dessiné, dans le métal du pan, et la pièce Pancoin.
    await expect(page.locator('.plaque')).toHaveAttribute('data-metal', 'nitrure');
    expect(await page.locator('.plaque__enseigne').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('bandeau-nitrure-centre.webp');
    expect(await page.locator('.plaque__piece').evaluate((img) => img.complete && img.naturalWidth)).toBe(128);
    await expect(page.locator('#compteur')).not.toHaveText('0');
    const avant = await pans(page);
    await page.evaluate(() => window.PanIdleV2.moteur.sauvegarder());
    await page.reload();
    await page.waitForFunction(() => window.PanIdleV2?.moteur);
    expect(await pans(page)).toBeGreaterThanOrEqual(avant);
  });

  test('la finition Ember forge la plaque en bronze ; les prix portent le symbole Pancoin', async ({ page }) => {
    await demarrerV2(page); // grand écran : Sac, Jeu et Boutique côte à côte
    await page.locator('[data-reglage="stylePan"]').selectOption('ember');
    await expect(page.locator('.v2-pan__image')).toHaveAttribute('href', /handpan-ember\.webp$/);
    await expect(page.locator('.plaque')).toHaveAttribute('data-metal', 'bronze');
    expect(await page.locator('.plaque__enseigne').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('bandeau-bronze-gauche.webp');
    const symbole = page.locator('#rayon .offre__prix .pancoin').first();
    await expect(symbole).toBeVisible();
    expect(await symbole.evaluate((e) => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage)).toContain('pancoin-symbole.svg');
    await expect(page.locator('#rayon')).not.toContainText('♫');
  });

  test('une partie V1 existante donne le badge Pionnier sans être effacée', async ({ page }) => {
    // Stockage préparé AVANT les scripts de la page : sinon sa sauvegarde de fermeture
    // (beforeunload) réécrit une partie V2 entre le nettoyage et le rechargement.
    await page.addInitScript(() => {
      if (sessionStorage.getItem('prepare')) return;
      sessionStorage.setItem('prepare', '1');
      localStorage.clear();
      localStorage.setItem('panidle_save_v1', '{"version":1,"handpans":99}');
    });
    await page.goto('/v2/');
    await expect(page.locator('#modale-titre')).toContainText('pionnier');
    expect(await page.evaluate(() => localStorage.getItem('panidle_save_v1_archive'))).toContain('99');
  });
});

test.describe('V2-2 — Navigation par panneaux (mobile)', () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });

  test('les onglets changent de panneau ; taper une note ne fait pas glisser', async ({ page }) => {
    await demarrerV2(page);
    const gauche = () => page.evaluate(() => document.getElementById('panneaux').scrollLeft);
    const depart = await gauche();
    await page.locator('.v2-note').nth(3).tap({ force: true });
    await page.waitForTimeout(300);
    expect(await gauche()).toBe(depart);
    await page.locator('[data-panneau="boutique"]').click();
    await expect.poll(gauche).toBeGreaterThan(depart);
    await expect(page.locator('[data-panneau="boutique"]')).toHaveAttribute('aria-selected', 'true');
    await page.locator('[data-panneau="sac"]').click();
    await expect.poll(gauche).toBeLessThan(depart);
  });
});

test.describe('V2-3 / V2-4 / V2-5 — Boutique, Sac, patterns', () => {
  test('acheter un pattern au Studio le met dans le Sac et en macro ; le jouer paie le bonus', async ({ page }) => {
    await demarrerV2(page);
    await donner(page, 1000);
    await page.locator('[data-rayon="studio"]').click();
    await page.locator('[data-acheter="pat:devotion"]').click();
    await expect(page.locator('.case--pleine')).toContainText('Dévotion');
    await expect(page.locator('.macro')).toContainText('Dévotion');

    // La macro illumine les notes sans les jouer.
    const avant = await pans(page);
    await page.locator('.macro').click();
    await expect(page.locator('.v2-note.is-guide')).toHaveCount(1);
    expect(await pans(page)).toBe(avant);

    // Jouer D-D-D-D paie le bonus (nombre flottant de pattern).
    for (let i = 0; i < 4; i++) await page.locator('.v2-note--ding').click({ force: true });
    await expect(page.locator('.v2-flottant.is-pattern')).toHaveCount(1);
    expect(await page.evaluate(() => window.PanIdleV2.moteur.etat.patternsReussis)).toBe(1);
  });

  test('ranger un objet du Sac libère sa case ; un emplacement acheté peut rester vide', async ({ page }) => {
    await demarrerV2(page);
    await donner(page, 5000);
    await page.locator('[data-rayon="music"]').click();
    await page.locator('[data-acheter="acc:shaker"]').click();
    await expect(page.locator('.case--pleine')).toHaveCount(1);
    await page.locator('[data-retirer="0"]').click();
    await expect(page.locator('.case--pleine')).toHaveCount(0);
    await expect(page.locator('.objet', { hasText: 'Shaker' })).toBeVisible();
    await page.locator('[data-rayon="atelier"]').click();
    await page.locator('[data-acheter="slot:3"]').click();
    await expect(page.locator('.case--libre')).toHaveCount(3);
  });

  test('changer de lieu de jeu change le décor et annonce le lieu', async ({ page }) => {
    await demarrerV2(page);
    await donner(page, 10_000);
    // L'écran de jeu ne porte plus d'affiche ; le prochain spot est en tête de la Boutique,
    // et l'onglet Boutique porte une pastille dès qu'il est payable.
    await expect(page.locator('.panneau--jeu .affiche')).toHaveCount(0);
    await expect(page.locator('.onglets [data-panneau="boutique"]')).toHaveClass(/a-signal/);
    await page.locator('#spot [data-acheter^="jeu:"]').click();
    await expect(page.locator('#decor')).toHaveAttribute('data-lieu', 'metro');
    await expect(page.locator('.toast--lieu')).toContainText('Station de métro');
  });
});

test.describe('V2-7 / V2-8 — Atelier et double histoire', () => {
  test('la dark factory demande confirmation, renvoie les employés et change l\'ambiance', async ({ page }) => {
    await demarrerV2(page);
    await page.evaluate(() => {
      const m = window.PanIdleV2.moteur;
      m.etat.pans = 1e12;
      ['prod:atelier', 'prod:hangar', 'prod:usine'].forEach((c) => m.acheter(c));
      m.acheter('emp:apprenti');
      m.acheter('emp:apprenti');
    });
    await page.locator('[data-rayon="atelier"]').click();
    await page.locator('[data-acheter="prod:dark_factory"]').click();
    await expect(page.locator('#modale-titre')).toContainText('dark factory');
    await page.locator('#modale-ok').click();
    await expect(page.locator('#panneau-boutique')).toHaveClass(/theme-dark_factory/);
    const etat = await page.evaluate(() => window.PanIdleV2.moteur.etat);
    expect(etat.autoclickers.cnc).toBe(2);
    expect(Object.values(etat.employes).reduce((a, b) => a + b, 0)).toBe(0);
  });
});

test.describe('Mode dev V2', () => {
  test('?dev affiche le panneau, enregistre la partie et l\'exporte', async ({ page }) => {
    await page.goto('/v2/?dev');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/v2/?dev');
    await page.waitForFunction(() => window.PanIdleV2?.devPanel);
    if (await page.locator('#modale').isVisible()) await page.locator('#modale-ok').click();
    for (let i = 0; i < 6; i++) await page.locator('.v2-note--ding').click({ force: true });
    await page.locator('.dev-fab').click();
    await expect(page.locator('.dev-stat').filter({ has: page.locator('dt', { hasText: /^Frappes$/ }) })).toContainText('6');
    await page.locator('[data-tab="rentabilite"]').click();
    await expect(page.locator('.dev-table')).toContainText('Marteau');
    await page.locator('[data-tab="donnees"]').click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export="json"]').click()]);
    const { readFileSync } = await import('node:fs');
    const data = JSON.parse(readFileSync(await dl.path(), 'utf8'));
    expect(data.summary.clicks).toBe(6);
    expect(data.save.version).toBe(2);
  });
});
