// Adaptateur du mode dev pour le jeu V1 : tout ce que le panneau (panel.js) doit savoir de la
// version du jeu. La V2 fournit le sien (src/v2/dev/adaptateur-v2.js).
import { DevSession } from './session.js';
import { listPaybacks, DEFAULT_TAPS_PER_SECOND } from './payback.js';
import * as reglages from './tunables.js';
import { DEV_KEYS, loadHistory } from './storage.js';

export function adaptateurV1(engine) {
  return {
    nom: 'V1',
    cles: DEV_KEYS,
    reglages,
    frappesParDefaut: DEFAULT_TAPS_PER_SECOND,
    creerSession: (p) => new DevSession({ engine, ...p }),
    listPaybacks: (opts) => listPaybacks(engine.state, opts),
    historique: () => loadHistory(),
    etat: () => engine.state,
  };
}
