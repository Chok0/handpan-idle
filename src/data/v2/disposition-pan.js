// FICHIER GÉNÉRÉ par `npm run v2:pan` depuis docs/assets-sources/pan/ — ne pas éditer.
// Géométrie du handpan dessiné par l'artisan, normalisée sur le carré de l'image (0 → 1).
//   ext = contour du champ de note (zone de frappe) · int = la fossette · rot = rotation (°)
// La numérotation musicale (quel champ est la note 1, 2…) est dans numerotation-pan.js.
export const COQUE = {"x":0.5038,"y":0.51,"rx":0.4466,"ry":0.4466};

export const CHAMPS = {
  'note-1': {"rot":0.4,"ext":{"x":0.1944,"y":0.666,"rx":0.0903,"ry":0.0931},"int":{"x":0.1944,"y":0.666,"rx":0.0446,"ry":0.046}},
  'note-2': {"rot":-3,"ext":{"x":0.1552,"y":0.4327,"rx":0.0799,"ry":0.0823},"int":{"x":0.1552,"y":0.4327,"rx":0.0335,"ry":0.0345}},
  'note-3': {"rot":3,"ext":{"x":0.2513,"y":0.2401,"rx":0.0556,"ry":0.0573},"int":{"x":0.2513,"y":0.2401,"rx":0.026,"ry":0.0268}},
  'note-4': {"rot":-0.9,"ext":{"x":0.403,"y":0.8317,"rx":0.0972,"ry":0.1002},"int":{"x":0.403,"y":0.8317,"rx":0.0409,"ry":0.0422}},
  'note-5': {"rot":-2.4,"ext":{"x":0.4309,"y":0.1451,"rx":0.0521,"ry":0.0537},"int":{"x":0.4309,"y":0.1451,"rx":0.0223,"ry":0.023}},
  'note-6': {"rot":3.1,"ext":{"x":0.685,"y":0.7976,"rx":0.0972,"ry":0.1002},"int":{"x":0.685,"y":0.7976,"rx":0.0483,"ry":0.0498}},
  'note-7': {"rot":3.2,"ext":{"x":0.6417,"y":0.177,"rx":0.0556,"ry":0.0573},"int":{"x":0.6417,"y":0.177,"rx":0.026,"ry":0.0268}},
  'note-8': {"rot":2.6,"ext":{"x":0.8268,"y":0.5834,"rx":0.0799,"ry":0.0823},"int":{"x":0.8268,"y":0.5834,"rx":0.0409,"ry":0.0422}},
  'note-9': {"rot":-0.5,"ext":{"x":0.8061,"y":0.3283,"rx":0.0625,"ry":0.0644},"int":{"x":0.8061,"y":0.3283,"rx":0.0297,"ry":0.0307}},
  'ding': {"rot":3,"ext":{"x":0.5027,"y":0.4894,"rx":0.1825,"ry":0.1432},"int":{"x":0.5027,"y":0.4894,"rx":0.092,"ry":0.0705}},
};

export const FINITIONS = ["ember","inox","nitrure"];

export function imageFinition(id) {
  return `ressources/v2/pan/handpan-${id}.webp`;
}
