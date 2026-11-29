// Registre des réglages d'équilibrage exposés au mode dev — pur, sans DOM.
//
// Principe : chaque valeur réglable du jeu est une entrée { clé, famille, nature, lire, écrire }
// pointant DANS les tables de données (`balance-constants.js`, `master-pans.js`…). Le moteur
// relit ces tables à chaque calcul : écrire une valeur suffit à changer le jeu, sans aucun
// autre câblage. Les valeurs d'origine sont capturées au chargement de ce module, avant toute
// surcharge — c'est la référence du bouton « Valeurs d'origine ».
//
// Format des surcharges (persisté par le mode dev, exportable/importable en JSON) :
//   {
//     global:   { costGrowth, idleMult, activeMult },  // leviers sans champ de données
//     families: { outils: 1.5, … },                    // × sur tous les COÛTS d'une famille
//     items:    { 'outils.marteau.baseCost': 20, … },  // valeur absolue, item par item
//   }
// Règle de composition : valeur effective d'un coût = (surcharge d'item ?? origine) × famille.
import {
  TOOLS,
  EMPLOYEE_TIERS,
  BUILDINGS_NIVEAU1,
  BUILDINGS_NIVEAU2,
  BUILDINGS_NIVEAU3,
  MULTIPLIERS,
  PERCUSSION_TIERS,
  PASSIVE_CLICK_UPGRADES,
  ACCORDAGE_ULTIME,
  NIVEAU3_UNLOCK_REQUIRES,
  COST_GROWTH,
} from '../data/balance-constants.js';
import { MASTER_PANS } from '../data/master-pans.js';
import { PATTERNS } from '../data/patterns.js';
import { GENERIC_UPGRADES } from '../data/generic-upgrades.js';
import { RUNTIME_TUNING, resetRuntimeTuning } from '../data/tuning-runtime.js';

export const TUNING_FORMAT_VERSION = 1;

/** Familles, dans l'ordre d'affichage. `label` est montré tel quel dans le panneau. */
export const FAMILIES = [
  { id: 'outils', label: 'Outils (Marteaux)' },
  { id: 'employes', label: 'Employés' },
  { id: 'batiments', label: 'Bâtiments' },
  { id: 'machines', label: 'Machines' },
  { id: 'handpans', label: 'Handpans maîtres' },
  { id: 'percussions', label: 'Percussions' },
  { id: 'ameliorateurs', label: 'Améliorateurs de clic' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'generiques', label: 'Améliorations génériques' },
  { id: 'ultime', label: 'Accordage Ultime' },
];

/** Nature d'une valeur : détermine si le multiplicateur de famille s'applique (coûts seulement). */
export const KIND_LABELS = {
  cost: 'coût',
  effect: 'effet',
  cap: 'plafond',
  time: 'durée (s)',
  rate: 'taux',
  threshold: 'seuil',
};

export const GLOBAL_TUNABLES = [
  {
    key: 'costGrowth',
    label: 'Croissance des prix (coût(n) = base × taux^n)',
    origin: COST_GROWTH,
    min: 1,
    max: 3,
    step: 0.01,
  },
  { key: 'idleMult', label: '× Production idle (♫/s, hors-ligne compris)', origin: 1, min: 0, max: 1000, step: 0.1 },
  { key: 'activeMult', label: '× Gains actifs (frappes et patterns)', origin: 1, min: 0, max: 1000, step: 0.1 },
];

function entry(family, key, label, kind, obj, field) {
  return {
    key: `${family}.${key}.${field}`,
    family,
    label,
    kind,
    read: () => obj[field],
    write: (v) => {
      obj[field] = v;
    },
  };
}

function buildRegistry() {
  const list = [];

  for (const t of Object.values(TOOLS)) {
    list.push(entry('outils', t.id, `${t.label} — coût de base`, 'cost', t, 'baseCost'));
    list.push(entry('outils', t.id, `${t.label} — bonus par employé`, 'effect', t, 'bonusPerUnit'));
  }

  for (const e of EMPLOYEE_TIERS) {
    list.push(entry('employes', e.id, `${e.label} — coût direct`, 'cost', e, 'directCost'));
    if (e.conversionCost != null) {
      list.push(entry('employes', e.id, `${e.label} — coût de conversion`, 'cost', e, 'conversionCost'));
    }
    list.push(entry('employes', e.id, `${e.label} — secondes par pan`, 'time', e, 'interval'));
  }

  BUILDINGS_NIVEAU1.forEach((b, i) => {
    if (i > 0) {
      list.push(entry('batiments', b.id, `${b.label} — coût`, 'cost', b, 'cost'));
      list.push(entry('batiments', b.id, `${b.label} — × production`, 'effect', b, 'globalMult'));
    }
    list.push(entry('batiments', b.id, `${b.label} — employés max`, 'cap', b, 'employeesMax'));
  });
  for (const b of [...BUILDINGS_NIVEAU2, ...BUILDINGS_NIVEAU3]) {
    list.push(entry('batiments', b.id, `${b.label} — coût de base`, 'cost', b, 'baseCost'));
    list.push(entry('batiments', b.id, `${b.label} — × production par exemplaire`, 'effect', b, 'multPer'));
    list.push(entry('batiments', b.id, `${b.label} — employés max par exemplaire`, 'cap', b, 'employeesMaxPer'));
  }
  list.push(entry('batiments', 'niveau3', 'Niveau 3 — Ateliers requis', 'threshold', NIVEAU3_UNLOCK_REQUIRES, 'atelier'));
  list.push(entry('batiments', 'niveau3', 'Niveau 3 — Showrooms requis', 'threshold', NIVEAU3_UNLOCK_REQUIRES, 'showroom'));

  for (const m of Object.values(MULTIPLIERS)) {
    list.push(entry('machines', m.id, `${m.label} — coût de base`, 'cost', m, 'baseCost'));
    list.push(entry('machines', m.id, `${m.label} — × production par exemplaire`, 'effect', m, 'mult'));
  }

  for (const p of MASTER_PANS) {
    if (p.cost > 0) list.push(entry('handpans', p.id, `${p.label} — coût`, 'cost', p, 'cost'));
    list.push(entry('handpans', p.id, `${p.label} — valeur de note`, 'effect', p, 'noteValueBase'));
  }

  PERCUSSION_TIERS.forEach((t) => {
    if (t.tier === 0) return;
    const id = `palier${t.tier}`;
    list.push(entry('percussions', id, `${t.label} — coût`, 'cost', t, 'cost'));
    list.push(entry('percussions', id, `${t.label} — × gain en rythme`, 'effect', t, 'bonus'));
    list.push(entry('percussions', id, `${t.label} — tolérance (ms)`, 'time', t, 'toleranceMs'));
  });

  for (const u of PASSIVE_CLICK_UPGRADES) {
    list.push(entry('ameliorateurs', u.id, `${u.label} — coût`, 'cost', u, 'cost'));
    list.push(entry('ameliorateurs', u.id, `${u.label} — bonus (0.1 = +10 %)`, 'rate', u, 'bonusPct'));
  }

  for (const p of PATTERNS) {
    list.push(entry('patterns', p.id, `${p.nom} — coût de déblocage`, 'cost', p, 'coutDeblocage'));
    list.push(entry('patterns', p.id, `${p.nom} — gain de base`, 'effect', p, 'gainDeBase'));
    list.push(entry('patterns', p.id, `${p.nom} — repos (s)`, 'time', p, 'cooldownS'));
  }

  for (const g of GENERIC_UPGRADES) {
    list.push(entry('generiques', g.id, `${g.label} — coût`, 'cost', g, 'cost'));
    list.push(entry('generiques', g.id, `${g.label} — × valeur de note`, 'effect', g.effet, 'value'));
  }

  list.push(entry('ultime', 'accordage', 'Accordage Ultime — coût de base', 'cost', ACCORDAGE_ULTIME, 'baseCost'));
  list.push(entry('ultime', 'accordage', 'Accordage Ultime — croissance du prix', 'rate', ACCORDAGE_ULTIME, 'growth'));
  list.push(entry('ultime', 'accordage', 'Accordage Ultime — bonus par achat (0.05 = +5 %)', 'rate', ACCORDAGE_ULTIME, 'bonusPct'));

  // Valeur d'origine figée MAINTENANT, avant toute surcharge.
  for (const e of list) e.origin = e.read();
  return list;
}

export const TUNABLES = buildRegistry();
const BY_KEY = new Map(TUNABLES.map((e) => [e.key, e]));

export function getTunable(key) {
  return BY_KEY.get(key);
}

export function emptyOverrides() {
  return { version: TUNING_FORMAT_VERSION, global: {}, families: {}, items: {} };
}

function isUsableNumber(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

/**
 * Nettoie des surcharges venant du stockage ou d'un import : ne garde que les clés connues et
 * les nombres finis ≥ 0, borne les leviers globaux. Ne lève jamais : un réglage corrompu ne
 * doit pas empêcher le jeu de démarrer. Retourne { overrides, rejected } (clés écartées).
 */
export function sanitizeOverrides(raw) {
  const clean = emptyOverrides();
  const rejected = [];
  if (!raw || typeof raw !== 'object') return { overrides: clean, rejected };

  for (const [key, value] of Object.entries(raw.global || {})) {
    const def = GLOBAL_TUNABLES.find((g) => g.key === key);
    if (!def || !isUsableNumber(value)) {
      rejected.push(`global.${key}`);
      continue;
    }
    clean.global[key] = Math.min(def.max, Math.max(def.min, value));
  }
  for (const [family, value] of Object.entries(raw.families || {})) {
    if (!FAMILIES.some((f) => f.id === family) || !isUsableNumber(value) || value === 0) {
      rejected.push(`families.${family}`);
      continue;
    }
    clean.families[family] = value;
  }
  for (const [key, value] of Object.entries(raw.items || {})) {
    if (!BY_KEY.has(key) || !isUsableNumber(value)) {
      rejected.push(`items.${key}`);
      continue;
    }
    clean.items[key] = value;
  }
  return { overrides: clean, rejected };
}

/** Valeur qu'aura une entrée une fois les surcharges appliquées (sans rien écrire). */
export function effectiveValue(e, overrides) {
  const base = overrides.items?.[e.key] ?? e.origin;
  if (e.kind !== 'cost') return base;
  const familyMult = overrides.families?.[e.family] ?? 1;
  // Les prix restent des entiers : un coût fractionnaire s'afficherait « 12.37 ♫ ».
  return Math.round(base * familyMult);
}

/**
 * Écrit les surcharges dans les tables de données et dans RUNTIME_TUNING. Repart toujours des
 * valeurs d'origine : appliquer deux fois le même réglage ne multiplie pas deux fois.
 */
export function applyOverrides(rawOverrides) {
  const { overrides } = sanitizeOverrides(rawOverrides);
  for (const e of TUNABLES) e.write(effectiveValue(e, overrides));
  resetRuntimeTuning();
  for (const [key, value] of Object.entries(overrides.global)) RUNTIME_TUNING[key] = value;
  return overrides;
}

/** Remet tout le jeu sur ses valeurs d'origine. */
export function restoreOrigins() {
  for (const e of TUNABLES) e.write(e.origin);
  resetRuntimeTuning();
}

/** Nombre de valeurs qui diffèrent de l'origine (pour un badge « 3 réglages actifs »). */
export function countActiveOverrides(overrides) {
  const o = overrides || {};
  const g = Object.entries(o.global || {}).filter(([k, v]) => {
    const def = GLOBAL_TUNABLES.find((x) => x.key === k);
    return def && v !== def.origin;
  }).length;
  const f = Object.values(o.families || {}).filter((v) => v !== 1).length;
  const i = Object.entries(o.items || {}).filter(([k, v]) => BY_KEY.get(k)?.origin !== v).length;
  return g + f + i;
}
