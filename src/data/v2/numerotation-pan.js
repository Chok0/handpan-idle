// Numérotation musicale du handpan : quel champ du dessin porte quelle note, du grave à l'aigu.
// Fichier ÉDITÉ À LA MAIN (contrairement à disposition-pan.js, généré depuis le SVG).
//
// Les identifiants sont ceux du SVG (note-1 … note-9 suivent l'ordre de lecture du dessin,
// colonne par colonne, pas l'ordre musical). L'ordre ci-dessous est DÉDUIT du dessin v4 :
// les champs y décroissent en taille en zigzag, en alternant gauche/droite depuis le bas,
// comme sur un vrai pan (note 1 en bas, le plus grand champ ; note 9 en haut, le plus petit).
//
//            5               index 0 = ding (centre)
//       3         7          1 = note-4 (bas, côté gauche)   2 = note-6 (bas droite)
//                    9       3 = note-1 (gauche bas)         4 = note-8 (droite)
//    2      D                5 = note-2 (gauche)             6 = note-9 (droite haut)
//                   8        7 = note-3 (haut gauche)        8 = note-7 (haut droite)
//     1                      9 = note-5 (haut)
//          4     6
//
// Changer cet ordre renumérote tout le jeu (tablatures, sons, guide).
export const ORDRE_CHAMPS = ['ding', 'note-4', 'note-6', 'note-1', 'note-8', 'note-2', 'note-9', 'note-3', 'note-7', 'note-5'];
