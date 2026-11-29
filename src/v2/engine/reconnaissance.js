// Reconnaissance des patterns au vol — pure, sans état caché.
//
// Le joueur joue librement ; à chaque frappe on regarde si la FIN de ses dernières frappes
// reproduit un pattern assigné (et rechargé). Règles (SPEC_V2 §5.1) :
//   - l'ordre des positions doit être exact ;
//   - le rythme compte à partir du niveau 2, sans dépendre du tempo : on compare les
//     PROPORTIONS des intervalles joués à celles du pattern (un joueur lent comme un joueur
//     rapide peut réussir) ;
//   - chevauchements : le plus long l'emporte. Si un pattern court vient de se terminer mais
//     que les mêmes frappes sont le début d'un pattern plus long encore possible, on attend :
//     soit le long aboutit (seul lui paie), soit il échoue et le court est payé à ce moment-là.
import { NIVEAUX_PATTERN } from '../../data/v2/economie.js';
import { indexDePosition } from './instrument.js';

export const TAILLE_MEMOIRE = 24;
// Une pause plus longue que ça coupe la phrase : un pattern se joue d'une traite.
export const PAUSE_MAX_MS = 2500;

export function indicesDuPattern(pattern) {
  return pattern.tab.map(indexDePosition);
}

/** Écart relatif maximal entre les intervalles joués et ceux attendus (à tempo libre). */
export function ecartRythme(instants, rythme) {
  const joues = [];
  for (let i = 1; i < instants.length; i++) joues.push(instants[i] - instants[i - 1]);
  const sommeJoue = joues.reduce((a, b) => a + b, 0);
  const sommeAttendu = rythme.reduce((a, b) => a + b, 0);
  if (sommeJoue <= 0) return Infinity;
  const k = sommeJoue / sommeAttendu; // durée d'un temps chez ce joueur
  let max = 0;
  for (let i = 0; i < joues.length; i++) {
    const attendu = k * rythme[i];
    max = Math.max(max, Math.abs(joues[i] - attendu) / attendu);
  }
  return max;
}

/** Le pattern est-il joué exactement à la fin de `frappes` ? */
export function correspondFin(frappes, pattern) {
  const idx = indicesDuPattern(pattern);
  const n = idx.length;
  if (frappes.length < n) return false;
  const fin = frappes.slice(-n);
  for (let i = 0; i < n; i++) if (fin[i].index !== idx[i]) return false;
  const tol = NIVEAUX_PATTERN[pattern.niveau].toleranceRythme;
  if (tol === null || tol === undefined) return true;
  return ecartRythme(fin.map((f) => f.t), pattern.rythme) <= tol;
}

/** Les dernières frappes sont-elles le début (strict) de ce pattern, sur au moins `min` notes ? */
export function estDebutDe(frappes, pattern, min) {
  const idx = indicesDuPattern(pattern);
  for (let k = Math.min(idx.length - 1, frappes.length); k >= Math.max(1, min); k--) {
    const fin = frappes.slice(-k);
    let ok = true;
    for (let i = 0; i < k; i++) {
      if (fin[i].index !== idx[i]) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

/**
 * Traite une frappe. `etat` = { frappes, enAttente } (géré par l'appelant, voir creerSuivi).
 * `eligibles` = patterns assignés et rechargés. Retourne les patterns à payer maintenant
 * (0, 1, ou 2 si un pattern court en attente est payé au moment où le long échoue).
 */
export function suivreFrappe(suivi, frappe, eligibles) {
  const precedente = suivi.frappes[suivi.frappes.length - 1];
  if (precedente && frappe.t - precedente.t > PAUSE_MAX_MS && !suivi.enAttente) suivi.frappes = [];
  suivi.frappes.push(frappe);
  if (suivi.frappes.length > TAILLE_MEMOIRE) suivi.frappes.shift();
  const payes = [];

  // 1. Un pattern court attendait qu'un long se décide : le long continue-t-il ?
  if (suivi.enAttente) {
    const { pattern, longs } = suivi.enAttente;
    const longFini = longs.find((p) => eligibles.includes(p) && correspondFin(suivi.frappes, p));
    if (longFini) {
      suivi.enAttente = null;
      suivi.frappes = [];
      return [longFini];
    }
    const encorePossible = longs.some((p) => eligibles.includes(p) && estDebutDe(suivi.frappes, p, 1));
    if (!encorePossible) {
      payes.push(pattern);
      suivi.enAttente = null;
      suivi.frappes = [frappe]; // la frappe qui a rompu le long peut commencer autre chose
    }
  }

  // 2. Un pattern se termine-t-il sur cette frappe ? Le plus long l'emporte.
  const finis = eligibles
    .filter((p) => !payes.includes(p) && correspondFin(suivi.frappes, p))
    .sort((a, b) => b.tab.length - a.tab.length || b.niveau - a.niveau);
  if (finis.length) {
    const gagnant = finis[0];
    const longs = eligibles.filter((p) => p.tab.length > gagnant.tab.length && estDebutDe(suivi.frappes, p, gagnant.tab.length));
    if (longs.length) {
      suivi.enAttente = { pattern: gagnant, longs };
    } else {
      payes.push(gagnant);
      suivi.frappes = []; // les frappes d'un pattern payé ne servent pas deux fois
    }
  }
  return payes;
}

/**
 * Un pattern court attend un long, mais le joueur s'est arrêté de jouer : passé ce délai, on
 * paie le court. Retourne le pattern à payer, ou null.
 */
export function expirerAttente(suivi, maintenant, delaiMs = 1500) {
  if (!suivi.enAttente) return null;
  const derniere = suivi.frappes[suivi.frappes.length - 1];
  if (!derniere || maintenant - derniere.t < delaiMs) return null;
  const { pattern } = suivi.enAttente;
  suivi.enAttente = null;
  suivi.frappes = [];
  return pattern;
}

export function creerSuivi() {
  return { frappes: [], enAttente: null };
}
