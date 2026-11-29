// Handpan V2 : coque bronze (nitrurée), 10 notes — ding, couronne de 8, cyclope —, numéros de
// tablature, multi-touch, guide lumineux des patterns. La lévitation est en CSS (css/v2).
import { getTonalPosition } from '../../render/handpan-svg.js';

const G = {
  coque: 0.44,
  couronne: 0.31,
  ding: 0.095,
  note: 0.066,
  cyclope: 0.05,
  cyclopeY: 0.175, // au-dessus du ding, dans l'axe — position À CONFIRMER par l'artisan
};

export function positionsNotes(taille) {
  const c = taille / 2;
  const pos = [{ x: c, y: c, r: taille * G.ding }];
  for (let i = 0; i < 8; i++) {
    const p = getTonalPosition(i, 8, taille * G.couronne, c);
    pos.push({ ...p, r: taille * G.note });
  }
  pos.push({ x: c, y: c - taille * G.cyclopeY, r: taille * G.cyclope });
  return pos;
}

export class HandpanV2 {
  constructor(conteneur, { surFrappe } = {}) {
    this.el = conteneur;
    this.surFrappe = surFrappe;
    this.notes = [];
    this.taille = 360;
    this.numeros = true;
    this._guide = [];
    this._onDown = (e) => {
      const g = e.target.closest('.v2-note');
      if (!g) return;
      e.preventDefault();
      const index = Number(g.dataset.index);
      this.retour(index);
      this.surFrappe?.(index);
    };
    this._onKey = (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const g = e.target.closest('.v2-note');
      if (!g) return;
      e.preventDefault();
      const index = Number(g.dataset.index);
      this.retour(index);
      this.surFrappe?.(index);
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

  definirNotes(notes, { numeros = true } = {}) {
    this.notes = notes;
    this.numeros = numeros;
    this.taille = this._tailleDispo();
    this.dessiner();
  }

  dessiner() {
    const t = this.taille;
    const c = t / 2;
    const pos = positionsNotes(t);
    this.pos = pos;
    this.el.innerHTML = `
      <svg class="v2-pan__svg" viewBox="0 0 ${t} ${t}" width="${t}" height="${t}" role="group" aria-label="Handpan, 10 notes">
        <defs>
          <radialGradient id="v2-coque" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stop-color="var(--bronze-clair)"/>
            <stop offset="55%" stop-color="var(--bronze)"/>
            <stop offset="100%" stop-color="var(--bronze-sombre)"/>
          </radialGradient>
          <radialGradient id="v2-note" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stop-color="var(--bronze-reflet)"/>
            <stop offset="100%" stop-color="var(--bronze)"/>
          </radialGradient>
        </defs>
        <circle cx="${c}" cy="${c}" r="${t * G.coque}" fill="url(#v2-coque)"/>
        <circle cx="${c}" cy="${c}" r="${t * G.coque - 2}" fill="none" stroke="var(--bronze-bord)" stroke-width="2"/>
        <g class="v2-pan__ondes"></g>
        ${pos.map((p, i) => {
          const n = this.notes[i];
          const label = n ? (this.numeros ? n.position : n.nom.replace('#', '♯')) : '';
          const sous = n && this.numeros ? n.nom.replace('#', '♯') : '';
          return `<g class="v2-note${i === 9 ? ' v2-note--cyclope' : ''}${i === 0 ? ' v2-note--ding' : ''}" data-index="${i}"
              tabindex="0" role="button" aria-label="Note ${n ? `${n.position}, ${n.nom}` : i}">
            <ellipse cx="${p.x}" cy="${p.y}" rx="${p.r}" ry="${p.r * 0.92}" class="v2-note__fond"/>
            <ellipse cx="${p.x}" cy="${p.y}" rx="${p.r * 0.62}" ry="${p.r * 0.56}" class="v2-note__creux"/>
            <text x="${p.x}" y="${p.y - (sous ? t * 0.008 : 0)}" class="v2-note__label" font-size="${Math.max(11, t * (i === 9 ? 0.03 : 0.04))}">${label}</text>
            ${sous ? `<text x="${p.x}" y="${p.y + t * 0.03}" class="v2-note__sous" font-size="${Math.max(8, t * 0.022)}">${sous}</text>` : ''}
          </g>`;
        }).join('')}
      </svg>
      <div class="v2-pan__flottants"></div>`;
    const svg = this.el.querySelector('svg');
    svg.addEventListener('pointerdown', this._onDown);
    svg.addEventListener('keydown', this._onKey);
  }

  /** Retour visuel d'une frappe : la note s'enfonce, une onde part. */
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
    const onde = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    onde.setAttribute('cx', p.x);
    onde.setAttribute('cy', p.y);
    onde.setAttribute('r', p.r);
    onde.setAttribute('class', 'v2-onde');
    onde.style.transformOrigin = `${p.x}px ${p.y}px`;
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
    d.style.top = `${(p.y / this.taille) * 100}%`;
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
