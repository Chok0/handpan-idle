// Textes de récit V2 — PLACEHOLDERS à réécrire par l'artisan (ton, voix, anecdotes de métier).
// Une ligne par lieu : elle s'affiche à l'arrivée. Le ton suit la double histoire : le côté
// jeu s'émerveille, le côté production s'assombrit doucement, avec humour.

export const INTRO = {
  titre: 'Un handpan, une rue, une casquette',
  texte: "Vous n'avez qu'un instrument, cabossé mais juste, et un bout de trottoir. Posez-le, "
    + 'frappez une note : la rue s\'arrête une seconde pour écouter. Chaque note jouée rapporte '
    + 'quelques pièces — de quoi fabriquer votre prochain handpan.',
  cta: 'Frapper la première note',
};

export const PIONNIER = {
  titre: 'Bienvenue, pionnier',
  texte: 'Vous avez joué à la première version de PanIdle. Le jeu a changé de fond en comble : '
    + "votre ancienne partie est conservée de côté, et vous repartez de la rue avec le badge "
    + '« Pionnier ».',
  cta: 'Repartir de la rue',
};

export const RECIT_LIEUX_JEU = {
  metro: "L'écho des couloirs porte chaque note jusqu'aux quais. Les gens ratent leur rame exprès.",
  terrain_vague: "Entre deux palissades, des enfants dansent sur votre groove. Personne n'a payé l'entrée, tout le monde reste.",
  plage: 'Le sel, le soleil, les vagues qui marquent le tempo. Vos notes sonnent plus loin au-dessus de l\'eau.',
  rue_charmante: 'Pavés, géraniums, une terrasse qui applaudit. Ici, on vous demande votre nom.',
  parc_fleuri: 'Les pétales tombent en rythme. Un vieux monsieur ferme les yeux et bat la mesure du pied.',
  monument: 'Le monde entier passe devant vous. Les téléphones se lèvent, la file des curieux s\'allonge.',
  foret: 'Plus de public, seulement des arbres qui ont tout entendu. Votre instrument n\'a jamais sonné aussi juste.',
  montagne: "L'air est rare, le silence immense. Chaque note revient en écho de la vallée.",
  lac_aurore: "La nuit, le lac, l'aurore qui ondule au-dessus de vous. Vous jouez pour le ciel.",
  paradis: "Au-dessus de la mer de nuages, il n'y a plus que la note et vous.",
};

export const RECIT_LIEUX_PROD = {
  atelier: "Une vraie fenêtre, une lumière dorée sur l'établi, l'odeur du métal chaud. C'est l'atelier dont vous rêviez.",
  hangar: "Des postes en ligne, des bruits de presse, des fiches de production. Ça va plus vite. C'est moins joli.",
  usine: "Trois étages, des contremaîtres, des quotas. On ne sait plus très bien qui accorde quoi.",
  dark_factory: "Plus personne. Les CNC martèlent dans le noir, l'huile coule, les écrans glitchent. Ça tourne tout seul, la nuit aussi.",
};

export const SUCCES = {
  pionnier: { nom: 'Pionnier', texte: 'A joué à la première version de PanIdle.' },
  rester_artisan: { nom: 'Rester artisan', texte: "Atteindre le dernier lieu de jeu sans jamais quitter l'atelier chaleureux." },
  premier_morceau: { nom: 'Premier morceau', texte: 'Rejouer un morceau connu en entier.' },
};
