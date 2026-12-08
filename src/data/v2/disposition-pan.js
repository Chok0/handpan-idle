// Disposition du handpan du jeu — MESURÉE sur le croquis de l'artisan (docs/croquis/04-handpan.jpg).
//
// Un ding ovale au centre et une couronne de 9 notes de tailles différentes : 10 notes. Les
// coordonnées sont normalisées dans le carré qui encadre la coque (0 → 1 sur chaque axe),
// celui-là même du calque de trait `ressources/v2/pan/croquis-traits.webp` : le dessin et les
// zones de frappe se superposent exactement.
//   ext = contour du champ de note (zone de frappe) · int = le creux (la « fossette »)
// Mesure : lancer de rayons sur le trait + ajustement d'ellipses ; L et BL corrigés à la main
// (leur contour touche la coque).
export const COQUE = { x: 0.5007, y: 0.5002, rx: 0.4808, ry: 0.4806 };

export const CHAMPS = {
  ding: { ext: { x: 0.5373, y: 0.5085, rx: 0.1595, ry: 0.1986 }, int: { x: 0.5423, y: 0.4981, rx: 0.0681, ry: 0.0897 } },
  BL: { ext: { x: 0.1998, y: 0.6926, rx: 0.1089, ry: 0.1107 }, int: { x: 0.1972, y: 0.691, rx: 0.0529, ry: 0.0523 } },
  L: { ext: { x: 0.1605, y: 0.3934, rx: 0.1048, ry: 0.1082 }, int: { x: 0.1624, y: 0.3891, rx: 0.0489, ry: 0.0481 } },
  TL: { ext: { x: 0.3412, y: 0.1622, rx: 0.1028, ry: 0.0959 }, int: { x: 0.3394, y: 0.1647, rx: 0.0508, ry: 0.0375 } },
  T: { ext: { x: 0.5896, y: 0.1189, rx: 0.0894, ry: 0.0852 }, int: { x: 0.5862, y: 0.1229, rx: 0.0368, ry: 0.0362 } },
  TR: { ext: { x: 0.7871, y: 0.237, rx: 0.0639, ry: 0.0755 }, int: { x: 0.7907, y: 0.2356, rx: 0.0253, ry: 0.0278 } },
  R: { ext: { x: 0.8851, y: 0.4309, rx: 0.0632, ry: 0.0661 }, int: { x: 0.8913, y: 0.4313, rx: 0.0239, ry: 0.0281 } },
  RL: { ext: { x: 0.8556, y: 0.6509, rx: 0.0686, ry: 0.0717 }, int: { x: 0.8567, y: 0.649, rx: 0.0275, ry: 0.0353 } },
  BR: { ext: { x: 0.6944, y: 0.8201, rx: 0.0704, ry: 0.0773 }, int: { x: 0.7008, y: 0.8176, rx: 0.0314, ry: 0.036 } },
  B: { ext: { x: 0.4375, y: 0.8665, rx: 0.0908, ry: 0.0917 }, int: { x: 0.4325, y: 0.8634, rx: 0.0449, ry: 0.0419 } },
};

// Quel champ porte quelle note (du grave à l'aigu). PROPOSITION : par taille décroissante,
// le plus grand champ sonnant le plus grave (règle de facture). À CONFIRMER par l'artisan :
// changer cet ordre suffit à renuméroter tout le jeu (tablatures, sons, guide lumineux).
//   index 0 = ding, 1 = BL (le plus grand) … 9 = R (le plus petit).
export const ORDRE_CHAMPS = ['ding', 'BL', 'L', 'TL', 'B', 'T', 'BR', 'RL', 'TR', 'R'];

/** Géométrie des 10 notes dans l'ordre du jeu (index 0 = ding). */
export function champsOrdonnes() {
  return ORDRE_CHAMPS.map((id) => ({ id, ...CHAMPS[id] }));
}

export const IMAGE_TRAIT = 'ressources/v2/pan/croquis-traits.webp';
