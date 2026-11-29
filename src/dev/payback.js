// Tableau de rentabilité du mode dev — pur, sans DOM.
//
// Pour chaque achat possible, on le simule sur une COPIE de l'état et on mesure ce qu'il
// rapporte : Δ production idle (♫/s) et Δ gain par frappe. On en déduit le temps de retour
// (« payback ») : combien de secondes pour qu'il se rembourse. C'est l'indicateur central de
// l'équilibrage d'un idle game : quand l'achat le plus rentable se rembourse en 30 s, on
// s'ennuie à attendre rien ; quand il faut 2 h, on décroche.
import {
  TOOLS,
  EMPLOYEE_TIERS,
  BUILDINGS_NIVEAU2,
  BUILDINGS_NIVEAU3,
  MULTIPLIERS,
  PASSIVE_CLICK_UPGRADES,
} from '../data/balance-constants.js';
import { MASTER_PANS } from '../data/master-pans.js';
import { PATTERNS } from '../data/patterns.js';
import { GENERIC_UPGRADES } from '../data/generic-upgrades.js';
import * as P from '../engine/purchases.js';
import { productionPerSecond, computeClickGain } from '../engine/production.js';

/** Frappes par seconde supposées pour convertir un Δ gain/frappe en ♫/s (réglable dans le panneau). */
export const DEFAULT_TAPS_PER_SECOND = 2;

const REASON_LABELS = {
  verrouille: 'verrouillé',
  sans_effectif: 'aucun employé',
  plafond_employes: 'plafond d\'employés',
  pas_de_source: 'rien à convertir',
  deja_max: 'au maximum',
  deja_possede: 'possédé',
  notes_manquantes: 'notes manquantes',
  seuil_non_atteint: 'seuil non atteint',
};

function candidates() {
  const list = [];
  for (const t of Object.values(TOOLS)) {
    list.push({ key: `buyTool:${t.id}`, label: t.label, family: 'outils', price: (s) => P.marteauCost(s, t.id), buy: (s) => P.buyTool(s, t.id) });
  }
  for (const e of EMPLOYEE_TIERS) {
    list.push({ key: `buyEmployeeDirect:${e.id}`, label: `${e.label} (embauche)`, family: 'employes', price: (s) => P.employeeDirectCost(s, e.id), buy: (s) => P.buyEmployeeDirect(s, e.id) });
    if (e.convertFrom) {
      list.push({ key: `convertEmployee:${e.id}`, label: `${e.label} (conversion)`, family: 'employes', price: (s) => P.employeeConversionCost(s, e.id), buy: (s) => P.convertEmployee(s, e.id) });
    }
  }
  list.push({ key: 'buyBuildingNiveau1Next', label: 'Bâtiment suivant (niveau 1)', family: 'batiments', price: (s) => P.buildingNiveau1NextCost(s), buy: (s) => P.buyBuildingNiveau1Next(s) });
  for (const b of [...BUILDINGS_NIVEAU2, ...BUILDINGS_NIVEAU3]) {
    list.push({ key: `buyBuilding:${b.id}`, label: b.label, family: 'batiments', price: (s) => P.buildingCost(s, b.id), buy: (s) => P.buyBuilding(s, b.id) });
  }
  for (const m of Object.values(MULTIPLIERS)) {
    list.push({ key: `buyMultiplier:${m.id}`, label: m.label, family: 'machines', price: (s) => P.multiplierCost(s, m.id), buy: (s) => P.buyMultiplier(s, m.id) });
  }
  for (const pan of MASTER_PANS) {
    // Débloquer ET jouer le pan : c'est ce que fait un joueur, et sinon le Δ serait nul.
    list.push({
      key: `unlockMasterPan:${pan.id}`, label: pan.label, family: 'handpans', price: () => pan.cost,
      buy: (s) => { const r = P.unlockMasterPan(s, pan.id); if (r.success) P.setActiveMasterPan(s, pan.id); return r; },
    });
  }
  for (const u of PASSIVE_CLICK_UPGRADES) {
    list.push({ key: `buyPassiveClickUpgrade:${u.id}`, label: u.label, family: 'ameliorateurs', price: () => u.cost, buy: (s) => P.buyPassiveClickUpgrade(s, u.id) });
  }
  list.push({ key: 'buyNextPercussionTier', label: 'Percussions (palier suivant)', family: 'percussions', price: (s) => P.nextPercussionTierCost(s), buy: (s) => P.buyNextPercussionTier(s) });
  for (const p of PATTERNS) {
    list.push({ key: `unlockPattern:${p.id}`, label: `Pattern « ${p.nom} »`, family: 'patterns', price: () => p.coutDeblocage, buy: (s) => P.unlockPattern(s, p.id) });
  }
  for (const g of GENERIC_UPGRADES) {
    list.push({ key: `buyGenericUpgrade:${g.id}`, label: g.label, family: 'generiques', price: () => g.cost, buy: (s) => P.buyGenericUpgrade(s, g.id) });
  }
  list.push({ key: 'buyAccordageUltime', label: 'Accordage Ultime', family: 'ultime', price: (s) => P.accordageUltimeCost(s), buy: (s) => P.buyAccordageUltime(s) });
  return list;
}

const CANDIDATES = candidates();
const LABELS = new Map(CANDIDATES.map((c) => [c.key, c.label]));

/** Libellé lisible d'une clé d'achat (« buyTool:marteau » → « Marteau »). */
export function labelForPurchaseKey(key) {
  return LABELS.get(key) || key;
}

function clone(state) {
  return typeof structuredClone === 'function' ? structuredClone(state) : JSON.parse(JSON.stringify(state));
}

/**
 * Liste les achats et leur rentabilité dans l'état courant.
 * @returns {Array<{key,label,family,cost,status,reason?,deltaIdle,deltaClick,deltaPerSecond,paybackS,waitS}>}
 *   status : 'ok' (achetable maintenant), 'cher' (possible mais trop cher), 'bloque' (précondition).
 *   paybackS : secondes pour se rembourser (null si l'achat ne rapporte pas de ♫ directement).
 *   waitS : secondes d'attente avant de pouvoir se l'offrir au rythme actuel.
 */
export function listPaybacks(state, { tapsPerSecond = DEFAULT_TAPS_PER_SECOND } = {}) {
  const ppsBefore = productionPerSecond(state);
  const clickBefore = computeClickGain(state);
  const incomePerSecond = ppsBefore + clickBefore * tapsPerSecond;
  const rows = [];

  for (const c of CANDIDATES) {
    const price = c.price(state);
    if (price === null || price === undefined) continue; // plus rien à acheter dans cette ligne
    const sim = clone(state);
    sim.handpans = price + 1;
    const r = c.buy(sim);
    if (!r.success) {
      if (r.reason === 'deja_possede' || r.reason === 'deja_max') continue;
      rows.push({ key: c.key, label: c.label, family: c.family, cost: price, status: 'bloque', reason: REASON_LABELS[r.reason] || r.reason,
        deltaIdle: 0, deltaClick: 0, deltaPerSecond: 0, paybackS: null, waitS: null });
      continue;
    }
    const deltaIdle = productionPerSecond(sim) - ppsBefore;
    const deltaClick = computeClickGain(sim) - clickBefore;
    const deltaPerSecond = deltaIdle + deltaClick * tapsPerSecond;
    const affordable = state.handpans >= price;
    rows.push({
      key: c.key,
      label: c.label,
      family: c.family,
      cost: price,
      status: affordable ? 'ok' : 'cher',
      deltaIdle,
      deltaClick,
      deltaPerSecond,
      paybackS: deltaPerSecond > 0 ? price / deltaPerSecond : null,
      waitS: affordable ? 0 : incomePerSecond > 0 ? (price - state.handpans) / incomePerSecond : Infinity,
    });
  }

  // Les plus rentables d'abord ; ceux sans retour mesurable (patterns, déblocages) ensuite.
  rows.sort((a, b) => {
    const pa = a.paybackS ?? Infinity;
    const pb = b.paybackS ?? Infinity;
    if (pa !== pb) return pa - pb;
    return a.cost - b.cost;
  });
  return rows;
}
