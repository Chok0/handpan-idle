// MoteurV2 — point d'entrée unique du jeu V2. L'interface ne mute jamais l'état elle-même :
// tout passe par ces méthodes, minces au-dessus des modules purs (economie, offres,
// reconnaissance). Toutes les formules viennent de `src/data/v2/economie.js`.
import * as E from '../../data/v2/economie.js';
import { RECIT_LIEUX_JEU, RECIT_LIEUX_PROD } from '../../data/v2/recit.js';
import { listerOffres, trouverOffre } from './offres.js';
import { creerSuivi, suivreFrappe, expirerAttente } from './reconnaissance.js';
import { notesInstrument } from './instrument.js';
import {
  creerEtat, migrer, lireSauvegarde, ecrireSauvegarde, effacerSauvegarde, archiverV1,
} from './etat.js';

const AUTOSAVE_S = 15;
const ASSIGNABLES = new Set([
  ...E.ACCOMPAGNATEURS.map((a) => a.id),
  ...E.PATTERNS.map((p) => p.id),
  'metronome',
]);

export function getPattern(id) {
  return E.PATTERNS.find((p) => p.id === id) || null;
}

export class MoteurV2 {
  constructor({ maintenant = Date.now() } = {}) {
    this.etat = creerEtat(maintenant);
    this.suivi = creerSuivi();
    this.suiteMorceau = []; // [{ id, t }] patterns récemment reconnus (pour les morceaux)
    this._autosave = 0;
    this.evenements = []; // file lue par l'interface (récits, succès, morceaux…)
  }

  // -- Cycle de vie -------------------------------------------------------------------------

  /** Charge la sauvegarde (ou démarre) et crédite l'absence. Retourne un rapport. */
  charger(maintenant = Date.now()) {
    const brut = lireSauvegarde();
    const rapport = { horsLigne: null, pionnier: false };
    if (brut) {
      this.etat = migrer(brut, maintenant);
      const absenceS = Math.max(0, (maintenant - (this.etat.derniereSauvegarde ?? maintenant)) / 1000);
      const gain = E.gainHorsLigne(this.etat, absenceS);
      if (gain > 0) {
        this._crediter(gain);
        rapport.horsLigne = {
          absenceS,
          crediteS: Math.min(absenceS, E.PLAFOND_HORS_LIGNE_S),
          taux: E.LIEUX_PROD[this.etat.lieuProd].horsLigne,
          gain,
        };
      }
    } else {
      this.etat = creerEtat(maintenant);
      if (archiverV1()) {
        this.etat.pionnier = true;
        this._succes('pionnier');
        rapport.pionnier = true;
      }
    }
    this.etat.derniereSauvegarde = maintenant;
    return rapport;
  }

  sauvegarder(maintenant = Date.now()) {
    this.etat.derniereSauvegarde = maintenant;
    return ecrireSauvegarde(this.etat);
  }

  reinitialiser(maintenant = Date.now()) {
    effacerSauvegarde();
    this.etat = creerEtat(maintenant);
    this.suivi = creerSuivi();
    this.suiteMorceau = [];
  }

  // -- Économie -------------------------------------------------------------------------------

  _crediter(gain) {
    if (!(gain > 0) || !Number.isFinite(gain)) return;
    this.etat.pans += gain;
    this.etat.totalFabrique += gain;
  }

  multBoostAtelier(maintenant = Date.now()) {
    const b = this.etat.boostAtelier;
    return b && maintenant < b.jusqua ? b.mult : 1;
  }

  productionParSeconde(maintenant = Date.now()) {
    return E.productionIdle(this.etat) * this.multBoostAtelier(maintenant);
  }

  gainFrappeLibre(enRythme = false) {
    return E.gainFrappe(this.etat, { enRythme });
  }

  /** Boucle de jeu (simulation 10 Hz) : production idle + patterns en attente + autosave. */
  tick(dtS, maintenant = Date.now()) {
    if (dtS <= 0) return 0;
    const gain = this.productionParSeconde(maintenant) * dtS;
    this._crediter(gain);
    const enAttente = expirerAttente(this.suivi, maintenant);
    if (enAttente) this._payerPattern(enAttente, this._frappeMoyenne, maintenant);
    this._autosave += dtS;
    if (this._autosave >= AUTOSAVE_S) {
      this._autosave = 0;
      this.sauvegarder(maintenant);
    }
    return gain;
  }

  // -- Jouer ---------------------------------------------------------------------------------

  notes() {
    return notesInstrument(this.etat.instrument.gamme, this.etat.instrument.tonalite);
  }

  dureeTempsMs() {
    return 60000 / this.etat.bpm;
  }

  /** La frappe tombe-t-elle sur un temps du métronome (grille alignée sur l'horloge) ? */
  estEnRythme(maintenant) {
    if (!this.etat.sac.includes('metronome')) return false;
    const temps = this.dureeTempsMs();
    const phase = maintenant % temps;
    const ecart = Math.min(phase, temps - phase);
    return ecart <= temps * E.TOLERANCE_RYTHME;
  }

  /** Patterns assignés et rechargés (ou attendus pour continuer un morceau en cours). */
  patternsEligibles(maintenant = Date.now()) {
    const attendus = this._patternsAttendusParMorceau(maintenant);
    return this.etat.sac
      .map(getPattern)
      .filter(Boolean)
      .filter((p) => (this.etat.recharges[p.id] || 0) <= maintenant || attendus.has(p.id));
  }

  /**
   * Frappe une note. Retourne { gain, enRythme, patterns: [{ id, bonus }], morceau }.
   * `index` : 0 = ding, 1-9 = couronne du grave à l'aigu.
   */
  frapper(index, maintenant = Date.now()) {
    const enRythme = this.estEnRythme(maintenant);
    const gain = this.gainFrappeLibre(enRythme);
    this._crediter(gain);
    this.etat.totalFrappes += 1;

    // Gain moyen des dernières frappes : base du bonus de pattern (métronome compris).
    this._frappeMoyenne = this._frappeMoyenne ? this._frappeMoyenne * 0.8 + gain * 0.2 : gain;
    const resultat = { gain, enRythme, patterns: [], morceau: null };
    const payes = suivreFrappe(this.suivi, { index, t: maintenant }, this.patternsEligibles(maintenant));
    for (const p of payes) {
      const r = this._payerPattern(p, this._frappeMoyenne, maintenant);
      resultat.patterns.push(r);
      if (r.morceau) resultat.morceau = r.morceau;
    }
    return resultat;
  }

  _payerPattern(pattern, frappeMoyenne, maintenant) {
    const bonus = E.bonusPattern(pattern, frappeMoyenne || this.gainFrappeLibre());
    this._crediter(bonus);
    this.etat.patternsReussis += 1;
    this.etat.recharges[pattern.id] = maintenant + E.NIVEAUX_PATTERN[pattern.niveau].rechargeS * 1000;
    const morceau = this._suivreMorceau(pattern.id, maintenant);
    this.evenements.push({ type: 'pattern', id: pattern.id, bonus });
    return { id: pattern.id, bonus, morceau };
  }

  // -- Morceaux connus ------------------------------------------------------------------------

  _morceauxDeLInstrument() {
    const { gamme, tonalite } = this.etat.instrument;
    return E.MORCEAUX.filter((m) => m.gamme === gamme && m.tonalite === tonalite);
  }

  _suiteRecente(maintenant) {
    // On ne garde que la chaîne continue la plus récente (patterns enchaînés sans pause).
    const suite = [];
    let t = maintenant;
    for (let i = this.suiteMorceau.length - 1; i >= 0; i--) {
      if (t - this.suiteMorceau[i].t > E.MORCEAU_ENCHAINEMENT_S * 1000) break;
      suite.unshift(this.suiteMorceau[i].id);
      t = this.suiteMorceau[i].t;
    }
    return suite;
  }

  /** Patterns qui continuent un morceau entamé : leur recharge est suspendue (SPEC §5.1). */
  _patternsAttendusParMorceau(maintenant) {
    const attendus = new Set();
    const suite = this._suiteRecente(maintenant);
    if (!suite.length) return attendus;
    for (const m of this._morceauxDeLInstrument()) {
      for (let k = Math.min(suite.length, m.suite.length - 1); k >= 1; k--) {
        const fin = suite.slice(-k);
        if (fin.every((id, i) => id === m.suite[i])) {
          attendus.add(m.suite[k]);
          break;
        }
      }
    }
    return attendus;
  }

  _suivreMorceau(patternId, maintenant) {
    this.suiteMorceau.push({ id: patternId, t: maintenant });
    if (this.suiteMorceau.length > 32) this.suiteMorceau.shift();
    const suite = this._suiteRecente(maintenant);
    for (const m of this._morceauxDeLInstrument()) {
      const n = m.suite.length;
      if (suite.length < n) continue;
      if (!suite.slice(-n).every((id, i) => id === m.suite[i])) continue;
      this.suiteMorceau = [];
      if ((this.etat.rechargesMorceaux[m.id] || 0) > maintenant) {
        return { id: m.id, nom: m.nom, type: m.type, enRecharge: true, gain: 0 };
      }
      this.etat.rechargesMorceaux[m.id] = maintenant + m.rechargeS * 1000;
      this.etat.morceauxReussis += 1;
      this._succes('premier_morceau');
      let gain = 0;
      if (m.type === 'jeu') {
        gain = m.dureeGainS * E.FRAPPES_PAR_S_REFERENCE * this.gainFrappeLibre();
        this._crediter(gain);
      } else {
        this.etat.boostAtelier = { mult: m.boost, jusqua: maintenant + m.dureeS * 1000 };
      }
      const r = { id: m.id, nom: m.nom, type: m.type, gain, boost: m.boost, dureeS: m.dureeS };
      this.evenements.push({ type: 'morceau', ...r });
      return r;
    }
    return null;
  }

  // -- Boutique -------------------------------------------------------------------------------

  offres() {
    return listerOffres(this.etat);
  }

  acheter(cle) {
    const offre = trouverOffre(this.etat, cle);
    if (!offre) return { ok: false, raison: 'inconnu' };
    if (offre.statut !== 'dispo') return { ok: false, raison: offre.raison || offre.statut };
    if (this.etat.pans < offre.prix) return { ok: false, raison: 'trop_cher' };
    this.etat.pans -= offre.prix;
    const lieuJeuAvant = this.etat.lieuJeu;
    const lieuProdAvant = this.etat.lieuProd;
    offre.appliquer(this.etat);

    // Conséquences visibles par le joueur.
    if (offre.famille === 'emplacement') this.etat.sac.push(null);
    if (ASSIGNABLES.has(cle.split(':').pop()) && !offre.repetable) this.assigner(cle.split(':').pop());
    if (offre.famille === 'gamme') this.etat.instrument.gamme = cle.split(':')[1];
    if (offre.famille === 'tonalité') this.etat.instrument.tonalite = cle.slice(4);
    if (this.etat.lieuJeu !== lieuJeuAvant) this._arriveeLieuJeu();
    if (this.etat.lieuProd !== lieuProdAvant) {
      const lieu = E.LIEUX_PROD[this.etat.lieuProd];
      this.evenements.push({ type: 'lieu-prod', id: lieu.id, nom: lieu.nom, texte: RECIT_LIEUX_PROD[lieu.id] });
    }
    return { ok: true, offre };
  }

  _arriveeLieuJeu() {
    const lieu = E.LIEUX_JEU[this.etat.lieuJeu];
    this.evenements.push({ type: 'lieu-jeu', id: lieu.id, nom: lieu.nom, texte: RECIT_LIEUX_JEU[lieu.id] });
    const dernier = this.etat.lieuJeu === E.LIEUX_JEU.length - 1;
    if (dernier && E.LIEUX_PROD[this.etat.lieuProd].artisan) this._succes('rester_artisan');
  }

  _succes(id) {
    if (this.etat.succes.includes(id)) return;
    this.etat.succes.push(id);
    this.evenements.push({ type: 'succes', id });
  }

  // -- Le Sac -----------------------------------------------------------------------------------

  /** Objets achetés qui peuvent aller dans le Sac. */
  inventaire() {
    return [
      ...(this.etat.metronome ? ['metronome'] : []),
      ...this.etat.accompagnateurs,
      ...this.etat.patterns,
    ];
  }

  /** Assigne un objet dans un emplacement (le premier libre si `case` est omis). */
  assigner(id, numCase) {
    if (!this.inventaire().includes(id)) return { ok: false, raison: 'non_possede' };
    if (this.etat.sac.includes(id)) return { ok: false, raison: 'deja_assigne' };
    const i = numCase ?? this.etat.sac.indexOf(null);
    if (i < 0 || i >= this.etat.sac.length) return { ok: false, raison: 'sac_plein' };
    this.etat.sac[i] = id;
    return { ok: true, case: i };
  }

  retirer(numCase) {
    if (numCase < 0 || numCase >= this.etat.sac.length) return { ok: false };
    this.etat.sac[numCase] = null;
    return { ok: true };
  }

  /**
   * Change d'instrument (gamme et tonalité possédées). Les objets incompatibles sont retirés
   * d'office et annoncés (un pattern qui utiliserait une note absente). Avec des instruments
   * tous en 10 notes, rien n'est retiré aujourd'hui ; la règle est prête pour l'extension.
   */
  choisirInstrument(gamme, tonalite) {
    if (!this.etat.gammes.includes(gamme) || !this.etat.tonalites.includes(tonalite)) return { ok: false, retires: [] };
    this.etat.instrument = { gamme, tonalite };
    const nbNotes = this.notes().length;
    const retires = [];
    this.etat.sac = this.etat.sac.map((id) => {
      const p = getPattern(id);
      if (p && p.tab.some((pos) => (pos === 'D' ? 0 : Number(pos)) >= nbNotes)) {
        retires.push(id);
        return null;
      }
      return id;
    });
    this.suivi = creerSuivi();
    this.suiteMorceau = [];
    return { ok: true, retires };
  }

  regler(cle, valeur) {
    if (cle === 'bpm') {
      this.etat.bpm = Math.max(E.BPM_MIN, Math.min(this.etat.bpmMax, Math.round(valeur)));
      return this.etat.bpm;
    }
    if (cle in this.etat.reglages) this.etat.reglages[cle] = valeur;
    return valeur;
  }

  lireEvenements() {
    const e = this.evenements;
    this.evenements = [];
    return e;
  }
}
