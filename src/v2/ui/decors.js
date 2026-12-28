// Décors animés des lieux de jeu — PLACEHOLDERS procéduraux (dégradés, silhouettes SVG,
// particules sur canvas) en attendant les décors dessinés par l'artisan.
//
// Décors DESSINÉS (la rue miteuse, pour l'instant) : un SVG par lieu dans
// docs/assets-sources/decors/, importé par `npm run v2:decors` (src/data/v2/decors-dessines.js).
// Le dessin est cadré comme une photo (bas centré, rogné sur les côtés selon l'écran) ; ses
// calques animés (l'herbe…) sont posés par-dessus, à leur place, et animés en CSS. Un lieu
// dessiné garde ses particules, déclarées ci-dessous.
//
// Ordre d'empilement : ciel → dessin (ou fond procédural → sol) → effets CSS → particules.
//
// `ligneSol` : hauteur du pied du mur / de l'horizon du sol, en fraction de la hauteur du
// dessin (0 = haut, 1 = bas). Le pan flotte juste devant cette ligne, son ombre posée au sol
// (css/v2/jeu.css, « Jeu : scène »). Défaut 0,7 : le sol des placeholders commence à 70 %.
import { DECORS_DESSINES } from '../../data/v2/decors-dessines.js';

export const FONDS = {
  palissade: `<path d="M0 210 L0 150 L40 150 L40 120 L60 120 L60 150 L120 150 L120 95 L150 95 L150 150 L400 150 L400 210Z" fill="var(--d-fond)"/>
    ${Array.from({ length: 20 }, (_, i) => `<rect x="${i * 20}" y="170" width="16" height="45" fill="var(--d-fond2)"/>`).join('')}`,
  tunnel: `<rect x="0" y="0" width="400" height="300" fill="url(#d-carreaux)"/>
    <path d="M60 220 Q200 40 340 220Z" fill="#0b0d10"/>
    <rect class="d-neon" x="150" y="40" width="100" height="6" rx="3" fill="#d9f2ff"/>`,
  mer: `<circle class="d-soleil" cx="300" cy="70" r="28" fill="#fff4c2"/>
    <path class="d-vague d-vague--1" d="M0 175 Q50 165 100 175 T200 175 T300 175 T400 175 T500 175 V230 H0Z" fill="#3fa7d6"/>
    <path class="d-vague d-vague--2" d="M0 188 Q50 178 100 188 T200 188 T300 188 T400 188 T500 188 V230 H0Z" fill="#2b8bc0"/>`,
  facades: `${[[0, 70, 90], [90, 50, 80], [170, 80, 95], [265, 60, 70], [335, 75, 65]].map(([x, y, w], i) => `
      <rect x="${x}" y="${y}" width="${w}" height="${230 - y}" fill="${['#e9c5a1', '#d8a48f', '#f1d3b3', '#c98f7a', '#e6b89c'][i]}"/>
      ${Array.from({ length: 6 }, (_, k) => `<rect x="${x + 12 + (k % 2) * (w / 2 - 6)}" y="${y + 20 + Math.floor(k / 2) * 45}" width="${w / 3}" height="24" fill="#7b5e57" opacity="0.55"/>
      <rect x="${x + 10 + (k % 2) * (w / 2 - 6)}" y="${y + 46 + Math.floor(k / 2) * 45}" width="${w / 3 + 4}" height="6" fill="#d1495b"/>`).join('')}`).join('')}
    <path class="d-guirlande" d="M0 60 Q100 90 200 60 T400 60" stroke="#ffe8a3" stroke-width="2" fill="none" stroke-dasharray="2 10"/>`,
  arbres_ronds: `${[[30, 140, 48], [110, 120, 60], [210, 135, 52], [300, 115, 64], [380, 140, 44]].map(([x, y, r]) => `
      <rect x="${x - 5}" y="${y}" width="10" height="${230 - y}" fill="#6d4c3d"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="#5aa469"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 2}" fill="#7cc47f"/>`).join('')}`,
  tour: `<path d="M0 230 L0 190 L60 190 L60 175 L120 175 L120 195 L400 195 L400 230Z" fill="var(--d-fond2)"/>
    <path d="M200 20 L228 200 L216 200 L200 70 L184 200 L172 200Z" fill="var(--d-fond)"/>
    <path d="M178 150 L222 150 M183 110 L217 110 M170 200 Q200 165 230 200" stroke="var(--d-fond)" stroke-width="5" fill="none"/>`,
  foret: `${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 36 + (i % 3) * 4}" y="0" width="${14 + (i % 4) * 5}" height="230" fill="${i % 2 ? '#1b2a20' : '#22362a'}"/>`).join('')}
    <path d="M0 0 H400 V40 Q300 70 200 45 T0 50Z" fill="#1a2e22"/>
    <path class="d-rayon" d="M120 0 L170 0 L260 230 L180 230Z" fill="#fff6c8" opacity="0.08"/>
    <path class="d-rayon d-rayon--2" d="M240 0 L270 0 L330 230 L280 230Z" fill="#fff6c8" opacity="0.06"/>`,
  montagnes: `<path d="M0 200 L70 110 L120 150 L190 60 L260 140 L310 95 L400 180 V230 H0Z" fill="#7d93aa"/>
    <path d="M190 60 L170 88 L185 84 L200 92 L212 80Z M70 110 L58 126 L72 122 L84 128Z M310 95 L298 110 L312 106 L322 112Z" fill="#f4f8fb"/>
    <path d="M0 215 L90 160 L160 195 L250 150 L330 190 L400 170 V230 H0Z" fill="#5f7891"/>`,
  lac: `<path d="M0 170 Q40 140 60 165 Q90 120 120 160 Q160 130 190 162 Q240 125 270 160 Q320 135 350 160 Q380 145 400 165 V175 H0Z" fill="#05070f"/>
    <rect x="0" y="175" width="400" height="60" fill="#0b1630"/>
    <path class="d-reflet" d="M0 182 H400 M0 196 H400 M0 210 H400" stroke="#4be3c1" stroke-width="1" opacity="0.25"/>`,
  sommet: `<path d="M140 230 L200 120 L260 230Z" fill="#9c7fb3"/>
    <path d="M200 120 L188 142 L200 138 L212 142Z" fill="#fff"/>`,
};

export const DECORS = {
  rue_miteuse: { particules: 'poussiere', ligneSol: 0.6 }, // dessiné : voir DECORS_DESSINES
  metro: { ciel: ['#1b1f24', '#2a3038'], sol: ['#3a3a36', '#222'], fond: 'tunnel', effets: ['rame'], particules: 'poussiere', couleurs: ['#3b4650', '#2b333a'] },
  terrain_vague: { ciel: ['#f4a76b', '#8a6a9a'], sol: ['#6b6b4e', '#4a4a34'], fond: 'palissade', particules: 'herbes', couleurs: ['#4b3f52', '#5c5146'] },
  plage: { ciel: ['#8fd3f4', '#e6f7ff'], sol: ['#f2d6a2', '#e8c48a'], fond: 'mer', particules: 'mouettes', couleurs: ['#3fa7d6', '#2b8bc0'] },
  rue_charmante: { ciel: ['#ffd8a8', '#ffb4a2'], sol: ['#b38b7a', '#8c6a5e'], fond: 'facades', particules: 'paillettes', couleurs: ['#e9c5a1', '#c98f7a'] },
  parc_fleuri: { ciel: ['#bde0fe', '#e7f9e7'], sol: ['#7cb35a', '#5b8f3e'], fond: 'arbres_ronds', particules: 'petales', couleurs: ['#5aa469', '#3f7d4c'] },
  monument: { ciel: ['#ffc078', '#e0796b', '#6d597a'], sol: ['#9a8c7a', '#6e6457'], fond: 'tour', particules: 'paillettes', couleurs: ['#3d3245', '#54445c'] },
  foret: { ciel: ['#2f5a43', '#1c3328'], sol: ['#2c3d23', '#1b2716'], fond: 'foret', particules: 'lucioles', couleurs: ['#1b2a20', '#22362a'] },
  montagne: { ciel: ['#a5c9e8', '#eef5fb'], sol: ['#8a9aa8', '#6c7b88'], fond: 'montagnes', effets: ['nuages'], particules: 'neige', couleurs: ['#7d93aa', '#5f7891'] },
  lac_aurore: { ciel: ['#05081a', '#0e1a3a'], sol: ['#0b1630', '#05070f'], fond: 'lac', effets: ['aurore'], particules: 'etoiles', couleurs: ['#05070f', '#0b1630'] },
  paradis: { ciel: ['#ffd6a5', '#ffadad', '#bdb2ff'], sol: ['#ffffff', '#f1ecff'], fond: 'sommet', effets: ['mer_nuages'], particules: 'paillettes', couleurs: ['#9c7fb3', '#b9a3cc'] },
};

export const CARREAUX = `<defs><pattern id="d-carreaux" width="20" height="10" patternUnits="userSpaceOnUse">
  <rect width="20" height="10" fill="#cfd8dc"/><rect width="19" height="9" fill="#e7eef1"/></pattern></defs>`;

/** Le décor dessiné : son image, puis ses calques animés à leur place dans le dessin. */
function dessin({ l, h, image, animes }) {
  return `<svg class="decor__dessin" viewBox="0 0 ${l} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <image href="../${image}" width="${l}" height="${h}"/>
      ${animes.map((a) => `<image class="decor__anime decor__anime--${a.effet}" href="../${a.image}" x="${a.x}" y="${a.y}" width="${a.l}" height="${a.h}"
        style="transform-origin:${Math.round((a.x + a.l / 2) * 10) / 10}px ${Math.round((a.y + a.h) * 10) / 10}px"/>`).join('')}
    </svg>`;
}

/** Construit le DOM d'un décor dans `hote` et démarre ses particules. Retourne { arreter }. */
export function monterDecor(hote, lieuId, { mouvementReduit = false } = {}) {
  const d = DECORS[lieuId] || DECORS.rue_miteuse;
  const des = DECORS_DESSINES[lieuId];
  hote.dataset.lieu = lieuId;
  // Lus par la scène (sœur du décor) : où est le sol, et comment le dessin est cadré.
  const panneau = hote.parentElement;
  panneau.style.setProperty('--sol', String(d.ligneSol ?? 0.7));
  panneau.style.setProperty('--ratio-decor', des ? String(Math.round((des.h / des.l) * 1e4) / 1e4) : '0');
  hote.style.setProperty('--d-fond', d.couleurs?.[0] ?? '#333');
  hote.style.setProperty('--d-fond2', d.couleurs?.[1] ?? '#444');
  const ciel = d.ciel ? `linear-gradient(180deg, ${d.ciel.join(', ')})` : 'none';
  const sol = d.sol ? `linear-gradient(180deg, ${d.sol.join(', ')})` : 'none';
  hote.innerHTML = `
    <div class="decor__ciel" style="background:${ciel}"></div>
    ${des ? dessin(des) : ''}
    ${d.fond && !des ? `<svg class="decor__fond" viewBox="0 0 400 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${CARREAUX}${FONDS[d.fond]}</svg>` : ''}
    ${d.sol && !des ? `<div class="decor__sol" style="background:${sol}"></div>` : ''}
    ${(d.effets || []).map((e) => `<div class="decor__effet decor__effet--${e}"></div>`).join('')}
    <canvas class="decor__particules" aria-hidden="true"></canvas>`;
  const canvas = hote.querySelector('canvas');
  return animerParticules(canvas, d.particules, { mouvementReduit });
}

// ------------------------------------------------------------------------------------------
// Particules : une poignée de petits éléments, dessinés sur un seul canvas.
// ------------------------------------------------------------------------------------------

const PRESETS = {
  poussiere: { n: 26, couleur: 'rgba(255,240,210,0.5)', taille: [1, 2.4], vx: [-0.1, 0.1], vy: [-0.15, -0.03] },
  herbes: { n: 18, couleur: 'rgba(230,220,160,0.6)', taille: [1, 2], vx: [0.4, 1], vy: [-0.1, 0.1] },
  mouettes: { n: 4, couleur: 'rgba(60,60,70,0.7)', taille: [5, 8], vx: [0.25, 0.5], vy: [-0.05, 0.05], forme: 'oiseau', zone: 0.45 },
  paillettes: { n: 26, couleur: 'rgba(255,225,150,0.75)', taille: [1, 2.5], vx: [-0.12, 0.12], vy: [-0.2, -0.05] },
  petales: { n: 22, couleur: 'rgba(255,170,200,0.85)', taille: [2.5, 4], vx: [-0.3, 0.3], vy: [0.3, 0.7], forme: 'petale' },
  lucioles: { n: 22, couleur: 'rgba(220,255,140,0.9)', taille: [1.5, 2.8], vx: [-0.2, 0.2], vy: [-0.2, 0.2], scintille: true },
  neige: { n: 40, couleur: 'rgba(255,255,255,0.9)', taille: [1, 2.6], vx: [-0.2, 0.2], vy: [0.3, 0.8] },
  etoiles: { n: 70, couleur: 'rgba(255,255,255,0.9)', taille: [0.6, 1.6], vx: [0, 0], vy: [0, 0], scintille: true, zone: 0.6 },
};

function hasard([a, b]) {
  return a + Math.random() * (b - a);
}

export function animerParticules(canvas, presetId, { mouvementReduit = false } = {}) {
  const p = PRESETS[presetId];
  const ctx = canvas.getContext?.('2d');
  if (!p || !ctx) return { arreter() {} };
  let w = 0;
  let h = 0;
  let raf = 0;
  let vivant = true;
  const parts = [];
  const taille = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width;
    h = r.height;
    canvas.width = Math.max(1, w * dpr);
    canvas.height = Math.max(1, h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const nouvelle = (partout) => ({
    x: Math.random() * w,
    y: partout ? Math.random() * h * (p.zone ?? 1) : (p.vy[0] > 0 ? -5 : h * (p.zone ?? 1) + 5),
    r: hasard(p.taille),
    vx: hasard(p.vx),
    vy: hasard(p.vy),
    phase: Math.random() * Math.PI * 2,
  });
  taille();
  for (let i = 0; i < p.n; i++) parts.push(nouvelle(true));

  const dessiner = (t) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = p.couleur;
    ctx.strokeStyle = p.couleur;
    for (const q of parts) {
      const alpha = p.scintille ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 600 + q.phase)) : 1;
      ctx.globalAlpha = alpha;
      if (p.forme === 'oiseau') {
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const b = Math.sin(t / 300 + q.phase) * q.r * 0.4;
        ctx.moveTo(q.x - q.r, q.y - b);
        ctx.quadraticCurveTo(q.x - q.r / 2, q.y - q.r / 2, q.x, q.y);
        ctx.quadraticCurveTo(q.x + q.r / 2, q.y - q.r / 2, q.x + q.r, q.y - b);
        ctx.stroke();
      } else if (p.forme === 'petale') {
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, q.r, q.r / 2, Math.sin(t / 500 + q.phase), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };

  const boucle = (t) => {
    if (!vivant) return;
    for (const q of parts) {
      q.x += q.vx + Math.sin(t / 1400 + q.phase) * 0.15;
      q.y += q.vy;
      if (q.x < -10) q.x = w + 10;
      if (q.x > w + 10) q.x = -10;
      if (q.y < -10 || q.y > h + 10) Object.assign(q, nouvelle(false));
    }
    dessiner(t);
    raf = requestAnimationFrame(boucle);
  };

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(taille) : null;
  ro?.observe(canvas);
  if (mouvementReduit) dessiner(0);
  else raf = requestAnimationFrame(boucle);
  return {
    arreter() {
      vivant = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    },
  };
}
