#!/usr/bin/env node
// Importe les éléments d'interface dessinés par l'artisan dans le jeu V2.
//
// Sources : docs/assets-sources/interface/ (noms de fichiers de l'artisan, gardés tels quels
// pour qu'une nouvelle version se dépose par-dessus l'ancienne) :
//   bandeau_<metal>.svg      la plaque-enseigne du compteur, 1000 × 230, une par métal
//   pancoin_logo_icone.svg   la pièce Pancoin à trait épais, pour les petites tailles
//   pancoin_logo.svg         la pièce Pancoin à trait fin, pour les grandes tailles
//   pancoin_symbole.svg      le symbole monétaire ₱, une seule couleur (currentColor)
//
// Sorties : ressources/v2/interface/
//   bandeau-<metal>-{gauche,centre,droite}.webp   la plaque transparente, taille native,
//                            coupée en trois tranches (COUPES) : les ailes gardent leurs
//                            proportions, le centre s'étire sous le nombre (css/v2/jeu.css)
//   pancoin.webp             pièce du compteur (icône, 128 px)
//   pancoin-logo.webp        grande pièce des modales (logo, 256 px)
//   pancoin-symbole.svg      le symbole nettoyé (sans métadonnées), servi en masque CSS
//   favicon.png, apple-touch-icon.png   icônes d'onglet et d'écran d'accueil
//
// Après une retouche dans Inkscape : `npm run v2:interface`.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const SOURCES = path.join(RACINE, 'docs/assets-sources/interface');
export const SORTIE = path.join(RACINE, 'ressources/v2/interface');

/** Abscisses (unités du SVG, 1000 de large) où le bandeau est coupé : de 300 à 700, la plaque
 *  est droite et peut s'étirer en largeur sans déformer le dessin. css/v2/jeu.css en dépend. */
export const COUPES = [300, 700];
export const TRANCHES = ['gauche', 'centre', 'droite'];

/** Pièces : source → [sortie, côté en px, format]. */
export const PIECES = [
  ['pancoin_logo_icone.svg', 'pancoin.webp', 128],
  ['pancoin_logo.svg', 'pancoin-logo.webp', 256],
  ['pancoin_logo_icone.svg', 'favicon.png', 64],
];
const FOND_ICONE = '#1c1712'; // --fond du jeu : l'écran d'accueil iOS n'accepte pas la transparence

/** Retire le manifeste C2PA et son espace de noms : le symbole est servi tel quel au navigateur. */
export function nettoyerSvg(svg) {
  return svg
    .replace(/<metadata>[\s\S]*?<\/metadata>/g, '')
    .replace(/\s+xmlns:c2pa="[^"]*"/g, '')
    .trim() + '\n';
}

/** Les métaux de bandeau livrés : bandeau_nitrure.svg → 'nitrure'. */
export function metauxBandeau(fichiers) {
  return fichiers.map((f) => f.match(/^bandeau_([a-z]+)\.svg$/)?.[1]).filter(Boolean).sort();
}

const versDataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** Rend un SVG à une largeur donnée ; `fond` + `marge` pour une icône posée sur un carré plein. */
async function rendre(page, svg, { largeur, type = 'image/webp', qualite = 0.9, fond = null, marge = 0 }) {
  const b64 = await page.evaluate(async ({ src, largeur, type, qualite, fond, marge }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const L = largeur;
    const H = Math.round((img.naturalHeight / img.naturalWidth) * L);
    const c = document.createElement('canvas');
    c.width = L;
    c.height = H;
    const x = c.getContext('2d');
    if (fond) { x.fillStyle = fond; x.fillRect(0, 0, L, H); }
    const m = Math.round(L * marge);
    x.drawImage(img, m, m, L - 2 * m, H - 2 * m);
    return c.toDataURL(type, qualite).split(',')[1];
  }, { src: versDataUrl(svg), largeur, type, qualite, fond, marge });
  return Buffer.from(b64, 'base64');
}

/** Rend le bandeau à sa taille native et le coupe en tranches aux abscisses `coupes`. */
async function rendreTranches(page, svg, coupes) {
  const b64 = await page.evaluate(async ({ src, coupes }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const [L, H] = [img.naturalWidth, img.naturalHeight];
    const c = document.createElement('canvas');
    c.width = L;
    c.height = H;
    c.getContext('2d').drawImage(img, 0, 0, L, H);
    const bornes = [0, ...coupes, L];
    return bornes.slice(0, -1).map((x0, i) => {
      const t = document.createElement('canvas');
      t.width = bornes[i + 1] - x0;
      t.height = H;
      t.getContext('2d').drawImage(c, -x0, 0);
      return t.toDataURL('image/webp', 0.9).split(',')[1];
    });
  }, { src: versDataUrl(svg), coupes });
  return b64.map((b) => Buffer.from(b, 'base64'));
}

async function principal() {
  const fichiers = readdirSync(SOURCES);
  mkdirSync(SORTIE, { recursive: true });
  const { chromium } = await import('@playwright/test'); // chargé ici : les tests importent ce module sans navigateur
  const bac = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(existsSync(bac) ? { executablePath: bac } : {});
  const page = await browser.newPage();
  await page.setContent('<body></body>');
  const lire = (f) => readFileSync(path.join(SOURCES, f), 'utf8');
  const ecrire = (f, donnees) => {
    writeFileSync(path.join(SORTIE, f), donnees);
    console.log(`✓ ressources/v2/interface/${f} (${Math.round(donnees.length / 1024)} Ko)`);
  };

  for (const metal of metauxBandeau(fichiers)) {
    const tranches = await rendreTranches(page, lire(`bandeau_${metal}.svg`), COUPES);
    tranches.forEach((t, i) => ecrire(`bandeau-${metal}-${TRANCHES[i]}.webp`, t));
  }
  for (const [source, sortie, cote] of PIECES) {
    const type = sortie.endsWith('.png') ? 'image/png' : 'image/webp';
    ecrire(sortie, await rendre(page, lire(source), { largeur: cote, type }));
  }
  ecrire('apple-touch-icon.png', await rendre(page, lire('pancoin_logo_icone.svg'), { largeur: 180, type: 'image/png', fond: FOND_ICONE, marge: 0.08 }));
  ecrire('pancoin-symbole.svg', Buffer.from(nettoyerSvg(lire('pancoin_symbole.svg'))));
  await browser.close();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
