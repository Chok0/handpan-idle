#!/usr/bin/env node
// Importe le handpan dessiné par l'artisan dans le jeu V2.
//
// Source : docs/assets-sources/pan/handpan-<finition>.svg (un fichier par finition, même
// géométrie) : la version « jeu » de l'artisan (pan_jeu.py : contour appuyé, traits épaissis
// pour ~320 px à l'écran, coque opaque). La version de référence est dans reference/. Le script :
//   1. lit la géométrie des notes dans le SVG (les clipPath c1…c10 : contour du champ et de la
//      fossette, avec leur rotation) et écrit src/data/v2/disposition-pan.js ;
//   2. glisse un support opaque sous la peinture, à la forme du pan (le pan reste opaque mais
//      flotte au-dessus du décor), et pré-rend chaque
//      finition en WebP transparent 920 px (ressources/v2/pan/handpan-<finition>.webp) :
//      les filtres de texture du SVG sont lourds, une image se dessine sans coût sur mobile.
//
// Après une retouche dans Inkscape : `npm run v2:pan`. Seule contrainte : garder les
// identifiants (note-1 … note-9, ding-0, clipPath c1 … c10 et surface, calque « fond »).
// L'ombre portée (ombre.svg, même dossier) est pré-rendue en ressources/v2/pan/ombre.webp.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCES = path.join(RACINE, 'docs/assets-sources/pan');
const SORTIE_IMAGES = path.join(RACINE, 'ressources/v2/pan');
const SORTIE_DONNEES = path.join(RACINE, 'src/data/v2/disposition-pan.js');
const TAILLE = 920; // 460 px affichés × écran haute densité

const r4 = (v) => Math.round(v * 10000) / 10000;

export function lireGeometrie(svg) {
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const L = Number(vb[1]);
  const H = Number(vb[2]);
  const surface = svg.match(/<clipPath id="surface"><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/);
  const coque = { x: r4(surface[1] / L), y: r4(surface[2] / H), rx: r4(surface[3] / L), ry: r4(surface[3] / H) };
  const champs = {};
  const re = /<clipPath id="c(\d+)"><path transform="rotate\(([-\d.]+) ([\d.]+) ([\d.]+)\)" d="M([\d.]+) ([\d.]+) a([\d.]+) ([\d.]+)[^M]*M([\d.]+) ([\d.]+) a([\d.]+) ([\d.]+)/g;
  for (const m of svg.matchAll(re)) {
    const [, n, rot, cx, cy, , , rx, ry, , , ix, iy] = m;
    const id = Number(n) === 10 ? 'ding' : `note-${n}`;
    champs[id] = {
      rot: Number(rot),
      ext: { x: r4(cx / L), y: r4(cy / H), rx: r4(rx / L), ry: r4(ry / H) },
      int: { x: r4(cx / L), y: r4(cy / H), rx: r4(ix / L), ry: r4(iy / H) },
    };
  }
  if (Object.keys(champs).length !== 10) throw new Error(`10 champs attendus, ${Object.keys(champs).length} trouvés`);
  return { coque, champs };
}

/**
 * Le style aquarelle de l'artisan pose des pigments translucides (≈ 80 % d'opacité) : seul,
 * le pan laisse voir le décor à travers. Dans Inkscape, on le voit sur la page blanche. On
 * glisse donc sous la peinture un support opaque découpé à la forme du pan (coque + jupe) :
 * opaque dedans, transparent autour, le pan flotte au-dessus du décor sans changer de teinte.
 *   - le pan « jeu » de l'artisan pose lui-même un disque opaque de la couleur de la tôle
 *     (`<circle id="fond-opaque">`) → rien à ajouter ;
 *   - calque « fond » vide (version 4) → un disque blanc, comme la page d'Inkscape ;
 *   - calque « fond » peint (papier, version 3) → ce papier, découpé à la même forme.
 * `marge` : de la coque (clipPath « surface ») au bord extérieur de la jupe peinte.
 */
export function supportSousLaCoque(svg, marge = 17.7) {
  if (svg.includes('id="fond-opaque"')) return svg;
  const s = svg.match(/<clipPath id="surface"><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/);
  const [cx, cy, r] = [s[1], s[2], Number(s[3]) + marge];
  const disque = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>`;
  return svg.replace(/<g id="fond"([^>]*)>/,
    `<defs><clipPath id="fond-coque"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs><g id="fond"$1 clip-path="url(#fond-coque)">${disque}`);
}

function ecrireDonnees({ coque, champs }, finitions) {
  const lignes = Object.entries(champs).map(([id, c]) => `  '${id}': ${JSON.stringify(c)},`);
  writeFileSync(SORTIE_DONNEES, `// FICHIER GÉNÉRÉ par \`npm run v2:pan\` depuis docs/assets-sources/pan/ — ne pas éditer.
// Géométrie du handpan dessiné par l'artisan, normalisée sur le carré de l'image (0 → 1).
//   ext = contour du champ de note (zone de frappe) · int = la fossette · rot = rotation (°)
// La numérotation musicale (quel champ est la note 1, 2…) est dans numerotation-pan.js.
export const COQUE = ${JSON.stringify(coque)};

export const CHAMPS = {
${lignes.join('\n')}
};

export const FINITIONS = ${JSON.stringify(finitions)};

export function imageFinition(id) {
  return \`ressources/v2/pan/handpan-\${id}.webp\`;
}
`);
}

async function rasteriser(page, svg) {
  const b64 = Buffer.from(supportSousLaCoque(svg)).toString('base64');
  return page.evaluate(async ({ b64, taille }) => {
    const img = new Image();
    img.src = `data:image/svg+xml;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = taille;
    c.height = taille;
    c.getContext('2d').drawImage(img, 0, 0, taille, taille);
    return c.toDataURL('image/webp', 0.8).split(',')[1];
  }, { b64, taille: TAILLE });
}

async function principal() {
  const fichiers = readdirSync(SOURCES).filter((f) => /^handpan-[\w-]+\.svg$/.test(f)).sort();
  if (!fichiers.length) throw new Error(`Aucun handpan-*.svg dans ${SOURCES}`);
  const finitions = fichiers.map((f) => f.replace(/^handpan-|\.svg$/g, ''));
  const svgs = fichiers.map((f) => readFileSync(path.join(SOURCES, f), 'utf8'));
  const geo = lireGeometrie(svgs[0]);
  svgs.slice(1).forEach((s, i) => {
    if (JSON.stringify(lireGeometrie(s)) !== JSON.stringify(geo)) console.warn(`⚠ ${fichiers[i + 1]} n'a pas la même géométrie que ${fichiers[0]} : celle du premier fait foi.`);
  });
  ecrireDonnees(geo, finitions);

  const { chromium } = await import('@playwright/test'); // chargé ici : les tests importent ce module sans navigateur
  const bac = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(existsSync(bac) ? { executablePath: bac } : {});
  const page = await browser.newPage();
  await page.setContent('<body></body>');
  mkdirSync(SORTIE_IMAGES, { recursive: true });
  for (let i = 0; i < svgs.length; i++) {
    const sortie = path.join(SORTIE_IMAGES, `handpan-${finitions[i]}.webp`);
    writeFileSync(sortie, Buffer.from(await rasteriser(page, svgs[i]), 'base64'));
    console.log(`✓ ${path.relative(RACINE, sortie)}`);
  }
  // L'ombre flottante (livrée à part pour être animée) : un flou gaussien, pré-rendu lui aussi.
  const ombre = path.join(SOURCES, 'ombre.svg');
  if (existsSync(ombre)) {
    const b64 = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.85).split(',')[1];
    }, `data:image/svg+xml;base64,${readFileSync(ombre).toString('base64')}`);
    writeFileSync(path.join(SORTIE_IMAGES, 'ombre.webp'), Buffer.from(b64, 'base64'));
    console.log('✓ ressources/v2/pan/ombre.webp');
  }
  await browser.close();
  console.log(`✓ ${path.relative(RACINE, SORTIE_DONNEES)} (${finitions.join(', ')})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
