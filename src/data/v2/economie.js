// PanIdle V2 — PROPOSITION D'ÉQUILIBRAGE (données + formules pures).
//
// Source de vérité chiffrée de la spec V2 (SPEC_V2.md §13). La simulation
// `tests/simulation/v2/simuler.mjs` la consomme pour vérifier le rythme de progression ; le
// moteur V2 la lira telle quelle. Les noms marqués (provisoire) attendent les listes de
// l'artisan : changer un nom ne change rien à l'équilibre, changer un nombre si.
//
// Les quatre règles qui fixent tous les nombres ci-dessous :
//   1. Temps de retour. Un achat est « juste » quand il se rembourse en un temps qui croît
//      lentement au fil du jeu : ~30 s au début, quelques minutes au milieu, 10-20 min à la
//      fin. En dessous on achète sans réfléchir, au-dessus on attend sans rien décider.
//   2. Paliers géométriques. D'un palier au suivant, le prix est multiplié par ~10-15 et
//      l'effet par ~3-6 : chaque palier est moins rentable par ♫ que le précédent, mais c'est
//      le seul moyen de continuer à grandir.
//   3. Additif dans une famille, multiplicatif entre familles. Deux accompagnateurs
//      s'additionnent (+25 % et +50 % = +75 %), l'orchestre multiplie le lieu, qui multiplie
//      l'instrument. Garde des chiffres lisibles et évite l'explosion numérique vécue en V1.
//   4. Prix des exemplaires : coût(n) = base × 1,15^n (standard du genre, inchangé).

import { PRIX } from './prix.js';

export const CROISSANCE_PRIX = 1.15;

/** Prix d'un objet unique : calibré (prix.js) s'il l'a été, sinon la valeur de départ. */
function prix(cle, depart) {
  return PRIX[cle] ?? depart;
}

// ------------------------------------------------------------------------------------------
// Côté jeu : lieux où l'on joue (trajectoire ascendante)
// ------------------------------------------------------------------------------------------
// audience : × sur tous les gains actifs (plus de public, plus de pièces dans l'étui).
// demande  : × sur la production idle (pont actif → idle : un lieu plus prestigieux fait
//            vendre plus de pans).
export const LIEUX_JEU = [
  { id: 'rue', nom: 'Rue sale', cout: prix('jeu:rue', 0), audience: 1, demande: 1 },
  { id: 'marche', nom: 'Place du marché (provisoire)', cout: prix('jeu:marche', 3_000), audience: 2.5, demande: 1.15 },
  { id: 'terrasse', nom: 'Terrasse de café (provisoire)', cout: prix('jeu:terrasse', 60_000), audience: 2.5, demande: 1.15 },
  { id: 'kiosque', nom: 'Kiosque du parc (provisoire)', cout: prix('jeu:kiosque', 1_500_000), audience: 2.5, demande: 1.15 },
  { id: 'festival', nom: 'Scène de festival (provisoire)', cout: prix('jeu:festival', 40_000_000), audience: 2.5, demande: 1.15 },
  { id: 'foret', nom: 'Forêt enchantée', cout: prix('jeu:foret', 1.2e9), audience: 2.5, demande: 1.15 },
  { id: 'sommet', nom: 'Sommet de la montagne', cout: prix('jeu:sommet', 4e10), audience: 2.5, demande: 1.15 },
];

// ------------------------------------------------------------------------------------------
// Côté production : déménagements (trajectoire descendante, facultative)
// ------------------------------------------------------------------------------------------
// mult        : × sur la production idle.
// plafond     : nombre maximal d'employés.
// etablis     : nombre maximal d'autoclickers de chaque type (la place sur les établis).
//               L'idle grandit en déménageant, pas en empilant des marteaux à l'infini.
// remiseJeu   : × sur le prix des lieux de JEU (pont idle → actif : l'usine paie la scène).
// horsLigne   : part de la production idle créditée pendant l'absence. Le petit atelier
//               dort quand l'artisan dort (10 %) ; la dark factory tourne la nuit (60 %).
//               C'est le vrai prix du chemin artisan, et le vrai attrait de l'industrie.
export const LIEUX_PROD = [
  { id: 'atelier', nom: 'Petit atelier doré', cout: prix('prod:atelier', 0), mult: 1, plafond: 5, etablis: { marteau: 10 }, remiseJeu: 1, horsLigne: 0.1 },
  { id: 'hangar', nom: 'Hangar', cout: prix('prod:hangar', 40_000), mult: 1.3, plafond: 15, etablis: { marteau: 15, marteau_pneumatique: 10 }, remiseJeu: 0.75, horsLigne: 0.2 },
  { id: 'usine', nom: 'Usine', cout: prix('prod:usine', 6_000_000), mult: 1.5, plafond: 30, etablis: { marteau: 20, marteau_pneumatique: 25 }, remiseJeu: 0.75, horsLigne: 0.35 },
  { id: 'dark_factory', nom: 'Dark factory', cout: prix('prod:dark_factory', 9e8), mult: 1.75, plafond: 60, etablis: { marteau: 25, marteau_pneumatique: 50 }, remiseJeu: 0.75, horsLigne: 0.6 },
];

// ------------------------------------------------------------------------------------------
// Atelier : autoclickers, employés, équipements
// ------------------------------------------------------------------------------------------
// Un autoclicker frappe l'instrument tout seul : chaque frappe vaut la valeur de note de
// l'instrument (décision : l'autoclic dépend de l'instrument, pas du Sac).
export const AUTOCLICKERS = [
  { id: 'marteau', nom: 'Marteau', lieu: 'atelier', coutBase: 40, frappesParS: 0.1 },
  { id: 'marteau_pneumatique', nom: 'Marteau pneumatique', lieu: 'hangar', coutBase: 25_000, frappesParS: 0.6 },
];

// Les employés multiplient les autoclickers : bonus additifs entre eux, plafonnés par le lieu.
// Plafond atteint : on PROMEUT (un employé passe à l'échelon supérieur, sans prendre de place
// en plus) pour PROMOTION × le prix d'embauche de l'échelon visé.
export const EMPLOYES = [
  { id: 'apprenti', nom: 'Apprenti', lieu: 'atelier', coutBase: 150, bonus: 0.08 },
  { id: 'ouvrier', nom: 'Ouvrier', lieu: 'hangar', coutBase: 40_000, bonus: 0.15 },
  { id: 'accordeur', nom: 'Accordeur', lieu: 'usine', coutBase: 3_000_000, bonus: 0.25 },
  { id: 'master_tuner', nom: 'Master tuner', lieu: 'dark_factory', coutBase: 1.2e8, bonus: 0.4 },
];

export const PROMOTION = 0.8;

// Achats uniques, multiplicatifs entre eux.
export const EQUIPEMENTS = [
  { id: 'torches', nom: 'Torches', lieu: 'atelier', cout: prix('equip:torches', 400), mult: 1.25 },
  { id: 'four', nom: 'Four', lieu: 'atelier', cout: prix('equip:four', 6_000), mult: 1.4 },
  { id: 'presse_manuelle', nom: 'Presse manuelle', lieu: 'hangar', cout: prix('equip:presse_manuelle', 300_000), mult: 1.6 },
  { id: 'presse_hydraulique', nom: 'Presse hydraulique', lieu: 'usine', cout: prix('equip:presse_hydraulique', 6e7), mult: 1.8 },
  { id: 'cnc', nom: 'CNC à handpan', lieu: 'dark_factory', cout: prix('equip:cnc', 2e10), mult: 2.5 },
];

// ------------------------------------------------------------------------------------------
// Conception : la collection (valeur de note partagée par tous les instruments)
// ------------------------------------------------------------------------------------------
// Proposition : la valeur de note dépend de la COLLECTION (gammes et tonalités possédées),
// pas de l'instrument joué. Tous les instruments rapportent donc pareil ; on choisit celui
// qu'on joue pour la musique et pour les morceaux connus, jamais par calcul. Sans ça, le
// dernier instrument acheté serait toujours le meilleur : stratégie dominante, et la
// découverte des gammes (pilier 2) mourrait.
export const VALEUR_NOTE_BASE = 1;
export const MULT_PAR_GAMME = 1.6;
export const MULT_PAR_TONALITE = 1.3;

export const GAMMES = [
  { id: 'kurd', nom: 'Kurd', cout: prix('gamme:kurd', 0) },
  { id: 'amara', nom: 'Amara', cout: prix('gamme:amara', 800) },
  { id: 'celtic', nom: 'Celtic Minor', cout: prix('gamme:celtic', 12_000) },
  { id: 'pygmy', nom: 'Pygmy', cout: prix('gamme:pygmy', 200_000) },
  { id: 'hijaz', nom: 'Hijaz', cout: prix('gamme:hijaz', 4_000_000) },
  { id: 'sabye', nom: 'Sabye', cout: prix('gamme:sabye', 8e7) },
  { id: 'integral', nom: 'Integral (provisoire)', cout: prix('gamme:integral', 1.6e9) },
  { id: 'annaziska', nom: 'Annaziska', cout: prix('gamme:annaziska', 3e10) },
];

export const TONALITES = [
  { id: 'D', nom: 'Ré', cout: prix('ton:D', 0) },
  { id: 'E', nom: 'Mi', cout: prix('ton:E', 5_000) },
  { id: 'C', nom: 'Do', cout: prix('ton:C', 150_000) },
  { id: 'F', nom: 'Fa', cout: prix('ton:F', 5_000_000) },
  { id: 'C#', nom: 'Do#', cout: prix('ton:C#', 1.5e8) },
  { id: 'G', nom: 'Sol', cout: prix('ton:G', 5e9) },
];

// ------------------------------------------------------------------------------------------
// Le Sac : emplacements, Music Shop, Studio
// ------------------------------------------------------------------------------------------
export const EMPLACEMENTS_DEPART = 2;
export const EMPLACEMENTS = [
  prix('slot:3', 1_200),
  prix('slot:4', 80_000),
  prix('slot:5', 8_000_000),
  prix('slot:6', 1e9),
]; // prix des 3e, 4e, 5e, 6e emplacements

// Accompagnateurs : bonus additifs entre eux, actifs seulement s'ils sont dans le Sac.
export const ACCOMPAGNATEURS = [
  { id: 'shaker', nom: 'Shaker (provisoire)', cout: prix('acc:shaker', 250), bonus: 0.4 },
  { id: 'didgeridoo', nom: 'Didgeridoo', cout: prix('acc:didgeridoo', 8_000), bonus: 0.6 },
  { id: 'cajon', nom: 'Cajón (provisoire)', cout: prix('acc:cajon', 250_000), bonus: 1.2 },
  { id: 'contrebasse', nom: 'Contrebasse (provisoire)', cout: prix('acc:contrebasse', 1e7), bonus: 2.5 },
  { id: 'shruti', nom: 'Shruti box (provisoire)', cout: prix('acc:shruti', 5e8), bonus: 5 },
  { id: 'violoncelle', nom: 'Violoncelle (provisoire)', cout: prix('acc:violoncelle', 2.5e10), bonus: 10 },
];

// Métronome : dans le Sac, une frappe en rythme vaut ×2. Le BPM ne change pas le gain par
// frappe : il change le nombre de frappes en rythme qu'on peut placer par seconde.
export const METRONOME = { id: 'metronome', nom: 'Métronome', cout: prix('metronome', 600), bonusEnRythme: 2 };

// Patterns : pendant un pattern reconnu, chaque note vaut × le multiplicateur du niveau.
// Recharge : délai après usage avant que le même pattern repaie.
export const NIVEAUX_PATTERN = {
  1: { notes: 4, mult: 3, rechargeS: 8 },
  2: { notes: 8, mult: 6, rechargeS: 12 },
  3: { notes: 16, mult: 12, rechargeS: 20 },
};

export const PATTERNS = [
  { id: 'devotion', nom: 'Dévotion', tab: 'D-D-D-D', niveau: 1, cout: prix('pat:devotion', 25) },
  { id: 'banana_groove', nom: 'Banana Groove', tab: 'D-1-D-2', niveau: 1, cout: prix('pat:banana_groove', 150) },
  { id: 'la_balance', nom: 'La Balance', tab: 'D-4-D-5', niveau: 1, cout: prix('pat:la_balance', 400) },
  { id: 'niv1_d', nom: 'Pattern niv. 1 n° 4 (provisoire)', tab: '', niveau: 1, cout: prix('pat:niv1_d', 2_000) },
  { id: 'l_etoile', nom: "L'Étoile", tab: 'D-1-D-3-D-6-3-1', niveau: 2, cout: prix('pat:l_etoile', 15_000) },
  { id: 'niv2_b', nom: 'Pattern niv. 2 n° 2 (provisoire)', tab: '', niveau: 2, cout: prix('pat:niv2_b', 120_000) },
  { id: 'niv2_c', nom: 'Pattern niv. 2 n° 3 (provisoire)', tab: '', niveau: 2, cout: prix('pat:niv2_c', 1_000_000) },
  { id: 'niv2_d', nom: 'Pattern niv. 2 n° 4 (provisoire)', tab: '', niveau: 2, cout: prix('pat:niv2_d', 8_000_000) },
  { id: 'niv3_a', nom: 'Pattern niv. 3 n° 1 (provisoire)', tab: '', niveau: 3, cout: prix('pat:niv3_a', 1e8) },
  { id: 'niv3_b', nom: 'Pattern niv. 3 n° 2 (provisoire)', tab: '', niveau: 3, cout: prix('pat:niv3_b', 2e9) },
  { id: 'niv3_c', nom: 'Pattern niv. 3 n° 3 (provisoire)', tab: '', niveau: 3, cout: prix('pat:niv3_c', 4e10) },
];

// Morceaux d'atelier (pont actif → idle) : rejouer un morceau donne un coup de fouet
// temporaire à la production. Hors de la simulation de base : ils s'ajoutent par-dessus.
export const MORCEAU_ATELIER = { boost: 3, dureeS: 60, rechargeS: 600 };

// ------------------------------------------------------------------------------------------
// Formules pures (aucun état caché)
// ------------------------------------------------------------------------------------------

export function coutExemplaire(base, possedes) {
  return Math.ceil(base * Math.pow(CROISSANCE_PRIX, possedes));
}

export function etatInitial() {
  return {
    lieuJeu: 0,
    lieuProd: 0,
    autoclickers: Object.fromEntries(AUTOCLICKERS.map((a) => [a.id, 0])),
    employes: Object.fromEntries(EMPLOYES.map((e) => [e.id, 0])),
    equipements: [],
    gammes: ['kurd'],
    tonalites: ['D'],
    emplacements: EMPLACEMENTS_DEPART,
    accompagnateurs: [],
    metronome: false,
    patterns: [],
    sac: [], // ids assignés (accompagnateurs, 'metronome', patterns)
  };
}

const LIEU_PROD_INDEX = Object.fromEntries(LIEUX_PROD.map((l, i) => [l.id, i]));
export function lieuProdAtteint(etat, lieuId) {
  return etat.lieuProd >= LIEU_PROD_INDEX[lieuId];
}

export function valeurNote(etat) {
  return (
    VALEUR_NOTE_BASE *
    Math.pow(MULT_PAR_GAMME, etat.gammes.length - 1) *
    Math.pow(MULT_PAR_TONALITE, etat.tonalites.length - 1)
  );
}

export function audience(etat) {
  let m = 1;
  for (let i = 1; i <= etat.lieuJeu; i++) m *= LIEUX_JEU[i].audience;
  return m;
}

export function demande(etat) {
  let m = 1;
  for (let i = 1; i <= etat.lieuJeu; i++) m *= LIEUX_JEU[i].demande;
  return m;
}

export function remiseLieuxJeu(etat) {
  let m = 1;
  for (let i = 1; i <= etat.lieuProd; i++) m *= LIEUX_PROD[i].remiseJeu;
  return m;
}

export function coutLieuJeu(etat, index) {
  return Math.ceil(LIEUX_JEU[index].cout * remiseLieuxJeu(etat));
}

export function etablisMax(etat, autoId) {
  return LIEUX_PROD[etat.lieuProd].etablis[autoId] ?? 0;
}

export function nbEmployes(etat) {
  return Object.values(etat.employes).reduce((a, b) => a + b, 0);
}

/** Production idle (♫/s). */
export function productionIdle(etat) {
  const frappes = AUTOCLICKERS.reduce((s, a) => s + etat.autoclickers[a.id] * a.frappesParS, 0);
  const bonusEmployes = EMPLOYES.reduce((s, e) => s + etat.employes[e.id] * e.bonus, 0);
  const equip = EQUIPEMENTS.filter((e) => etat.equipements.includes(e.id)).reduce((m, e) => m * e.mult, 1);
  return frappes * valeurNote(etat) * (1 + bonusEmployes) * equip * LIEUX_PROD[etat.lieuProd].mult * demande(etat);
}

/**
 * Multiplicateur moyen apporté par les patterns du Sac, pour un joueur donné.
 * Le joueur glisse un pattern dès qu'il est rechargé. Un pattern i occupe n_i notes toutes les
 * (recharge_i + n_i / r) secondes. Les notes ne sont pas extensibles : si les patterns
 * dépassent le débit de frappes, les plus payants passent d'abord (saturation).
 */
export function multPatterns(idsPatterns, joueur) {
  const r = joueur.frappesParS;
  const rows = idsPatterns
    .map((id) => PATTERNS.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => {
      const niv = NIVEAUX_PATTERN[p.niveau];
      const notesParS = niv.notes / (niv.rechargeS + niv.notes / r);
      const reussite = joueur.reussite[p.niveau];
      return { notesParS, gainSupp: (niv.mult - 1) * reussite };
    })
    .sort((a, b) => b.gainSupp - a.gainSupp);
  let restant = r;
  let gain = 0;
  for (const row of rows) {
    const n = Math.min(row.notesParS, restant);
    gain += (n / r) * row.gainSupp;
    restant -= n;
    if (restant <= 0) break;
  }
  return 1 + gain;
}

/** Gain actif par seconde de jeu (♫/s quand on joue), selon le Sac et le joueur. */
export function gainActif(etat, joueur, sac = etat.sac) {
  const acc = ACCOMPAGNATEURS.filter((a) => sac.includes(a.id)).reduce((s, a) => s + a.bonus, 0);
  const metro = sac.includes('metronome')
    ? 1 + (METRONOME.bonusEnRythme - 1) * joueur.precisionRythme
    : 1;
  const pats = multPatterns(sac.filter((id) => PATTERNS.some((p) => p.id === id)), joueur);
  return joueur.frappesParS * valeurNote(etat) * audience(etat) * (1 + acc) * metro * pats;
}

/** Remplit le Sac au mieux (glouton sur le gain marginal — les patterns saturent, donc un
 * glouton qui réévalue à chaque ajout trouve un mélange, pas un seul type d'objet). */
export function meilleurSac(etat, joueur) {
  const dispo = [
    ...etat.accompagnateurs,
    ...(etat.metronome ? ['metronome'] : []),
    ...etat.patterns,
  ];
  const sac = [];
  while (sac.length < etat.emplacements) {
    let best = null;
    let bestGain = gainActif(etat, joueur, sac);
    for (const id of dispo) {
      if (sac.includes(id)) continue;
      const g = gainActif(etat, joueur, [...sac, id]);
      if (g > bestGain + 1e-9) {
        bestGain = g;
        best = id;
      }
    }
    if (!best) break;
    sac.push(best);
  }
  return sac;
}

/** Revenu moyen (♫/s) d'un joueur qui joue une fraction `joueur.partJouee` du temps. */
export function revenuMoyen(etat, joueur) {
  return joueur.partJouee * gainActif(etat, joueur) + productionIdle(etat);
}
