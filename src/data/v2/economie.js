// PanIdle V2 — ÉCONOMIE (données + formules pures). Source de vérité unique : le moteur V2
// (src/v2/engine/) et la simulation (tests/simulation/v2/) lisent ce fichier.
//
// Contenu : listes de l'artisan (lieux de jeu, lieux de production, orchestre, gammes du
// catalogue Mistral Pans). Les noms suivis de « * » sont des PLACEHOLDERS à remplacer.
// Les prix des objets uniques viennent de `prix.js`, calculé depuis le calendrier cible
// (`calendrier.js`) par `npm run v2:calibrer` — ne pas éditer les prix à la main.
//
// Les quatre règles qui fixent les nombres :
//   1. Temps de retour : un achat se rembourse en un temps qui croît lentement au fil du jeu.
//   2. Paliers géométriques : prix ×10-30 d'un palier au suivant, effet ×1,2-2,5.
//   3. Additif dans une famille, multiplicatif entre familles (chiffres lisibles).
//   4. Exemplaires : coût(n) = base × 1,15^n.
import { PRIX } from './prix.js';

export const CROISSANCE_PRIX = 1.15;

// Leviers globaux du mode dev (neutres par défaut ; jamais modifiés hors mode dev).
export const REGLAGE_DEV = { croissancePrix: null, multIdle: 1, multActif: 1 };

/** Prix d'un objet unique : calibré (prix.js) s'il l'a été, sinon la valeur de départ. */
function prix(cle, depart) {
  return PRIX[cle] ?? depart;
}

// ------------------------------------------------------------------------------------------
// Côté jeu : lieux où l'on joue (trajectoire ascendante)
// ------------------------------------------------------------------------------------------
// audience : × sur tous les gains actifs. demande : × sur la production idle (pont actif → idle).
// Tous les décors doivent être animés (demande de l'artisan) : voir docs/DIRECTION_ARTISTIQUE.md.
const AUDIENCE = 1.75;
const DEMANDE = 1.09;
export const LIEUX_JEU = [
  { id: 'rue_miteuse', nom: 'Rue miteuse', cout: 0, audience: 1, demande: 1 },
  { id: 'metro', nom: 'Station de métro', cout: prix('jeu:metro', 300), audience: AUDIENCE, demande: DEMANDE },
  { id: 'terrain_vague', nom: 'Terrain vague', cout: prix('jeu:terrain_vague', 2_000), audience: AUDIENCE, demande: DEMANDE },
  { id: 'plage', nom: 'Plage ensoleillée', cout: prix('jeu:plage', 15_000), audience: AUDIENCE, demande: DEMANDE },
  { id: 'rue_charmante', nom: 'Rue charmante', cout: prix('jeu:rue_charmante', 100_000), audience: AUDIENCE, demande: DEMANDE },
  { id: 'parc_fleuri', nom: 'Parc fleuri', cout: prix('jeu:parc_fleuri', 800_000), audience: AUDIENCE, demande: DEMANDE },
  { id: 'monument', nom: 'Monument parisien', cout: prix('jeu:monument', 6_000_000), audience: AUDIENCE, demande: DEMANDE },
  { id: 'foret', nom: 'Forêt ancestrale', cout: prix('jeu:foret', 5e7), audience: AUDIENCE, demande: DEMANDE },
  { id: 'montagne', nom: 'Montagne majestueuse', cout: prix('jeu:montagne', 4e8), audience: AUDIENCE, demande: DEMANDE },
  { id: 'lac_aurore', nom: 'Nuit étoilée au bord du lac', cout: prix('jeu:lac_aurore', 3e9), audience: AUDIENCE, demande: DEMANDE },
  { id: 'paradis', nom: 'Paradis', cout: prix('jeu:paradis', 3e10), audience: AUDIENCE, demande: DEMANDE },
];

// ------------------------------------------------------------------------------------------
// Côté production : déménagements (trajectoire descendante, facultative)
// ------------------------------------------------------------------------------------------
// mult      : × sur la production idle.         plafond   : employés max.
// etablis   : autoclickers max par type.         remiseJeu : × sur le prix des lieux de JEU.
// horsLigne : part de la production créditée pendant l'absence.
// artisan   : lieu compatible avec le succès « Rester artisan ».
// renvoie   : déménager renvoie tous les employés et les convertit en CNC (dark factory).
export const LIEUX_PROD = [
  {
    id: 'garage', nom: 'Petit atelier bric-à-brac', sousTitre: 'garage DIY en bazar',
    cout: 0, mult: 1, plafond: 2, etablis: { marteau: 5 }, remiseJeu: 1, horsLigne: 0.1, artisan: true,
  },
  {
    id: 'atelier', nom: 'Atelier chaleureux', sousTitre: 'lumière dorée, baie vitrée',
    cout: prix('prod:atelier', 3_000), mult: 1.2, plafond: 6, etablis: { marteau: 10 }, remiseJeu: 1, horsLigne: 0.1, artisan: true,
  },
  {
    id: 'hangar', nom: 'Hangar préfabriqué', sousTitre: 'multipostes de production',
    cout: prix('prod:hangar', 40_000), mult: 1.3, plafond: 15, etablis: { marteau: 15, marteau_pneumatique: 10 }, remiseJeu: 0.75, horsLigne: 0.2,
  },
  {
    id: 'usine', nom: 'Usine multi-étages', sousTitre: 'chaînes et contremaîtres',
    cout: prix('prod:usine', 5_000_000), mult: 1.5, plafond: 30, etablis: { marteau: 20, marteau_pneumatique: 25 }, remiseJeu: 0.75, horsLigne: 0.35,
  },
  {
    id: 'dark_factory', nom: 'Dark factory', sousTitre: 'entièrement automatisée',
    cout: prix('prod:dark_factory', 5e8), mult: 1.75, plafond: 0, etablis: { marteau: 25, marteau_pneumatique: 50, cnc: 60 }, remiseJeu: 0.75, horsLigne: 0.6,
    renvoie: true,
  },
];

// ------------------------------------------------------------------------------------------
// Atelier : autoclickers, employés, équipements
// ------------------------------------------------------------------------------------------
// Un autoclicker frappe l'instrument tout seul ; chaque frappe vaut la valeur de note
// (décision : l'autoclic dépend de l'instrument, pas du Sac).
export const AUTOCLICKERS = [
  { id: 'marteau', nom: 'Marteau', lieu: 'garage', coutBase: 40, frappesParS: 0.1 },
  { id: 'marteau_pneumatique', nom: 'Marteau pneumatique', lieu: 'hangar', coutBase: 25_000, frappesParS: 0.6 },
  // Dark factory : chaque employé renvoyé devient une CNC (règle de l'artisan).
  { id: 'cnc', nom: 'CNC à handpan', lieu: 'dark_factory', coutBase: 5e7, frappesParS: 5 },
];

// Bonus additifs, plafonnés par le lieu. Plafond atteint : on PROMEUT un employé à
// l'échelon supérieur pour PROMOTION × le prix d'embauche de l'échelon visé.
export const EMPLOYES = [
  { id: 'apprenti', nom: 'Apprenti', lieu: 'garage', coutBase: 150, bonus: 0.08 },
  { id: 'compagnon', nom: 'Compagnon', lieu: 'atelier', coutBase: 5_000, bonus: 0.15 },
  { id: 'accordeur', nom: 'Accordeur', lieu: 'hangar', coutBase: 300_000, bonus: 0.25 },
  { id: 'master_tuner', nom: 'Master tuner', lieu: 'usine', coutBase: 5e6, bonus: 0.4 },
];
export const PROMOTION = 0.8;

// Achats uniques, multiplicatifs entre eux.
export const EQUIPEMENTS = [
  { id: 'torches', nom: 'Torches', lieu: 'garage', cout: prix('equip:torches', 180), mult: 1.25 },
  { id: 'four', nom: 'Four', lieu: 'atelier', cout: prix('equip:four', 900), mult: 1.4 },
  { id: 'presse_manuelle', nom: 'Presse manuelle', lieu: 'hangar', cout: prix('equip:presse_manuelle', 100_000), mult: 1.6 },
  { id: 'presse_hydraulique', nom: 'Presse hydraulique', lieu: 'usine', cout: prix('equip:presse_hydraulique', 3e7), mult: 1.8 },
  { id: 'nitruration', nom: 'Four de nitruration automatique*', lieu: 'dark_factory', cout: prix('equip:nitruration', 3e9), mult: 2 },
];

// ------------------------------------------------------------------------------------------
// Conception : la collection
// ------------------------------------------------------------------------------------------
// Proposition retenue : la valeur de note dépend de la COLLECTION, pas de l'instrument joué
// (tous les instruments rapportent pareil, on choisit pour la musique et les morceaux).
// Une tonalité débloquée vaut pour toutes les gammes.
export const VALEUR_NOTE_BASE = 1;
export const MULT_PAR_GAMME = 1.45;
export const MULT_PAR_TONALITE = 1.2;

// Sélection PROPOSÉE dans le catalogue Mistral Pans (février 2026), à confirmer par
// l'artisan. intervalles = demi-tons depuis le ding : [ding, 9 notes de couronne].
// Les gammes du catalogue en 9 notes (ding + 8) sont prolongées d'un degré au-dessus de la
// plus aiguë pour la 9e note de couronne (pas de cyclope sur le pan dessiné ; à confirmer).
export const GAMMES = [
  { id: 'kurd', nom: 'Kurd', toniqueCatalogue: 'D', intervalles: [0, 7, 8, 10, 12, 14, 15, 17, 19, 20], collection: 'Débutants · Mineur', caractere: 'La référence. Mineur complet, riche, intuitif.', cout: 0 },
  { id: 'amara', nom: 'Amara', toniqueCatalogue: 'D', intervalles: [0, 7, 10, 12, 14, 15, 17, 19, 22, 24], collection: 'Débutants · Mineur', caractere: 'Mineur allégé, sans sixte mineure. Très facile.', cout: prix('gamme:amara', 300) },
  { id: 'pygmy', nom: 'Pygmy', toniqueCatalogue: 'D', intervalles: [0, 5, 7, 10, 12, 15, 17, 19, 22, 24], collection: 'Mineur', caractere: 'Pentatonique emblématique du handpan.', cout: prix('gamme:pygmy', 3_000) },
  { id: 'sabye', nom: 'Sabye', toniqueCatalogue: 'E', intervalles: [0, 7, 9, 11, 12, 14, 16, 19, 21, 23], collection: 'Majeur', caractere: 'Le majeur classique du handpan.', cout: prix('gamme:sabye', 30_000) },
  { id: 'la_sirena', nom: 'La Sirena', toniqueCatalogue: 'E', intervalles: [0, 3, 7, 9, 10, 12, 14, 15, 19, 21], collection: 'Modal', caractere: 'Dorien hexa. Mineur lumineux.', cout: prix('gamme:la_sirena', 300_000) },
  { id: 'hijaz', nom: 'Hijaz', toniqueCatalogue: 'D', intervalles: [0, 5, 7, 8, 11, 12, 14, 15, 17, 19], collection: 'Ethnic', caractere: 'Moyen-Orient, flamenco, musique arabe.', cout: prix('gamme:hijaz', 3e6) },
  { id: 'equinox', nom: 'Equinox', toniqueCatalogue: 'F', intervalles: [0, 3, 5, 7, 8, 10, 12, 14, 15, 17], collection: 'Débutants · Mineur', caractere: 'Basses riches, contemplatif.', cout: prix('gamme:equinox', 3e7) },
  { id: 'integral', nom: 'Integral', toniqueCatalogue: 'F', intervalles: [0, 7, 8, 10, 12, 14, 15, 19, 20, 22], collection: 'Mineur', caractere: 'Mystérieux, driving. Sans la quarte.', cout: prix('gamme:integral', 3e8) },
  { id: 'akebono', nom: 'Akebono', toniqueCatalogue: 'G', intervalles: [0, 5, 7, 8, 12, 13, 17, 19, 20, 24], collection: 'Ethnic · Japon', caractere: 'Pentatonique japonaise traditionnelle.', cout: prix('gamme:akebono', 3e9) },
  { id: 'low_pygmy', nom: 'Low Pygmy', toniqueCatalogue: 'F#', intervalles: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15], collection: 'Débutants · Mineur', caractere: 'Grave et enveloppant, sans trou Ding→1re note.', cout: prix('gamme:low_pygmy', 3e10) },
];

export const TONALITES = [
  { id: 'D', nom: 'Ré', cout: 0 },
  { id: 'E', nom: 'Mi', cout: prix('ton:E', 1_500) },
  { id: 'F', nom: 'Fa', cout: prix('ton:F', 40_000) },
  { id: 'C', nom: 'Do', cout: prix('ton:C', 1e6) },
  { id: 'G', nom: 'Sol', cout: prix('ton:G', 2e7) },
  { id: 'C#', nom: 'Do♯', cout: prix('ton:C#', 4e8) },
  { id: 'A', nom: 'La', cout: prix('ton:A', 6e9) },
  { id: 'F#', nom: 'Fa♯', cout: prix('ton:F#', 8e10) },
];

// ------------------------------------------------------------------------------------------
// Le Sac : emplacements, orchestre (Music Shop), patterns (Studio)
// ------------------------------------------------------------------------------------------
export const EMPLACEMENTS_DEPART = 2;
export const EMPLACEMENTS = [
  prix('slot:3', 1_200),
  prix('slot:4', 80_000),
  prix('slot:5', 8_000_000),
  prix('slot:6', 1e9),
]; // prix des 3e, 4e, 5e, 6e emplacements (vendus à l'Atelier, croquis 02)

// Orchestre : bonus additifs, actifs seulement dans le Sac. Chaque accompagnateur sonne en
// drone dans la tonalité de l'instrument joué (src/v2/audio/).
export const ACCOMPAGNATEURS = [
  { id: 'shaker', nom: 'Shaker*', son: 'shaker', cout: prix('acc:shaker', 60), bonus: 0.4 },
  { id: 'didgeridoo', nom: 'Didgeridoo', son: 'didgeridoo', cout: prix('acc:didgeridoo', 1_000), bonus: 0.6 },
  { id: 'tanpura', nom: 'Tanpura', son: 'tanpura', cout: prix('acc:tanpura', 80_000), bonus: 1.2 },
  { id: 'drone_violoncelle', nom: 'Drone de violoncelle', son: 'violoncelle', cout: prix('acc:drone_violoncelle', 8e6), bonus: 2.5 },
  { id: 'dark_synth', nom: 'Synthé dark drone', son: 'dark_synth', cout: prix('acc:dark_synth', 2e8), bonus: 5 },
  { id: 'shruti', nom: 'Shruti box', son: 'shruti', cout: prix('acc:shruti', 2e9), bonus: 10 },
];

// Métronome : dans le Sac, une frappe en rythme vaut ×2. Le tempo se choisit entre BPM_MIN et
// un plafond qui s'achète par paliers de +10 (le gain par frappe ne dépend pas du tempo).
export const METRONOME = { id: 'metronome', nom: 'Métronome', cout: prix('metronome', 110), bonusEnRythme: 2 };
export const BPM_MIN = 60;
export const BPM_DEPART = 80;
export const BPM_MAX = 160;
export const PALIER_BPM = 10;
export function prixPalierBpm(bpmMax) {
  return Math.ceil(200 * Math.pow(3, (bpmMax - BPM_DEPART) / PALIER_BPM));
}
// Fenêtre « en rythme » : ± cette fraction de la durée d'un temps autour de chaque temps.
export const TOLERANCE_RYTHME = 0.15;

// Niveaux de pattern. notes : longueur. mult : × sur chaque note du pattern reconnu.
// recharge : délai avant que le même pattern repaie. toleranceRythme : écart relatif maximal
// entre les intervalles joués et ceux du pattern (null = l'ordre seul compte).
export const NIVEAUX_PATTERN = {
  1: { notes: 4, mult: 3, rechargeS: 8, toleranceRythme: null },
  2: { notes: 8, mult: 6, rechargeS: 12, toleranceRythme: 0.3 },
  3: { notes: 16, mult: 12, rechargeS: 20, toleranceRythme: 0.25 },
};

// Tablature : 'D' = ding, 1-9 = couronne (du grave à l'aigu, numéros dessinés sur le pan).
// rythme : durées entre deux notes, en temps (1 = noire, 0.5 = croche, 0.25 = double).
// Les noms suivis de « * » et leurs tablatures sont des PLACEHOLDERS à remplacer.
export const PATTERNS = [
  { id: 'devotion', nom: 'Dévotion', niveau: 1, tab: ['D', 'D', 'D', 'D'], rythme: [1, 1, 1], cout: prix('pat:devotion', 20) },
  { id: 'banana_groove', nom: 'Banana Groove', niveau: 1, tab: ['D', 1, 'D', 2], rythme: [1, 1, 1], cout: prix('pat:banana_groove', 160) },
  { id: 'la_balance', nom: 'La Balance', niveau: 1, tab: ['D', 4, 'D', 5], rythme: [1, 1, 1], cout: prix('pat:la_balance', 700) },
  { id: 'escalier', nom: "L'Escalier*", niveau: 1, tab: [1, 2, 3, 4], rythme: [1, 1, 1], cout: prix('pat:escalier', 2_500) },
  { id: 'l_etoile', nom: "L'Étoile", niveau: 2, tab: ['D', 1, 'D', 3, 'D', 6, 3, 1], rythme: [1, 1, 1, 1, 1, 1, 1], cout: prix('pat:l_etoile', 30_000) },
  { id: 'vague', nom: 'La Vague*', niveau: 2, tab: [1, 3, 5, 7, 8, 6, 4, 2], rythme: [0.5, 0.5, 0.5, 1, 0.5, 0.5, 0.5], cout: prix('pat:vague', 300_000) },
  { id: 'galop', nom: 'Le Galop*', niveau: 2, tab: ['D', 2, 'D', 2, 'D', 4, 'D', 4], rythme: [0.5, 0.5, 1, 0.5, 0.5, 0.5, 1], cout: prix('pat:galop', 1.5e6) },
  { id: 'pont', nom: 'Le Pont*', niveau: 2, tab: [2, 4, 6, 8, 9, 7, 5, 3], rythme: [0.5, 0.5, 0.5, 0.5, 1, 0.5, 0.5], cout: prix('pat:pont', 4e6) },
  { id: 'spirale', nom: 'La Spirale*', niveau: 3, tab: [1, 2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2], rythme: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], cout: prix('pat:spirale', 3e7) },
  { id: 'tisserand', nom: 'Le Tisserand*', niveau: 3, tab: ['D', 1, 2, 'D', 3, 4, 'D', 5, 6, 'D', 7, 8, 'D', 9, 'D', 'D'], rythme: [0.5, 0.25, 0.75, 0.5, 0.25, 0.75, 0.5, 0.25, 0.75, 0.5, 0.25, 0.75, 0.5, 0.5, 1], cout: prix('pat:tisserand', 4e8) },
  { id: 'orage', nom: "L'Orage*", niveau: 3, tab: ['D', 8, 'D', 7, 'D', 6, 'D', 5, 'D', 4, 'D', 3, 'D', 2, 'D', 1], rythme: [0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.5, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25, 0.25], cout: prix('pat:orage', 4e8) },
];

// Morceaux connus : une suite de patterns, sur une gamme et une tonalité précises.
// effet 'jeu' : gain immédiat = dureeGainS secondes de gains actifs (frappe libre × frappes/s
// de référence). effet 'atelier' : production idle × boost pendant dureeS.
// TOUS PLACEHOLDERS : les vrais morceaux (New York de Sam Maher sur C# Kurd 9,
// L'Internationale…) restent à écrire en patterns par l'artisan.
export const FRAPPES_PAR_S_REFERENCE = 2.5;
export const MORCEAUX = [
  { id: 'premier_air', nom: 'Premier air de rue*', type: 'jeu', gamme: 'kurd', tonalite: 'D', suite: ['devotion', 'banana_groove', 'la_balance', 'devotion'], dureeGainS: 120, rechargeS: 600 },
  { id: 'voyage', nom: 'Le Voyage*', type: 'jeu', gamme: 'sabye', tonalite: 'E', suite: ['l_etoile', 'vague', 'escalier'], dureeGainS: 120, rechargeS: 600 },
  { id: 'chant_machines', nom: "Chant des machines* (place de L'Internationale)", type: 'atelier', gamme: 'kurd', tonalite: 'C', suite: ['galop', 'galop', 'la_balance'], boost: 3, dureeS: 60, rechargeS: 600 },
];
// Délai maximal entre deux patterns d'un même morceau.
export const MORCEAU_ENCHAINEMENT_S = 6;

export const PLAFOND_HORS_LIGNE_S = 12 * 3600;

// ------------------------------------------------------------------------------------------
// Formules pures (aucun état caché)
// ------------------------------------------------------------------------------------------

export function coutExemplaire(base, possedes) {
  return Math.ceil(base * Math.pow(REGLAGE_DEV.croissancePrix ?? CROISSANCE_PRIX, possedes));
}

/** État économique minimal. Le moteur V2 l'étend (pans, réglages…) sans en changer les noms. */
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
    bpmMax: BPM_DEPART,
    patterns: [],
    sac: [], // ids assignés (accompagnateurs, 'metronome', patterns) ; null = emplacement libre
  };
}

const LIEU_PROD_INDEX = Object.fromEntries(LIEUX_PROD.map((l, i) => [l.id, i]));
export function indexLieuProd(id) {
  return LIEU_PROD_INDEX[id];
}
export function lieuProdAtteint(etat, lieuId) {
  return etat.lieuProd >= LIEU_PROD_INDEX[lieuId];
}

export function etablisMax(etat, autoId) {
  return LIEUX_PROD[etat.lieuProd].etablis[autoId] ?? 0;
}

export function nbEmployes(etat) {
  return Object.values(etat.employes).reduce((a, b) => a + b, 0);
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

/** Somme des bonus des accompagnateurs assignés dans le Sac. */
export function bonusOrchestre(etat, sac = etat.sac) {
  return ACCOMPAGNATEURS.filter((a) => sac.includes(a.id)).reduce((s, a) => s + a.bonus, 0);
}

/** Gain d'une frappe libre (♫). */
export function gainFrappe(etat, { enRythme = false } = {}) {
  const metro = enRythme && etat.sac.includes('metronome') ? METRONOME.bonusEnRythme : 1;
  return valeurNote(etat) * audience(etat) * (1 + bonusOrchestre(etat)) * metro * REGLAGE_DEV.multActif;
}

/**
 * Bonus payé à la reconnaissance d'un pattern : chaque note du pattern rapporte en plus
 * (multiplicateur du niveau − 1) × la frappe libre. `frappeMoyenne` = gain moyen des frappes
 * qui ont formé le pattern (le métronome y est donc déjà compté).
 */
export function bonusPattern(pattern, frappeMoyenne) {
  const niv = NIVEAUX_PATTERN[pattern.niveau];
  return pattern.tab.length * frappeMoyenne * (niv.mult - 1);
}

/** Production idle (♫/s), hors boost temporaire de morceau d'atelier. */
export function productionIdle(etat) {
  const frappes = AUTOCLICKERS.reduce((s, a) => s + (etat.autoclickers[a.id] || 0) * a.frappesParS, 0);
  const bonusEmployes = EMPLOYES.reduce((s, e) => s + (etat.employes[e.id] || 0) * e.bonus, 0);
  const equip = EQUIPEMENTS.filter((e) => etat.equipements.includes(e.id)).reduce((m, e) => m * e.mult, 1);
  return frappes * valeurNote(etat) * (1 + bonusEmployes) * equip * LIEUX_PROD[etat.lieuProd].mult * demande(etat) * REGLAGE_DEV.multIdle;
}

/** Pans crédités pour une absence (hors-ligne), au taux du lieu de production. */
export function gainHorsLigne(etat, absenceS) {
  const credite = Math.max(0, Math.min(absenceS, PLAFOND_HORS_LIGNE_S));
  return productionIdle(etat) * LIEUX_PROD[etat.lieuProd].horsLigne * credite;
}

/** Effet d'un déménagement sur l'état (renvoi des employés convertis en CNC compris). */
export function appliquerDemenagement(etat, index) {
  const lieu = LIEUX_PROD[index];
  if (lieu.renvoie) {
    const renvoyes = nbEmployes(etat);
    for (const id of Object.keys(etat.employes)) etat.employes[id] = 0;
    etat.autoclickers.cnc = Math.min((etat.autoclickers.cnc || 0) + renvoyes, lieu.etablis.cnc ?? renvoyes);
  }
  etat.lieuProd = index;
}

// ------------------------------------------------------------------------------------------
// Modèle moyen du jeu actif (simulation) : un joueur profil `joueur` qui glisse ses patterns
// dès qu'ils sont rechargés. Le moteur, lui, paie événement par événement.
// ------------------------------------------------------------------------------------------

/** Multiplicateur moyen apporté par les patterns du Sac (saturation : on ne joue pas plus de
 * notes qu'on n'en frappe ; les plus payants d'abord). */
export function multPatterns(idsPatterns, joueur) {
  const r = joueur.frappesParS;
  const rows = idsPatterns
    .map((id) => PATTERNS.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => {
      const niv = NIVEAUX_PATTERN[p.niveau];
      const n = p.tab.length;
      const notesParS = n / (niv.rechargeS + n / r);
      return { notesParS, gainSupp: (niv.mult - 1) * joueur.reussite[p.niveau] };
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

/** Gain actif moyen par seconde de jeu. */
export function gainActif(etat, joueur, sac = etat.sac) {
  const acc = bonusOrchestre(etat, sac);
  const metro = sac.includes('metronome') ? 1 + (METRONOME.bonusEnRythme - 1) * joueur.precisionRythme : 1;
  const pats = multPatterns(sac.filter((id) => PATTERNS.some((p) => p.id === id)), joueur);
  return joueur.frappesParS * valeurNote(etat) * audience(etat) * (1 + acc) * metro * pats;
}

/** Remplit le Sac au mieux (glouton sur le gain marginal). */
export function meilleurSac(etat, joueur) {
  const dispo = [...etat.accompagnateurs, ...(etat.metronome ? ['metronome'] : []), ...etat.patterns];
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
