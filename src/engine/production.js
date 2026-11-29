// Calcul de la production (idle) et du gain par frappe (clic) — cœur du pilier de design
// (§1 du GDD) : chaque formule ici doit garder les deux branches (Atelier/Handpan) rentables
// et articulées entre elles (la synergie Marteaux ci-dessous).
import {
  TOOLS,
  EMPLOYEE_TIERS,
  BUILDINGS_NIVEAU1,
  BUILDINGS_NIVEAU2,
  BUILDINGS_NIVEAU3,
  MULTIPLIERS,
  PASSIVE_CLICK_UPGRADES,
  ACCORDAGE_ULTIME,
} from '../data/balance-constants.js';
import { RUNTIME_TUNING } from '../data/tuning-runtime.js';
import { getMasterPan } from '../data/master-pans.js';
import { GENERIC_UPGRADES } from '../data/generic-upgrades.js';
import { getMetricValue, clampFinite } from './economy.js';

export function employeeTotalCount(state) {
  return Object.values(state.employees).reduce((a, b) => a + b, 0);
}

/**
 * §5.1 — bonus_marteaux = (nb_marteaux×1 + nb_marteaux_pneumatiques×10) × nb_employés_total
 * C'est LA mécanique de synergie clic ↔ idle : plus l'atelier grossit, plus chaque Marteau
 * pèse lourd sur le clic manuel.
 */
export function bonusMarteaux(state) {
  const totalEmployees = employeeTotalCount(state);
  const bonusPerEmployee =
    state.tools.marteau * TOOLS.marteau.bonusPerUnit +
    state.tools.marteau_pneumatique * TOOLS.marteau_pneumatique.bonusPerUnit;
  return bonusPerEmployee * totalEmployees;
}

/** §6.2 — bonus additifs (Didgeridoo drone +10%, Backing track +20% -> 1 + somme des %). */
export function passiveClickMultiplier(state) {
  let bonus = 0;
  for (const upgrade of PASSIVE_CLICK_UPGRADES) {
    if (state.passiveClickUpgrades[upgrade.id]) bonus += upgrade.bonusPct;
  }
  return 1 + bonus;
}

/**
 * §7 — les améliorations génériques "multiplient note_value globalement (×2, ×2...)" :
 * lecture comme un produit de multiplicateurs (stacking multiplicatif, pas additif).
 */
export function genericUpgradeMultiplierProduct(state) {
  let product = 1;
  for (const id of state.genericUpgradesBought) {
    const upgrade = GENERIC_UPGRADES.find((u) => u.id === id);
    if (upgrade) product *= upgrade.effet.value;
  }
  return product;
}

/** Accordage Ultime (§7) : +5% de production globale permanente par achat — s'applique
 * aussi bien à la production idle qu'au clic ("production globale", pas seulement idle). */
export function accordageUltimeMultiplier(state) {
  return 1 + state.accordageUltimeCount * ACCORDAGE_ULTIME.bonusPct;
}

/** note_value effectif du handpan actif = base × améliorations génériques (§7). */
export function effectiveNoteValue(state) {
  const pan = getMasterPan(state.activeMasterPan);
  return pan.noteValueBase * genericUpgradeMultiplierProduct(state);
}

/**
 * §4 — gain_frappe = (note_value + bonus_marteaux) × multiplicateurs_de_clic_passifs
 *                    × bonus_rythme_si_temps_correct × bonus_pattern_si_en_cours
 * `rhythmBonus` et `patternBonus` valent 1 si non actifs (fournis par l'appelant, qui gère
 * le timing/l'état de pattern — hors périmètre pur de cette fonction).
 */
export function computeClickGain(state, { rhythmBonus = 1, patternBonus = 1 } = {}) {
  const base = effectiveNoteValue(state) + bonusMarteaux(state);
  const gain =
    base *
    passiveClickMultiplier(state) *
    rhythmBonus *
    patternBonus *
    accordageUltimeMultiplier(state) *
    RUNTIME_TUNING.activeMult;
  return clampFinite(gain); // garde-fou anti-overflow, voir globalProductionMultiplier
}

/** Plafond d'employés dérivé des bâtiments possédés (§5.3) — lu dans les tables de données. */
export function employeesMax(state) {
  let max = BUILDINGS_NIVEAU1[state.buildings.niveau1Stage].employeesMax;
  for (const b of [...BUILDINGS_NIVEAU2, ...BUILDINGS_NIVEAU3]) {
    max += (state.buildings[b.id] || 0) * b.employeesMaxPer;
  }
  return max;
}

/** Multiplicateur de production globale cumulé : bâtiments (niveaux 1/2/3) + multiplicateurs
 * dédiés (Hydro formeuse, Presse hydraulique) + Accordage Ultime. Toutes les valeurs sont lues
 * dans `balance-constants.js` (un seul fichier à toucher pour rééquilibrer). */
export function globalProductionMultiplier(state) {
  let mult = 1;
  // Niveau 1 : les étapes s'empilent (Cave puis Garage), l'étape 0 (Placard) vaut ×1.
  for (let stage = 1; stage <= state.buildings.niveau1Stage; stage++) {
    mult *= BUILDINGS_NIVEAU1[stage].globalMult;
  }
  for (const b of [...BUILDINGS_NIVEAU2, ...BUILDINGS_NIVEAU3]) {
    mult *= Math.pow(b.multPer, state.buildings[b.id] || 0);
  }
  for (const m of Object.values(MULTIPLIERS)) {
    mult *= Math.pow(m.mult, state.multipliers[m.id] || 0);
  }
  mult *= accordageUltimeMultiplier(state);
  // Garde-fou anti-overflow (pas un plafond de jeu) : voir clampFinite/SAFE_MAX dans economy.js.
  return clampFinite(mult);
}

/** Production idle brute (♫/s) avant application des multiplicateurs globaux. */
export function rawEmployeeProduction(state) {
  return EMPLOYEE_TIERS.reduce(
    (sum, tier) => sum + (state.employees[tier.id] || 0) * (1 / tier.interval),
    0
  );
}

/** Production idle totale (♫/s), toutes synergies incluses. */
export function productionPerSecond(state) {
  return clampFinite(
    rawEmployeeProduction(state) * globalProductionMultiplier(state) * RUNTIME_TUNING.idleMult
  );
}

export { getMetricValue };
