// Mode dev de la V2 : registre de réglages sur economie.js, session d'enregistrement autour du
// MoteurV2, rentabilité calculée avec le catalogue d'achats partagé. Mêmes onglets que la V1.
import * as E from '../../data/v2/economie.js';
import { creerRegistre, entree } from '../../dev/registre.js';
import { DEV_KEYS, readJson, writeJson, removeKey, loadHistory, pushHistory, resolveDevEnabled } from '../../dev/storage.js';
import * as R from '../../dev/recorder.js';
import { listerOffres } from '../engine/offres.js';

export const CLES_V2 = {
  enabled: DEV_KEYS.enabled, // un seul interrupteur « mode dev » par appareil
  tuning: 'panidle_v2_dev_tuning',
  run: 'panidle_v2_dev_run',
  history: 'panidle_v2_dev_history',
};

// -- Registre des réglages ------------------------------------------------------------------

function construireRegistre() {
  const e = [];
  E.LIEUX_JEU.slice(1).forEach((l) => {
    e.push(entree('jeu', l.id, `${l.nom} — prix`, 'cost', l, 'cout'));
    e.push(entree('jeu', l.id, `${l.nom} — × audience`, 'effect', l, 'audience'));
    e.push(entree('jeu', l.id, `${l.nom} — × demande`, 'effect', l, 'demande'));
  });
  E.LIEUX_PROD.forEach((l, i) => {
    if (i > 0) e.push(entree('prod', l.id, `${l.nom} — prix`, 'cost', l, 'cout'));
    e.push(entree('prod', l.id, `${l.nom} — × production`, 'effect', l, 'mult'));
    e.push(entree('prod', l.id, `${l.nom} — employés max`, 'cap', l, 'plafond'));
    e.push(entree('prod', l.id, `${l.nom} — hors-ligne (0.1 = 10 %)`, 'rate', l, 'horsLigne'));
    e.push(entree('prod', l.id, `${l.nom} — × prix des lieux de jeu`, 'rate', l, 'remiseJeu'));
  });
  for (const a of E.AUTOCLICKERS) {
    e.push(entree('atelier', a.id, `${a.nom} — prix de base`, 'cost', a, 'coutBase'));
    e.push(entree('atelier', a.id, `${a.nom} — frappes/s`, 'effect', a, 'frappesParS'));
  }
  for (const x of E.EMPLOYES) {
    e.push(entree('atelier', x.id, `${x.nom} — prix de base`, 'cost', x, 'coutBase'));
    e.push(entree('atelier', x.id, `${x.nom} — bonus (0.1 = +10 %)`, 'rate', x, 'bonus'));
  }
  for (const q of E.EQUIPEMENTS) {
    e.push(entree('atelier', q.id, `${q.nom} — prix`, 'cost', q, 'cout'));
    e.push(entree('atelier', q.id, `${q.nom} — × production`, 'effect', q, 'mult'));
  }
  E.EMPLACEMENTS.forEach((_, i) => e.push(entree('atelier', `slot${i + 3}`, `${i + 3}e emplacement — prix`, 'cost', E.EMPLACEMENTS, i)));
  E.GAMMES.slice(1).forEach((g) => e.push(entree('conception', g.id, `Gamme ${g.nom} — prix`, 'cost', g, 'cout')));
  E.TONALITES.slice(1).forEach((t) => e.push(entree('conception', t.id, `Tonalité ${t.nom} — prix`, 'cost', t, 'cout')));
  e.push(entree('music', 'metronome', 'Métronome — prix', 'cost', E.METRONOME, 'cout'));
  e.push(entree('music', 'metronome', 'Métronome — × en rythme', 'effect', E.METRONOME, 'bonusEnRythme'));
  for (const a of E.ACCOMPAGNATEURS) {
    e.push(entree('music', a.id, `${a.nom} — prix`, 'cost', a, 'cout'));
    e.push(entree('music', a.id, `${a.nom} — bonus (0.1 = +10 %)`, 'rate', a, 'bonus'));
  }
  for (const [n, niv] of Object.entries(E.NIVEAUX_PATTERN)) {
    e.push(entree('studio', `niveau${n}`, `Patterns niveau ${n} — × par note`, 'effect', niv, 'mult'));
    e.push(entree('studio', `niveau${n}`, `Patterns niveau ${n} — recharge (s)`, 'time', niv, 'rechargeS'));
  }
  for (const p of E.PATTERNS) e.push(entree('studio', p.id, `${p.nom} — prix`, 'cost', p, 'cout'));
  for (const m of E.MORCEAUX) {
    if (m.type === 'jeu') e.push(entree('studio', m.id, `${m.nom} — secondes de gain`, 'time', m, 'dureeGainS'));
    else e.push(entree('studio', m.id, `${m.nom} — × atelier`, 'effect', m, 'boost'));
    e.push(entree('studio', m.id, `${m.nom} — recharge (s)`, 'time', m, 'rechargeS'));
  }
  return creerRegistre({
    entrees: e,
    familles: [
      { id: 'jeu', label: 'Lieux de jeu' },
      { id: 'prod', label: 'Lieux de production' },
      { id: 'atelier', label: 'Atelier' },
      { id: 'conception', label: 'Conception' },
      { id: 'music', label: 'Music Shop' },
      { id: 'studio', label: 'Studio' },
    ],
    globaux: [
      { key: 'croissancePrix', label: 'Croissance des prix des exemplaires (base × taux^n)', origin: E.CROISSANCE_PRIX, min: 1, max: 3, step: 0.01 },
      { key: 'multIdle', label: '× Production idle (hors-ligne compris)', origin: 1, min: 0, max: 1000, step: 0.1 },
      { key: 'multActif', label: '× Gains en jouant (frappes, patterns, morceaux)', origin: 1, min: 0, max: 1000, step: 0.1 },
    ],
    ecrireGlobal: (k, v) => { E.REGLAGE_DEV[k] = v; },
    reinitGlobaux: () => Object.assign(E.REGLAGE_DEV, { croissancePrix: null, multIdle: 1, multActif: 1 }),
  });
}

export const REGISTRE_V2 = construireRegistre();

/** Avant le chargement de la partie : applique les réglages enregistrés si le mode dev est actif. */
export function bootDevV2() {
  const hooks = { timeScale: 1 };
  if (!resolveDevEnabled()) return { enabled: false, hooks, overrides: REGISTRE_V2.emptyOverrides() };
  const { overrides } = REGISTRE_V2.sanitizeOverrides(readJson(CLES_V2.tuning, null));
  REGISTRE_V2.applyOverrides(overrides);
  return { enabled: true, hooks, overrides };
}

// -- Rentabilité --------------------------------------------------------------------------

const FAMILLE_ASSIGNABLE = new Set(['accompagnateur', 'métronome']);

export function rentabiliteV2(moteur, { tapsPerSecond = 2.5 } = {}) {
  const etat = moteur.etat;
  const ppsAvant = E.productionIdle(etat);
  const clicAvant = E.gainFrappe(etat);
  const revenu = ppsAvant + clicAvant * tapsPerSecond;
  const lignes = [];
  for (const o of listerOffres(etat)) {
    if (o.statut === 'possede') continue;
    if (o.statut !== 'dispo') {
      lignes.push({ key: o.cle, label: o.nom, family: o.famille, cost: o.prix, status: 'bloque', reason: o.raison || o.statut, deltaIdle: 0, deltaClick: 0, deltaPerSecond: 0, paybackS: null, waitS: null });
      continue;
    }
    const sim = structuredClone(etat);
    o.appliquer(sim);
    if (o.famille === 'emplacement') sim.sac.push(null);
    const id = o.cle.split(':').pop();
    if ((FAMILLE_ASSIGNABLE.has(o.famille) || o.famille.startsWith('pattern')) && sim.sac.includes(null)) sim.sac[sim.sac.indexOf(null)] = id;
    const deltaIdle = E.productionIdle(sim) - ppsAvant;
    const deltaClick = E.gainFrappe(sim) - clicAvant;
    const deltaPerSecond = deltaIdle + deltaClick * tapsPerSecond;
    const ok = etat.pans >= o.prix;
    lignes.push({
      key: o.cle, label: o.nom, family: o.famille, cost: o.prix, status: ok ? 'ok' : 'cher',
      deltaIdle, deltaClick, deltaPerSecond,
      paybackS: deltaPerSecond > 0 ? o.prix / deltaPerSecond : null,
      waitS: ok ? 0 : revenu > 0 ? (o.prix - etat.pans) / revenu : Infinity,
    });
  }
  return lignes.sort((a, b) => (a.paybackS ?? Infinity) - (b.paybackS ?? Infinity) || a.cost - b.cost);
}

// -- Session d'enregistrement ---------------------------------------------------------------

export class SessionV2 {
  constructor({ moteur, hooks, offlineReport, getTuning }) {
    this.moteur = moteur;
    this.engine = moteur;
    this.hooks = hooks;
    this.getTuning = getTuning;
    this.run = this._charger();
    if (offlineReport?.earned > 0) R.recordOffline(this.run, { seconds: offlineReport.cappedSeconds, earned: offlineReport.earned });
    this._envelopper();
    this.snapshot();
    this._timer = setInterval(() => this.snapshot(), 5000);
    this._cacher = () => this.persist();
    window.addEventListener('beforeunload', this._cacher);
    document.addEventListener('visibilitychange', this._cacher);
  }

  _charger() {
    const stocke = readJson(CLES_V2.run);
    const neuve = this.moteur.etat.totalFabrique === 0;
    if (stocke && stocke.version === R.RUN_FORMAT_VERSION) {
      if (!(neuve && stocke.tGame > 60)) return stocke;
      pushHistory(R.archiveRun(stocke, { tuning: stocke.tuningAtStart }), CLES_V2);
    }
    return R.createRun({ tuning: this.getTuning(), partial: !neuve, appVersion: 'v2' });
  }

  _envelopper() {
    const m = this.moteur;
    const run = () => this.run;
    const tick = m.tick.bind(m);
    m.tick = (dt, maintenant) => {
      const avant = m.etat.totalFabrique;
      const gain = tick(dt, maintenant);
      if (dt > 0) R.recordTick(run(), dt, gain);
      this._jalons(avant);
      return gain;
    };
    const frapper = m.frapper.bind(m);
    m.frapper = (index, maintenant) => {
      const avant = m.etat.totalFabrique;
      const r = frapper(index, maintenant);
      R.recordClick(run(), r.gain);
      for (const p of r.patterns) R.recordPattern(run(), { id: p.id, gain: p.bonus, precision: 1 });
      if (r.morceau?.gain) R.recordPattern(run(), { id: `morceau:${r.morceau.id}`, gain: r.morceau.gain, precision: 1 });
      this._jalons(avant);
      return r;
    };
    const acheter = m.acheter.bind(m);
    m.acheter = (cle) => {
      const avant = m.etat.pans;
      const r = acheter(cle);
      if (r.ok) {
        R.recordPurchase(run(), { key: cle, spent: avant - m.etat.pans, label: r.offre.nom });
        if (r.offre.famille === 'lieu de jeu' || r.offre.famille === 'déménagement') R.recordMilestone(run(), { id: `lieu:${cle}`, label: r.offre.nom });
      }
      return r;
    };
  }

  _jalons(avant) {
    for (const k of R.crossedPowersOfTen(avant, this.moteur.etat.totalFabrique)) {
      R.recordMilestone(this.run, { id: `total:1e${k}`, label: `10^${k} ♫ fabriqués` });
    }
  }

  economy() {
    const m = this.moteur;
    return { handpans: m.etat.pans, totalMade: m.etat.totalFabrique, pps: m.productionParSeconde(), clickGain: m.gainFrappeLibre(), employees: E.nbEmployes(m.etat) };
  }

  snapshot() { R.recordSnapshot(this.run, this.economy()); this.persist(); }
  persist() { writeJson(CLES_V2.run, this.run); }
  summary() { return R.summarizeRun(this.run); }

  setTimeScale(s) {
    this.hooks.timeScale = s;
    if (s !== 1) R.recordAcceleration(this.run, { label: `Vitesse ×${s}` });
  }

  skipTime(secondes) {
    R.recordAcceleration(this.run, { label: `Saut de ${Math.round(secondes / 60)} min` });
    let t = Date.now();
    for (let reste = secondes; reste > 0; reste -= 60) {
      t += 60_000;
      this.moteur.tick(Math.min(60, reste), t);
    }
    this.snapshot();
  }

  givePans(n) {
    this.moteur.etat.pans += n;
    this.moteur.etat.totalFabrique += n;
    R.recordCheat(this.run, { label: `+${Math.round(n)} ♫` });
    this.snapshot();
  }

  noteTuningChange(t) { R.recordTuningChange(this.run, t); this.persist(); }

  archiveAndReset() {
    this.snapshot();
    pushHistory(R.archiveRun(this.run, { tuning: this.getTuning() }), CLES_V2);
    removeKey(CLES_V2.run);
    clearInterval(this._timer);
    window.removeEventListener('beforeunload', this._cacher);
    document.removeEventListener('visibilitychange', this._cacher);
    this.moteur.reinitialiser();
    this.moteur.sauvegarder = () => false; // rien ne doit réécrire la partie avant le rechargement
  }
}

export function adaptateurV2(moteur) {
  return {
    nom: 'V2',
    cles: CLES_V2,
    reglages: REGISTRE_V2,
    frappesParDefaut: 2.5,
    creerSession: (p) => new SessionV2({ moteur, ...p }),
    listPaybacks: (opts) => rentabiliteV2(moteur, opts),
    historique: () => loadHistory(CLES_V2),
    etat: () => moteur.etat,
  };
}
