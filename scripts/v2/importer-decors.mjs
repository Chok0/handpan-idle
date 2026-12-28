#!/usr/bin/env node
// Importe les décors dessinés par l'artisan dans le jeu V2.
//
// Source : docs/assets-sources/decors/<lieu>.svg (un fichier par lieu de jeu, nommé par son
// identifiant : rue_miteuse, metro, plage…). Pour chaque décor, le script :
//   1. pré-rend le décor en WebP opaque (ressources/v2/decors/<lieu>/decor.webp), posé sur
//      blanc comme sur la page d'Inkscape (la peinture aquarelle laisse passer un peu de fond) ;
//   2. découpe à part chaque calque ANIMÉ (voir CALQUES_ANIMES) dans sa propre petite image
//      transparente, rognée au dessin (ressources/v2/decors/<lieu>/<calque>.webp) : le jeu
//      l'anime en CSS par-dessus le décor ;
//   3. écrit src/data/v2/decors-dessines.js (taille du dessin, images, position des calques
//      animés), lu par src/v2/ui/decors.js : un lieu présent ici remplace son placeholder.
//
// Après une retouche dans Inkscape : `npm run v2:decors`. Contraintes : un calque animé est un
// calque de premier niveau, identifié par son id (ex. <g id="herbe" inkscape:groupmode="layer">).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCES = path.join(RACINE, 'docs/assets-sources/decors');
const SORTIE_IMAGES = path.join(RACINE, 'ressources/v2/decors');
const SORTIE_DONNEES = path.join(RACINE, 'src/data/v2/decors-dessines.js');
const HAUTEUR = 2340; // px : le format de l'artisan, un téléphone 1080 × 2340 (390 pt × 3) + débord
const MARGE = 6; // px du dessin autour d'un calque animé (le vent le fait déborder un peu)

/** Calques que le jeu sait animer : id du calque Inkscape → effet CSS (css/v2/jeu.css). */
export const CALQUES_ANIMES = {
  herbe: 'vent', // l'herbe ondule depuis sa base
};

/** Calques de repère des gabarits (docs/assets-sources/a-dessiner/) : jamais rendus. */
export const PREFIXE_GABARIT = 'gabarit-';

const attribut = (balise, nom) => balise.match(new RegExp(`\\s${nom}\\s*=\\s*"([^"]*)"`))?.[1];

/** Ids des calques de premier niveau (ceux qui ne sont pas dans un autre calque). Inkscape
 *  réécrit les balises à l'enregistrement (retours à la ligne, ordre des attributs) : on lit
 *  les attributs où qu'ils soient. */
function calquesPremierNiveau(svg) {
  const ids = [];
  const pile = []; // un booléen par <g> ouvert : est-ce un calque ?
  for (const [balise] of svg.matchAll(/<!--[\s\S]*?-->|<g(?=[\s>/])[^>]*>|<\/g\s*>/g)) {
    if (balise.startsWith('<!--')) continue;
    if (balise.startsWith('</')) { pile.pop(); continue; }
    const calque = attribut(balise, 'inkscape:groupmode') === 'layer';
    if (calque && !pile.includes(true)) ids.push(attribut(balise, 'id'));
    if (!balise.endsWith('/>')) pile.push(calque);
  }
  return ids.filter(Boolean);
}

export function lireDecor(svg) {
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  if (!vb) throw new Error('viewBox absent');
  const calques = calquesPremierNiveau(svg);
  return {
    largeur: Number(vb[1]),
    hauteur: Number(vb[2]),
    calques,
    animes: calques.filter((c) => CALQUES_ANIMES[c]),
    gabarits: calques.filter((c) => c.startsWith(PREFIXE_GABARIT)),
  };
}

/** Le même SVG avec certains calques masqués. */
export function masquerCalques(svg, ids) {
  return svg.replace(/<g(?=[\s>/])[^>]*>/g, (balise) => {
    const id = attribut(balise, 'id');
    if (!ids.includes(id)) return balise;
    return balise
      .replace(/\sdisplay\s*=\s*"[^"]*"/, '')
      .replace(/display\s*:\s*[\w-]+\s*;?/g, '') // dans style="…", Inkscape y met « display:inline »
      .replace(/(\sid\s*=\s*"[^"]*")/, '$1 display="none"');
  });
}

/** Le SVG réduit à un seul calque (les autres masqués). */
export function seulementCalque(svg, id) {
  return masquerCalques(svg, lireDecor(svg).calques.filter((c) => c !== id));
}

const versDataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** Rend un SVG dans le navigateur ; `fond` = couleur opaque dessous, `rogner` = au dessin. */
async function rendre(page, svg, { echelle, fond = null, rogner = false }) {
  return page.evaluate(async ({ src, echelle, fond, rogner, marge }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const L = Math.round(img.naturalWidth * echelle);
    const H = Math.round(img.naturalHeight * echelle);
    const c = document.createElement('canvas');
    c.width = L;
    c.height = H;
    const x = c.getContext('2d');
    if (fond) { x.fillStyle = fond; x.fillRect(0, 0, L, H); }
    x.drawImage(img, 0, 0, L, H);
    if (!rogner) return { b64: c.toDataURL('image/webp', 0.82).split(',')[1] };
    const d = x.getImageData(0, 0, L, H).data;
    let [x0, y0, x1, y1] = [L, H, -1, -1];
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < L; i++) {
        if (d[(j * L + i) * 4 + 3] > 8) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
      }
    }
    if (x1 < 0) return null; // calque vide
    const m = Math.round(marge * echelle);
    [x0, y0, x1, y1] = [Math.max(0, x0 - m), Math.max(0, y0 - m), Math.min(L - 1, x1 + m), Math.min(H - 1, y1 + m)];
    const r = document.createElement('canvas');
    r.width = x1 - x0 + 1;
    r.height = y1 - y0 + 1;
    r.getContext('2d').drawImage(c, -x0, -y0);
    return {
      b64: r.toDataURL('image/webp', 0.85).split(',')[1],
      boite: { x: x0 / echelle, y: y0 / echelle, l: r.width / echelle, h: r.height / echelle },
    };
  }, { src: versDataUrl(svg), echelle, fond, rogner, marge: MARGE });
}

const r1 = (v) => Math.round(v * 10) / 10;

function ecrireDonnees(decors) {
  const lignes = Object.entries(decors).map(([lieu, d]) => `  ${lieu}: ${JSON.stringify(d)},`);
  writeFileSync(SORTIE_DONNEES, `// FICHIER GÉNÉRÉ par \`npm run v2:decors\` depuis docs/assets-sources/decors/ — ne pas éditer.
// Décors dessinés par l'artisan : taille du dessin (unités du SVG), image du décor, et calques
// animés (image rognée + position dans le dessin + effet CSS). Un lieu absent d'ici garde son
// placeholder procédural (src/v2/ui/decors.js).
export const DECORS_DESSINES = {
${lignes.join('\n')}
};
`);
}

async function principal() {
  const fichiers = existsSync(SOURCES) ? readdirSync(SOURCES).filter((f) => /^[a-z_]+\.svg$/.test(f)).sort() : [];
  const { chromium } = await import('@playwright/test'); // chargé ici : les tests importent ce module sans navigateur
  const bac = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(existsSync(bac) ? { executablePath: bac } : {});
  const page = await browser.newPage();
  await page.setContent('<body></body>');
  const decors = {};
  for (const f of fichiers) {
    const lieu = f.replace(/\.svg$/, '');
    const svg = readFileSync(path.join(SOURCES, f), 'utf8');
    const info = lireDecor(svg);
    const echelle = HAUTEUR / info.hauteur;
    const dossier = path.join(SORTIE_IMAGES, lieu);
    mkdirSync(dossier, { recursive: true });

    const base = await rendre(page, masquerCalques(svg, [...info.animes, ...info.gabarits]), { echelle, fond: '#fff' });
    writeFileSync(path.join(dossier, 'decor.webp'), Buffer.from(base.b64, 'base64'));
    const animes = [];
    for (const calque of info.animes) {
      const r = await rendre(page, seulementCalque(svg, calque), { echelle, rogner: true });
      if (!r) {
        console.warn(`⚠ ${lieu} : calque animé « ${calque} » vide ou masqué, ignoré`);
        continue;
      }
      writeFileSync(path.join(dossier, `${calque}.webp`), Buffer.from(r.b64, 'base64'));
      animes.push({
        calque,
        effet: CALQUES_ANIMES[calque],
        image: `ressources/v2/decors/${lieu}/${calque}.webp`,
        x: r1(r.boite.x), y: r1(r.boite.y), l: r1(r.boite.l), h: r1(r.boite.h),
      });
    }
    decors[lieu] = { l: info.largeur, h: info.hauteur, image: `ressources/v2/decors/${lieu}/decor.webp`, animes };
    console.log(`✓ ${lieu} : décor${animes.map((a) => ` + ${a.calque} (${a.effet})`).join('')}`);
  }
  await browser.close();
  ecrireDonnees(decors);
  console.log(`✓ ${path.relative(RACINE, SORTIE_DONNEES)} (${Object.keys(decors).join(', ') || 'aucun décor'})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  principal().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
