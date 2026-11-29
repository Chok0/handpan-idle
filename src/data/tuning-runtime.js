// Réglages globaux modifiables à l'exécution — utilisés par le mode dev (`src/dev/`) pour
// « moduler les courbes » sans toucher au code. Valeurs neutres par défaut : hors mode dev, le
// jeu se comporte exactement comme avec les seules constantes de `balance-constants.js`.
//
// Les réglages item par item (coût d'un Marteau, plafond d'un Atelier…) ne passent PAS par
// ici : le mode dev les écrit directement dans les tables de données, que le moteur relit à
// chaque calcul. Seuls les leviers qui n'ont pas de champ de données propre vivent ici.

const NEUTRAL = Object.freeze({
  costGrowth: null, // null = COST_GROWTH (balance-constants.js)
  idleMult: 1, // × production idle (♫/s), hors-ligne compris
  activeMult: 1, // × gains actifs : frappes et patterns
});

export const RUNTIME_TUNING = { ...NEUTRAL };

export function resetRuntimeTuning() {
  Object.assign(RUNTIME_TUNING, NEUTRAL);
}

export function runtimeTuningDefaults() {
  return { ...NEUTRAL };
}
