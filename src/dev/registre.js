// Fabrique de registre de réglages pour le mode dev — même contrat que `tunables.js` (V1),
// réutilisable par n'importe quelle version du jeu. On lui donne :
//   - entrees : [{ key, family, label, kind, read(), write(v) }] pointant dans les tables ;
//   - familles, globaux ({ key, label, origin, min, max, step }), et comment écrire un global.
// Les valeurs d'origine sont capturées à la création, avant toute surcharge.

export const KIND_LABELS = {
  cost: 'coût', effect: 'effet', cap: 'plafond', time: 'durée (s)', rate: 'taux', threshold: 'seuil',
};

export function creerRegistre({ entrees, familles, globaux, ecrireGlobal, reinitGlobaux, version = 1 }) {
  for (const e of entrees) e.origin = e.read();
  const parCle = new Map(entrees.map((e) => [e.key, e]));
  const utilisable = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

  const emptyOverrides = () => ({ version, global: {}, families: {}, items: {} });

  function sanitizeOverrides(raw) {
    const clean = emptyOverrides();
    const rejected = [];
    if (!raw || typeof raw !== 'object') return { overrides: clean, rejected };
    for (const [k, v] of Object.entries(raw.global || {})) {
      const def = globaux.find((g) => g.key === k);
      if (!def || !utilisable(v)) { rejected.push(`global.${k}`); continue; }
      clean.global[k] = Math.min(def.max, Math.max(def.min, v));
    }
    for (const [f, v] of Object.entries(raw.families || {})) {
      if (!familles.some((x) => x.id === f) || !utilisable(v) || v === 0) { rejected.push(`families.${f}`); continue; }
      clean.families[f] = v;
    }
    for (const [k, v] of Object.entries(raw.items || {})) {
      if (!parCle.has(k) || !utilisable(v)) { rejected.push(`items.${k}`); continue; }
      clean.items[k] = v;
    }
    return { overrides: clean, rejected };
  }

  function effectiveValue(e, o) {
    const base = o.items?.[e.key] ?? e.origin;
    if (e.kind !== 'cost') return base;
    return Math.round(base * (o.families?.[e.family] ?? 1));
  }

  function applyOverrides(raw) {
    const { overrides } = sanitizeOverrides(raw);
    for (const e of entrees) e.write(effectiveValue(e, overrides));
    reinitGlobaux();
    for (const [k, v] of Object.entries(overrides.global)) ecrireGlobal(k, v);
    return overrides;
  }

  function restoreOrigins() {
    for (const e of entrees) e.write(e.origin);
    reinitGlobaux();
  }

  function countActiveOverrides(o = {}) {
    const g = Object.entries(o.global || {}).filter(([k, v]) => globaux.find((x) => x.key === k)?.origin !== v).length;
    const f = Object.values(o.families || {}).filter((v) => v !== 1).length;
    const i = Object.entries(o.items || {}).filter(([k, v]) => parCle.get(k)?.origin !== v).length;
    return g + f + i;
  }

  return {
    TUNABLES: entrees,
    FAMILIES: familles,
    GLOBAL_TUNABLES: globaux,
    KIND_LABELS,
    TUNING_FORMAT_VERSION: version,
    getTunable: (k) => parCle.get(k),
    emptyOverrides,
    sanitizeOverrides,
    effectiveValue,
    applyOverrides,
    restoreOrigins,
    countActiveOverrides,
  };
}

/** Raccourci : entrée de registre pointant sur `obj[champ]`. */
export function entree(family, id, label, kind, obj, champ) {
  return {
    key: `${family}.${id}.${champ}`,
    family,
    label,
    kind,
    read: () => obj[champ],
    write: (v) => { obj[champ] = v; },
  };
}
