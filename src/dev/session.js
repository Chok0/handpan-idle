// Session dev : branche l'enregistreur sur le moteur SANS modifier le moteur.
//
// On enveloppe les méthodes publiques de GameEngine (tick, click, achats, jalons narratifs) :
// le moteur reste identique en jeu normal, et tout ce que le joueur fait passe quand même par
// l'enregistreur en mode dev. La partie en cours est persistée à part (storage.js) pour
// survivre aux rechargements et aux sessions de plusieurs jours.
import { BUILDINGS_NIVEAU1, PERCUSSION_TIERS } from '../data/balance-constants.js';
import { productionPerSecond, computeClickGain, employeeTotalCount } from '../engine/production.js';
import * as R from './recorder.js';
import { DEV_KEYS, readJson, writeJson, removeKey, pushHistory } from './storage.js';
import { labelForPurchaseKey } from './payback.js';
import { STORY_BEATS } from '../data/story.js';

const PURCHASE_METHODS = [
  'buyTool', 'buyEmployeeDirect', 'convertEmployee', 'buyBuildingNiveau1Next', 'buyBuilding',
  'buyMultiplier', 'unlockMasterPan', 'buyPassiveClickUpgrade', 'buyNextPercussionTier',
  'unlockPattern', 'buyGenericUpgrade', 'buyAccordageUltime',
];

const SNAPSHOT_EVERY_MS = 5000;

/** « 1 000 », « 10 M », « 100 Md » : libellé d'un jalon 10^k. */
export function powerOfTenLabel(k) {
  if (k < 6) return Math.pow(10, k).toLocaleString('fr-FR');
  const names = ['', '', ' M', ' Md', ' Bn', ' Bd', ' Tn'];
  const group = Math.floor(k / 3);
  return names[group] !== undefined ? `${Math.pow(10, k % 3)}${names[group]}` : `1e${k}`;
}

export class DevSession {
  /**
   * @param {object} p
   * @param {import('../engine/game.js').GameEngine} p.engine
   * @param {object} p.hooks - objet partagé avec la boucle de jeu ({ timeScale })
   * @param {object|null} p.offlineReport - retour hors-ligne du chargement, s'il y en a un
   * @param {function} p.getTuning - renvoie les surcharges de réglage actives
   */
  constructor({ engine, hooks, offlineReport, getTuning, appVersion = null }) {
    this.engine = engine;
    this.hooks = hooks;
    this.getTuning = getTuning;
    this.appVersion = appVersion;
    this.run = this._loadOrCreateRun();
    if (offlineReport && offlineReport.earned > 0) {
      R.recordOffline(this.run, { seconds: offlineReport.cappedSeconds, earned: offlineReport.earned });
    }
    this._wrapEngine();
    this.snapshot();
    this._timer = setInterval(() => this.snapshot(), SNAPSHOT_EVERY_MS);
    this._onHide = () => this.persist();
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this._onHide);
      document.addEventListener('visibilitychange', this._onHide);
    }
  }

  _loadOrCreateRun() {
    const stored = readJson(DEV_KEYS.run);
    const fresh = this.engine.state.totalHandpansMade === 0;
    if (stored && stored.version === R.RUN_FORMAT_VERSION) {
      // Partie effacée en dehors du panneau dev (bouton du jeu, stockage vidé) : on archive
      // l'ancienne au lieu de la prolonger avec une économie qui repart de zéro.
      if (fresh && stored.tGame > 60) {
        pushHistory(R.archiveRun(stored, { tuning: stored.tuningAtStart }));
      } else {
        return stored;
      }
    }
    return R.createRun({ tuning: this.getTuning(), partial: !fresh, appVersion: this.appVersion });
  }

  _wrapEngine() {
    const engine = this.engine;
    const run = () => this.run;

    const tick = engine.tick.bind(engine);
    engine.tick = (dt) => {
      const before = engine.state.totalHandpansMade;
      const gained = tick(dt);
      if (dt > 0) R.recordTick(run(), dt, gained);
      this._checkPowerMilestones(before);
      return gained;
    };

    const click = engine.click.bind(engine);
    engine.click = (noteIndex, nowMs) => {
      const patternId = engine.activePatternRun?.patternId ?? null;
      const before = engine.state.totalHandpansMade;
      const result = click(noteIndex, nowMs);
      if (result.mode === 'click') R.recordClick(run(), result.gain);
      if (result.mode === 'pattern' && result.patternFinished) {
        R.recordPattern(run(), { id: patternId, gain: result.gain, precision: result.precisionMoyenne });
      }
      this._checkPowerMilestones(before);
      return result;
    };

    for (const name of PURCHASE_METHODS) {
      const original = engine[name].bind(engine);
      engine[name] = (id) => {
        const before = engine.state.handpans;
        const result = original(id);
        if (result?.success) {
          const key = this._purchaseKey(name, id);
          R.recordPurchase(run(), { key, spent: before - engine.state.handpans, label: this._purchaseLabel(key) });
        }
        return result;
      };
    }

    const markBeat = engine.markStoryBeatSeen.bind(engine);
    engine.markStoryBeatSeen = (id) => {
      const already = engine.state.story.beatsSeen.includes(id);
      markBeat(id);
      if (!already) {
        const title = STORY_BEATS.find((b) => b.id === id)?.title ?? id;
        R.recordMilestone(run(), { id: `recit:${id}`, label: `Récit : « ${title} »` });
      }
    };
  }

  /** Clé stable d'un achat. Les achats « palier suivant » portent le palier atteint. */
  _purchaseKey(method, id) {
    const s = this.engine.state;
    if (method === 'buyBuildingNiveau1Next') return `buyBuildingNiveau1:${BUILDINGS_NIVEAU1[s.buildings.niveau1Stage].id}`;
    if (method === 'buyNextPercussionTier') return `buyNextPercussionTier:${s.percussionTier}`;
    return id === undefined ? method : `${method}:${id}`;
  }

  _purchaseLabel(key) {
    const [method, id] = key.split(':');
    if (method === 'buyBuildingNiveau1') return BUILDINGS_NIVEAU1.find((b) => b.id === id)?.label ?? key;
    if (method === 'buyNextPercussionTier') return PERCUSSION_TIERS[Number(id)]?.label ?? key;
    return labelForPurchaseKey(key);
  }

  _checkPowerMilestones(before) {
    for (const k of R.crossedPowersOfTen(before, this.engine.state.totalHandpansMade)) {
      R.recordMilestone(this.run, { id: `total:1e${k}`, label: `${powerOfTenLabel(k)} ♫ fabriqués` });
    }
  }

  economy() {
    const s = this.engine.state;
    return {
      handpans: s.handpans,
      totalMade: s.totalHandpansMade,
      pps: productionPerSecond(s),
      clickGain: computeClickGain(s),
      employees: employeeTotalCount(s),
    };
  }

  snapshot() {
    R.recordSnapshot(this.run, this.economy());
    this.persist();
  }

  persist() {
    writeJson(DEV_KEYS.run, this.run);
  }

  setTimeScale(scale) {
    this.hooks.timeScale = scale;
    if (scale !== 1) R.recordAcceleration(this.run, { label: `Vitesse ×${scale}` });
  }

  skipTime(seconds) {
    R.recordAcceleration(this.run, { label: `Saut de ${Math.round(seconds / 3600)} h` });
    // Par tranches d'une minute : la production reste constante tant que rien n'est acheté,
    // mais les jalons et le moteur voient un temps qui avance « normalement ».
    for (let left = seconds; left > 0; left -= 60) this.engine.tick(Math.min(60, left));
    this.snapshot();
  }

  givePans(amount) {
    const s = this.engine.state;
    s.handpans += amount;
    s.totalHandpansMade += amount;
    R.recordCheat(this.run, { label: `+${Math.round(amount)} ♫` });
    this.snapshot();
  }

  noteTuningChange(tuning) {
    R.recordTuningChange(this.run, tuning);
    this.persist();
  }

  /** Archive la partie dans l'historique et efface tout pour repartir de zéro (rechargement). */
  archiveAndReset() {
    this.snapshot();
    pushHistory(R.archiveRun(this.run, { tuning: this.getTuning() }));
    removeKey(DEV_KEYS.run);
    clearInterval(this._timer);
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this._onHide);
      document.removeEventListener('visibilitychange', this._onHide);
    }
    this.engine.hardReset();
    // hardReset efface la sauvegarde ; il ne faut pas qu'un `beforeunload` la réécrive.
    this.engine.save = () => false;
  }

  summary() {
    return R.summarizeRun(this.run);
  }
}
