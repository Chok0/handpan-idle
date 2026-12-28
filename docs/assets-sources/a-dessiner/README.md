# À dessiner — un gabarit par asset

Tout ce qui reste à dessiner pour la V2, en pièces détachées : un SVG par asset, au bon format
et au bon nom, avec un calque Inkscape vide par pièce. Le détail (priorités, styles, idées)
est dans `docs/DIRECTION_ARTISTIQUE.md`.

| Dossier | Fichiers | Format | Calques |
|---|---:|---|---|
| `decors/` | 10 | 1440 × 2340 | une pièce par calque (ciel, sol, banc, néon…) |
| `ateliers/` | 5 bandeaux + 5 textures | 1440 × 480, 512 × 512 | une pièce par calque ; textures par technique |
| `icones/` | 42 (+ 11 facultatives) | 64 × 64 | couleur, feutre, trait, rehauts |
| `interface/` | 1 (carte postale) | 1080 × 720, **proposé** | papier, cadre, timbre, cachet |

Les 11 facultatives sont dans `icones/patterns/un-par-pattern/` : soit une icône par niveau
(`niveau_1` à `niveau_3`), soit une par pattern.

## Dessiner

- Les calques « Gabarit : … » sont des repères verrouillés : le dessin provisoire du jeu en
  transparence, le cadre du téléphone, la ligne de sol, la zone du pan. Masque-les quand tu
  veux. Pour les décors, l'import les ignore : inutile de les supprimer.
- Dessine chaque pièce dans son calque, **entière**, même là où une autre la recouvre : c'est
  ce qui permet de la déplacer ou de l'animer. Sous-calques libres (couleur, trait…).
- La liste des pièces est une proposition : ajoute, retire, réordonne. Garde seulement
  l'**id** des calques à animer (pas juste leur nom) et laisse-les au premier niveau.
- « (animé) » : le jeu sait déjà faire (`herbe`). « (à animer) » : l'effet reste à coder ; en
  attendant, le calque est rendu fixe, à sa place. Un calque animé passe devant tout le décor.

## Livrer

- **Décor** : déplacer le SVG fini dans `docs/assets-sources/decors/`, puis `npm run v2:decors`.
  Le gabarit place la ligne de sol à 70 % ; si tu la déplaces, change `ligneSol` du lieu dans
  `src/v2/ui/decors.js`.
- **Ateliers, icônes, carte postale** : laisser le SVG ici. Le jeu ne sait pas encore les
  importer ; ce sera à coder avec les premiers dessins finis.

`npm run v2:gabarits` recrée les gabarits manquants. Il n'écrase jamais un fichier existant.
Pour repartir de zéro sur un asset : supprimer son fichier, puis relancer la commande.
