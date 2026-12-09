# Atelier crayon — les outils qui fabriquent les assets

Livrés par l'artisan avec les assets (zip « atelier-crayon-livraison », 2026-12-09). Ils
produisent les SVG de `docs/assets-sources/` ; le jeu, lui, ne lit que ces SVG (via
`npm run v2:pan` et `npm run v2:decors`). Rien ici n'est déployé.

| Dossier | Contenu | Produit |
|---|---|---|
| `app/` | **Atelier crayon** (page web autonome) : photo d'un dessin au crayon → trait nettoyé et vectorisé, rendu crayon dédoublé, mise en couleur au feutre « rough designer », export SVG à calques ou PNG. Ouvrir `index.html` dans un navigateur. `imagetracer.js` 1.2.6 (domaine public). | tout nouvel asset dessiné à la main |
| `generateur/` | Générateurs Python du handpan : `from_photo.py` (relevé sur photo, palettes), `handpan_v4.py` (style de référence v4 : crayon organique + feutre), `pan_jeu.py` (version **jeu** : contour appuyé, traits épaissis pour ~320 px à l'écran, couleurs éclaircies de 3 %, coque opaque, ombre à part), et leurs briques (`curve.py`, `rough.py`, `marker.py`, `hp_styles.py`). | `pan/handpan-*.svg` (jeu), `pan/reference/`, `pan/ombre.svg` |
| `decor-rue/` | `decor_rue_miteuse.py` + ses données (`scene_keep.json` : la scène gardée ; `tag_paths.json` : le graffiti). Format jeu 1440 × 2340 (téléphone 1080 × 2340 à 3× + 180 de débord de chaque côté), pied du mur à ~61 %, zone du pan gardée calme. Réglage ajouté : `MEG` (taille du mégot, 0,6 depuis le 2026-12-09 ; 1 = la livraison). | `decors/rue_miteuse.svg` |

Pour régénérer (Python 3, bibliothèque standard seulement), depuis la racine du dépôt :

```sh
A=docs/assets-sources
(cd $A/atelier-crayon/generateur && python3 pan_jeu.py)   # écrit atelier-crayon/pan_jeu_*.svg et pan_ombre.svg
for f in ember inox nitrure; do mv $A/atelier-crayon/pan_jeu_$f.svg $A/pan/handpan-$f.svg; done
mv $A/atelier-crayon/pan_ombre.svg $A/pan/ombre.svg
npm run v2:pan

(cd $A/atelier-crayon/decor-rue && python3 decor_rue_miteuse.py)   # écrit decor_rue_miteuse_jeu_B.svg
mv $A/atelier-crayon/decor-rue/decor_rue_miteuse_jeu_B.svg $A/decors/rue_miteuse.svg
npm run v2:decors
```

Les noms de sortie des scripts sont ceux de l'artisan ; les noms attendus par le jeu sont
ceux de droite (`handpan-<finition>.svg`, `ombre.svg`, `<lieu>.svg`).
