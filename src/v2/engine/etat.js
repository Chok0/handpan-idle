// État V2 + sauvegarde (localStorage, JSON versionné) + migration depuis la V1.
// L'état étend `etatInitial()` de l'économie SANS en renommer les champs : les formules de
// `economie.js` s'appliquent directement à l'état du jeu (moteur = simulation).
import { etatInitial, EMPLACEMENTS_DEPART, BPM_DEPART } from '../../data/v2/economie.js';

export const VERSION_ETAT = 2;
export const CLE_SAUVEGARDE = 'panidle_save_v2';
export const CLE_V1 = 'panidle_save_v1';
export const CLE_ARCHIVE_V1 = 'panidle_save_v1_archive';

export function creerEtat(maintenant = Date.now()) {
  return {
    ...etatInitial(),
    version: VERSION_ETAT,
    sac: Array(EMPLACEMENTS_DEPART).fill(null),
    pans: 0,
    totalFabrique: 0,
    totalFrappes: 0,
    patternsReussis: 0,
    morceauxReussis: 0,
    instrument: { gamme: 'kurd', tonalite: 'D' },
    bpm: BPM_DEPART,
    recharges: {}, // id de pattern -> instant (ms) de fin de recharge
    rechargesMorceaux: {}, // id de morceau -> instant de fin de recharge
    boostAtelier: { mult: 1, jusqua: 0 },
    succes: [],
    pionnier: false,
    reglages: { muet: false, volume: 1, volumeOrchestre: 0.6, metronomeAudible: true, numeros: true, stylePan: 'nitrure' },
    recit: { introVue: false, lieuxVus: [] },
    derniereSauvegarde: maintenant,
  };
}

/** Complète une sauvegarde d'une version antérieure de la V2 avec les champs manquants. */
export function migrer(brut, maintenant = Date.now()) {
  const base = creerEtat(maintenant);
  if (!brut || typeof brut !== 'object' || brut.version !== VERSION_ETAT) return base;
  const etat = {
    ...base,
    ...brut,
    autoclickers: { ...base.autoclickers, ...brut.autoclickers },
    employes: { ...base.employes, ...brut.employes },
    instrument: { ...base.instrument, ...brut.instrument },
    boostAtelier: { ...base.boostAtelier, ...brut.boostAtelier },
    reglages: { ...base.reglages, ...brut.reglages },
    recit: { ...base.recit, ...brut.recit },
  };
  // Le Sac a toujours autant de cases que d'emplacements achetés.
  const sac = Array.isArray(etat.sac) ? etat.sac.slice(0, etat.emplacements) : [];
  while (sac.length < etat.emplacements) sac.push(null);
  etat.sac = sac;
  return etat;
}

function stockage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function lireSauvegarde() {
  const s = stockage();
  if (!s) return null;
  try {
    const brut = s.getItem(CLE_SAUVEGARDE);
    return brut ? JSON.parse(brut) : null;
  } catch {
    return null;
  }
}

export function ecrireSauvegarde(etat) {
  const s = stockage();
  if (!s) return false;
  try {
    s.setItem(CLE_SAUVEGARDE, JSON.stringify(etat));
    return true;
  } catch {
    return false;
  }
}

export function effacerSauvegarde() {
  try {
    stockage()?.removeItem(CLE_SAUVEGARDE);
  } catch {
    /* rien */
  }
}

/**
 * Une partie V1 existe-t-elle ? Si oui, on la met de côté (jamais supprimée) et on le signale :
 * le joueur repart de zéro avec le badge « Pionnier » (économies incompatibles, SPEC_V2 §11).
 */
export function archiverV1() {
  const s = stockage();
  if (!s) return false;
  try {
    const v1 = s.getItem(CLE_V1);
    if (!v1) return false;
    if (!s.getItem(CLE_ARCHIVE_V1)) s.setItem(CLE_ARCHIVE_V1, v1);
    return true;
  } catch {
    return false;
  }
}
