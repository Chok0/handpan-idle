// Handpan V2 — dessiné d'après le croquis de l'artisan (src/data/v2/disposition-pan.js) :
// ding ovale, couronne de 9 notes de tailles différentes. Trois styles :
//   'trait'   — coque bronze + le TRAIT DE CRAYON de l'artisan par-dessus (par défaut) ;
//   'bronze'  — coque et notes vectorielles, sans le trait ;
//   'croquis' — le dessin seul, sur papier.
// Les zones de frappe sont les ellipses mesurées sur le dessin : trait et frappe coïncident.
// Multi-touch (un pointeur par doigt), clavier, guide lumineux des patterns. La lévitation
// est en CSS.
import { COQUE, champsOrdonnes, IMAGE_TRAIT } from '../../data/v2/disposition-pan.js';

export const STYLES_PAN = [
  { id: 'trait', nom: 'Bronze, trait de crayon' },
  { id: 'bronze', nom: 'Bronze seul' },
  { id: 'croquis', nom: 'Croquis sur papier' },
];

/** Géométrie en pixels pour un pan de `taille` px : [{ x, y, r, ext, int }] (index 0 = ding). */
export function positionsNotes(taille) {
  return champsOrdonnes().map((c) => ({
    id: c.id,
    x: c.ext.x * taille,
    y: c.ext.y * taille,
    r: ((c.ext.rx + c.ext.ry) / 2) * taille,
    ext: { x: c.ext.x * taille, y: c.ext.y * taille, rx: c.ext.rx * taille, ry: c.ext.ry * taille },
    int: { x: c.int.x * taille, y: c.int.y * taille, rx: c.int.rx * taille, ry: c.int.ry * taille },
  }));
}

export class HandpanV2 {
  constructor(conteneur, { surFrappe, base = '../' } = {}) {
    this.el = conteneur;
    this.surFrappe = surFrappe;
    this.base = base;
    this.notes = [];
    this.taille = 360;
    this.numeros = true;
    this.style = 'trait';
    this._guide = [];
    const frapper = (g) => {
      const index = Number(g.dataset.index);
      this.retour(index);
      this.surFrappe?.(index);
    };
    this._onDown = (e) => {
      const g = e.target.closest('.v2-note');
      if (!g) return;
      e.preventDefault();
      frapper(g);
    };
    this._onKey = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const g = e.target.closest('.v2-note');
      if (!g) return;
      e.preventDefault();
      frapper(g);
    };
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => {
        const t = this._tailleDispo();
        if (t !== this.taille && this.notes.length) {
          this.taille = t;
          this.dessiner();
        }
      });
      this._ro.observe(this.el.parentElement || this.el);
    }
  }

  _tailleDispo() {
    const p = this.el.parentElement || this.el;
    const w = p.clientWidth || 360;
    const h = p.clientHeight || w;
    return Math.max(240, Math.min(460, Math.floor(Math.min(w, h || w))));
  }

  definirNotes(notes, { numeros = true, style = 'trait' } = {}) {
    this.notes = notes;
    this.numeros = numeros;
    this.style = STYLES_PAN.some((s) => s.id === style) ? style : 'trait';
    this.taille = this._tailleDispo();
    this.dessiner();
  }

  dessiner() {
    const t = this.taille;
    const pos = positionsNotes(t);
    this.pos = pos;
    const coque = { x: COQUE.x * t, y: COQUE.y * t, rx: COQUE.rx * t, ry: COQUE.ry * t };
    const papier = this.style === 'croquis';
    const avecTrait = this.style !== 'bronze';
    const ell = (e, attrs) => `<ellipse cx="${e.x}" cy="${e.y}" rx="${e.rx}" ry="${e.ry}" ${attrs}/>`;

    this.el.innerHTML = `
      <svg class="v2-pan__svg v2-pan--${this.style}" viewBox="0 0 ${t} ${t}" width="${t}" height="${t}" role="group" aria-label="Handpan, 10 notes">
        <defs>
          <radialGradient id="v2-coque" cx="40%" cy="34%" r="75%">
            <stop offset="0%" stop-color="var(--bronze-clair)"/>
            <stop offset="55%" stop-color="var(--bronze)"/>
            <stop offset="100%" stop-color="var(--bronze-sombre)"/>
          </radialGradient>
          <radialGradient id="v2-note" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stop-color="var(--bronze-reflet)"/>
            <stop offset="100%" stop-color="var(--bronze)"/>
          </radialGradient>
        </defs>
        ${ell(coque, `class="v2-pan__coque" fill="${papier ? 'var(--papier)' : 'url(#v2-coque)'}"`)}
        ${papier ? '' : pos.map((p) => `<g class="v2-pan__champ">${ell(p.ext, 'class="v2-note__fond"')}${ell(p.int, 'class="v2-note__creux"')}</g>`).join('')}
        ${avecTrait ? `<image class="v2-pan__trait" href="${this.base}${IMAGE_TRAIT}" x="0" y="0" width="${t}" height="${t}" preserveAspectRatio="none"/>` : ''}
        <g class="v2-pan__ondes"></g>
        ${pos.map((p, i) => {
          const n = this.notes[i];
          const label = n ? (this.numeros ? n.position : n.nom.replace('#', '♯')) : '';
          // Fossette trop petite pour deux lignes : le numéro seul (le nom de note reste dans l'aria-label).
          const petite = Math.min(p.int.rx, p.int.ry) < 16;
          const sous = n && this.numeros && !petite ? n.nom.replace('#', '♯') : '';
          const taillePolice = Math.max(11, Math.min(p.int.rx, p.int.ry) * (i === 0 ? 0.55 : 0.85));
          return `<g class="v2-note${i === 0 ? ' v2-note--ding' : ''}" data-index="${i}" data-champ="${p.id}"
              tabindex="0" role="button" aria-label="Note ${n ? `${n.position}, ${n.nom}` : i}">
            ${ell(p.ext, 'class="v2-note__zone"')}
            ${ell(p.int, 'class="v2-note__eclat"')}
            <text x="${p.int.x}" y="${p.int.y - (sous ? taillePolice * 0.2 : 0)}" class="v2-note__label" font-size="${taillePolice}">${label}</text>
            ${sous ? `<text x="${p.int.x}" y="${p.int.y + taillePolice * 0.62}" class="v2-note__sous" font-size="${Math.max(8, taillePolice * 0.48)}">${sous}</text>` : ''}
          </g>`;
        }).join('')}
      </svg>
      <div class="v2-pan__flottants"></div>`;
    const svg = this.el.querySelector('svg');
    svg.addEventListener('pointerdown', this._onDown);
    svg.addEventListener('keydown', this._onKey);
  }

  /** Retour visuel d'une frappe : le champ s'éclaire, une onde part. */
  retour(index, { fort = false } = {}) {
    const g = this.el.querySelector(`.v2-note[data-index="${index}"]`);
    if (!g) return;
    g.classList.remove('is-frappee');
    void g.getBoundingClientRect();
    g.classList.add('is-frappee');
    if (fort) g.classList.add('is-fort');
    setTimeout(() => g.classList.remove('is-frappee', 'is-fort'), 380);
    const p = this.pos[index];
    const ondes = this.el.querySelector('.v2-pan__ondes');
    const onde = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    onde.setAttribute('cx', p.ext.x);
    onde.setAttribute('cy', p.ext.y);
    onde.setAttribute('rx', p.ext.rx);
    onde.setAttribute('ry', p.ext.ry);
    onde.setAttribute('class', 'v2-onde');
    onde.style.transformOrigin = `${p.ext.x}px ${p.ext.y}px`;
    ondes.appendChild(onde);
    setTimeout(() => onde.remove(), 700);
  }

  /** Nombre flottant au-dessus d'une note. */
  flottant(index, texte, { classe = '' } = {}) {
    const couche = this.el.querySelector('.v2-pan__flottants');
    const p = this.pos?.[index];
    if (!couche || !p) return;
    const d = document.createElement('div');
    d.className = `v2-flottant ${classe}`;
    d.textContent = texte;
    d.style.left = `${(p.x / this.taille) * 100}%`;
    d.style.top = `${((p.y - p.ext.ry) / this.taille) * 100}%`;
    couche.appendChild(d);
    setTimeout(() => d.remove(), 1400);
  }

  /** Guide lumineux : allume les notes d'un pattern dans l'ordre et au tempo, sans son. */
  illuminer(indices, intervallesMs) {
    this._guide.forEach(clearTimeout);
    this._guide = [];
    this.el.querySelectorAll('.is-guide').forEach((g) => g.classList.remove('is-guide'));
    let t = 0;
    indices.forEach((index, i) => {
      this._guide.push(setTimeout(() => {
        const g = this.el.querySelector(`.v2-note[data-index="${index}"]`);
        if (!g) return;
        g.classList.remove('is-guide');
        void g.getBoundingClientRect();
        g.classList.add('is-guide');
        setTimeout(() => g.classList.remove('is-guide'), Math.max(220, (intervallesMs[i] ?? 400) * 0.85));
      }, t));
      t += intervallesMs[i] ?? 400;
    });
  }
}
