#!/usr/bin/env node
// Fabrique les gabarits des assets qui restent à dessiner : docs/assets-sources/a-dessiner/.
//
// Un SVG par asset, au bon format et au bon nom, avec un calque Inkscape vide par pièce
// détachée. Les calques « gabarit-… » sont des repères verrouillés (placeholder actuel du jeu,
// cadrage, zone du pan) : ils ne sont jamais rendus par l'import.
//
// `npm run v2:gabarits` n'écrit QUE les fichiers absents : un gabarit entamé n'est jamais
// écrasé, et un décor déjà livré (docs/assets-sources/decors/) n'est pas recréé.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../../src/data/v2/economie.js';
import { DECORS, FONDS, CARREAUX } from '../../src/v2/ui/decors.js';
import { P } from '../../src/v2/ui/vues.js';
import { CALQUES_ANIMES } from './importer-decors.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SORTIE = path.join(RACINE, 'docs/assets-sources/a-dessiner');
const DECORS_LIVRES = path.join(RACINE, 'docs/assets-sources/decors');

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const r1 = (v) => Math.round(v * 10) / 10;

// -- Les pièces détachées, de l'arrière vers l'avant : [id, libellé] ; ~ = à animer ----------
const PIECES_DECORS = {
  metro: [['mur', 'Mur carrelé'], ['affiches', 'Affiches et plan'], ['tunnel', 'Tunnel et voie'], ['~rame', 'Rame qui passe'], ['quai', 'Quai (sol)'], ['banc', 'Banc'], ['poubelle', 'Poubelle'], ['~neon', 'Néon qui grésille']],
  terrain_vague: [['ciel', 'Ciel'], ['immeubles', 'Immeubles au loin'], ['palissade', 'Palissade'], ['sol', 'Sol'], ['gravats', 'Gravats et pneus'], ['~sac', 'Sac plastique'], ['~herbe', 'Herbes au vent']],
  plage: [['ciel', 'Ciel'], ['~soleil', 'Soleil'], ['~nuages', 'Nuages'], ['mer', 'Mer'], ['~vagues', 'Vagues'], ['sable', 'Sable (sol)'], ['parasol', 'Parasol et serviette'], ['coquillages', 'Coquillages'], ['~mouettes', 'Mouettes']],
  rue_charmante: [['ciel', 'Ciel'], ['facades', 'Façades'], ['volets', 'Portes et volets'], ['paves', 'Pavés (sol)'], ['terrasse', 'Table et chaises'], ['~geraniums', 'Géraniums'], ['~guirlandes', 'Guirlandes']],
  parc_fleuri: [['ciel', 'Ciel'], ['~nuages', 'Nuages'], ['arbres_fond', 'Arbres au loin'], ['arbres', 'Arbres en fleurs'], ['pelouse', 'Pelouse et allée (sol)'], ['banc', 'Banc'], ['massifs', 'Massifs de fleurs'], ['~herbe', 'Herbe au vent']],
  monument: [['ciel', 'Ciel doré'], ['~nuages', 'Nuages'], ['toits', 'Toits de Paris'], ['tour', 'Monument'], ['parvis', 'Parvis (sol)'], ['lampadaire', 'Lampadaire'], ['~pigeons', 'Pigeons']],
  foret: [['fond', 'Lointain brumeux'], ['arbres_fond', 'Arbres au loin'], ['~rayons', 'Rayons de lumière'], ['arbres', 'Grands troncs'], ['feuillage', 'Voûte de feuillage'], ['sol', 'Sol et mousse'], ['racines', 'Racines et champignons'], ['~fougeres', 'Fougères']],
  montagne: [['ciel', 'Ciel'], ['~nuages', 'Nuages'], ['sommets', 'Sommets enneigés'], ['cretes', 'Crêtes proches'], ['sol', 'Replat rocheux (sol)'], ['rochers', 'Rochers'], ['sapins', 'Sapins'], ['~fanions', 'Fanions au vent']],
  lac_aurore: [['ciel', 'Ciel étoilé'], ['~aurore', 'Aurore boréale'], ['montagnes', 'Montagnes'], ['foret', 'Lisière de forêt'], ['lac', 'Lac'], ['~reflets', 'Reflets'], ['berge', 'Berge (sol)'], ['ponton', 'Ponton et barque'], ['~roseaux', 'Roseaux']],
  paradis: [['ciel', 'Ciel'], ['~halo', 'Halo de lumière'], ['~nuages', 'Nuages lointains'], ['sommet', 'Sommet'], ['sol', 'Replat (sol)'], ['arche', 'Arche ou arbre d\'or'], ['~mer_nuages', 'Mer de nuages']],
};

// Couleurs : thèmes de la Boutique (css/v2/jeu.css, .theme-…).
const ATELIERS = {
  garage: { fond: '#5a4026', carte: '#3b2c1e', accent: '#e8a33d', pieces: [['mur', 'Mur de planches'], ['outils', 'Outils accrochés de travers'], ['etabli', 'Établi encombré'], ['pan', 'Pan en cours'], ['scotch', 'Bouts de scotch']] },
  atelier: { fond: '#6b4b2a', carte: '#46331f', accent: '#f2c46d', pieces: [['mur', 'Mur'], ['baie', 'Baie vitrée'], ['pans', 'Pans accrochés'], ['etabli', 'Établi'], ['lumiere', 'Lumière dorée']] },
  hangar: { fond: '#4a5359', carte: '#31383d', accent: '#f2c230', pieces: [['mur', 'Tôle ondulée'], ['charpente', 'Charpente'], ['postes', 'Postes alignés'], ['bandes', 'Bandes de sécurité']] },
  usine: { fond: '#3a3f44', carte: '#272b2f', accent: '#e2574c', pieces: [['mur', 'Étages'], ['passerelles', 'Passerelles'], ['machines', 'Chaînes'], ['tableaux', 'Tableaux de quotas'], ['contremaitres', 'Contremaîtres']] },
  dark_factory: { fond: '#141a20', carte: '#111418', accent: '#00e5ff', pieces: [['mur', 'Noir'], ['cnc', 'CNC'], ['ecrans', 'Écrans'], ['huile', 'Huile au sol'], ['lueurs', 'Lueurs néon']] },
};

const TECHNIQUE = [['couleur', 'Couleur'], ['feutre', 'Feutre'], ['trait', 'Trait'], ['rehauts', 'Rehauts']];

// -- Briques SVG -----------------------------------------------------------------------------
function piece([brut, nom]) {
  const id = brut.replace('~', '');
  const suffixe = brut.startsWith('~') ? (CALQUES_ANIMES[id] ? ' (animé)' : ' (à animer)') : '';
  return `<g id="${id}" inkscape:groupmode="layer" inkscape:label="${xml(nom + suffixe)}"></g>`;
}
const repere = (id, nom, contenu, opacite = 1) =>
  `<g id="gabarit-${id}" inkscape:groupmode="layer" inkscape:label="${xml(`Gabarit : ${nom}`)}" sodipodi:insensitive="true" opacity="${opacite}">${contenu}</g>`;

function document(l, h, titre, calques) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" viewBox="0 0 ${l} ${h}" width="${l}" height="${h}">
<title>${xml(titre)}</title>
${calques.join('\n')}
</svg>
`;
}

const texte = (x, y, t, taille = 26, ancre = 'start') =>
  `<text x="${r1(x)}" y="${r1(y)}" font-family="sans-serif" font-size="${taille}" text-anchor="${ancre}" fill="#ff3d9a">${xml(t)}</text>`;
const TRAIT = 'fill="none" stroke="#ff3d9a" stroke-width="4" stroke-dasharray="18 12"';

// -- Décors ----------------------------------------------------------------------------------
const L = 1440;
const H = 2340;

/** Le placeholder du jeu, cadré comme à l'écran (.decor__fond : 62 % de haut, à 30 % du bas). */
function placeholderDecor(d) {
  const e = Math.max(L / 400, (0.62 * H) / 230);
  const x = (L - 400 * e) / 2;
  const y = 0.7 * H - 230 * e;
  const degrade = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((k, i) => `<stop offset="${r1(i / (c.length - 1) * 100)}%" stop-color="${k}"/>`).join('')}</linearGradient>`;
  const fond = FONDS[d.fond]
    .replaceAll('var(--d-fond2)', d.couleurs[1]).replaceAll('var(--d-fond)', d.couleurs[0]).replace(/ class="[^"]*"/g, '');
  return `<defs>${degrade('g-ciel', d.ciel)}${degrade('g-sol', d.sol)}</defs>${CARREAUX}
<rect width="${L}" height="${H}" fill="url(#g-ciel)"/>
<svg width="${L}" height="${H}" viewBox="0 0 ${L} ${H}"><g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(e * 1e4) / 1e4})">${fond}</g></svg>
<rect y="${0.7 * H}" width="${L}" height="${r1(0.3 * H)}" fill="url(#g-sol)"/>`;
}

/** Cadrage sur un téléphone 1080 × 2340 : mêmes formules que « Jeu : scène » dans jeu.css. */
export function cadrage(ligneSol) {
  const sol = ligneSol * H;
  const bas = sol + 0.05 * H; // --y-pan
  const pan = Math.min(0.84 * 1080, (bas - 330) / 0.98, 1320);
  return { sol, pan, cx: L / 2, cy: bas + 0.02 * pan - pan / 2 };
}

function gabaritDecor(lieu) {
  const d = DECORS[lieu.id];
  const { sol, pan, cx, cy } = cadrage(d.ligneSol ?? 0.7);
  const ombre = cy + pan / 2 + 0.03 * H;
  return document(L, H, lieu.nom, [
    repere('placeholder', 'décor provisoire du jeu', placeholderDecor(d), 0.45),
    ...PIECES_DECORS[lieu.id].map(piece),
    repere('reperes', 'cadrage', `
<rect x="180" y="2" width="1080" height="${H - 4}" ${TRAIT}/>${texte(192, H - 24, 'cadre téléphone 1080 × 2340 (hors cadre : débord)')}
<path d="M0 ${r1(sol)}H${L}" ${TRAIT}/>${texte(192, sol - 14, `ligne de sol (${Math.round(sol / H * 100)} %)`)}
<circle cx="${cx}" cy="${r1(cy)}" r="${r1(pan / 2)}" ${TRAIT}/>${texte(cx, cy, 'zone du pan : rien d\'important derrière', 30, 'middle')}
<ellipse cx="${cx}" cy="${r1(ombre)}" rx="${r1(pan / 2)}" ry="${r1(pan / 10)}" ${TRAIT}/>${texte(cx, ombre + 10, 'ombre du pan', 26, 'middle')}
<path d="M180 330H1260" ${TRAIT}/>${texte(192, 316, 'au-dessus : compteur')}`),
  ]);
}

// -- Ateliers --------------------------------------------------------------------------------
const gabaritBandeau = (lieu, a) => document(1440, 480, `${lieu.nom} — bandeau`, [
  repere('fond', 'couleur du thème', `<rect width="1440" height="480" fill="${a.fond}"/><rect y="468" width="1440" height="12" fill="${a.accent}"/>`),
  ...a.pieces.map(piece),
  repere('reperes', 'cadrage', `<rect x="30" y="250" width="900" height="200" ${TRAIT}/>${texte(46, 286, 'texte du jeu par-dessus : rester calme ici')}`),
]);
const gabaritTexture = (lieu, a) => document(512, 512, `${lieu.nom} — texture`, [
  repere('fond', 'couleur du thème', `<rect width="512" height="512" fill="${a.carte}"/>`),
  ...TECHNIQUE.map(piece),
  repere('reperes', 'raccord', `<rect x="2" y="2" width="508" height="508" ${TRAIT}/>${texte(256, 262, 'se répète : bords raccord', 22, 'middle')}`),
]);

// -- Icônes ----------------------------------------------------------------------------------
const gabaritIcone = (nom, picto) => document(64, 64, nom, [
  repere('fond', 'fond de la case', '<rect width="64" height="64" rx="12" fill="#2b2117"/>'),
  repere('placeholder', 'picto provisoire du jeu', `<g transform="scale(${Math.round(64 / 24 * 1e4) / 1e4})" fill="none" stroke="#e8a33d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[picto]}</g>`, 0.45),
  ...TECHNIQUE.map(piece),
  repere('reperes', 'marge', '<rect x="4" y="4" width="56" height="56" fill="none" stroke="#ff3d9a" stroke-width=".5" stroke-dasharray="2 1.5"/>'),
]);

function icones() {
  const f = {};
  const ajouter = (dossier, liste, picto) => liste.forEach((o) => {
    f[`icones/${dossier}/${o.id}.svg`] = gabaritIcone(o.nom.replace(/\*$/, ''), typeof picto === 'function' ? picto(o) : picto);
  });
  ajouter('autoclickers', E.AUTOCLICKERS, 'marteau');
  ajouter('employes', E.EMPLOYES, 'personne');
  ajouter('equipements', E.EQUIPEMENTS, 'equipement');
  ajouter('orchestre', [E.METRONOME, ...E.ACCOMPAGNATEURS], (o) => (o.id === 'metronome' ? 'metronome' : 'onde'));
  ajouter('patterns', Object.keys(E.NIVEAUX_PATTERN).map((n) => ({ id: `niveau_${n}`, nom: `Patterns de niveau ${n}` })), 'pattern');
  ajouter('patterns/un-par-pattern', E.PATTERNS, 'pattern');
  ajouter('lieux', E.LIEUX_JEU, 'lieu');
  ajouter('lieux', E.LIEUX_PROD, 'usine');
  ajouter('divers', [{ id: 'gamme', nom: 'Gamme' }], 'pan');
  ajouter('divers', [{ id: 'tonalite', nom: 'Tonalité' }], 'tonalite');
  ajouter('divers', [{ id: 'emplacement', nom: 'Emplacement du Sac' }], 'case');
  ajouter('divers', [{ id: 'morceau', nom: 'Morceau' }], 'morceau');
  return f;
}

/** Tous les gabarits : { chemin relatif: contenu SVG }. */
export function gabarits() {
  const f = {};
  for (const lieu of E.LIEUX_JEU) if (PIECES_DECORS[lieu.id]) f[`decors/${lieu.id}.svg`] = gabaritDecor(lieu);
  for (const lieu of E.LIEUX_PROD) {
    f[`ateliers/${lieu.id}-bandeau.svg`] = gabaritBandeau(lieu, ATELIERS[lieu.id]);
    f[`ateliers/${lieu.id}-texture.svg`] = gabaritTexture(lieu, ATELIERS[lieu.id]);
  }
  Object.assign(f, icones());
  f['interface/carte-postale.svg'] = document(1080, 720, 'Carte postale de récit — cadre', [
    repere('fond', 'fond de la modale', '<rect width="1080" height="720" fill="#2d241b"/>'),
    ...[['papier', 'Papier'], ['cadre', 'Cadre'], ['timbre', 'Timbre'], ['cachet', 'Cachet de la poste']].map(piece),
    repere('reperes', 'cadrage', `<rect x="90" y="150" width="900" height="480" ${TRAIT}/>${texte(540, 400, 'zone du texte', 30, 'middle')}`),
  ]);
  return f;
}

function principal() {
  let ecrits = 0;
  let gardes = 0;
  for (const [chemin, svg] of Object.entries(gabarits())) {
    const cible = path.join(SORTIE, chemin);
    const livre = chemin.startsWith('decors/') && existsSync(path.join(DECORS_LIVRES, path.basename(chemin)));
    if (livre || existsSync(cible)) { gardes++; continue; }
    mkdirSync(path.dirname(cible), { recursive: true });
    writeFileSync(cible, svg);
    ecrits++;
  }
  console.log(`✓ ${path.relative(RACINE, SORTIE)} : ${ecrits} gabarit(s) créé(s), ${gardes} laissé(s) tel(s) quel(s)`);
}

if (import.meta.url === `file://${process.argv[1]}`) principal();
