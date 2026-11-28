# PanIdle V2 — Spec de refonte

> **Statut : brouillon vivant.** Construit à partir des croquis de l'artisan
> (`docs/croquis/`) et de ses explications ; chaque échange l'enrichit.
> Pour les sujets qu'elle couvre, cette spec **remplace** le GDD d'origine
> (`GDD_HandpanClicker.md`, absent du dépôt) et l'organisation du build actuel. Le reste
> demeure régi par le GDD et `DECISIONS.md` jusqu'à nouvel ordre.
>
> Conventions : **Décidé** = tranché par l'artisan · **Proposition** = suggestion à
> valider · **Ouvert** = question en attente (liste complète au §11).

| Croquis | Contenu |
|---|---|
| `docs/croquis/01-ecran-jeu.jpg` | Écran de jeu et panneau d'équipement (le Sac) |
| `docs/croquis/02-boutique.jpg` | Boutique, 4 rayons |
| `docs/croquis/03-decor-rue.jpg` | Décor de jeu n° 1 : la rue sale (mur de briques, trottoir, plaque d'égout) |

Les croquis 01 et 02 sont en paysage : c'était un essai de format, la cible est le portrait
mobile (§9).

---

## 1. Intentions

1. **Équilibre idle ↔ actif.** Le jeu équilibre un idle game (l'atelier produit des
   handpans tout seul) et un jeu actif qui est en réalité un **jeu de rythme** : on joue de
   l'instrument.
2. **Découvrir les gammes en jouant.** D'habitude on explore les gammes passivement
   (Handpaner, vidéos YouTube). Ici le joueur les découvre activement : ce que chaque
   gamme permet selon son nombre de notes et sa tonalité.
3. **Une double histoire qui se croise** (§2). Côté jeu, on joue dans des lieux toujours
   plus beaux ; côté production, l'atelier doré devient une usine qui crache de l'huile.
4. **Mobile d'abord.** Inspiration Cookie Clicker, jeu hébergé sur le site, jouable sur
   mobile comme sur desktop ; à terme, une app mobile.

## 2. La double histoire — Décidé

### 2.1 Deux trajectoires opposées

| | Côté jeu (actif) | Côté production (idle) |
|---|---|---|
| Ce qu'on voit | les lieux où l'on joue | les lieux où l'on fabrique |
| Au début | une **rue sale** (croquis 03) | un **petit atelier baigné de lumière dorée**, le fantasme du luthier artisan |
| Ensuite | des lieux toujours plus beaux | le hangar, puis l'usine |
| À la fin | le **sommet d'une montagne**, la **forêt enchantée**… | la **dark factory**, froide, qui crache de l'huile |
| Trajectoire | ascendante, progression positive | descendante |
| Récit | toujours plus de pans pour jouer et émerveiller | toujours plus de pans pour se vautrer dans un capitalisme diabolique |

Chaque mode de jeu porte son histoire : le jeu actif est celui du musicien, l'idle celui
de l'argent qui travaille sans vous.

### 2.2 La descente n'est pas obligatoire — Décidé

- Chaque déménagement de production est un **achat volontaire**. Le joueur qui refuse
  l'usine **se prive de ressources** et doit compenser **au clic**.
- **Succès** à débloquer : atteindre le sommet côté jeu sans sombrer dans l'industrie côté
  production.
- Conséquence de conception : aucun lieu de jeu ne peut **exiger** un palier d'usine,
  sinon ce succès devient impossible (§7).

### 2.3 Les décors — Décidé

- **Côté jeu** : le décor du lieu courant occupe l'écran de jeu, et le **handpan flotte
  au-dessus du décor**.
- **Côté production** : un **bandeau d'introduction** (« hero ») en tête de la Boutique
  montre le lieu de production courant, et **l'ambiance graphique de la Boutique change à
  chaque déménagement** : on part d'un atelier en bois bricolé, DIY, un peu de travers, pour
  arriver aux panneaux métalliques et numériques de la dark factory, qui glitchent et
  crachent de l'huile.

### 2.4 Direction artistique — Propositions

- **Palettes en miroir** : la rue du début partage le gris froid de l'usine de fin ; la
  lumière dorée de l'atelier du début annonce celle des sommets. Les couleurs changent de
  camp au fil de la partie.
- **Le pan qui flotte** : une ombre portée au sol et une lévitation lente. Ça règle aussi le
  contraste : le pan est gris aujourd'hui et disparaîtrait sur le trottoir gris. Un pan
  bronze (nitruré) ressortirait mieux.
- **Décors en calques** (fond, sol, objets en PNG transparents) : pour les adapter à tous
  les ratios d'écran (l'image 03 est en 1:1,41, un téléphone en ~1:2,17), animer les objets,
  les rendre cliquables, et faire évoluer un lieu sans le repeindre.
- **Boutique à ambiances** : un thème par lieu de production (couleurs, textures, formes).
  Le glitch, l'huile et le « de travers » décorent **autour** des prix, boutons et états,
  jamais dessus, pour que la Boutique reste lisible et les zones tactiles sûres. Glitch et
  coulures se coupent avec le réglage système « réduire les animations ».
- Le build actuel (fond sombre, aurore bleu-vert) est remplacé par cette direction.
- Références du genre : la « Grandmapocalypse » de Cookie Clicker (le jeu s'assombrit à
  mesure qu'on produit, avec un moyen de l'apaiser) et *Universal Paperclips* (la
  production qui dévore le monde).

## 3. Navigation : panneaux à balayer

```
            plaque du compteur (♫ 27 000), commune à tous les panneaux

   LE SAC          ⇠ swipe ⇢        LE HANDPAN        ⇠ ? ⇢        LA BOUTIQUE
   équipement                       on joue                        bandeau : lieu de production
                                    macros de patterns             Atelier     (idle)
                                    décor : lieu de jeu            Conception  (gammes, tonalités)
                                                                   Music Shop  (la jam)
                                                                   Studio      (patterns)
```

- **Décidé** : au Jeu on joue et on équipe ; à la Boutique on achète.
- **Décidé (mobile)** : **panneaux à balayer**. Panneau principal : le handpan ; swipe
  vers la gauche : le Sac. (Le build actuel navigue par boutons d'onglets, sans swipe.)
- **Proposition** : la Boutique de l'autre côté du handpan, pour un carrousel
  Sac ⇠ Handpan ⇢ Boutique.
- **Décidé** : chaque rayon de la Boutique alimente une partie du jeu.

  | Rayon | Ce qu'il alimente |
  |---|---|
  | Atelier | la production idle (pans/s), les déménagements de production, les emplacements du Sac (croquis : « Unlock à l'atelier », à confirmer) |
  | Conception | l'instrument joué (gamme × tonalité) |
  | Music Shop | l'orchestre : métronome, instruments d'accompagnement, assignés dans le Sac |
  | Studio | les patterns, assignés dans le Sac |

- **Décidé** : la plaque du compteur (trapèze, façon enseigne) est commune à tous les
  panneaux.

## 4. Écran Jeu

- Le décor du lieu de jeu courant, le handpan qui flotte au-dessus, le compteur en haut.
- **On tape sur les notes : la note sonne et rapporte des pans.** Le gain de chaque note
  est multiplié par ce qui est assigné dans le Sac (§5).
- **Décidé — reconnaissance au vol.** On joue librement ; quand la suite de notes jouées
  reproduit un pattern assigné, le jeu le **reconnaît** et paie son bonus. Plus de mode
  dédié lancé par un bouton (§6.4).
- **Décidé — macros de patterns.** Les patterns assignés apparaissent à l'écran sous forme
  de **macros** avec leur icône. Toucher une macro **illumine sur l'instrument les notes à
  jouer, sans les faire sonner** : c'est l'aide-mémoire du joueur. (Lecture retenue : les
  macros sont sur l'écran du handpan, puisqu'elles éclairent ses notes.)
- **Proposition** : illuminer les notes dans l'ordre et au tempo, numéros affichés, puisque
  le rythme fait partie du pattern ; la macro montre aussi la recharge du pattern (§6.4).
- Enchaîner les bons patterns sur le bon instrument rejoue un **morceau connu** (§6.4).

## 5. Le Sac — l'usine à combos du jeu actif

L'inventaire / l'équipement. Tout ce qui y est assigné a été **acheté au préalable** à la
Boutique et agit comme **multiplicateur sur les pans gagnés à chaque note jouée**.

### 5.1 Contenu

- l'instrument en jeu ;
- les patterns équipés ;
- les accompagnateurs de l'orchestre (métronome, didgeridoo…).

### 5.2 Emplacements non typés — Décidé

- Un emplacement n'est réservé à aucun type : on y assigne **ce qu'on veut** parmi les
  multiplicateurs déjà achetés (un pattern, un accompagnateur…). Le croquis séparait
  encore « Patterns équipés » et « Orchestre » ; cette séparation est abandonnée au profit
  d'une réserve commune.
- Trois états d'emplacement :

  | État | Signification | Rendu (croquis) |
  |---|---|---|
  | verrouillé | pas encore acheté, s'achète à la Boutique | grisé / hachuré |
  | libre | acheté, rien d'assigné | case vide |
  | occupé | un multiplicateur assigné | vignette + nom |

- Un emplacement acheté **peut rester vide**.
- **Proposition** : l'instrument a un emplacement à part, toujours occupé (on joue
  toujours sur un instrument), qui ne consomme pas un emplacement libre.

### 5.3 Changement d'instrument — Décidé

Quand on change d'instrument, les éléments assignés **incompatibles** avec le nouvel
instrument sont **retirés d'office**, et le joueur doit rééquiper ses emplacements.
Exemple : un pattern qui utilise la note 11, quand on revient sur un instrument à 9 notes.

- **Proposition** : l'élément retiré retourne dans l'inventaire (il n'est pas perdu) et
  son emplacement redevient *libre*. Le retrait est **annoncé** au joueur (quoi, pourquoi) :
  jamais de retrait silencieux d'un choix du joueur, principe déjà appliqué dans le build
  actuel (`DECISIONS.md`, section Patterns équipés).
- Avec « tout en 10 notes » (§8), ce cas devient rare en V2. Il redeviendra central avec
  l'extension « notes supplémentaires », ou si des accompagnateurs dépendent de la
  tonalité (§12).

### 5.4 Règles par multiplicateur — Ouvert

L'artisan établit la liste des multiplicateurs et pose la règle de chacun. À trancher en
même temps : **comment ils se cumulent** (additif ou multiplicatif). C'est ce réglage qui
décide si le Sac reste équilibrable : plusieurs emplacements multiplicatifs entre eux font
exploser les chiffres.

Fiche proposée, une par multiplicateur :

| Champ | Exemple |
|---|---|
| nom · rayon · prix | Didgeridoo · Music Shop · 8 000 |
| effet | ×? sur chaque note jouée |
| condition d'activation | toujours / en rythme / pendant un pattern… |
| compatibilité | toutes gammes / tonalité D seulement… |
| cumul | additif avec… / multiplicatif avec… |

## 6. Boutique — 4 familles

En tête : le bandeau du lieu de production courant. L'ambiance graphique de toute la
Boutique suit les déménagements de production (§2.3).

### 6.1 Atelier — la production idle

**Le modèle — Décidé.**

| Rôle | Items | Effet |
|---|---|---|
| autoclickers | marteau, marteau pneumatique | produisent des pans en continu |
| multiplicateurs des autoclickers | employés | multiplient la production des autoclickers |
| multiplicateurs (équipements) | torches, four, presse manuelle, presse hydraulique… | multiplient la production |
| maxi multiplicateur, fin de partie | la CNC à handpan | le plus gros multiplicateur |

- Les **nouveaux multiplicateurs se débloquent par les déménagements** de production :
  placard / petit atelier doré → hangar → usine → dark factory (liste complète à fournir
  par l'artisan).
- Structure envisagée : `pans/s = Σ(autoclickers × cadence) × multiplicateur employés ×
  multiplicateurs équipements`. Valeurs et cumuls à poser.
- Croquis : Marteaux 100 (+1), Marteau pneumatique 1 000 (+1).

> **Changement par rapport au build actuel** (et correction d'une note précédente de cette
> spec, qui disait « système idle gardé tel quel »). Aujourd'hui, ce sont les **employés**
> qui produisent (1 pan toutes les X s, de l'apprenti au master tuner) ; les **Marteaux**
> ajoutent au gain **du clic** un bonus proportionnel à l'effectif (`bonusMarteaux`,
> `src/engine/production.js`) ; les bâtiments et machines multiplient la production. Le
> nouveau modèle inverse les rôles : les marteaux produisent, les employés multiplient. Les
> Marteaux cessent donc d'être un pont vers le clic (§7).

**Faiblesse connue — Décidé de l'assumer pour l'instant.** L'amélioration de l'idle est
pauvre en contenu par rapport au côté jeu (gammes, tonalités, patterns, orchestre,
morceaux, lieux). La compensation retenue : la rendre **très coûteuse**, ce qui en fait la
quête de fond. Le déséquilibre demeure.

- **Proposition pour l'enrichir** : des **améliorations de savoir-faire** par item, qui
  tombent à des seuils de possession (10, 25, 50, 100… exemplaires), comme dans Cookie
  Clicker. Leurs noms viendraient des vraies techniques de fabrication (formage,
  nitruration, accordage au stroboscope…) : du contenu que l'artisan est seul à pouvoir
  écrire, qui fait découvrir le métier, et qui se décline aussi en version satirique côté
  usine. Les succès peuvent compléter.

### 6.2 Conception (Bureau d'étude) — la collection de handpans

- Acheter de **nouvelles gammes** (croquis : D Amara 9 · 3 500, D Sabye 9 · 7 000).
- **Débloquer des tonalités** pour jouer la même gamme transposée (croquis : Tonalité E ·
  10 000).
- Améliorer une gamme vers sa version à notes supplémentaires : **reporté en extension**
  (§8).
- C'est ici qu'on travaille sa collection. Un instrument = **gamme × tonalité**. Les
  combinaisons comptent parce que les morceaux connus exigent un instrument précis (§6.4).

### 6.3 Music Shop — la jam

- Des upgrades à **assigner dans le Sac** : le **métronome** et des **instruments
  d'accompagnement** qui enrichissent l'orchestre (croquis : Métronome BPM +10,
  Didgeridoo · 8 000).
- Rôle : **booster les pans gagnés quand on joue**.

### 6.4 Studio — les patterns

**Un pattern est un mouvement physique — Décidé.** C'est une tablature de positions
(D = ding, 1, 2, 3… = numéros des champs de note), pas une mélodie. Le même pattern ne
sonne donc pas pareil d'une gamme à l'autre : `D-1-D-1` donne tonique-quinte-tonique-quinte
sur un Kurd, tonique-quarte-tonique-quarte sur un Sabye. Choix assumé, et c'est
précisément ce qui crée les combos.

- **Proposition** : afficher la numérotation des champs sur l'instrument (au moins au
  début), sans quoi une tablature reste illisible pour un joueur qui découvre.

**Niveaux — Décidé (barème à affiner).** Le niveau d'un pattern combine trois difficultés :

| Axe | Progression |
|---|---|
| nombre de notes | 4 (niveau 1) → 8 (niveau 2) → davantage plus tard |
| rythme | noires → croches → doubles croches, introduites progressivement |
| variété de notes | nombre de champs différents utilisés (10ᵉ note comprise, §8) |

**Premiers patterns (croquis)** :

| Nom | Tablature | Notes | Niveau | Prix (croquis) |
|---|---|---|---|---|
| Dévotion | D-D-D-D | 4 | 1 | — |
| Banana Groove | D-1-D-2 | 4 | 1 | — |
| La Balance | D-4-D-5 | 4 | 1 | 300 |
| L'Étoile | D-1-D-3-D-6-3-1 | 8 | 2 | (coupé) |

Ils remplacent le catalogue actuel (`src/data/patterns.js` : Premier appel, Zigzag,
Cascade…).

**Jouer un pattern = le reconnaître au vol — Décidé.** On joue librement ; le jeu
reconnaît un pattern assigné dans le flux de notes et paie son bonus. Le mode dédié actuel
(bouton « Jouer », gain crédité en fin de pattern) disparaît. C'est ce qui permet
d'**enchaîner** les patterns pour rejouer un morceau.

**Recharge et bonus — Décidé.** Chaque pattern a un **temps de recharge** après usage,
pour pousser le joueur à **jongler** entre ses patterns ; le bonus est **proportionnel à
la difficulté** du pattern. Effet de bord voulu : plus d'emplacements dans le Sac, plus de
patterns à faire tourner.

À régler avant d'implémenter la reconnaissance (§11) :

- **Rythme** : exige-t-on le bon rythme, ou seulement le bon ordre ? (Le niveau de
  difficulté « rythme » suppose qu'il compte.)
- **Chevauchements** : un pattern peut en contenir un autre (`D-D-D-D` dans un flux de
  dings, `D-1-D-2` au milieu de L'Étoile). Paie-t-on les deux, le plus long, le premier ?
- **Durée de la recharge** : fixe, ou liée à la difficulté ?
- **Recharge pendant un morceau** : un morceau qui répète un même pattern serait bloqué.
  Pistes : suspendre la recharge pendant un morceau en cours, ou reconnaître le morceau
  comme un tout.

**Morceaux connus — Décidé.** Les bons patterns, joués **dans le bon ordre**, sur **le
bon instrument** (gamme + tonalité), reproduisent une mélodie connue. C'est la boucle de
quêtes de fin de jeu, et elle fait converger Conception (le bon instrument) et Studio (les
bons patterns). Deux familles :

| Famille | Effet | Exemple de l'artisan |
|---|---|---|
| morceaux de jeu | **maxi bonus** sur le gain | *New York* de Sam Maher, sur un **C# Kurd 9** |
| morceaux d'atelier | **boost de la production idle**, sous conditions | *L'Internationale* |

- Droits : *L'Internationale* est dans le domaine public (paroles d'Eugène Pottier, mort en
  1887 ; musique de Pierre De Geyter, mort en 1932). Les morceaux contemporains de
  handpan demandent l'accord des artistes, ce qui peut devenir une occasion de partenariat.

## 7. Le pont idle ↔ actif

**Décidé :**

1. **Les déménagements d'un côté font progresser l'autre.** Les deux chaînes de lieux
   n'ont pas le même nombre de paliers ; l'artisan fournit les listes.
2. **Les morceaux d'atelier** (§6.4) : rejouer certains morceaux, sous conditions, booste la
   production idle.
3. **La descente n'est pas obligatoire** (§2.2) : refuser l'usine prive de ressources, à
   compenser au clic.

**Contrainte de cohérence.** Puisque la descente est facultative, un déménagement de
production ne peut jamais **verrouiller** un lieu de jeu : il l'**accélère**. Sinon le
succès « rester artisan » est impossible.

**Proposition pour relier deux chaînes de longueurs différentes** : ne pas apparier les
paliers un à un. Chaque déménagement donne à l'autre côté un bonus dimensionné
indépendamment :

- un déménagement de production rapproche le lieu de jeu suivant (réduction de son coût,
  ou nouvelle tonalité offerte…) ;
- un nouveau lieu de jeu, avec un public plus large, augmente la demande, donc un
  multiplicateur de production.

Ainsi chaque côté accélère l'autre sans jamais le bloquer, quelle que soit la longueur des
deux listes.

**Ouvert** : un autoclic rapporte-t-il la valeur de note de l'instrument actif (acheter des
gammes nourrirait alors aussi l'idle), et profite-t-il des multiplicateurs du Sac ?
**Proposition** : valeur de note oui, Sac non. Le Sac reste la récompense du jeu actif.

## 8. Instruments : tout le jeu en 10 notes — Décidé

- V2 : **tous les instruments ont 10 notes**, le ding, 8 champs en couronne et une **10ᵉ
  note en position « cyclope »**, pour rester raccord avec les exigences PANArt.
- Les instruments à notes supplémentaires (11, 12, 13…) deviennent un **chantier futur /
  une extension**.
- Pourquoi :
  - un pattern étant un mouvement physique, une **disposition unique** donne toute sa
    valeur à la mémoire du geste : le joueur apprend une carte de l'instrument, valable
    partout ;
  - davantage de notes alourdissait le jeu, de la difficulté sans intérêt ;
  - la Conception se réduit à gamme × tonalité, et l'incompatibilité au changement
    d'instrument (§5.3) devient l'exception.
- Conséquence data : `src/data/master-pans.js` passe de 11 handpans figés (9 à 13 notes,
  tonalité incluse) à une liste de **gammes en 10 notes** et une liste de **tonalités**.
- **Donnée à corriger** : dans le build actuel, le « C Sabye » (`C3 G3 Ab3 Bb3 C4 D4 Eb4
  F4 G4`) a exactement les intervalles d'un Kurd : c'est un Kurd en C. Le vrai Sabye place
  la quarte en note 1 (cf. l'exemple `D-1` au §6.4). Les gammes seront à fournir ou valider
  par l'artisan lors de la refonte de la Conception.

## 9. Format : mobile d'abord

- **Décidé** : cible principale **portrait mobile** ; desktop jouable ; hébergé sur le
  site ; app mobile à terme.
- **Décidé** : en portrait, panneaux à balayer (§3).
- **Proposition** paysage / desktop : le handpan et le Sac côte à côte comme sur le
  croquis 01 ; la Boutique en deux colonnes comme sur le croquis 02.
- Implications techniques :
  - **multi-touch** : un joueur de handpan joue à deux mains ; à partir des croches et
    doubles croches, les patterns demandent deux pouces en même temps ;
  - **swipe contre frappe** : le handpan occupe l'écran, donc un balayage qui démarre sur
    une note ne doit pas la jouer (et une frappe ne doit pas faire glisser le panneau).
    Pistes : balayage depuis le bord seulement, ou hors de la surface du pan ;
  - **latence audio** du tap à surveiller (c'est un jeu de rythme) ;
  - **poids des décors** : des images peintes par lieu et par ambiance de Boutique, à
    servir en WebP et à charger au fil des déménagements plutôt que d'un coup ;
  - garder un site statique sans build facilite le passage en app (PWA ou wrapper natif).

## 10. Écart avec le build actuel

| Sujet | Build actuel | V2 |
|---|---|---|
| Direction artistique | fond sombre, aurore bleu-vert, pan gris | décors peints par lieu, pan qui flotte, Boutique à ambiances (§2) |
| Navigation | 3 onglets à boutons : Instrument / Atelier / Collection | panneaux à balayer : Sac ⇠ Handpan (⇢ Boutique) |
| Équipement | 3 emplacements fixes réservés aux patterns (`MAX_PATTERNS_EQUIPPED`) | le Sac : emplacements achetés, non typés, pouvant rester vides |
| Jouer un pattern | bouton « Jouer », mode dédié, gain en fin de pattern | reconnaissance au vol, recharge, macros qui illuminent les notes |
| Didgeridoo, backing track, percussions | achats permanents, toujours actifs | items du Music Shop, actifs seulement s'ils sont assignés |
| Métronome | constante 90 BPM (`METRONOME_BPM`) | item du Music Shop, règles à poser |
| Handpans | 11 combos figés, 9 à 13 notes | gamme × tonalité, tous en 10 notes |
| Patterns | séquences d'index de notes | tablatures D-1-D-2…, niveaux ; nouveau catalogue |
| Combos | pattern + rythme | + morceaux de jeu et morceaux d'atelier |
| Production idle | les employés produisent ; les Marteaux boostent le clic × effectif | les marteaux produisent (autoclickers) ; employés et équipements multiplient (§6.1) |
| Bâtiments | placard clandestin → cave → garage → atelier/showroom → usine/entrepôt/boutique, achetables en exemplaires | déménagements volontaires (petit atelier doré → hangar → usine → dark factory) qui débloquent des multiplicateurs |
| Améliorations génériques, Accordage Ultime | présents | place dans le nouveau modèle à confirmer (§11) |

Point favorable : le timing des patterns est déjà exprimé en temps musicaux et converti
depuis le BPM (`patternStepTimesMs`, `src/data/patterns.js`). Le moteur est prêt pour un
tempo variable.

## 11. Questions ouvertes

**Listes attendues de l'artisan**

1. Les **lieux de jeu**, de la rue sale aux sommets.
2. Les **lieux de production** (déménagements) et, pour chacun, les **multiplicateurs**
   qu'il débloque (torches, four, presses, CNC…).
3. Les **employés** : gardent-ils des paliers (apprenti → master tuner) ?
4. Les **multiplicateurs du Sac**, avec leurs règles (fiche du §5.4).
5. Les **morceaux** (jeu et atelier) et les **gammes** en 10 notes.

**Questions de conception**, les plus structurantes d'abord

6. **Autoclics** : valeur de note de l'instrument ? multiplicateurs du Sac ? (§7)
7. **Morceaux d'atelier** : quelles conditions, quel boost, quelle durée ?
8. **Reconnaissance des patterns** : rythme exigé ? chevauchements ? durée de recharge ?
   recharge pendant un morceau ? (§6.4)
9. **Cumul des multiplicateurs du Sac** : additif, multiplicatif, mixte ? (§5.4)
10. **Améliorations génériques, Accordage Ultime** : leur place dans le nouveau modèle idle.
11. **Contenu de l'idle** : la proposition des améliorations de savoir-faire (§6.1) ?
12. **Navigation** : place de la Boutique dans le carrousel ; équivalent desktop.
13. **Instrument** : emplacement dédié ou emplacement libre ? (§5.2)
14. **Emplacements du Sac** : rayon d'achat et courbe de prix.
15. **Métronome** : tempo choisi par le joueur ? effet du tempo sur le gain ? sens exact de
    « BPM +10 » ?
16. **Tonalités** : débloquées par gamme ou pour toutes ?
17. **Note cyclope et numérotation** : position de la 10ᵉ note, convention de numérotation
    des champs.

**Détails des croquis**

18. **Petits ronds** devant les items de l'Atelier (croquis 02) : compteur possédé, pastille
    « achetable » ?
19. **Hachures dans la Boutique** (ex. D Sabye 9, hachuré avec son prix) : « pas assez de
    pans » ou « pas encore débloqué » ? Les deux états méritent des rendus distincts.
20. **Le tag** sur le mur de la rue (croquis 03) : sens particulier, ou ambiance ?

## 12. Pistes (non décidées)

- **Prestige : le retour à l'atelier.** Quand l'usine touche le fond, on peut tout
  plaquer : la production repart de zéro dans le petit atelier doré, et l'on garde ce qui
  a été gagné côté jeu (lieux, patterns, gammes) plus un bonus permanent. L'artisanat a le
  dernier mot. Le build actuel n'a pas de prestige (l'Accordage Ultime est « sans reset »).
- **Objets du décor interactifs**, façon cookie doré : le papier froissé de la rue comme
  tablature trouvée, qui débloque un pattern.
- **Accompagnateurs accordés.** Un drone (didgeridoo, shruti box…) sonne dans une
  tonalité. Il ne booste que si l'instrument joué est dans la même tonalité : les
  tonalités prennent un sens de jeu en dehors des morceaux connus, et c'est juste
  musicalement. Effet de bord : il redonne du poids au retrait d'office (§5.3).

---

## Historique

- **2026-11-28** — Croquis 01 (écran de jeu) et 02 (boutique), explications de l'artisan :
  deux écrans, le Sac, les 4 rayons, patterns = mouvements, niveaux de patterns, morceaux
  connus, tout en 10 notes, mobile d'abord.
- **2026-11-28 (suite)** — Panneaux à balayer, macros de patterns qui illuminent les notes,
  reconnaissance des patterns au vol. Croquis 03 (la rue).
- **2026-11-28 (suite)** — La double histoire ; recharge des patterns et bonus
  proportionnel à la difficulté.
- **2026-11-28 (suite)** — Réécriture complète : nouveau modèle idle (marteaux
  autoclickers, employés et équipements multiplicateurs, CNC en fin de partie), pont
  idle ↔ actif (déménagements croisés, morceaux d'atelier, descente facultative et succès
  « rester artisan »), décors (pan qui flotte, bandeau et ambiances de la Boutique).
