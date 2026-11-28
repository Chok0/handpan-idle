# PanIdle V2 — Spec de refonte : organisation du jeu

> **Statut : brouillon vivant.** Construit à partir des croquis de l'artisan
> (`docs/croquis/`) et de ses explications ; chaque nouveau croquis l'enrichit.
> Pour les sujets qu'elle couvre, cette spec **remplace** le GDD d'origine
> (`GDD_HandpanClicker.md`, absent du dépôt) et l'organisation du build actuel
> (3 onglets Instrument / Atelier / Collection). Le reste demeure régi par le GDD et
> `DECISIONS.md` jusqu'à nouvel ordre.
>
> Conventions : **Décidé** = tranché par l'artisan · **Proposition** = suggestion à
> valider · **Ouvert** = question en attente (liste complète au §9).

| Croquis | Contenu |
|---|---|
| `docs/croquis/01-ecran-jeu.jpg` | Écran de jeu et panneau d'équipement (le Sac) |
| `docs/croquis/02-boutique.jpg` | Boutique, 4 rayons |
| `docs/croquis/03-decor-rue.jpg` | Décor peint : un mur de briques et un trottoir (en discussion) |

Les croquis 01 et 02 sont en paysage : c'était un essai de format, la cible est le portrait
mobile (§7).

---

## 1. Intentions

1. **Équilibre idle ↔ actif.** Le jeu est un équilibre entre un idle game (l'atelier
   produit des handpans tout seul) et un jeu de clic actif qui est en réalité un **jeu de
   rythme** : on joue de l'instrument.
2. **Découvrir les gammes en jouant.** D'habitude on explore les gammes passivement
   (Handpaner, vidéos YouTube). Ici le joueur les découvre activement : ce que chaque
   gamme permet selon son nombre de notes et sa tonalité.
3. **Mobile d'abord.** Inspiration Cookie Clicker, jeu hébergé sur le site, jouable sur
   mobile comme sur desktop ; à terme, une app mobile.
4. **Une double histoire qui se croise.** Côté jeu, on joue dans des lieux toujours plus
   beaux ; côté production, l'atelier doré devient une usine qui crache de l'huile (§11).

## 2. Architecture : panneaux à balayer

```
            plaque du compteur (♫ 27 000), commune à tous les panneaux

   LE SAC          ⇠ swipe ⇢        LE HANDPAN        ⇠ ? ⇢        LA BOUTIQUE
   équipement                       on joue                        Atelier     (idle)
                                    macros de patterns             Conception  (gammes, tonalités)
                                                                   Music Shop  (la jam)
                                                                   Studio      (patterns)
```

- **Décidé** : au Jeu on joue et on équipe ; à la Boutique on achète.
- **Décidé (mobile)** : navigation par **panneaux à balayer**. Panneau principal : le
  handpan ; swipe vers la gauche : le Sac. (Le build actuel navigue par boutons d'onglets,
  sans swipe.)
- **Proposition** : la Boutique de l'autre côté du handpan, pour un carrousel
  Sac ⇠ Handpan ⇢ Boutique.
- **Décidé** : chaque rayon de la Boutique alimente une partie du Jeu.

  | Rayon | Ce qu'il alimente |
  |---|---|
  | Atelier | la production idle (pans/s), les déménagements, les emplacements du Sac (croquis : « Unlock à l'atelier », à confirmer) |
  | Conception | l'instrument joué (gamme × tonalité) |
  | Music Shop | l'orchestre : métronome, instruments d'accompagnement, assignés dans le Sac |
  | Studio | les patterns, assignés dans le Sac |

- **Décidé** : la plaque du compteur (trapèze, façon enseigne d'atelier) est commune à
  tous les panneaux.
- **Ouvert** : équivalent desktop / paysage (§7).

## 3. Écran Jeu

- Le handpan actif occupe l'écran, le compteur au-dessus.
- **On tape sur les notes : la note sonne et rapporte des pans.** Le gain de chaque note
  est multiplié par ce qui est assigné dans le Sac (§4).
- **Décidé — reconnaissance au vol.** On joue librement ; quand la suite de notes jouées
  reproduit un pattern assigné, le jeu le **reconnaît** et paie son bonus. Plus de mode
  dédié lancé par un bouton (§5.4).
- **Décidé — macros de patterns.** Les patterns assignés apparaissent à l'écran sous forme
  de **macros** avec leur icône. Toucher une macro **illumine sur l'instrument les notes à
  jouer, sans les faire sonner** : c'est l'aide-mémoire du joueur. (Lecture retenue : les
  macros sont sur l'écran du handpan, puisqu'elles éclairent ses notes.)
- **Proposition** : illuminer les notes dans l'ordre et au tempo, numéros affichés, puisque
  le rythme fait partie du pattern.
- Enchaîner les bons patterns sur le bon instrument rejoue un morceau connu et déclenche
  un **combo** (§5.4).

## 4. Le Sac — l'usine à combos du jeu actif

L'inventaire / l'équipement. Tout ce qui y est assigné a été **acheté au préalable** à la
Boutique et agit comme **multiplicateur sur les pans gagnés à chaque note jouée**.

### 4.1 Contenu

- l'instrument en jeu ;
- les patterns équipés ;
- les accompagnateurs de l'orchestre (métronome, didgeridoo…).

### 4.2 Emplacements non typés — Décidé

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
- **Ouvert** : rayon d'achat des emplacements et courbe de prix.

### 4.3 Changement d'instrument — Décidé

Quand on change d'instrument, les éléments assignés **incompatibles** avec le nouvel
instrument sont **retirés d'office**, et le joueur doit rééquiper ses emplacements.
Exemple : un pattern qui utilise la note 11, quand on revient sur un instrument à 9 notes.

- **Proposition** : l'élément retiré retourne dans l'inventaire (il n'est pas perdu) et
  son emplacement redevient *libre*. Le retrait est **annoncé** au joueur (quoi, pourquoi) :
  jamais de retrait silencieux d'un choix du joueur, principe déjà appliqué dans le build
  actuel (`DECISIONS.md`, section Patterns équipés).
- Avec « tout en 10 notes » (§6), ce cas devient rare en V2. Il redeviendra central avec
  l'extension « notes supplémentaires », ou si des accompagnateurs dépendent de la
  tonalité (§10).

### 4.4 Règles par multiplicateur — Ouvert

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

## 5. Écran Boutique — 4 familles

### 5.1 Atelier — les automatisations (idle)

- Tout ce qui fait tourner la production de **handpans par seconde** : la branche idle.
- **Décidé** : on **garde le système idle du build actuel** : employés (apprenti → master
  tuner), marteaux, bâtiments, machines (hydro formeuse, presse hydraulique).
- C'est aussi là qu'on débloque les **déménagements** : placard → atelier → hangar →
  usine → … **Ouvert** : réconcilier cette chaîne avec celle du build (placard clandestin →
  cave → garage → atelier/showroom → usine/entrepôt/boutique).
- Croquis : Marteaux 100 (+1), Marteau pneumatique 1 000 (+1).

> **À garder en tête.** Dans le build actuel, les Marteaux sont déjà un pont idle ↔ actif :
> ils ajoutent au gain **du clic** un bonus proportionnel au nombre d'employés
> (`bonusMarteaux`, `src/engine/production.js`). Les garder tels quels, c'est garder ce
> pont, à articuler avec celui qui reste à concevoir (§9, question 1).

### 5.2 Conception (Bureau d'étude) — la collection de handpans

- Acheter de **nouvelles gammes** (croquis : D Amara 9 · 3 500, D Sabye 9 · 7 000).
- **Débloquer des tonalités** pour jouer la même gamme transposée (croquis : Tonalité E ·
  10 000).
- Améliorer une gamme vers sa version à notes supplémentaires : **reporté en extension**
  (§6).
- C'est ici qu'on travaille sa collection. Un instrument = **gamme × tonalité**. Les
  combinaisons comptent parce que les morceaux connus exigent un instrument précis (§5.4).
- **Ouvert** : une tonalité se débloque-t-elle pour une gamme, ou pour toutes ?

### 5.3 Music Shop — la jam

- Des upgrades à **assigner dans le Sac** : le **métronome** et des **instruments
  d'accompagnement** qui enrichissent l'orchestre (croquis : Métronome BPM +10,
  Didgeridoo · 8 000).
- Rôle : **booster les pans gagnés quand on joue**.
- **Ouvert** : règles du métronome. Le croquis montre « BPM +10 » à l'achat et un réglage
  « ‹ 60 BPM › » dans le Sac : le joueur choisit-il son tempo ? Un tempo plus rapide
  rapporte-t-il plus ?

### 5.4 Studio — les patterns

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
| variété de notes | nombre de champs différents utilisés (10ᵉ note comprise, §6) |

**Premiers patterns (croquis)** :

| Nom | Tablature | Notes | Niveau | Prix (croquis) |
|---|---|---|---|---|
| Dévotion | D-D-D-D | 4 | 1 | — |
| Banana Groove | D-1-D-2 | 4 | 1 | — |
| La Balance | D-4-D-5 | 4 | 1 | 300 |
| L'Étoile | D-1-D-3-D-6-3-1 | 8 | 2 | (coupé) |

Ils remplacent le catalogue actuel (`src/data/patterns.js` : Premier appel, Zigzag,
Cascade…).

**Combos et morceaux connus — Décidé (version ultime).** Les bons patterns, joués **dans
le bon ordre**, sur **le bon instrument** (gamme + tonalité), reproduisent une mélodie
connue et déclenchent un **maxi bonus**. C'est la boucle de quêtes de fin de jeu :
rejouer certains morceaux.

- Exemple de l'artisan : *New York* de Sam Maher, joué sur un **C# Kurd 9**. Si l'on a
  débloqué tous les patterns nécessaires et qu'on les joue dans l'ordre : maxi bonus.
- Le mécanisme fait converger Conception (le bon instrument) et Studio (les bons patterns).
- **Ouvert** : droits des morceaux et accord des artistes avant publication.

**Jouer un pattern = le reconnaître au vol — Décidé.** On joue librement ; le jeu
reconnaît un pattern assigné dans le flux de notes et paie son bonus. Le mode dédié actuel
(bouton « Jouer », gain crédité en fin de pattern) disparaît. C'est ce qui permet
d'**enchaîner** les patterns pour rejouer un morceau.

À régler avant d'implémenter la reconnaissance :

- **Rythme** : exige-t-on le bon rythme, ou seulement le bon ordre ? (Le niveau de
  difficulté « rythme » suppose qu'il compte.)
- **Chevauchements** : un pattern peut en contenir un autre (`D-D-D-D` dans un flux de
  dings, `D-1-D-2` au milieu de L'Étoile). Paie-t-on les deux, le plus long, le premier ?
- **Anti-farm — Décidé** : chaque pattern a un **temps de recharge** après usage, pour
  pousser le joueur à **jongler** entre ses patterns ; le bonus est **proportionnel à la
  difficulté** du pattern. Effet de bord voulu : plus d'emplacements dans le Sac, plus de
  patterns à faire tourner. Ouvert : durée de la recharge (fixe ou liée à la difficulté ?)
  et son affichage (la macro qui se recharge visuellement ?).
- **Recharge et morceaux connus** : un morceau qui répète un même pattern serait bloqué par
  la recharge. Pistes : suspendre la recharge pendant un morceau en cours, ou reconnaître
  le morceau comme un tout.

## 6. Instruments : tout le jeu en 10 notes — Décidé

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
    d'instrument (§4.3) devient l'exception.
- Conséquence data : `src/data/master-pans.js` passe de 11 handpans figés (9 à 13 notes,
  tonalité incluse) à une liste de **gammes en 10 notes** et une liste de **tonalités**.
- **Donnée à corriger** : dans le build actuel, le « C Sabye » (`C3 G3 Ab3 Bb3 C4 D4 Eb4
  F4 G4`) a exactement les intervalles d'un Kurd : c'est un Kurd en C. Le vrai Sabye place
  la quarte en note 1 (cf. l'exemple `D-1` ci-dessus). Les gammes seront à fournir ou
  valider par l'artisan lors de la refonte de la Conception.
- **Ouvert** : position exacte de la note cyclope (le rendu SVG place aujourd'hui toutes
  les notes en cercle) et convention de numérotation des champs.

## 7. Format : mobile d'abord

- **Décidé** : cible principale **portrait mobile** ; desktop jouable ; hébergé sur le
  site ; app mobile à terme.
- **Décidé** : en portrait, panneaux à balayer (§2).
- **Proposition** paysage / desktop : le handpan et le Sac côte à côte comme sur le
  croquis 01 ; la Boutique en deux colonnes comme sur le croquis 02.
- Implications techniques :
  - **multi-touch** : un joueur de handpan joue à deux mains ; à partir des croches et
    doubles croches, les patterns demandent deux pouces en même temps ;
  - **swipe contre frappe** : le handpan occupe l'écran, donc un balayage qui démarre sur
    une note ne doit pas la jouer (et une frappe ne doit pas faire glisser le panneau).
    Pistes : balayage depuis le bord seulement, ou hors de la surface du pan ;
  - **latence audio** du tap à surveiller (c'est un jeu de rythme) ;
  - garder un site statique sans build facilite le passage en app (PWA ou wrapper natif).

## 8. Écart avec le build actuel

| Sujet | Build actuel | V2 |
|---|---|---|
| Navigation | 3 onglets à boutons : Instrument / Atelier / Collection | panneaux à balayer : Sac ⇠ Handpan (⇢ Boutique) |
| Équipement | 3 emplacements fixes réservés aux patterns (`MAX_PATTERNS_EQUIPPED`) | le Sac : emplacements achetés, non typés, pouvant rester vides |
| Jouer un pattern | bouton « Jouer », mode dédié, gain en fin de pattern | reconnaissance au vol dans le jeu libre ; macros qui illuminent les notes |
| Didgeridoo, backing track, percussions | achats permanents, toujours actifs | items du Music Shop, actifs seulement s'ils sont assignés |
| Métronome | constante 90 BPM (`METRONOME_BPM`) | item du Music Shop, règles à poser |
| Handpans | 11 combos figés, 9 à 13 notes | gamme × tonalité, tous en 10 notes |
| Patterns | séquences d'index de notes | tablatures D-1-D-2…, niveaux ; nouveau catalogue |
| Combos | pattern + rythme | + morceaux connus (patterns enchaînés sur le bon instrument) |
| Employés, marteaux, machines | présents | gardés tels quels |
| Bâtiments | placard → cave → garage → atelier/showroom → usine/entrepôt/boutique | déménagements placard → atelier → hangar → usine… (à réconcilier) |
| Améliorations génériques, Accordage Ultime | présents | à confirmer (§9) |

Point favorable : le timing des patterns est déjà exprimé en temps musicaux et converti
depuis le BPM (`patternStepTimesMs`, `src/data/patterns.js`). Le moteur est prêt pour un
tempo variable.

## 9. Questions ouvertes

Les plus structurantes d'abord.

1. **Pont idle ↔ actif.** La double histoire (§11) en donne le sens ; reste la mécanique.
   En plus des Marteaux (§5.1), qu'est-ce qui relie les deux branches ? Pistes au §10.
2. **La descente côté production est-elle obligatoire ?** Si oui, le jeu fait de la
   satire ; si le joueur peut ralentir ou refuser l'usine (à un prix), c'est un dilemme.
   Et où voit-on le décor de production (fond du rayon Atelier, panneau dédié) ?
3. **Reconnaissance des patterns** : rythme exigé ? chevauchements ? durée de recharge ?
   recharge pendant un morceau (§5.4) ?
4. **Cumul des multiplicateurs du Sac** : additif, multiplicatif, mixte (§4.4) ?
5. **Améliorations génériques, Accordage Ultime** : gardés avec le reste de l'idle ?
6. **Navigation** : place de la Boutique dans le carrousel ; équivalent desktop.
7. **Instrument** : emplacement dédié ou emplacement libre (§4.2) ?
8. **Emplacements** : rayon d'achat et courbe de prix.
9. **Métronome** : tempo choisi par le joueur ? effet du tempo sur le gain ? sens exact de
   « BPM +10 » ?
10. **Tonalités** : débloquées par gamme ou pour toutes ?
11. **Note cyclope et numérotation** : position de la 10ᵉ note, convention de numérotation
    des champs.
12. **Petits ronds** devant les items de l'Atelier (croquis) : compteur possédé, pastille
    « achetable » ?
13. **Hachures dans la Boutique** (ex. D Sabye 9, hachuré avec son prix) : « pas assez de
    pans » ou « pas encore débloqué » ? Les deux états méritent des rendus distincts.
14. **Morceaux connus** : droits et accord des artistes.
15. **Lieux** : liste des lieux de jeu entre la rue et les sommets ; chaîne de production
    (petit atelier → hangar → usine) à réconcilier avec les bâtiments du build (§5.1).
16. **Croquis 03** : le disque quadrillé en bas (plaque d'égout, ou place du handpan ?) et
    le tag sur le mur (sens particulier, ou ambiance ?).

## 10. Pistes (non décidées)

**Pour le pont idle ↔ actif** (question 1) :

- **Déménagements croisés.** Chaque nouveau lieu de jeu se débloque par un palier de
  production, et inversement. Pour monter vers la montagne, il faut descendre dans
  l'usine : le croisement des deux histoires devient une règle du jeu.
- **Synergie dans les deux sens.** Idle → actif : les Marteaux (existants). Actif → idle :
  bien jouer (patterns, morceaux) donne un coup de fouet temporaire à la production,
  « l'atelier travaille en musique ».
- **Prestige : le retour à l'atelier.** Quand l'usine touche le fond, on peut tout
  plaquer : la production repart de zéro dans le petit atelier doré, et l'on garde ce qui
  a été gagné côté jeu (lieux, patterns, gammes) plus un bonus permanent. Le build actuel
  n'a pas de prestige (l'Accordage Ultime est « sans reset »).

**Autres** :

- **Accompagnateurs accordés.** Un drone (didgeridoo, shruti box…) sonne dans une
  tonalité. Il ne booste que si l'instrument joué est dans la même tonalité : les
  tonalités prennent un sens de jeu en dehors des morceaux connus, et c'est juste
  musicalement. Effet de bord : il redonne du poids au retrait d'office (§4.3).

## 11. La double histoire — Décidé

Deux lieux, deux trajectoires opposées, qui se croisent :

| | Côté jeu (actif) | Côté production (idle) |
|---|---|---|
| Ce qu'on voit | les endroits où l'on joue | les lieux où l'on fabrique |
| Au début | une **rue sale** (croquis 03) | un **petit atelier baigné de lumière dorée**, le fantasme du luthier artisan |
| Ensuite | des endroits toujours plus beaux | le hangar, puis l'usine |
| À la fin | le **sommet d'une montagne**, la **forêt enchantée**… | une **usine froide qui crache de l'huile** |
| Trajectoire | ascendante, progression positive | descendante |
| Récit | toujours plus de pans pour jouer et émerveiller | toujours plus de pans pour se vautrer dans un capitalisme diabolique |

- Les deux modes de jeu portent chacun une histoire : le jeu actif est celui du musicien,
  l'idle est celui de l'argent qui travaille sans vous.
- **Proposition (direction artistique)** : des palettes en miroir. La rue du début partage
  le gris froid de l'usine de fin ; la lumière dorée de l'atelier du début annonce celle
  des sommets. Les couleurs changent de camp au fil de la partie.
- **Proposition (production des décors)** : livrer chaque décor en calques séparés (fond,
  sol, objets en PNG transparents). Ça permet de l'adapter à tous les ratios d'écran
  (l'image 03 est en 1:1,41, un téléphone en ~1:2,17), d'animer et de rendre cliquables les
  objets, et de faire évoluer un lieu sans le repeindre.
- **Point de vigilance** : le handpan est gris aujourd'hui ; posé sur le trottoir gris de
  la rue, il disparaît. Un pan bronze (nitruré) et une ombre portée le feraient ressortir.
- Références du genre : la « Grandmapocalypse » de Cookie Clicker (le jeu s'assombrit à
  mesure qu'on produit, avec un moyen de l'apaiser) et *Universal Paperclips* (la
  production qui dévore le monde).

---

## Historique

- **2026-11-28** — Croquis 01 (écran de jeu) et 02 (boutique), explications de l'artisan :
  deux écrans, le Sac, les 4 rayons, patterns = mouvements, niveaux de patterns, morceaux
  connus, tout en 10 notes, mobile d'abord.
- **2026-11-28 (suite)** — Réponses de l'artisan : panneaux à balayer, macros de patterns
  qui illuminent les notes, reconnaissance des patterns au vol, système idle gardé. Croquis
  03 (décor de rue) reçu, en discussion ; le pont idle ↔ actif reste à concevoir.
- **2026-11-28 (suite)** — La double histoire (lieux de jeu ascendants, lieux de production
  descendants) ; recharge des patterns et bonus proportionnel à la difficulté.
