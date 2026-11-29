// Panneau du mode dev — chargé à la demande (import dynamique) uniquement si le mode dev est
// actif. Quatre onglets :
//   Partie       — où en est l'économie, courbes comparées à la partie précédente, jalons ;
//   Rentabilité  — temps de retour de chaque achat possible, dans l'état courant ;
//   Réglages     — courbes de progression modifiables, appliquées tout de suite ou au reset ;
//   Données      — exports JSON/CSV, historique des parties, nouvelle partie.
import { formatNumber } from '../engine/economy.js';
import { snapshotsToCsv, eventsToCsv, CURVE_FIELDS } from './recorder.js';
import { writeJson, removeKey } from './storage.js';
import { adaptateurV1 } from './adaptateur-v1.js';

const TABS = [
  { id: 'partie', label: 'Partie' },
  { id: 'rentabilite', label: 'Rentabilité' },
  { id: 'reglages', label: 'Réglages' },
  { id: 'donnees', label: 'Données' },
];

const CURVE_TITLES = {
  totalMade: 'Handpans fabriqués (cumul)',
  pps: 'Production idle (♫/s)',
  clickGain: 'Gain par frappe (♫)',
};

const STATUS_LABELS = { ok: 'achetable', cher: 'trop cher' };

// ------------------------------------------------------------------------------------------
// Utilitaires d'affichage
// ------------------------------------------------------------------------------------------

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function num(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  if (Math.abs(v) < 10 && !Number.isInteger(v)) return v.toFixed(2);
  return formatNumber(v);
}

/** « 35 s », « 12 min 05 s », « 3 h 20 min », « 2 j 4 h ». */
export function duration(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '—';
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;
  return `${Math.floor(s / 86400)} j ${Math.floor((s % 86400) / 3600)} h`;
}

/** Version courte pour les colonnes de tableau : « 35 s », « 8 min 20 », « 42 min », « 3 h 20 ». */
export function shortDuration(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '—';
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  if (s < 600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
  return `${Math.floor(s / 86400)} j ${Math.floor((s % 86400) / 3600)} h`;
}

function stamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}`;
}

function download(name, mime, content) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadStylesheet() {
  if (document.getElementById('dev-css')) return;
  const link = document.createElement('link');
  link.id = 'dev-css';
  link.rel = 'stylesheet';
  link.href = new URL('../../css/dev.css', import.meta.url).href;
  document.head.appendChild(link);
}

// ------------------------------------------------------------------------------------------
// Petit graphique de courbes, échelle log — partie en cours (teal, plein) contre partie
// précédente (orange, pointillé). Une métrique par graphique : jamais deux échelles.
// ------------------------------------------------------------------------------------------

const CHART_H = 112;
const PAD = { l: 38, r: 10, t: 8, b: 18 };

function chartSvg(field, current, previous, width) {
  const series = [current, previous].filter((s) => s && s.length);
  const positives = series.flat().map(([, v]) => v).filter((v) => v > 0);
  if (!positives.length) return `<p class="dev-empty">Pas encore de données.</p>`;

  const tMax = Math.max(1, ...series.flat().map(([t]) => t));
  const lo = Math.floor(Math.log10(Math.min(...positives)));
  const hi = Math.max(lo + 1, Math.ceil(Math.log10(Math.max(...positives))));
  const w = Math.max(200, width);
  const x = (t) => PAD.l + (t / tMax) * (w - PAD.l - PAD.r);
  const y = (v) => {
    const lv = Math.log10(Math.max(v, Math.pow(10, lo)));
    return PAD.t + (1 - (lv - lo) / (hi - lo)) * (CHART_H - PAD.t - PAD.b);
  };
  const path = (s) => s.filter(([, v]) => v > 0).map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('');

  const step = Math.max(1, Math.ceil((hi - lo) / 3));
  const grid = [];
  for (let k = lo; k <= hi; k += step) {
    const yy = y(Math.pow(10, k)).toFixed(1);
    grid.push(`<line class="dev-chart__grid" x1="${PAD.l}" x2="${w - PAD.r}" y1="${yy}" y2="${yy}"/>`);
    grid.push(`<text class="dev-chart__axis" x="${PAD.l - 5}" y="${yy}" text-anchor="end" dominant-baseline="middle">${esc(num(Math.pow(10, k)))}</text>`);
  }
  const xLabels = [0, 0.5, 1].map((f) => {
    const anchor = f === 0 ? 'start' : f === 1 ? 'end' : 'middle';
    return `<text class="dev-chart__axis" x="${x(f * tMax).toFixed(1)}" y="${CHART_H - 4}" text-anchor="${anchor}">${esc(duration(f * tMax))}</text>`;
  });

  const last = current?.length ? current[current.length - 1] : null;
  return `<svg class="dev-chart__svg" viewBox="0 0 ${w} ${CHART_H}" width="${w}" height="${CHART_H}"
      data-field="${field}" data-tmax="${tMax}" data-w="${w}" role="img"
      aria-label="${esc(CURVE_TITLES[field])}, échelle logarithmique">
    ${grid.join('')}${xLabels.join('')}
    ${previous?.length ? `<path class="dev-chart__line dev-chart__line--prev" d="${path(previous)}"/>` : ''}
    ${current?.length ? `<path class="dev-chart__line dev-chart__line--cur" d="${path(current)}"/>` : ''}
    ${last && last[1] > 0 ? `<circle class="dev-chart__dot" cx="${x(last[0]).toFixed(1)}" cy="${y(last[1]).toFixed(1)}" r="4"/>` : ''}
    <line class="dev-chart__cross" x1="0" x2="0" y1="${PAD.t}" y2="${CHART_H - PAD.b}" visibility="hidden"/>
  </svg>`;
}

/** Valeur d'une série au temps t (dernier point ≤ t). */
function valueAt(serie, t) {
  if (!serie?.length) return null;
  let v = null;
  for (const [tt, vv] of serie) {
    if (tt > t) break;
    v = vv;
  }
  return v;
}

// ------------------------------------------------------------------------------------------
// Montage
// ------------------------------------------------------------------------------------------

/**
 * @param {object} p
 * @param {object} [p.adapter] - ce qui dépend de la version du jeu (V1 par défaut) :
 *   { cles, reglages, frappesParDefaut, creerSession, listPaybacks, historique, etat }
 */
export function mountDevPanel({ engine, hooks, offlineReport, overrides: initialOverrides, adapter }) {
  const A = adapter || adaptateurV1(engine);
  loadStylesheet();
  let overrides = initialOverrides || A.reglages.emptyOverrides();
  const session = A.creerSession({ hooks, offlineReport, getTuning: () => overrides });
  window.PanIdleDev = { session, listPaybacks: () => A.listPaybacks({}) };

  let activeTab = 'partie';
  let open = false;
  let tapsPerSecond = A.frappesParDefaut;
  let refreshTimer = null;

  const fab = document.createElement('button');
  fab.className = 'dev-fab';
  fab.type = 'button';
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'dev-panel');
  fab.textContent = 'DEV';

  const panel = document.createElement('aside');
  panel.className = 'dev-panel';
  panel.id = 'dev-panel';
  panel.setAttribute('aria-label', 'Mode dev');
  panel.hidden = true;
  panel.innerHTML = `
    <header class="dev-panel__head">
      <div><strong>Mode dev</strong> <span class="dev-badges" data-badges></span></div>
      <button type="button" class="dev-close" data-close aria-label="Fermer le mode dev">×</button>
    </header>
    <nav class="dev-tabs" role="tablist">
      ${TABS.map((t) => `<button type="button" role="tab" class="dev-tab" data-tab="${t.id}" aria-selected="${t.id === activeTab}">${t.label}</button>`).join('')}
    </nav>
    <div class="dev-body" data-body></div>
    <p class="dev-toast" data-toast role="status" aria-live="polite"></p>`;

  document.body.append(fab, panel);
  const body = panel.querySelector('[data-body]');
  const toastEl = panel.querySelector('[data-toast]');
  let toastTimer = null;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 3500);
  }

  function setOpen(v) {
    open = v;
    panel.hidden = !v;
    fab.setAttribute('aria-expanded', String(v));
    clearInterval(refreshTimer);
    if (v) {
      render();
      refreshTimer = setInterval(() => {
        if (activeTab === 'partie' || activeTab === 'rentabilite') render({ soft: true });
      }, 1000);
    }
  }

  fab.addEventListener('click', () => setOpen(!open));
  panel.querySelector('[data-close]').addEventListener('click', () => setOpen(false));
  panel.querySelector('.dev-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    activeTab = b.dataset.tab;
    panel.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.tab === activeTab)));
    render();
  });

  function renderBadges() {
    const f = session.run.flags;
    const badges = [];
    if (session.run.partial) badges.push(['partielle', 'Le mode dev a été activé en cours de partie : le début manque.']);
    if (f.accelerated) badges.push(['accélérée', 'Le temps a été accéléré ou sauté.']);
    if (f.tuningChangedMidRun) badges.push(['réglée en cours', 'Des réglages ont changé pendant la partie.']);
    if (f.cheated) badges.push(['triche', 'Des ♫ ont été ajoutés à la main.']);
    const n = A.reglages.countActiveOverrides(overrides);
    if (n) badges.push([`${n} réglage${n > 1 ? 's' : ''}`, 'Réglages actifs (onglet Réglages).']);
    panel.querySelector('[data-badges]').innerHTML = badges.map(([t, title]) => `<span class="dev-badge" title="${esc(title)}">${esc(t)}</span>`).join('');
  }

  function render({ soft = false } = {}) {
    renderBadges();
    if (activeTab === 'partie') renderPartie(soft);
    else if (activeTab === 'rentabilite') renderRentabilite(soft);
    else if (activeTab === 'reglages') { if (!soft) renderReglages(); }
    else if (activeTab === 'donnees') { if (!soft) renderDonnees(); }
  }

  // -- Onglet Partie ------------------------------------------------------------------------

  function renderPartie(soft) {
    const sum = session.summary();
    const econ = session.economy();
    const history = A.historique();
    const prev = history[0] || null;
    const activePct = Math.round(sum.shareActive * 100);

    const stats = [
      ['Temps de jeu', duration(sum.tGame), sum.tOffline ? `dont ${duration(sum.tOffline)} hors-ligne` : 'accélération comprise'],
      ['♫ en stock', num(econ.handpans), `${num(econ.totalMade)} fabriqués`],
      ['Production idle', `${num(econ.pps)} /s`, `${econ.employees} employé${econ.employees > 1 ? 's' : ''}`],
      ['Gain par frappe', num(econ.clickGain), 'hors bonus de rythme'],
      ['Frappes', String(sum.clicks), `${sum.patterns} pattern${sum.patterns > 1 ? 's' : ''} réussi${sum.patterns > 1 ? 's' : ''}`],
      ['Achats', String(sum.purchases), `${num(sum.spent)} ♫ dépensés`],
    ];

    const statsHtml = `<dl class="dev-stats">${stats.map(([k, v, sub]) => `
      <div class="dev-stat"><dt>${esc(k)}</dt><dd>${esc(v)}</dd><dd class="dev-stat__sub">${esc(sub)}</dd></div>`).join('')}
      <div class="dev-stat dev-stat--wide"><dt>D'où viennent les ♫</dt>
        <dd class="dev-split" aria-label="${activePct} % actif, ${100 - activePct} % idle">
          <span class="dev-split__a" style="width:${activePct}%"></span><span class="dev-split__i" style="width:${100 - activePct}%"></span>
        </dd>
        <dd class="dev-stat__sub">${activePct} % joué (frappes, patterns) · ${100 - activePct} % idle (atelier, hors-ligne)</dd>
      </div></dl>`;

    const curves = {};
    for (const f of CURVE_FIELDS) {
      curves[f] = session.run.snapshots.map((s) => [s.t, s[f]]);
      curves[f].push([session.run.tGame, econ[f]]); // point « maintenant », entre deux instantanés
    }

    if (soft && body.querySelector('[data-partie]')) {
      body.querySelector('[data-stats]').innerHTML = statsHtml;
      drawCharts(curves, prev);
      body.querySelector('[data-firsts]').innerHTML = firstsHtml(sum, prev);
      body.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === hooks.timeScale)));
      return;
    }

    body.innerHTML = `<div data-partie>
      <div data-stats>${statsHtml}</div>

      <section class="dev-section">
        <h3>Temps</h3>
        <div class="dev-row">
          <span class="dev-label">Vitesse de l'atelier</span>
          ${[1, 10, 60].map((s) => `<button type="button" class="dev-btn" data-speed="${s}" aria-pressed="${s === hooks.timeScale}">×${s}</button>`).join('')}
        </div>
        <div class="dev-row">
          <span class="dev-label">Sauter</span>
          ${[[600, '+10 min'], [3600, '+1 h'], [8 * 3600, '+8 h']].map(([s, l]) => `<button type="button" class="dev-btn" data-skip="${s}">${l}</button>`).join('')}
          <button type="button" class="dev-btn dev-btn--warn" data-give>+10 min de revenus</button>
        </div>
        <p class="dev-hint">L'accélération ne touche que la production idle ; le rythme des frappes reste réel. Une partie accélérée ou trichée est marquée comme telle dans ses exports.</p>
      </section>

      <section class="dev-section">
        <h3>Courbes</h3>
        <p class="dev-legend">
          <span class="dev-legend__item"><span class="dev-swatch dev-swatch--cur"></span>Partie en cours</span>
          ${prev ? `<span class="dev-legend__item"><span class="dev-swatch dev-swatch--prev"></span>Partie précédente (${esc(new Date(prev.endedAt).toLocaleDateString('fr-FR'))})</span>` : '<span class="dev-legend__item dev-muted">Aucune partie archivée pour comparer</span>'}
        </p>
        <div class="dev-charts" data-charts></div>
      </section>

      <section class="dev-section">
        <h3>Premières fois</h3>
        <div class="dev-table-wrap" data-firsts>${firstsHtml(sum, prev)}</div>
      </section>
    </div>`;

    drawCharts(curves, prev);
    body.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => {
      session.setTimeScale(Number(b.dataset.speed));
      render({ soft: true });
    }));
    body.querySelectorAll('[data-skip]').forEach((b) => b.addEventListener('click', () => {
      session.skipTime(Number(b.dataset.skip));
      toast(`Temps sauté : ${b.textContent}`);
      render({ soft: true });
    }));
    body.querySelector('[data-give]').addEventListener('click', () => {
      const e = session.economy();
      session.givePans(Math.max(100, (e.pps + e.clickGain * tapsPerSecond) * 600));
      toast('♫ ajoutés — partie marquée « triche »');
      render({ soft: true });
    });
  }

  function drawCharts(curves, prev) {
    const host = body.querySelector('[data-charts]');
    if (!host) return;
    const width = Math.min(560, host.clientWidth || 320);
    host.innerHTML = CURVE_FIELDS.map((f) => `
      <figure class="dev-chart">
        <figcaption>${esc(CURVE_TITLES[f])}</figcaption>
        <div class="dev-chart__plot">${chartSvg(f, curves[f], prev?.curves?.[f], width)}<div class="dev-chart__tip" hidden></div></div>
      </figure>`).join('');

    host.querySelectorAll('.dev-chart__plot').forEach((plot) => {
      const svg = plot.querySelector('svg');
      if (!svg) return;
      const tip = plot.querySelector('.dev-chart__tip');
      const cross = svg.querySelector('.dev-chart__cross');
      const field = svg.dataset.field;
      const tMax = Number(svg.dataset.tmax);
      const w = Number(svg.dataset.w);
      const move = (e) => {
        const rect = svg.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * w;
        const t = Math.max(0, Math.min(tMax, ((px - PAD.l) / (w - PAD.l - PAD.r)) * tMax));
        const cur = valueAt(curves[field], t);
        const old = valueAt(prev?.curves?.[field], t);
        cross.setAttribute('x1', px);
        cross.setAttribute('x2', px);
        cross.setAttribute('visibility', 'visible');
        tip.hidden = false;
        tip.innerHTML = `<strong>${esc(duration(t))}</strong><br>En cours : ${esc(num(cur))}${prev ? `<br>Précédente : ${esc(num(old))}` : ''}`;
        const left = Math.min(rect.width - 140, Math.max(0, e.clientX - rect.left + 10));
        tip.style.left = `${left}px`;
      };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerleave', () => {
        tip.hidden = true;
        cross.setAttribute('visibility', 'hidden');
      });
    });
  }

  function firstsHtml(sum, prev) {
    const prevFirsts = new Map((prev?.firsts || []).map((f) => [f.key, f.tGame]));
    if (!sum.firsts.length) return '<p class="dev-empty">Rien encore. Les premiers achats et jalons apparaîtront ici.</p>';
    return `<table class="dev-table">
      <thead><tr><th>Quoi</th><th class="num">Cette partie</th><th class="num">Précédente</th><th class="num">Écart</th></tr></thead>
      <tbody>${sum.firsts.map((r) => {
        const before = prevFirsts.get(r.key);
        const diff = before !== undefined ? r.tGame - before : null;
        const cls = diff === null ? '' : diff < 0 ? 'dev-faster' : diff > 0 ? 'dev-slower' : '';
        return `<tr><td>${esc(r.label)}</td><td class="num">${esc(shortDuration(r.tGame))}</td>
          <td class="num">${before !== undefined ? esc(shortDuration(before)) : '—'}</td>
          <td class="num ${cls}">${diff === null ? '—' : `${diff < 0 ? '−' : '+'}${esc(shortDuration(Math.abs(diff)))}`}</td></tr>`;
      }).join('')}</tbody></table>`;
  }

  // -- Onglet Rentabilité -------------------------------------------------------------------

  function renderRentabilite(soft) {
    const rows = A.listPaybacks({ tapsPerSecond });
    const gainCell = (r) => {
      const parts = [];
      if (r.deltaIdle) parts.push(`+${esc(num(r.deltaIdle))} /s`);
      if (r.deltaClick) parts.push(`+${esc(num(r.deltaClick))} /frappe`);
      return parts.length ? parts.join('<br>') : '—';
    };
    const tableHtml = `<table class="dev-table">
      <thead><tr><th>Achat</th><th class="num">Coût</th><th class="num">Gain</th><th class="num">Retour</th><th class="num">Attente</th></tr></thead>
      <tbody>${rows.map((r) => `<tr class="dev-pay dev-pay--${r.status}">
        <td>${esc(r.label)}<span class="dev-pay__state">${esc(r.status === 'bloque' ? r.reason : STATUS_LABELS[r.status])}</span></td>
        <td class="num">${esc(num(r.cost))}</td>
        <td class="num">${gainCell(r)}</td>
        <td class="num">${esc(shortDuration(r.paybackS))}</td>
        <td class="num">${r.status === 'bloque' ? '—' : esc(shortDuration(r.waitS))}</td></tr>`).join('')}</tbody></table>`;

    if (soft && body.querySelector('[data-pay]')) {
      body.querySelector('[data-pay]').innerHTML = tableHtml;
      return;
    }
    body.innerHTML = `
      <section class="dev-section">
        <div class="dev-row">
          <label class="dev-label" for="dev-tps">Frappes par seconde supposées</label>
          <input id="dev-tps" class="dev-input" type="number" min="0" step="0.5" value="${tapsPerSecond}">
        </div>
        <p class="dev-hint">Retour = coût ÷ (Δ ♫/s + Δ par frappe × frappes/s). Attente = temps avant de pouvoir se l'offrir au rythme actuel.
          Repère d'idle game : le meilleur achat disponible devrait se rembourser entre 30 s (début) et 15 min (fin) ; au-delà, le joueur attend sans rien décider.</p>
      </section>
      <div class="dev-table-wrap" data-pay>${tableHtml}</div>`;
    body.querySelector('#dev-tps').addEventListener('change', (e) => {
      const v = Number(e.target.value);
      tapsPerSecond = Number.isFinite(v) && v >= 0 ? v : A.frappesParDefaut;
      render({ soft: true });
    });
  }

  // -- Onglet Réglages ----------------------------------------------------------------------

  function renderReglages() {
    const n = A.reglages.countActiveOverrides(overrides);
    const globalRows = A.reglages.GLOBAL_TUNABLES.map((g) => {
      const v = overrides.global[g.key];
      return `<div class="dev-field ${v !== undefined && v !== g.origin ? 'is-changed' : ''}">
        <label for="dev-g-${g.key}">${esc(g.label)}</label>
        <span class="dev-origin">origine ${esc(g.origin)}</span>
        <input id="dev-g-${g.key}" class="dev-input" type="number" step="${g.step}" min="${g.min}" max="${g.max}"
          data-global="${g.key}" placeholder="${esc(g.origin)}" value="${v ?? ''}">
      </div>`;
    }).join('');

    const familyRows = A.reglages.FAMILIES.map((f) => {
      const v = overrides.families[f.id];
      return `<div class="dev-field ${v !== undefined && v !== 1 ? 'is-changed' : ''}">
        <label for="dev-f-${f.id}">${esc(f.label)}</label>
        <span class="dev-origin">× prix</span>
        <input id="dev-f-${f.id}" class="dev-input" type="number" step="0.05" min="0.01" data-family="${f.id}" placeholder="1" value="${v ?? ''}">
      </div>`;
    }).join('');

    const groups = A.reglages.FAMILIES.map((f) => {
      const entries = A.reglages.TUNABLES.filter((e) => e.family === f.id);
      const changed = entries.filter((e) => overrides.items[e.key] !== undefined && overrides.items[e.key] !== e.origin).length;
      return `<details class="dev-group">
        <summary>${esc(f.label)} <span class="dev-muted">${entries.length} valeurs${changed ? ` · ${changed} modifiée${changed > 1 ? 's' : ''}` : ''}</span></summary>
        ${entries.map((e) => {
          const v = overrides.items[e.key];
          const id = `dev-i-${e.key.replace(/[^a-z0-9]/gi, '-')}`;
          return `<div class="dev-field ${v !== undefined && v !== e.origin ? 'is-changed' : ''}">
            <label for="${id}">${esc(e.label)}</label>
            <span class="dev-origin">${esc(A.reglages.KIND_LABELS[e.kind])} · origine ${esc(num(e.origin))}</span>
            <input id="${id}" class="dev-input" type="number" step="any" min="0" data-item="${esc(e.key)}" placeholder="${esc(e.origin)}" value="${v ?? ''}">
          </div>`;
        }).join('')}
      </details>`;
    }).join('');

    body.innerHTML = `
      <p class="dev-hint">${n ? `<strong>${n} réglage${n > 1 ? 's' : ''} actif${n > 1 ? 's' : ''}.</strong> ` : ''}Un champ vide = valeur d'origine.
        Le « × prix » d'une famille s'applique par-dessus les valeurs d'item. Les réglages ne s'appliquent qu'en mode dev, sur cet appareil.</p>
      <form data-tuning-form>
        <section class="dev-section"><h3>Leviers globaux</h3>${globalRows}</section>
        <section class="dev-section"><h3>Prix par famille</h3>${familyRows}</section>
        <section class="dev-section"><h3>Valeur par valeur</h3>${groups}</section>
      </form>
      <div class="dev-actions">
        <button type="button" class="dev-btn dev-btn--primary" data-apply-reset>Appliquer et recommencer une partie</button>
        <button type="button" class="dev-btn" data-apply-now>Appliquer à la partie en cours</button>
        <button type="button" class="dev-btn" data-clear>Tout remettre d'origine</button>
      </div>
      <div class="dev-actions">
        <button type="button" class="dev-btn" data-export-tuning>Exporter les réglages</button>
        <label class="dev-btn dev-file">Importer des réglages<input type="file" accept="application/json,.json" data-import hidden></label>
      </div>
      <p class="dev-hint">« Appliquer et recommencer » archive la partie en cours dans l'historique (onglet Données), efface la sauvegarde et relance le jeu avec ces réglages : c'est la façon propre de comparer deux courbes.</p>`;

    body.querySelector('[data-tuning-form]').addEventListener('input', (e) => {
      const field = e.target.closest('.dev-field');
      if (!field) return;
      field.classList.toggle('is-changed', e.target.value !== '' && e.target.value !== e.target.placeholder);
    });
    body.querySelector('[data-apply-now]').addEventListener('click', () => {
      const next = readForm();
      if (!next) return;
      overrides = A.reglages.applyOverrides(next);
      writeJson(A.cles.tuning, overrides);
      session.noteTuningChange(overrides);
      toast('Réglages appliqués à la partie en cours (marquée « réglée en cours »)');
      renderReglages();
      renderBadges();
    });
    body.querySelector('[data-apply-reset]').addEventListener('click', () => {
      const next = readForm();
      if (!next) return;
      if (!window.confirm('Archiver la partie en cours et recommencer avec ces réglages ?')) return;
      const { overrides: clean } = A.reglages.sanitizeOverrides(next);
      writeJson(A.cles.tuning, clean);
      restartGame();
    });
    body.querySelector('[data-clear]').addEventListener('click', () => {
      body.querySelectorAll('[data-tuning-form] input').forEach((i) => { i.value = ''; });
      body.querySelectorAll('.dev-field.is-changed').forEach((f) => f.classList.remove('is-changed'));
      toast('Formulaire remis à l\'origine — choisissez comment l\'appliquer');
    });
    body.querySelector('[data-export-tuning]').addEventListener('click', () => {
      const next = readForm() || overrides;
      download(`panidle-reglages-${stamp()}.json`, 'application/json', JSON.stringify(withLabels(next), null, 2));
    });
    body.querySelector('[data-import]').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { overrides: imported, rejected } = A.reglages.sanitizeOverrides(JSON.parse(await file.text()));
        overrides = imported;
        writeJson(A.cles.tuning, overrides);
        renderReglages();
        toast(`Réglages importés dans le formulaire${rejected.length ? ` (${rejected.length} valeur(s) ignorée(s))` : ''} — appliquez-les`);
      } catch {
        toast('Fichier illisible : ce n\'est pas un JSON de réglages');
      }
    });
  }

  /** Lit le formulaire ; null (et message) si une valeur est invalide. */
  function readForm() {
    const next = A.reglages.emptyOverrides();
    let bad = null;
    body.querySelectorAll('[data-global]').forEach((i) => {
      if (i.value === '') return;
      const v = Number(i.value);
      if (!Number.isFinite(v) || v < 0) bad = bad || i;
      else next.global[i.dataset.global] = v;
    });
    body.querySelectorAll('[data-family]').forEach((i) => {
      if (i.value === '') return;
      const v = Number(i.value);
      if (!Number.isFinite(v) || v <= 0) bad = bad || i;
      else if (v !== 1) next.families[i.dataset.family] = v;
    });
    body.querySelectorAll('[data-item]').forEach((i) => {
      if (i.value === '') return;
      const v = Number(i.value);
      if (!Number.isFinite(v) || v < 0) bad = bad || i;
      else if (v !== A.reglages.getTunable(i.dataset.item)?.origin) next.items[i.dataset.item] = v;
    });
    if (bad) {
      bad.closest('details')?.setAttribute('open', '');
      bad.focus();
      toast('Valeur invalide : un nombre positif est attendu');
      return null;
    }
    return next;
  }

  /** Ajoute libellés et valeurs d'origine à un export : lisible sans le code sous les yeux. */
  function withLabels(o) {
    return {
      ...o,
      version: A.reglages.TUNING_FORMAT_VERSION,
      _lisible: Object.entries(o.items || {}).map(([key, value]) => {
        const e = A.reglages.getTunable(key);
        return { key, libelle: e?.label, origine: e?.origin, valeur: value };
      }),
    };
  }

  // -- Onglet Données -----------------------------------------------------------------------

  function renderDonnees() {
    const history = A.historique();
    body.innerHTML = `
      <section class="dev-section">
        <h3>Exporter la partie en cours</h3>
        <div class="dev-actions">
          <button type="button" class="dev-btn dev-btn--primary" data-export="json">Partie complète (JSON)</button>
          <button type="button" class="dev-btn" data-export="snapshots">Courbes (CSV)</button>
          <button type="button" class="dev-btn" data-export="events">Événements (CSV)</button>
          <button type="button" class="dev-btn" data-copy>Copier le résumé</button>
        </div>
        <p class="dev-hint">Le JSON contient tout : résumé, événements, instantanés toutes les 5 s, réglages actifs, historique et sauvegarde du jeu. Les CSV s'ouvrent dans un tableur.</p>
      </section>

      <section class="dev-section">
        <h3>Historique des parties (${history.length})</h3>
        ${history.length ? `<div class="dev-table-wrap"><table class="dev-table">
          <thead><tr><th>Fin</th><th class="num">Temps de jeu</th><th class="num">♫ gagnés</th><th class="num">Part jouée</th><th class="num">Achats</th><th>Réglages</th><th>Drapeaux</th></tr></thead>
          <tbody>${history.map((h) => `<tr>
            <td>${esc(new Date(h.endedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}</td>
            <td class="num">${esc(duration(h.tGame))}</td><td class="num">${esc(num(h.earned))}</td>
            <td class="num">${Math.round((h.shareActive || 0) * 100)} %</td><td class="num">${h.purchases}</td>
            <td>${A.reglages.countActiveOverrides(h.tuning) || '—'}</td>
            <td>${esc([h.partial && 'partielle', h.flags?.accelerated && 'accélérée', h.flags?.tuningChangedMidRun && 'réglée en cours', h.flags?.cheated && 'triche'].filter(Boolean).join(', ') || '—')}</td>
          </tr>`).join('')}</tbody></table></div>
          <div class="dev-actions">
            <button type="button" class="dev-btn" data-export="history">Exporter l'historique (JSON)</button>
            <button type="button" class="dev-btn dev-btn--warn" data-clear-history>Vider l'historique</button>
          </div>` : '<p class="dev-empty">Aucune partie archivée. « Nouvelle partie » ci-dessous archive celle en cours.</p>'}
      </section>

      <section class="dev-section">
        <h3>Nouvelle partie</h3>
        <p class="dev-hint">Archive la partie en cours (résumé et courbes) puis efface la sauvegarde. Les réglages actifs sont conservés. Pensez à exporter d'abord si vous voulez le détail complet.</p>
        <div class="dev-actions">
          <button type="button" class="dev-btn dev-btn--warn" data-new-run>Archiver et recommencer</button>
          <button type="button" class="dev-btn" data-disable>Quitter le mode dev</button>
        </div>
      </section>`;

    body.querySelectorAll('[data-export]').forEach((b) => b.addEventListener('click', () => exportData(b.dataset.export)));
    body.querySelector('[data-copy]').addEventListener('click', async () => {
      const text = JSON.stringify(session.summary(), null, 2);
      try {
        await navigator.clipboard.writeText(text);
        toast('Résumé copié');
      } catch {
        window.prompt('Copiez le résumé :', text);
      }
    });
    body.querySelector('[data-clear-history]')?.addEventListener('click', () => {
      if (!window.confirm('Vider tout l\'historique des parties ?')) return;
      removeKey(A.cles.history);
      renderDonnees();
    });
    body.querySelector('[data-new-run]').addEventListener('click', () => {
      if (!window.confirm('Archiver la partie en cours et recommencer à zéro ?')) return;
      restartGame();
    });
    body.querySelector('[data-disable]').addEventListener('click', () => {
      writeJson(A.cles.enabled, false);
      const url = new URL(location.href);
      url.searchParams.delete('dev');
      location.href = url.toString();
    });
  }

  function exportData(kind) {
    const s = stamp();
    if (kind === 'json') {
      const payload = {
        format: 'panidle-dev-export',
        version: 1,
        exportedAt: new Date().toISOString(),
        summary: session.summary(),
        tuning: withLabels(overrides),
        run: session.run,
        history: A.historique(),
        save: A.etat(),
      };
      download(`panidle-partie-${s}.json`, 'application/json', JSON.stringify(payload, null, 2));
    } else if (kind === 'snapshots') {
      download(`panidle-courbes-${s}.csv`, 'text/csv;charset=utf-8', `﻿${snapshotsToCsv(session.run)}`);
    } else if (kind === 'events') {
      download(`panidle-evenements-${s}.csv`, 'text/csv;charset=utf-8', `﻿${eventsToCsv(session.run)}`);
    } else if (kind === 'history') {
      download(`panidle-historique-${s}.json`, 'application/json', JSON.stringify(A.historique(), null, 2));
    }
  }

  function restartGame() {
    session.archiveAndReset();
    location.reload();
  }

  return { session, open: () => setOpen(true) };
}
