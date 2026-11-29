// Démarrage du mode dev — appelé par main.js AVANT la création du moteur, pour que les
// réglages soient en place dès le calcul de la production hors-ligne.
// Hors mode dev, ne fait rien : aucun réglage n'est appliqué, aucun panneau n'est chargé.
import { DEV_KEYS, readJson, resolveDevEnabled } from './storage.js';
import { applyOverrides, emptyOverrides, sanitizeOverrides } from './tunables.js';

export function bootDev() {
  const hooks = { timeScale: 1 };
  const enabled = resolveDevEnabled();
  if (!enabled) return { enabled: false, hooks, overrides: emptyOverrides() };
  const { overrides } = sanitizeOverrides(readJson(DEV_KEYS.tuning, null));
  applyOverrides(overrides);
  return { enabled: true, hooks, overrides };
}
