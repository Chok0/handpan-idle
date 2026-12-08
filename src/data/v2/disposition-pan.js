// FICHIER GÉNÉRÉ par `npm run v2:pan` depuis docs/assets-sources/pan/ — ne pas éditer.
// Géométrie du handpan dessiné par l'artisan, normalisée sur le carré de l'image (0 → 1).
//   ext = contour du champ de note (zone de frappe) · int = la fossette · rot = rotation (°)
// La numérotation musicale (quel champ est la note 1, 2…) est dans numerotation-pan.js.
export const COQUE = {"x":0.5038,"y":0.51,"rx":0.4466,"ry":0.4466};

export const CHAMPS = {
  'note-1': {"rot":0.4,"ext":{"x":0.3491,"y":0.2017,"rx":0.0931,"ry":0.0903},"int":{"x":0.3491,"y":0.2017,"rx":0.046,"ry":0.0446}},
  'note-2': {"rot":1.2,"ext":{"x":0.5785,"y":0.1604,"rx":0.0823,"ry":0.0799},"int":{"x":0.5785,"y":0.1604,"rx":0.0345,"ry":0.0335}},
  'note-3': {"rot":2.2,"ext":{"x":0.7713,"y":0.2542,"rx":0.0573,"ry":0.0556},"int":{"x":0.7713,"y":0.2542,"rx":0.0268,"ry":0.026}},
  'note-4': {"rot":-2.6,"ext":{"x":0.1785,"y":0.4099,"rx":0.1002,"ry":0.0972},"int":{"x":0.1785,"y":0.4099,"rx":0.0422,"ry":0.0409}},
  'note-5': {"rot":0.2,"ext":{"x":0.8675,"y":0.4373,"rx":0.0537,"ry":0.0521},"int":{"x":0.8675,"y":0.4373,"rx":0.023,"ry":0.0223}},
  'note-6': {"rot":-0.5,"ext":{"x":0.217,"y":0.6904,"rx":0.1002,"ry":0.0972},"int":{"x":0.217,"y":0.6904,"rx":0.0498,"ry":0.0483}},
  'note-7': {"rot":-0.6,"ext":{"x":0.8366,"y":0.6496,"rx":0.0573,"ry":0.0556},"int":{"x":0.8366,"y":0.6496,"rx":0.0268,"ry":0.026}},
  'note-8': {"rot":-1.9,"ext":{"x":0.4307,"y":0.8319,"rx":0.0823,"ry":0.0799},"int":{"x":0.4307,"y":0.8319,"rx":0.0422,"ry":0.0409}},
  'note-9': {"rot":0.1,"ext":{"x":0.6854,"y":0.8099,"rx":0.0644,"ry":0.0625},"int":{"x":0.6854,"y":0.8099,"rx":0.0307,"ry":0.0297}},
  'ding': {"rot":3.2,"ext":{"x":0.5252,"y":0.5083,"rx":0.1432,"ry":0.1825},"int":{"x":0.5252,"y":0.5083,"rx":0.0705,"ry":0.092}},
};

export const FINITIONS = ["ember","inox","nitrure"];

export function imageFinition(id) {
  return `ressources/v2/pan/handpan-${id}.webp`;
}
