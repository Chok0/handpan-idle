// PanIdle V2 — CALENDRIER CIBLE : le vrai bouton de l'équilibrage.
//
// Plutôt que de deviner ~45 prix, on dit QUAND chaque nouveauté doit arriver pour un joueur
// de référence, et `tests/simulation/v2/calibrer.mjs` calcule les prix qui donnent ce
// calendrier (il les écrit dans `prix.js`). Pour retoucher le rythme du jeu : changer une
// minute ici, relancer `npm run v2:calibrer`, lire `docs/equilibrage-v2-simulation.md`.
//
// Joueur de référence : profil « Équilibré », chemin industriel (voir simuler.mjs) — il joue
// 30 % de son temps en ligne, à 2,5 frappes/s. Temps = minutes de jeu EN LIGNE cumulées.
//
// Forme voulue (cadre fun-flow : nouveauté fréquente au début, puis anticipation) :
//   - première heure : une nouveauté toutes les 1 à 5 minutes ;
//   - ensuite : une toutes les 15 à 40 minutes, chaque achat préparé ;
//   - fin du contenu (sommet + CNC) vers 12 h de jeu en ligne, soit environ deux semaines de
//     sessions courtes sur mobile, hors-ligne compris.
//
// Les patterns d'un même niveau se valent pour le multiplicateur : au-delà des deux ou trois
// qui tiennent dans le Sac, les autres sont du CONTENU MUSICAL (la matière des morceaux
// connus). Le calibrage ne peut pas les caler sur une date (le bot ne les achète pas pour la
// puissance) : il les fixe à ~1 min 30 de revenus du joueur de référence à leur date cible.
export const PROFIL_REFERENCE = { profil: 'equilibre', chemin: 'industriel' };

export const CALENDRIER_MIN = {
  // Lieux de jeu (montée vers la beauté)
  'jeu:marche': 8,
  'jeu:terrasse': 25,
  'jeu:kiosque': 60,
  'jeu:festival': 140,
  'jeu:foret': 330,
  'jeu:sommet': 720,

  // Déménagements (descente vers l'usine — facultatifs)
  'prod:hangar': 50,
  'prod:usine': 150,
  'prod:dark_factory': 400,

  // Équipements de l'atelier
  'equip:torches': 10,
  'equip:four': 18,
  'equip:presse_manuelle': 70,
  'equip:presse_hydraulique': 210,
  'equip:cnc': 600,

  // Conception : gammes et tonalités
  'gamme:amara': 6,
  'gamme:celtic': 20,
  'gamme:pygmy': 50,
  'gamme:hijaz': 110,
  'gamme:sabye': 240,
  'gamme:integral': 450,
  'gamme:annaziska': 680,
  'ton:E': 14,
  'ton:C': 45,
  'ton:F': 120,
  'ton:C#': 300,
  'ton:G': 560,

  // Le Sac
  'slot:3': 12,
  'slot:4': 75,
  'slot:5': 240,
  'slot:6': 540,
  metronome: 2.5,
  'acc:shaker': 1.5,
  'acc:didgeridoo': 16,
  'acc:cajon': 65,
  'acc:contrebasse': 170,
  'acc:shruti': 380,
  'acc:violoncelle': 640,

  // Studio : patterns
  'pat:devotion': 0.5,
  'pat:banana_groove': 5,
  'pat:la_balance': 10,
  'pat:niv1_d': 22,
  'pat:l_etoile': 35,
  'pat:niv2_b': 90,
  'pat:niv2_c': 180,
  'pat:niv2_d': 270,
  'pat:niv3_a': 320,
  'pat:niv3_b': 480,
  'pat:niv3_c': 700,
};
