# PanIdle V2 — Direction artistique et liste des assets à produire

> **Statut : base de discussion.** Le jeu tourne aujourd'hui avec des placeholders (décors
> procéduraux, icônes au trait, pan vectoriel). Ce document dit ce qu'il faut dessiner, à
> quel format, dans quel ordre, et compare des styles accessibles à quelqu'un qui dessine
> sans être illustrateur professionnel et veut éviter les images générées par IA.

## 1. Les contraintes du jeu (elles valent pour tous les styles)

- **Le handpan est le héros.** Il occupe le centre-bas de l'écran (zone des pouces) et flotte
  au-dessus du décor. Le décor vit **autour** : ciel en haut, bords, sol. Rien d'important ne
  doit se cacher derrière le pan (aujourd'hui la tour du monument disparaît derrière lui).
- **Portrait mobile d'abord** (≈ 9:19,5), mais le même décor sert sur desktop (colonne
  centrale plus large que haute) : on dessine plus large que l'écran et le jeu recadre.
- **Le code anime, l'artiste dessine des calques fixes.** Un élément à animer est dessiné sur
  son propre calque (l'herbe de la rue ondule au vent) ; particules (poussière, pétales,
  lucioles, neige, étoiles), lumières (néon qui grésille, aurore qui ondule) et petites
  boucles (vagues, guirlandes) sont déjà codées. C'est ce qui rend « décors animés » faisable
  sans savoir animer.
- **Lisibilité** : le pan bronze doit ressortir sur chaque décor. Éviter les bruns orangés
  saturés juste derrière lui ; préférer des fonds plus froids ou plus clairs au centre.
- **La double histoire en couleurs** : côté jeu, on part du gris sale de la rue pour aller
  vers l'or, la lavande, la lumière ; côté ateliers, on part du bois doré pour finir dans le
  noir, l'acier et le néon. Les palettes se croisent : la rue du début a le gris de l'usine
  de fin, le paradis a l'or de l'atelier chaleureux.

## 2. Quatre styles possibles

| Style | À quoi ça ressemble | Accessible ? | Pour PanIdle |
|---|---|---|---|
| **A. Peinture texturée** (ta rue) | brosse pastel/gouache, matière visible, formes simples | oui : c'est ton geste actuel | identité forte et artisanale ; le risque est l'incohérence entre 16 lieux peints à des moments différents |
| **B. Ligne claire** (façon Moebius) | contour fin régulier, aplats, peu d'ombres, beaucoup de lumière | moyen : exige une perspective juste et un trait sûr | magnifique pour les paysages (forêt, montagne, paradis), plus dur pour les intérieurs d'usine |
| **C. Cel shading** | aplats + une ombre dure + contour épais | moyen : facile sur des objets, plus raide sur des paysages | très « jeu vidéo », moins raccord avec l'artisanat |
| **D. Papier découpé / linogravure** | formes découpées, 3-5 couleurs par lieu, texture papier, léger décalage d'impression | **le plus accessible** : on pense en silhouettes, pas en dessin | raccord avec le geste artisan, parfait pour la parallaxe (chaque découpe = un calque) |

**Recommandation : A + D, « gouache découpée ».** Des silhouettes simples en aplats, comme
des papiers découpés (D), passées avec ta brosse texturée (A), sans contour. Trois raisons :

1. tu as déjà la brosse et la main (la rue en est la preuve) ;
2. des formes simples se dessinent vite et restent cohérentes d'un lieu à l'autre ;
3. chaque forme est déjà un calque de parallaxe : le travail d'animation est fait par le code.

La cohérence vient de deux outils, à fixer avant de dessiner le 2e lieu :
- **une planche de palettes** : 4 à 5 couleurs par lieu, rien en dehors ;
- **une seule brosse** (et une texture papier commune), utilisées partout.

Si la ligne claire te tente, garde-la pour les lieux de fin (forêt → paradis) : un passage du
« découpé » vers la « ligne claire lumineuse » raconterait la montée vers la beauté.

## 3. Assets à produire

### 3.1 Décors des 11 lieux de jeu (priorité 1)

Pour chaque lieu, **un SVG** comme celui de la rue (`docs/assets-sources/decors/<lieu>.svg`,
nommé par l'identifiant du lieu : `metro`, `plage`…), au **format jeu 1440 × 2340** : un
téléphone 1080 × 2340 (3×) et 180 de débord de chaque côté. C'est le format de la rue. Les calques de technique sont libres (couleur, feutre, trait, rehauts…). Seuls
les **calques animés** suivent une règle : un calque de premier niveau, identifié par son id.

| id du calque | Animation par le code | Déjà utilisé |
|---|---|---|
| `herbe` | ondule au vent depuis sa base | rue miteuse |
| à demander (`drapeau`, `lanterne`, `neon`, `eau`, `fumee`…) | balancement, grésillement, ondulation, montée… | — |

Cadrage (maquette `docs/croquis/05-maquette-mobile.jpg`) :
- le jeu cadre **en bas au centre** : sur un téléphone on voit les **1080 du milieu** (le
  débord sert aux téléphones plus larges) ; sur la colonne desktop et les tablettes, plus
  larges, c'est le **haut** du dessin qui est rogné ;
- la **ligne de sol** (pied du mur de la rue : 61 %) est déclarée pour chaque lieu
  (`ligneSol` dans `src/v2/ui/decors.js`) : le pan flotte juste devant, le bas de sa coque 5 %
  plus bas, son ombre sur le sol dessous, le nom de l'instrument encore dessous. Sur un
  téléphone, le pan couvre à peu près du quart aux deux tiers de la hauteur, au centre : rien
  d'important derrière lui. Dis-moi la ligne de sol de chaque nouveau décor (ou dessine-la
  à 61 % comme la rue).

| # | Lieu | État | Idées d'animation (déjà en placeholder) |
|---|---|---|---|
| 1 | Rue miteuse | ✅ dessinée (format jeu 1440 × 2340 : mur, graffiti, trottoir, plaque, mégot, papier) | herbe au vent ✅, poussière ✅ |
| 2 | Station de métro | à dessiner | rame qui passe, néon qui grésille |
| 3 | Terrain vague | à dessiner | herbes au vent, sac plastique |
| 4 | Plage ensoleillée | à dessiner | vagues, mouettes, soleil qui pulse |
| 5 | Rue charmante | à dessiner | guirlandes, géraniums |
| 6 | Parc fleuri | à dessiner | pétales qui tombent |
| 7 | Monument parisien | à dessiner | pigeons, lumière dorée |
| 8 | Forêt ancestrale | à dessiner | rayons de lumière, lucioles |
| 9 | Montagne majestueuse | à dessiner | nuages, neige |
| 10 | Nuit étoilée au bord du lac | à dessiner | aurore boréale, étoiles, reflets |
| 11 | Paradis | à dessiner | mer de nuages, paillettes d'or |

### 3.2 Les 5 ateliers (priorité 1)

Pour chaque lieu de production : un **bandeau** 1440 × 480 px (en tête de la Boutique) et une
**texture de fond** 512 × 512 px qui se répète (le code s'occupe des cartes, des couleurs, du
glitch et de l'huile).

| Lieu | Bandeau | Texture | Couleur d'accent actuelle |
|---|---|---|---|
| Petit atelier bric-à-brac (garage DIY) | établi encombré, scotch, outils accrochés de travers | planches de bois | orange ruban adhésif `#e8a33d` |
| Atelier chaleureux | baie vitrée, lumière dorée sur l'établi, pans accrochés | bois clair, lumière | or `#f2c46d` |
| Hangar préfabriqué | postes alignés, tôle ondulée, bandes de sécurité | tôle ondulée | jaune sécurité `#f2c230` |
| Usine multi-étages | étages, passerelles, contremaîtres, tableaux de quotas | béton, acier | rouge `#e2574c` |
| Dark factory | CNC dans le noir, écrans, huile au sol, plus personne | métal noir, lignes de balayage | néon cyan `#00e5ff` |

### 3.3 Icônes (priorité 2)

64 × 64 px, même style que les décors (silhouette + texture, ou tampon). Aujourd'hui, des
pictos au trait les remplacent.

| Famille | Nombre | Liste |
|---|---:|---|
| Autoclickers | 3 | marteau, marteau pneumatique, CNC |
| Employés | 4 | apprenti, compagnon, accordeur, master tuner |
| Équipements | 5 | torches, four, presse manuelle, presse hydraulique, four de nitruration |
| Orchestre | 7 | métronome, shaker, didgeridoo, tanpura, violoncelle, synthé, shruti box |
| Patterns | 3 (+11) | une icône par niveau, ou une par pattern (ses noms s'y prêtent : balance, étoile, vague…) |
| Lieux | 16 | une vignette par lieu de jeu et d'atelier (peut être un recadrage des décors) |
| Divers | 4 | gamme (pan), tonalité, emplacement du Sac, morceau |

### 3.4 Interface (priorité 3)

- **La plaque-enseigne du compteur** : ✅ tes bandeaux `bandeau_nitrure.svg` et
  `bandeau_bronze.svg` (1000 × 230), dans `docs/assets-sources/interface/`. La plaque prend
  le métal du pan (ember → bronze, nitruré et inox → nitruré). Le jeu la coupe lui-même en
  3 tranches (ailes 0-300 et 700-1000, centre 300-700 étiré sous le nombre) : garder la
  partie entre 300 et 700 droite, sans motif qui souffrirait d'être étiré. Un nouveau métal =
  un nouveau `bandeau_<metal>.svg`, puis l'associer à une finition dans `FINITIONS_PAN`.
- **Le Pancoin** : ✅ `pancoin_logo.svg` (trait fin, pour les grandes tailles : la modale du
  retour hors-ligne), `pancoin_logo_icone.svg` (trait épais, pour les petites : la plaque du
  compteur, l'onglet du navigateur, l'écran d'accueil), `pancoin_symbole.svg` (le ₱ d'une
  couleur, à côté de chaque somme ; il prend la couleur du texte).
- **Le handpan** : ✅ c'est ta version « jeu » de la v4 (`docs/assets-sources/pan/handpan-*.svg`,
  générée par `pan_jeu.py`), en trois finitions au choix dans le Sac (nitruré par défaut,
  ember, inox), avec son ombre dessinée à part (`pan/ombre.svg`) que le jeu anime sous lui.
  Sans `fond-opaque`, le jeu poserait la coque sur un disque blanc (la peinture seule laisse
  voir le décor). Tes outils sont rangés dans `docs/assets-sources/atelier-crayon/`. Pour la retoucher :
  modifier le SVG dans Inkscape en gardant les identifiants des calques et des notes, puis
  `npm run v2:pan` (géométrie des zones de frappe + images du jeu régénérées). Une nouvelle
  finition = un nouveau fichier `handpan-<nom>.svg`. Son style (aquarelle sur papier, texture
  de tôle, hachures du métal) est une excellente référence pour le reste du jeu : décors,
  ateliers et icônes dans la même matière.
- **Cartes postales de récit** : un cadre pour les petits textes d'arrivée dans un lieu.

## 4. Mise en place dans le jeu

- Décors : déposer `docs/assets-sources/decors/<lieu>.svg`, puis `npm run v2:decors`. Le
  script pré-rend le décor (`ressources/v2/decors/<lieu>/decor.webp`, 2 000 px de haut) et
  chaque calque animé à part, et le jeu remplace le placeholder du lieu. Rien d'autre à
  déclarer, sauf la ligne de sol (`ligneSol`). La rue pèse 235 Ko + 4 Ko d'herbe.
- Handpan : `npm run v2:pan` après une retouche (voir 3.4).
- Interface (plaque, Pancoin) : déposer le SVG par-dessus l'ancien dans
  `docs/assets-sources/interface/` en gardant son nom, puis `npm run v2:interface`
  (≈ 125 Ko au total : 3 tranches par plaque, pièces, icônes, symbole).

## 5. Méthode proposée

1. **Planche de style** : un lieu (la station de métro), un atelier (l'atelier chaleureux) et
   cinq icônes, dans le style choisi. On les branche dans le jeu, on joue, on juge.
2. **Planche de palettes** des 16 lieux, sur une seule page, pour vérifier la montée vers la
   lumière et la descente vers le noir avant de dessiner.
3. Production par lots de trois lieux, chacun testé en jeu dès qu'il est prêt.

Les compétences qui comptent le plus ici sont la composition et la couleur, pas le rendu
détaillé : on peut faire très beau avec des formes simples.
