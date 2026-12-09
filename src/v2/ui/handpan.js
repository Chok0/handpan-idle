// Handpan V2 — l'illustration de l'artisan (docs/assets-sources/pan/handpan-<finition>.svg),
// pré-rendue en image, avec par-dessus des zones de frappe exactement calées sur les champs
// du dessin (src/data/v2/disposition-pan.js, généré depuis le SVG par `npm run v2:pan`).
// Trois finitions : nitruré, ember, inox. Multi-touch (un pointeur par doigt), clavier, guide
// lumineux des patterns. La lévitation est en CSS.
import { COQUE, CHAMPS, imageFinition } from '../../data/v2/disposition-pan.js';
import { ORDRE_CHAMPS } from '../../data/v2/numerotation-pan.js';

// `plaque` : le métal de la plaque du compteur assorti au pan (docs/assets-sources/interface/
// bandeau_<metal>.svg) — l'enseigne est forgée dans le même métal que l'instrument.
export const FINITIONS_PAN = [
  { id: 'nitrure', nom: 'Nitruré', plaque: 'nitrure' },
  { id: 'ember', nom: 'Ember', plaque: 'bronze' },
  { id: 'inox', nom: 'Inox', plaque: 'nitrure' },
];
export const FINITION_DEFAUT = 'nitrure';

/** Métal de la plaque du compteur pour une finition de pan (finition inconnue : celle par défaut). */
export function metalPlaque(finition) {
  return (FINITIONS_PAN.find((f) => f.id === finition) ?? FINITIONS_PAN.find((f) => f.id === FINITION_DEFAUT)).plaque;
}

/** Géométrie en pixels pour un pan de `taille` px, dans l'ordre musical (index 0 = ding). */
export function positionsNotes(taille) {
  return ORDRE_CHAMPS.map((id) => {
    const c = CHAMPS[id];
    const px = (e) => ({ x: e.x * taille, y: e.y * taille, rx: e.rx * taille, ry: e.ry * taille });
    const ext = px(c.ext);
    return { id, rot: c.rot, x: ext.x, y: ext.y, r: (ext.rx + ext.ry) / 2, ext, int: px(c.int) };
  });
}

export class HandpanV2 {
  constructor(conteneur, { surFrappe, base = '../' } = {}) {
    this.el = conteneur;
    this.surFrappe = surFrappe;
    this.base = base;
    this.notes = [];
    this.taille = 360;
    this.numeros = true;
    this.finition = FINITION_DEFAUT;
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

  definirNotes(notes, { numeros = true, finition = FINITION_DEFAUT } = {}) {
    this.notes = notes;
    this.numeros = numeros;
    this.finition = FINITIONS_PAN.some((f) => f.id === finition) ? finition : FINITION_DEFAUT;
    this.taille = this._tailleDispo();
    this.dessiner();
  }

  dessiner() {
    const t = this.taille;
    const pos = positionsNotes(t);
    this.pos = pos;
    const coque = { x: COQUE.x * t, y: COQUE.y * t, r: COQUE.rx * t };
    const ell = (e, rot, attrs) => `<ellipse cx="${e.x}" cy="${e.y}" rx="${e.rx}" ry="${e.ry}" transform="rotate(${rot} ${e.x} ${e.y})" ${attrs}/>`;

    this.el.innerHTML = `
      <svg class="v2-pan__svg v2-pan--${this.finition}" viewBox="0 0 ${t} ${t}" width="${t}" height="${t}" role="group" aria-label="Handpan ${this.finition}, 10 notes">
        <circle class="v2-pan__ombre-coque" cx="${coque.x}" cy="${coque.y}" r="${coque.r}"/>
        <image class="v2-pan__image" href="${this.base}${imageFinition(this.finition)}" x="0" y="0" width="${t}" height="${t}"/>
        <g class="v2-pan__ondes"></g>
        ${pos.map((p, i) => {
          const n = this.notes[i];
          const petite = Math.min(p.int.rx, p.int.ry) < 16; // trop petit pour deux lignes
          const label = n ? (this.numeros ? n.position : n.nom.replace('#', '♯')) : '';
          const sous = n && this.numeros && !petite ? n.nom.replace('#', '♯') : '';
          const police = Math.max(11, Math.min(p.int.rx, p.int.ry) * (i === 0 ? 0.55 : 0.85));
          return `<g class="v2-note${i === 0 ? ' v2-note--ding' : ''}" data-index="${i}" data-champ="${p.id}"
              tabindex="0" role="button" aria-label="Note ${n ? `${n.position}, ${n.nom}` : i}">
            ${ell(p.ext, p.rot, 'class="v2-note__zone"')}
            ${ell(p.int, p.rot, 'class="v2-note__eclat"')}
            <text x="${p.int.x}" y="${p.int.y - (sous ? police * 0.2 : 0)}" class="v2-note__label" font-size="${police}">${label}</text>
            ${sous ? `<text x="${p.int.x}" y="${p.int.y + police * 0.62}" class="v2-note__sous" font-size="${Math.max(8, police * 0.48)}">${sous}</text>` : ''}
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
