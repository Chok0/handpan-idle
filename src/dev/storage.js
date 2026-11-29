// Persistance du mode dev (localStorage). Séparée de la sauvegarde du jeu : effacer la partie
// ne doit pas effacer les réglages ni l'historique des parties précédentes.
// Toutes les lectures/écritures sont protégées : stockage bloqué (navigation privée, quota
// plein) = le mode dev fonctionne quand même, simplement sans mémoire.
export const DEV_KEYS = {
  enabled: 'panidle_dev_enabled',
  tuning: 'panidle_dev_tuning',
  run: 'panidle_dev_run',
  history: 'panidle_dev_history',
};
export const MAX_HISTORY = 30;

function storage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readJson(key, fallback = null) {
  const s = storage();
  if (!s) return fallback;
  try {
    const raw = s.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key) {
  try {
    storage()?.removeItem(key);
  } catch {
    /* noop */
  }
}

/**
 * Le mode dev s'active par l'URL (`?dev` ou `?dev=1`) et reste actif ensuite sur cet appareil ;
 * `?dev=0` le désactive. Jamais visible d'un joueur qui ne connaît pas l'adresse.
 */
export function resolveDevEnabled(search = typeof location !== 'undefined' ? location.search : '') {
  const params = new URLSearchParams(search);
  if (params.has('dev')) {
    const on = params.get('dev') !== '0';
    writeJson(DEV_KEYS.enabled, on);
    return on;
  }
  return readJson(DEV_KEYS.enabled, false) === true;
}

export function loadHistory(keys = DEV_KEYS) {
  const h = readJson(keys.history, []);
  return Array.isArray(h) ? h : [];
}

export function pushHistory(summary, keys = DEV_KEYS) {
  const h = loadHistory(keys);
  h.unshift(summary);
  writeJson(keys.history, h.slice(0, MAX_HISTORY));
}
