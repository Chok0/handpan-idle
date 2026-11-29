// PanIdle V2 — CALENDRIER CIBLE : le vrai bouton de l'équilibrage.
//
// Plutôt que de deviner les prix, on dit QUAND chaque nouveauté doit arriver pour un joueur
// de référence, et `npm run v2:calibrer` calcule les prix qui donnent ce calendrier (il les
// écrit dans `prix.js`), puis régénère `docs/equilibrage-v2-simulation.md`.
//
// Joueur de référence : profil « Équilibré », chemin industriel (tests/simulation/v2/) — il
// joue 30 % de son temps en ligne, à 2,5 frappes/s. Temps = minutes de jeu EN LIGNE cumulées.
//
// Forme voulue : une nouveauté toutes les 1 à 5 minutes la première heure, puis toutes les
// 15 à 40 minutes ; fin du contenu vers 12 h de jeu en ligne. L'ordre de déblocage et les
// prix seront revus après le premier playtest de l'artisan.
//
// Les patterns d'un même niveau se valent pour le multiplicateur : au-delà de ceux qui
// tiennent dans le Sac, ce sont du CONTENU MUSICAL (la matière des morceaux). Le calibrage
// les fixe à ~1 min 30 de revenus du joueur de référence à leur date cible.
export const PROFIL_REFERENCE = { profil: 'equilibre', chemin: 'industriel' };

export const CALENDRIER_MIN = {
  // Lieux de jeu (montée vers la beauté)
  'jeu:metro': 5,
  'jeu:terrain_vague': 13,
  'jeu:plage': 28,
  'jeu:rue_charmante': 50,
  'jeu:parc_fleuri': 85,
  'jeu:monument': 135,
  'jeu:foret': 210,
  'jeu:montagne': 320,
  'jeu:lac_aurore': 480,
  'jeu:paradis': 720,

  // Déménagements (descente vers l'usine — facultatifs au-delà de l'atelier)
  'prod:atelier': 15,
  'prod:hangar': 55,
  'prod:usine': 160,
  'prod:dark_factory': 400,

  // Équipements de l'atelier
  'equip:torches': 8,
  'equip:four': 25,
  'equip:presse_manuelle': 75,
  'equip:presse_hydraulique': 210,
  'equip:nitruration': 520,

  // Conception : gammes et tonalités
  'gamme:amara': 6,
  'gamme:pygmy': 18,
  'gamme:sabye': 40,
  'gamme:la_sirena': 75,
  'gamme:hijaz': 130,
  'gamme:equinox': 220,
  'gamme:integral': 340,
  'gamme:akebono': 500,
  'gamme:low_pygmy': 690,
  'ton:E': 12,
  'ton:F': 35,
  'ton:C': 90,
  'ton:G': 180,
  'ton:C#': 300,
  'ton:A': 450,
  'ton:F#': 640,

  // Le Sac
  'slot:3': 12,
  'slot:4': 70,
  'slot:5': 230,
  'slot:6': 520,
  metronome: 2.5,
  'acc:shaker': 1.5,
  'acc:didgeridoo': 16,
  'acc:tanpura': 65,
  'acc:drone_violoncelle': 170,
  'acc:dark_synth': 380,
  'acc:shruti': 640,

  // Studio : patterns
  'pat:devotion': 0.5,
  'pat:banana_groove': 5,
  'pat:la_balance': 10,
  'pat:escalier': 22,
  'pat:l_etoile': 35,
  'pat:vague': 90,
  'pat:galop': 180,
  'pat:pont': 270,
  'pat:spirale': 320,
  'pat:tisserand': 480,
  'pat:orage': 700,
};
