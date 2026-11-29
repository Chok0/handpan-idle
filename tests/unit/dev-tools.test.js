// Mode dev : registre de réglages, enregistreur de partie, tableau de rentabilité.
// Ces outils servent à équilibrer le jeu : s'ils mentent (réglage appliqué deux fois, retour
// sur investissement faux, CSV cassé), ils font prendre de mauvaises décisions d'équilibrage.
import { describe, it, expect, afterEach } from 'vitest';
import {
  TUNABLES,
  applyOverrides,
  restoreOrigins,
  sanitizeOverrides,
  effectiveValue,
  countActiveOverrides,
  getTunable,
} from '../../src/dev/tunables.js';
import { RUNTIME_TUNING } from '../../src/data/tuning-runtime.js';
import { TOOLS, EMPLOYEE_TIERS } from '../../src/data/balance-constants.js';
import { createDefaultState } from '../../src/engine/state.js';
import { productionPerSecond, computeClickGain } from '../../src/engine/production.js';
import { cost } from '../../src/engine/economy.js';
import * as R from '../../src/dev/recorder.js';
import { listPaybacks } from '../../src/dev/payback.js';

afterEach(() => restoreOrigins());

describe('Réglages (tunables)', () => {
  it('capture les valeurs d\'origine et couvre toutes les familles', () => {
    expect(getTunable('outils.marteau.baseCost').origin).toBe(TOOLS.marteau.baseCost);
    const families = new Set(TUNABLES.map((t) => t.family));
    for (const f of ['outils', 'employes', 'batiments', 'machines', 'handpans', 'percussions', 'ameliorateurs', 'patterns', 'generiques', 'ultime']) {
      expect(families.has(f)).toBe(true);
    }
    expect(new Set(TUNABLES.map((t) => t.key)).size).toBe(TUNABLES.length); // clés uniques
  });

  it('écrit les surcharges dans les tables de données, que le moteur relit', () => {
    applyOverrides({ items: { 'outils.marteau.baseCost': 40 } });
    expect(TOOLS.marteau.baseCost).toBe(40);
    const state = createDefaultState();
    expect(cost(TOOLS.marteau.baseCost, state.tools.marteau)).toBe(40);
  });

  it('applique le × prix de famille aux coûts seulement, par-dessus la valeur d\'item', () => {
    applyOverrides({ families: { employes: 0.5 }, items: { 'employes.apprenti.directCost': 300 } });
    const apprenti = EMPLOYEE_TIERS.find((e) => e.id === 'apprenti');
    expect(apprenti.directCost).toBe(150); // 300 × 0.5
    expect(apprenti.interval).toBe(getTunable('employes.apprenti.interval').origin); // pas un coût
  });

  it('est idempotent : appliquer deux fois ne multiplie pas deux fois', () => {
    const o = { families: { outils: 2 } };
    applyOverrides(o);
    applyOverrides(o);
    expect(TOOLS.marteau.baseCost).toBe(getTunable('outils.marteau.baseCost').origin * 2);
  });

  it('les leviers globaux passent par RUNTIME_TUNING et changent production et clic', () => {
    const state = createDefaultState();
    state.employees.apprenti = 2;
    const pps = productionPerSecond(state);
    const click = computeClickGain(state);
    applyOverrides({ global: { idleMult: 3, activeMult: 2, costGrowth: 1.2 } });
    expect(productionPerSecond(state)).toBeCloseTo(pps * 3);
    expect(computeClickGain(state)).toBeCloseTo(click * 2);
    expect(cost(100, 1)).toBe(120);
    restoreOrigins();
    expect(RUNTIME_TUNING).toEqual({ costGrowth: null, idleMult: 1, activeMult: 1 });
  });

  it('écarte les clés inconnues et les valeurs invalides sans planter', () => {
    const { overrides, rejected } = sanitizeOverrides({
      global: { costGrowth: 9, nope: 2 },
      families: { outils: -1, inconnue: 2 },
      items: { 'outils.marteau.baseCost': 'abc', 'x.y.z': 3, 'outils.marteau.bonusPerUnit': 2 },
    });
    expect(overrides.global.costGrowth).toBe(3); // borné au max
    expect(overrides.items).toEqual({ 'outils.marteau.bonusPerUnit': 2 });
    expect(rejected).toEqual(expect.arrayContaining(['global.nope', 'families.outils', 'families.inconnue', 'items.x.y.z']));
    expect(() => sanitizeOverrides(null)).not.toThrow();
  });

  it('les coûts effectifs restent entiers', () => {
    const e = getTunable('outils.marteau.baseCost');
    expect(Number.isInteger(effectiveValue(e, { families: { outils: 1.37 }, items: {} }))).toBe(true);
  });

  it('compte les réglages actifs (ignore ceux égaux à l\'origine)', () => {
    const origin = getTunable('outils.marteau.baseCost').origin;
    expect(countActiveOverrides({ global: { idleMult: 1 }, families: { outils: 1 }, items: { 'outils.marteau.baseCost': origin } })).toBe(0);
    expect(countActiveOverrides({ global: { idleMult: 2 }, families: { outils: 1.5 }, items: {} })).toBe(2);
  });
});

describe('Enregistreur de partie', () => {
  it('cumule temps de jeu, gains actifs et idle, et calcule la part jouée', () => {
    const run = R.createRun({ nowMs: 0 });
    R.recordTick(run, 10, 50);
    R.recordClick(run, 30);
    R.recordPattern(run, { id: 'p', gain: 20, precision: 0.9 });
    const s = R.summarizeRun(run);
    expect(s.tGame).toBe(10);
    expect(s.earned).toBe(100);
    expect(s.shareActive).toBe(0.5);
  });

  it('fusionne les achats en rafale et garde la première fois de chaque achat', () => {
    const run = R.createRun();
    R.recordTick(run, 5, 0);
    R.recordPurchase(run, { key: 'buyTool:marteau', spent: 10, label: 'Marteau' });
    R.recordTick(run, 1, 0);
    R.recordPurchase(run, { key: 'buyTool:marteau', spent: 12, label: 'Marteau' });
    R.recordTick(run, 10, 0);
    R.recordPurchase(run, { key: 'buyTool:marteau', spent: 14, label: 'Marteau' });
    const achats = run.events.filter((e) => e.type === 'achat');
    expect(achats).toHaveLength(2);
    expect(achats[0]).toMatchObject({ count: 2, spent: 22 });
    expect(run.firsts['buyTool:marteau']).toBe(5);
    expect(R.summarizeRun(run).firsts[0]).toMatchObject({ key: 'buyTool:marteau', label: 'Marteau', tGame: 5 });
  });

  it('le hors-ligne compte dans le temps de jeu et dans la part idle', () => {
    const run = R.createRun();
    R.recordOffline(run, { seconds: 3600, earned: 900 });
    R.recordClick(run, 100);
    const s = R.summarizeRun(run);
    expect(s.tGame).toBe(3600);
    expect(s.tOffline).toBe(3600);
    expect(s.shareIdle).toBe(0.9);
  });

  it('détecte les puissances de 10 franchies', () => {
    expect(R.crossedPowersOfTen(50, 1500)).toEqual([2, 3]);
    expect(R.crossedPowersOfTen(1500, 1600)).toEqual([]);
    expect(R.crossedPowersOfTen(0, 99)).toEqual([]);
  });

  it('borne le nombre d\'instantanés en gardant le premier et le dernier', () => {
    const run = R.createRun({ nowMs: 0 });
    for (let i = 0; i <= R.MAX_SNAPSHOTS + 10; i++) {
      run.tGame = i;
      R.recordSnapshot(run, { handpans: i, totalMade: i, pps: 1, clickGain: 1, employees: 0 }, i * 1000);
    }
    expect(run.snapshots.length).toBeLessThanOrEqual(R.MAX_SNAPSHOTS);
    expect(run.snapshots[0].t).toBe(0);
    expect(run.snapshots[run.snapshots.length - 1].t).toBe(R.MAX_SNAPSHOTS + 10);
  });

  it('produit des CSV avec en-tête et cellules échappées', () => {
    const run = R.createRun({ nowMs: 0 });
    R.recordSnapshot(run, { handpans: 1, totalMade: 2, pps: 3, clickGain: 4, employees: 0 }, 0);
    R.recordMilestone(run, { id: 'x', label: 'Un, « deux »' });
    const snaps = R.snapshotsToCsv(run).split('\n');
    expect(snaps[0]).toBe(R.SNAPSHOT_COLUMNS.join(','));
    expect(snaps).toHaveLength(2);
    expect(R.eventsToCsv(run)).toContain('"Un, « deux »"');
  });

  it('archive une partie avec des courbes compactes', () => {
    const run = R.createRun({ nowMs: 0 });
    for (let i = 0; i < 200; i++) {
      run.tGame = i;
      R.recordSnapshot(run, { handpans: i, totalMade: i * 10, pps: i, clickGain: 1, employees: 0 }, i * 1000);
    }
    const a = R.archiveRun(run, { tuning: { items: {} }, endedAt: 5 });
    expect(a.curves.totalMade).toHaveLength(48);
    expect(a.curves.totalMade[47]).toEqual([199, 1990]);
    expect(a.endedAt).toBe(5);
  });
});

describe('Tableau de rentabilité', () => {
  it('calcule un temps de retour cohérent pour un employé', () => {
    const state = createDefaultState();
    state.handpans = 1000;
    const rows = listPaybacks(state, { tapsPerSecond: 0 });
    const apprenti = rows.find((r) => r.key === 'buyEmployeeDirect:apprenti');
    expect(apprenti.status).toBe('ok');
    expect(apprenti.deltaIdle).toBeCloseTo(0.1); // 1 pan / 10 s
    expect(apprenti.paybackS).toBeCloseTo(apprenti.cost / 0.1);
  });

  it('ne modifie pas l\'état réel', () => {
    const state = createDefaultState();
    state.handpans = 1e9;
    const before = JSON.stringify(state);
    listPaybacks(state);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('signale les achats bloqués avec leur raison, et masque ceux déjà possédés', () => {
    const state = createDefaultState();
    const rows = listPaybacks(state);
    expect(rows.find((r) => r.key === 'buyTool:marteau')).toMatchObject({ status: 'bloque', reason: 'aucun employé' });
    expect(rows.find((r) => r.key === 'unlockMasterPan:kurd9')).toBeUndefined(); // pan de départ
  });

  it('trie du plus rentable au moins rentable', () => {
    const state = createDefaultState();
    state.employees.apprenti = 2;
    state.handpans = 1e6;
    const paybacks = listPaybacks(state).map((r) => r.paybackS).filter((p) => p !== null);
    expect(paybacks).toEqual([...paybacks].sort((a, b) => a - b));
  });
});
