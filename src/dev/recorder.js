// Enregistreur de partie du mode dev — pur, sans DOM ni stockage (voir storage.js).
//
// Une « partie » (run) = tout ce qui se passe entre deux remises à zéro. On y garde :
//   - des ÉVÉNEMENTS (achats, patterns, jalons, retours hors-ligne, réglages, triches) ;
//   - des INSTANTANÉS réguliers de l'économie (stock, ♫/s, gain par frappe, cumuls) ;
//   - des COMPTEURS cumulés (gains actifs / idle / patterns / hors-ligne, frappes).
//
// Deux horloges :
//   - `tGame` : secondes de jeu, accélération du temps et hors-ligne compris. C'est elle qui
//     sert à comparer deux parties (« le Garage arrive à 42 min de jeu »).
//   - `tReal` : millisecondes réelles écoulées depuis le début de la partie (mur).
export const RUN_FORMAT_VERSION = 1;
export const MAX_SNAPSHOTS = 3000;
export const MAX_EVENTS = 4000;
// Deux achats identiques à moins de 2 s de jeu l'un de l'autre sont fusionnés (achat en rafale).
const MERGE_WINDOW_S = 2;

export function createRun({ nowMs = Date.now(), tuning = null, partial = false, appVersion = null } = {}) {
  return {
    version: RUN_FORMAT_VERSION,
    id: `run-${nowMs.toString(36)}`,
    startedAt: nowMs,
    partial, // vrai si le mode dev a été activé en cours de partie : le début manque
    appVersion,
    tuningAtStart: tuning,
    flags: { tuningChangedMidRun: false, accelerated: false, cheated: false },
    tGame: 0,
    tOffline: 0,
    totals: { activeGain: 0, patternGain: 0, idleGain: 0, offlineGain: 0, clicks: 0, patterns: 0, purchases: 0, spent: 0 },
    firsts: {}, // clé d'achat -> tGame du premier achat (jalons « premier X »)
    events: [],
    snapshots: [],
  };
}

function pushEvent(run, ev) {
  run.events.push(ev);
  if (run.events.length > MAX_EVENTS) {
    // On garde le début (les jalons précoces sont les plus informatifs) et la fin récente.
    const keepHead = Math.floor(MAX_EVENTS / 4);
    run.events.splice(keepHead, run.events.length - MAX_EVENTS);
  }
}

export function recordTick(run, dtSeconds, gained) {
  run.tGame += dtSeconds;
  run.totals.idleGain += gained || 0;
}

export function recordClick(run, gain) {
  run.totals.clicks += 1;
  run.totals.activeGain += gain || 0;
}

export function recordPattern(run, { id, gain, precision }) {
  run.totals.patterns += 1;
  run.totals.patternGain += gain || 0;
  pushEvent(run, { t: round(run.tGame), type: 'pattern', id, gain: round(gain), precision: round(precision, 3) });
}

/** `key` identifie l'objet acheté (ex. « buyTool:marteau ») ; `spent` = ♫ réellement dépensés. */
export function recordPurchase(run, { key, spent, label }) {
  run.totals.purchases += 1;
  run.totals.spent += spent || 0;
  if (run.firsts[key] === undefined) run.firsts[key] = round(run.tGame);

  const last = run.events[run.events.length - 1];
  if (last && last.type === 'achat' && last.key === key && run.tGame - last.tEnd <= MERGE_WINDOW_S) {
    last.count += 1;
    last.spent = round(last.spent + (spent || 0));
    last.tEnd = round(run.tGame);
    return;
  }
  pushEvent(run, { t: round(run.tGame), tEnd: round(run.tGame), type: 'achat', key, label, count: 1, spent: round(spent) });
}

export function recordOffline(run, { seconds, earned }) {
  run.tGame += seconds;
  run.tOffline += seconds;
  run.totals.offlineGain += earned || 0;
  pushEvent(run, { t: round(run.tGame), type: 'hors-ligne', seconds: round(seconds), gain: round(earned) });
}

export function recordMilestone(run, { id, label }) {
  if (run.firsts[id] === undefined) run.firsts[id] = round(run.tGame);
  pushEvent(run, { t: round(run.tGame), type: 'jalon', id, label });
}

export function recordTuningChange(run, tuning) {
  run.flags.tuningChangedMidRun = true;
  pushEvent(run, { t: round(run.tGame), type: 'réglage', tuning });
}

export function recordCheat(run, { label }) {
  run.flags.cheated = true;
  pushEvent(run, { t: round(run.tGame), type: 'triche', label });
}

/** Saut de temps ou accélération : la partie reste valable mais n'est plus « en temps réel ». */
export function recordAcceleration(run, { label }) {
  run.flags.accelerated = true;
  pushEvent(run, { t: round(run.tGame), type: 'temps', label });
}

/**
 * Courbe compacte d'une métrique (≤ n points, échantillonnés sur `t`) : ce qu'on garde d'une
 * partie archivée pour la superposer à la suivante sans stocker tous ses instantanés.
 */
export function compactCurve(snapshots, field, n = 48) {
  if (!snapshots.length) return [];
  if (snapshots.length <= n) return snapshots.map((s) => [s.t, s[field]]);
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = snapshots[Math.round((i * (snapshots.length - 1)) / (n - 1))];
    out.push([s.t, s[field]]);
  }
  return out;
}

export const CURVE_FIELDS = ['totalMade', 'pps', 'clickGain'];

/** Résumé + courbes compactes : l'entrée d'historique d'une partie terminée. */
export function archiveRun(run, { tuning = null, endedAt = Date.now() } = {}) {
  const curves = {};
  for (const f of CURVE_FIELDS) curves[f] = compactCurve(run.snapshots, f);
  return { ...summarizeRun(run), endedAt, tuning, curves };
}

/** `econ` : lecture instantanée de l'économie, fournie par l'appelant (voir panel.js). */
export function recordSnapshot(run, econ, nowMs = Date.now()) {
  run.snapshots.push({
    t: round(run.tGame),
    tReal: Math.round((nowMs - run.startedAt) / 1000),
    handpans: round(econ.handpans),
    totalMade: round(econ.totalMade),
    pps: round(econ.pps, 3),
    clickGain: round(econ.clickGain, 3),
    employees: econ.employees,
    clicks: run.totals.clicks,
    activeGain: round(run.totals.activeGain),
    patternGain: round(run.totals.patternGain),
    idleGain: round(run.totals.idleGain + run.totals.offlineGain),
  });
  if (run.snapshots.length > MAX_SNAPSHOTS) downsampleSnapshots(run);
}

/** Divise par deux la résolution en gardant le premier et le dernier instantané. */
export function downsampleSnapshots(run) {
  const s = run.snapshots;
  const last = s[s.length - 1];
  run.snapshots = s.filter((_, i) => i % 2 === 0);
  if (run.snapshots[run.snapshots.length - 1] !== last) run.snapshots.push(last);
}

/** Jalons de stock « à vie » : 100, 1K, 10K… Retourne ceux franchis entre deux valeurs. */
export function crossedPowersOfTen(before, after) {
  const out = [];
  if (!(after > before)) return out;
  const start = Math.max(2, Math.floor(Math.log10(Math.max(1, before))) + 1);
  for (let k = start; Math.pow(10, k) <= after; k++) out.push(k);
  return out;
}

/** Résumé lisible d'une partie : ce qu'on compare d'une partie à l'autre. */
export function summarizeRun(run) {
  const t = run.totals;
  const earnedActive = t.activeGain + t.patternGain;
  const earnedIdle = t.idleGain + t.offlineGain;
  const earned = earnedActive + earnedIdle;
  const last = run.snapshots[run.snapshots.length - 1] || null;
  const labels = new Map();
  for (const e of run.events) {
    const k = e.type === 'achat' ? e.key : e.type === 'jalon' ? e.id : null;
    if (k && !labels.has(k)) labels.set(k, e.label);
  }
  const firsts = Object.entries(run.firsts)
    .map(([key, tGame]) => ({ key, label: labels.get(key) || key, tGame }))
    .sort((a, b) => a.tGame - b.tGame);
  return {
    id: run.id,
    startedAt: run.startedAt,
    partial: run.partial,
    flags: { ...run.flags },
    tGame: round(run.tGame),
    tOffline: round(run.tOffline),
    earned: round(earned),
    shareActive: earned > 0 ? round(earnedActive / earned, 3) : 0,
    shareIdle: earned > 0 ? round(earnedIdle / earned, 3) : 0,
    clicks: t.clicks,
    patterns: t.patterns,
    purchases: t.purchases,
    spent: round(t.spent),
    final: last ? { pps: last.pps, clickGain: last.clickGain, totalMade: last.totalMade } : null,
    firsts,
  };
}

// -- Export CSV -----------------------------------------------------------------------------

function csvCell(v) {
  if (v === null || v === undefined) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows, columns) {
  const lines = [columns.join(',')];
  for (const r of rows) lines.push(columns.map((c) => csvCell(r[c])).join(','));
  return lines.join('\n');
}

export const SNAPSHOT_COLUMNS = [
  't', 'tReal', 'handpans', 'totalMade', 'pps', 'clickGain', 'employees',
  'clicks', 'activeGain', 'patternGain', 'idleGain',
];
export const EVENT_COLUMNS = ['t', 'type', 'key', 'id', 'label', 'count', 'spent', 'gain', 'precision', 'seconds', 'tuning'];

export function snapshotsToCsv(run) {
  return toCsv(run.snapshots, SNAPSHOT_COLUMNS);
}

export function eventsToCsv(run) {
  return toCsv(run.events, EVENT_COLUMNS);
}

function round(v, digits = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return v;
  const f = Math.pow(10, digits);
  return Math.round(v * f) / f;
}
