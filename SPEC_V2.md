# PanIdle V2 — Spec de refonte

> **Statut : V2 jouable sous `/v2/` (placeholders graphiques et musicaux), en attente du
> premier playtest de l'artisan.** La V1 reste en ligne à la racine. Construit à partir
> des croquis de l'artisan (`docs/croquis/`) et de ses explications ; chaque échange
> l'enrichit. Pour les sujets qu'elle couvre, cette spec **remplace** le GDD d'origine
> (`GDD_HandpanClicker.md`, absent du dépôt) et l'organisation du build actuel.
>
> Conventions : **Décidé** = tranché par l'artisan · **Proposition** = suggestion à
> valider · **Ouvert** = question en attente (liste complète au §16). Les noms suivis d'un
> astérisque (\*) sont provisoires, en attente des listes de l'artisan.

| Croquis | Contenu |
|---|---|
| `docs/croquis/01-ecran-jeu.jpg` | Écran de jeu et panneau d'équipement (le Sac) |
| `docs/croquis/02-boutique.jpg` | Boutique, 4 rayons |
| `docs/croquis/03-decor-rue.jpg` | Décor de jeu n° 1 : la rue sale (mur de briques, trottoir, plaque d'égout) |
| `docs/croquis/04-handpan.jpg` | Le handpan au crayon : ding ovale et couronne de 9 notes de tailles différentes |
| `docs/assets-sources/pan/handpan-*.svg` | **Le handpan du jeu**, illustré par l'artisan, en trois finitions (nitruré, ember, inox) |

| Fichier | Rôle |
|---|---|
| `src/data/v2/economie.js` | L'économie V2 chiffrée (données + formules pures) |
| `src/data/v2/calendrier.js` | **Le bouton de réglage** : quand chaque nouveauté doit arriver |
| `src/data/v2/prix.js` | Prix calculés par le calibrage (généré, ne pas éditer) |
| `docs/equilibrage-v2-simulation.md` | Résultats de simulation **et tous les chiffres du jeu** (généré) |
| `src/v2/` · `v2/index.html` · `css/v2/` | Le jeu V2 : moteur, interface, audio, mode dev |
| `docs/DIRECTION_ARTISTIQUE.md` | Styles possibles et liste des assets à dessiner |

## L'essentiel en dix lignes

1. On joue du handpan pour gagner des pans ; l'atelier en fabrique aussi tout seul.
2. Deux histoires se croisent : on joue dans des lieux toujours plus beaux (de la rue sale au
   sommet), et l'on fabrique dans des lieux toujours plus sombres (de l'atelier doré à la
   dark factory). L'usine est facultative : la refuser se paie au clic.
3. Trois panneaux sur mobile : le Sac ⇠ le handpan ⇢ la Boutique.
4. Le Sac est l'usine à combos du jeu actif : patterns, accompagnateurs et métronome s'y
   assignent dans des emplacements libres.
5. Un pattern est un geste (`D-1-D-2`), reconnu au vol quand on le joue ; il a un temps de
   recharge, d'où l'envie de jongler entre plusieurs.
6. Les bons patterns sur le bon instrument rejouent un morceau connu : c'est la quête de fin.
7. Tous les instruments ont 10 notes : le ding et une couronne de 9 — le handpan du jeu est l'illustration de l'artisan.
8. L'économie est chiffrée et simulée : pour le joueur de référence, tout le contenu tient en
   ~12 h de jeu, dont ~60 % des gains viennent du jeu actif ; le chemin artisan prend ×1,9.
9. On règle le rythme en changeant des dates dans un calendrier ; un script recalcule les prix.
10. Un mode dev (`?dev`) enregistre les parties, les exporte, et règle les courbes en jeu.
11. **La V2 se joue sous `/v2/`** (même site) ; la V1 reste à la racine jusqu'à la bascule.

---

## 1. Intentions

1. **Équilibre idle ↔ actif.** Le jeu équilibre un idle game (l'atelier produit tout seul) et
   un jeu actif qui est en réalité un **jeu de rythme** : on joue de l'instrument.
2. **Découvrir les gammes en jouant.** D'habitude on explore les gammes passivement
   (Handpaner, vidéos YouTube). Ici le joueur les découvre activement : ce que chaque gamme
   permet selon son nombre de notes et sa tonalité.
3. **Une double histoire qui se croise** (§2).
4. **Mobile d'abord.** Inspiration Cookie Clicker, hébergé sur le site, jouable sur mobile
   comme sur desktop ; à terme, une app mobile.

**Pour qui, quelles compétences** (cadre fun-flow : le « quoi » avant le « combien ») :

| | |
|---|---|
| Joueur visé | curieux du handpan, joueur occasionnel sur mobile, sessions de 5 à 20 min ; plancher d'entrée bas (taper sur des notes) |
| Compétences testées | **timing** (frappes en rythme, métronome) · **mémoire de gestes** (patterns, morceaux) · **jugement d'investissement** (Boutique, Sac, déménager ou non) |
| Ce qui déplace les poteaux | nouveaux patterns plus longs et plus rapides (niveaux), nouveaux lieux, morceaux connus |
| Sentiments visés | détente (jouer, écouter), accomplissement (réussir un morceau, atteindre le sommet en artisan) |

## 2. La double histoire — Décidé

### 2.1 Deux trajectoires opposées

| | Côté jeu (actif) | Côté production (idle) |
|---|---|---|
| Ce qu'on voit | les lieux où l'on joue | les lieux où l'on fabrique |
| Les lieux (listes de l'artisan) | rue miteuse → station de métro → terrain vague → plage ensoleillée → rue charmante → parc fleuri → monument parisien → forêt ancestrale → montagne majestueuse → nuit étoilée et aurore au bord d'un lac → paradis (sommet et mer de nuages) | petit atelier bric-à-brac (garage DIY en bazar) → atelier chaleureux (lumière dorée, baie vitrée) → hangar préfabriqué multipostes → usine multi-étages → dark factory automatisée |
| Le sommet de chaque côté | le paradis | l'atelier chaleureux est l'idéal de l'artisan ; la suite est la descente |
| Trajectoire | ascendante | descendante |
| Récit | toujours plus de pans pour jouer et émerveiller | toujours plus de pans pour se vautrer dans un capitalisme diabolique |

Chaque mode porte son histoire : le jeu actif est celui du musicien, l'idle celui de l'argent
qui travaille sans vous.

### 2.2 La descente n'est pas obligatoire — Décidé

- Chaque déménagement de production est un **achat volontaire**. Le joueur qui refuse
  l'usine **se prive de ressources** et compense **au clic**.
- **Succès** « Rester artisan » : atteindre le sommet sans quitter le petit atelier.
- Conséquence : aucun lieu de jeu n'**exige** un palier d'usine ; l'usine **accélère**
  seulement (§9). Simulé : le chemin artisan prend ×2 le temps du chemin industriel (§8.6).

### 2.3 Les décors — Décidé

- **Côté jeu** : le décor du lieu courant occupe l'écran de jeu ; le **handpan flotte
  au-dessus**. La rue a sa plaque d'égout (confirmé). **Tous les décors sont animés**
  (demande de l'artisan) : le code anime le dessin (calques animés comme l'herbe de la rue,
  particules, lumières), voir `docs/DIRECTION_ARTISTIQUE.md`. La rue miteuse est dessinée
  (SVG de l'artisan, son herbe ondule au vent) ; les 10 autres lieux sont des placeholders.
- **Côté production** : un **bandeau d'introduction** en tête de la Boutique montre le lieu
  de production, et **l'ambiance graphique de toute la Boutique change à chaque
  déménagement** : atelier en bois bricolé, DIY, un peu de travers → … → panneaux métalliques
  et numériques de la dark factory, qui glitchent et crachent de l'huile.

### 2.4 Direction artistique — Propositions

- **Palettes en miroir** : la rue du début partage le gris froid de l'usine de fin ; la
  lumière dorée de l'atelier du début annonce celle des sommets.
- **Le pan qui flotte** : ombre portée au sol, lévitation lente. Pan **bronze** (nitruré)
  plutôt que gris : il disparaîtrait sur le trottoir gris.
- **Décors en calques** (fond, sol, objets en PNG/WebP transparents) : adaptables à tous les
  ratios (l'image 03 est en 1:1,41, un téléphone en ~1:2,17), objets animables et
  cliquables, lieux qui évoluent sans être repeints.
- **Boutique à ambiances** : un thème par lieu de production (couleurs, textures, formes). Le
  glitch, l'huile et le « de travers » décorent **autour** des prix et boutons, jamais
  dessus ; ils se coupent avec « réduire les animations ».
- Le build actuel (fond sombre, aurore bleu-vert) est remplacé par cette direction.
- Références : la « Grandmapocalypse » de Cookie Clicker, *Universal Paperclips*.

## 3. Les boucles de jeu

| Échelle | Boucle | Ce que le joueur décide |
|---|---|---|
| La seconde | taper une note → elle sonne → des pans | où et quand frapper (rythme) |
| La minute | glisser un pattern dans son jeu → bonus → recharge → passer à un autre | quel pattern jouer maintenant |
| La session | acheter → équiper le Sac → jouer mieux | quoi acheter, quoi mettre dans le Sac |
| La semaine | lieux de jeu, déménagements, collection de gammes | déménager ou rester artisan |
| La fin | rejouer des morceaux connus, succès | quel morceau viser, sur quel instrument |

## 4. Navigation : panneaux à balayer

```
            plaque du compteur (♫ 27 000), commune à tous les panneaux

   LE SAC          ⇠ swipe ⇢        LE HANDPAN        ⇠ swipe ⇢    LA BOUTIQUE
   emplacements                     on joue                        bandeau : lieu de production
   inventaire                       macros de patterns             Atelier     (idle)
                                    décor : lieu de jeu            Conception  (gammes, tonalités)
                                                                   Music Shop  (la jam)
                                                                   Studio      (patterns)
```

- **Décidé** : au Jeu on joue et on équipe ; à la Boutique on achète. Panneaux à balayer sur
  mobile, handpan au centre, le Sac à gauche.
- **Proposition** : la Boutique à droite (carrousel Sac ⇠ Handpan ⇢ Boutique) ; sur desktop
  et en paysage, le handpan et le Sac côte à côte (croquis 01), la Boutique en deux colonnes
  (croquis 02).
- **Décidé** : chaque rayon alimente une partie du jeu.

  | Rayon | Ce qu'il alimente |
  |---|---|
  | Atelier | production idle, déménagements, (proposition) emplacements du Sac |
  | Conception | la collection : gammes et tonalités |
  | Music Shop | l'orchestre : métronome, accompagnateurs |
  | Studio | les patterns |

- **Décidé** : la plaque du compteur (trapèze, façon enseigne) est commune à tous les panneaux.
  Dessinée par l'artisan, elle prend le métal du pan (nitruré ou bronze) et porte la pièce
  Pancoin ; le symbole ₱ accompagne toutes les sommes.

## 5. Écran Jeu

- Décor du lieu de jeu, handpan qui flotte, compteur en haut. **Rien d'autre en haut —
  Décidé (artisan)** : pas d'étiquette du lieu (le décor le dit, et un message l'annonce à
  l'arrivée) ; le prochain spot est en tête de la Boutique (§7), signalé par une pastille
  sur l'onglet Boutique quand il est payable.
- **On tape sur les notes : la note sonne et rapporte des pans** (formule §8.2).
- **Reconnaissance au vol — Décidé.** On joue librement ; quand la suite de notes jouées
  reproduit un pattern assigné dans le Sac, le jeu le reconnaît et paie son bonus. Plus de
  mode dédié lancé par un bouton.
- **Macros de patterns — Décidé.** Les patterns assignés apparaissent à l'écran en
  **macros** (icônes). Toucher une macro **illumine sur l'instrument les notes à jouer, sans
  les faire sonner**.
- **Propositions** : la macro illumine les notes dans l'ordre et au tempo, numéros affichés ;
  elle montre sa recharge (anneau qui se remplit) ; un pattern reconnu déclenche un retour
  visible et sonore (la macro s'allume, le gain s'affiche en plus gros).

### 5.1 Reconnaissance d'un pattern — Proposition technique

- On garde les dernières frappes (position + instant). À chaque frappe, on compare la fin de
  cette file à chaque pattern assigné **et rechargé**.
- **Ordre** : les positions doivent correspondre exactement.
- **Rythme** (Ouvert : exigé ou non) : proposition, l'écart de chaque intervalle au rythme
  attendu, au tempo du métronome, doit rester sous une tolérance qui se resserre avec le
  niveau. Sans métronome, seul l'ordre compte au niveau 1.
- **Chevauchements** : proposition, si plusieurs patterns se terminent sur la même frappe,
  **le plus long l'emporte** (il est plus dur) ; un pattern contenu dans un autre ne paie pas
  en plus.
- **Recharge** : après paiement, le pattern est inactif pendant sa recharge (§8.3).
- **Pendant un morceau connu** : la recharge est suspendue, sinon un morceau qui répète un
  pattern serait impossible (proposition).

## 6. Le Sac — l'usine à combos du jeu actif

Tout ce qui y est assigné a été **acheté au préalable** et multiplie les gains **du jeu
actif** (pas ceux des autoclickers : décidé, §8.2).

- **Contenu** : l'instrument en jeu ; les patterns ; les accompagnateurs ; le métronome.
- **Emplacements non typés — Décidé** : chacun accepte n'importe quel objet acheté. Le
  croquis séparait « Patterns » et « Orchestre » : séparation abandonnée.
- **États** : verrouillé (s'achète à la Boutique, grisé/hachuré) · libre (acheté, vide) ·
  occupé. Un emplacement acheté **peut rester vide**.
- **Proposition** : l'instrument a son propre emplacement, toujours occupé, hors compte.
- **Changement d'instrument — Décidé** : les objets incompatibles sont **retirés d'office**,
  le joueur rééquipe. Proposition : l'objet retourne à l'inventaire, l'emplacement redevient
  libre, et le retrait est **annoncé** (jamais de retrait silencieux d'un choix du joueur).
  Avec « tout en 10 notes », ce cas est rare ; il reviendra avec l'extension.
- **Cumul — Proposition** : additif dans une famille, multiplicatif entre familles (§8.1).
- **Un vrai choix, vérifié** : en simulation, le meilleur Sac mélange patterns,
  accompagnateurs et métronome à chaque étape (§8.6). Aucune option ne domine : les
  accompagnateurs s'additionnent (chaque nouveau pèse relativement moins), les patterns
  saturent (on ne joue pas plus de notes qu'on n'en frappe).

## 7. Boutique — 4 familles

En tête : le bandeau du lieu de production, puis le **prochain spot** (le prochain lieu de
jeu et son prix) : les deux côtés de la double histoire se lisent l'un sous l'autre, quel que
soit le rayon ouvert. Toute la Boutique prend l'ambiance du lieu de production (§2.3).

### 7.1 Atelier — la production idle

| Rôle | Objets | Effet |
|---|---|---|
| autoclickers | marteau (garage), marteau pneumatique (hangar), CNC à handpan (dark factory) | frappent l'instrument tout seuls |
| multiplicateurs des autoclickers | employés : apprenti (garage), compagnon\* (atelier), accordeur (hangar), master tuner (usine) | bonus additifs, plafonnés par le lieu |
| équipements | torches, four, presse manuelle, presse hydraulique, four de nitruration\* | multiplicatifs, débloqués par les déménagements |
| déménagements | bric-à-brac → atelier chaleureux → hangar → usine → dark factory | facultatifs au-delà de l'atelier chaleureux |

- **Décidé** : marteaux = autoclickers ; employés = multiplicateurs des autoclickers ;
  équipements débloqués par les déménagements.
- **Décidé — la dark factory** : pour l'acheter, on **met tous les employés à la porte et on
  les convertit en CNC** (une CNC par employé renvoyé). Le jeu demande confirmation (c'est
  sans retour), il n'y a plus d'employés ensuite, la production repose sur les CNC.
- **Chemin artisan** : on ne dépasse pas l'atelier chaleureux (succès « Rester artisan »).
- **Proposition (validée en simulation)** :
  - les autoclickers sont **plafonnés par les établis** du lieu : l'idle grandit en
    déménageant, pas en empilant des marteaux à l'infini (sans ce plafond, l'idle écrasait le
    jeu actif : 0 % des gains au jeu dans la première simulation) ;
  - quand le plafond d'employés est atteint, on **promeut** un employé à l'échelon supérieur
    (comme la conversion du build actuel) ;
  - le hors-ligne est crédité au **taux du lieu** : le petit atelier dort quand l'artisan
    dort (10 %), la dark factory tourne la nuit (60 %).
- **Faiblesse connue, assumée** : l'idle est pauvre en contenu ; il est cher, c'est la quête
  de fond. **Proposition pour l'enrichir** : des **améliorations de savoir-faire** par objet,
  débloquées à 10, 25, 50 exemplaires, nommées d'après les vraies techniques (formage,
  nitruration, accordage au stroboscope…), avec leur version satirique côté usine.

### 7.2 Conception — la collection

- Acheter des **gammes**, débloquer des **tonalités** ; un instrument = gamme × tonalité.
- **Proposition (importante)** : la valeur de note dépend de la **collection** (nombre de
  gammes et de tonalités possédées), pas de l'instrument joué. Tous les instruments
  rapportent pareil : on choisit celui qu'on joue pour la musique et pour les morceaux, jamais
  par calcul. Sinon le dernier acheté serait toujours le meilleur (stratégie dominante), et
  la découverte des gammes (intention 2) mourrait. Corollaire : une tonalité débloquée vaut
  pour toutes les gammes.
- Version à notes supplémentaires : extension (§10).
- **Sélection proposée** dans le catalogue Mistral Pans (février 2026), dans l'ordre de
  découverte : Kurd (départ), Amara, Pygmy, Sabye, La Sirena, Hijaz, Equinox, Integral,
  Akebono, Low Pygmy. Tonalités : Ré (départ), Mi, Fa, Do, Sol, Do♯, La, Fa♯. **À confirmer
  par l'artisan.** La 10ᵉ note prolonge la gamme d'un degré au-dessus de la plus aiguë
  (règle provisoire) ; le ding se place entre La2 et Sol♯3.
- **Remarques sur le catalogue** : Oxalis (C / G A B C D E G A) et Sabye (E / B C♯ D♯ E F♯ G♯
  B C♯) y ont exactement la même structure d'intervalles ; Annaziska = Kurd et Celtic Minor =
  Amara (doublons signalés par le catalogue lui-même).

### 7.3 Music Shop — la jam

- **Métronome** : dans le Sac, une frappe en rythme vaut ×2. **Proposition** : le joueur
  choisit son tempo entre 60 BPM et un plafond que « BPM +10 » relève ; le gain par frappe ne
  dépend pas du tempo, c'est le nombre de frappes en rythme par seconde qui augmente. Jouer
  vite rapporte plus et est plus dur : c'est un choix de difficulté, pas un bonus gratuit.
- **Accompagnateurs** : bonus additifs, actifs seulement dans le Sac. **Orchestre de
  l'artisan** : didgeridoo, tanpura, drone de violoncelle, synthé dark drone, shruti box ;
  plus un shaker\* (placeholder pour avoir un premier musicien très tôt). Chacun joue un
  drone **dans la tonalité de l'instrument** (synthèse Web Audio en attendant des
  enregistrements). Idées pour compléter : cajón, udu, tambour sur cadre, kalimba, bansuri,
  chœur, ocean drum.

### 7.4 Studio — les patterns

- **Un pattern est un geste — Décidé** : tablature de positions (D = ding, 1, 2, 3… =
  champs). Le même pattern ne sonne pas pareil d'une gamme à l'autre (`D-1-D-1` : quinte sur
  un Kurd ; sur une gamme dont la note 1 est une quarte, comme le Pygmy ou le Hijaz, quarte) :
  c'est ce qui crée les morceaux.
- **Proposition** : afficher la numérotation des champs sur l'instrument au début.
- **Niveaux — Décidé** : nombre de notes (4 → 8 → plus), rythme (noires → croches → doubles
  croches), variété de notes. Chiffres proposés au §8.3.
- **Recharge et bonus — Décidé** : chaque pattern a une recharge après usage, pour pousser
  à jongler ; le bonus est proportionnel à la difficulté.
- **Deux rôles des patterns** (constat de simulation) : deux ou trois par niveau suffisent à
  remplir le Sac ; les autres sont du **contenu musical**, la matière des morceaux connus.
  Leur prix est celui d'un contenu (~1 min 30 de revenus), pas d'une puissance.
- **Morceaux connus — Décidé** : les bons patterns, dans le bon ordre, sur le bon instrument
  (gamme + tonalité) rejouent une mélodie connue. Deux familles :

  | Famille | Effet | Exemple de l'artisan | Proposition chiffrée |
  |---|---|---|---|
  | morceaux de jeu | maxi bonus | *New York* de Sam Maher, sur un C# Kurd 9 | 2 min de gains actifs d'un coup, recharge 10 min |
  | morceaux d'atelier | boost de la production idle, sous conditions | *L'Internationale* | production ×3 pendant 60 s, recharge 10 min |

  *L'Internationale* est dans le domaine public (Pottier †1887, De Geyter †1932) ; les
  morceaux contemporains demandent l'accord des artistes (occasion de partenariat).
- **Aujourd'hui (placeholders)** : 11 patterns (les 4 du croquis + 7 provisoires, niveaux 1 à 3,
  dont la Spirale et le Pont qui utilisent la note 9) et 3 morceaux provisoires (deux
  de jeu, un d'atelier à la place de *L'Internationale*). Le répertoire s'affiche au Studio.

## 8. Économie et équilibrage — Proposition chiffrée

Toutes les valeurs vivent dans `src/data/v2/economie.js` ; les prix des objets uniques sont
**calculés** à partir du calendrier (`calendrier.js` → `prix.js`).

### 8.1 Les quatre règles

1. **Temps de retour.** Un achat est juste quand il se rembourse en un temps qui croît
   lentement : quelques minutes au début, une heure ou plus en fin de partie. En dessous on
   achète sans réfléchir, au-dessus on attend sans rien décider.
2. **Paliers géométriques.** D'un palier au suivant, le prix est multiplié par ~10-30 et
   l'effet par ~1,3-2,5 : chaque palier est moins rentable par pan, mais c'est le seul moyen
   de grandir.
3. **Additif dans une famille, multiplicatif entre familles.** Deux accompagnateurs
   s'additionnent ; l'orchestre multiplie le lieu, qui multiplie la collection. Chiffres
   lisibles, pas d'explosion numérique (incident vécu en V1).
4. **Exemplaires** : coût(n) = base × 1,15^n ; promotion = 0,8 × prix d'embauche de
   l'échelon visé ; lieux de jeu : ×0,75 par déménagement déjà fait.

### 8.2 Les formules

```
valeur de note   V = 1 × 1,6^(gammes − 1) × 1,3^(tonalités − 1)          (la collection)

frappe libre     = V × audience des lieux × (1 + Σ accompagnateurs du Sac)
                     × 2 si en rythme avec le métronome dans le Sac
note de pattern  = frappe libre × multiplicateur du niveau (×3, ×6, ×12)

production idle  = Σ(autoclickers × frappes/s) × V × (1 + Σ bonus employés)
                     × Π équipements × multiplicateur du lieu de production
                     × Π demande des lieux de jeu
hors-ligne       = production idle × taux du lieu × min(absence, 12 h)
```

### 8.3 Les chiffres

Tous les prix et effets sont listés, à jour, à la fin de `docs/equilibrage-v2-simulation.md`
(section « Les chiffres du jeu », générée depuis `src/data/v2/`). Ordres de grandeur :

| | Premier | Dernier |
|---|---:|---:|
| Lieux de jeu (×1,75 d'audience chacun) | station de métro : 260 | paradis : 12 Md |
| Lieux de production | atelier chaleureux : 130 | dark factory : 140 M |
| Gammes (×1,45 chacune) / tonalités (×1,2) | Amara : 190 / Mi : 710 | Low Pygmy : 4,3 Md / Fa♯ : 2,3 Md |
| Orchestre | shaker : 59 | shruti box : 4,2 Md |
| Patterns | Dévotion : 22 | L'Orage : 1,2 Md |

Niveaux de pattern : niveau 1 = 4 notes, ×3, recharge 8 s, l'ordre seul compte ; niveau 2 =
8 notes, ×6, recharge 12 s, rythme à ±30 % ; niveau 3 = 16 notes, ×12, recharge 20 s, rythme à
±25 %. Le rythme se juge à tempo libre (on compare les proportions des intervalles).

### 8.4 Le calendrier, bouton de réglage

« Cible » = minutes de jeu **en ligne** pour le joueur de référence (profil Équilibré,
chemin industriel : il joue 30 % de son temps en ligne, à 2,5 frappes/s). Forme voulue : une
nouveauté toutes les 1 à 5 min la première heure, puis toutes les 15 à 40 min, fin du contenu
vers 12 h.

**Pour changer le rythme du jeu** : modifier une date dans `src/data/v2/calendrier.js`,
lancer `npm run v2:calibrer` (≈ 1 s), lire `docs/equilibrage-v2-simulation.md`. Les prix ne
s'éditent pas à la main.

### 8.5 Profils simulés

| Profil | Joue | Frappes/s | Rythme juste | Patterns réussis (niv. 1/2/3) |
|---|---:|---:|---:|---|
| Actif | 60 % du temps en ligne | 3 | 80 % | 95/85/70 % |
| Équilibré (référence) | 30 % | 2,5 | 70 % | 90/75/55 % |
| Contemplatif | 8 % | 2 | 60 % | 85/60/40 % |
| Mobile assidu | 3 sessions/jour (15, 15, 20 min), joue 75 % | 3 | 80 % | idem Actif |
| Mobile occasionnel | 2 sessions/jour (5, 8 min), joue 50 % | 2,5 | 70 % | idem Équilibré |

Chaque bot achète, à chaque décision, ce qui minimise « attente + temps de retour » : il
économise pour un achat nettement meilleur plutôt que de dépenser au premier prix venu.

### 8.6 Résultats (détail : `docs/equilibrage-v2-simulation.md`)

| | Actif | Équilibré | Contemplatif |
|---|---:|---:|---:|
| Fin du contenu, industriel | 6 h 40 | 12 h 20 | 18 h 30 |
| Fin du contenu, artisan | 9 h | 23 h 40 (×1,9) | non atteinte en 85 h |
| Part des gains venue du jeu (industriel) | 85 % | 62 % | 17 % |
| Part des gains venue du jeu (artisan) | 100 % | 100 % | 99 % |

| En temps réel (mobile) | Assidu | Occasionnel |
|---|---:|---:|
| Paradis, industriel | 3 jours (2 h 45 de jeu) | 8 jours et demi (1 h 50 de jeu) |
| Paradis, artisan | 9 jours (7 h de jeu) | 62 jours |

Lecture :
- **L'équilibre est un choix du joueur, pas une moyenne imposée.** Le chemin industriel est
  le chemin idle (l'usine gagne pour vous, la nuit aussi) ; le chemin artisan est le chemin
  du musicien (100 % au jeu). Le joueur de référence est au milieu (62 % au jeu).
- **Le Sac reste un choix** à toutes les étapes (mélange patterns / accompagnateurs /
  métronome), et pour le joueur de référence aucun objet de puissance n'est mort (le joueur
  Actif, lui, saute le master tuner : il gagne surtout en jouant).
- **Points faibles connus** : l'atelier chaleureux arrive plus tôt que visé (il est très bon
  marché) ; en fin de partie il reste des trous d'une heure et demie sans nouveauté ; les CNC
  ne s'achètent pas en plus de celles issues des employés renvoyés. L'ordre de déblocage et les
  prix seront revus après le premier playtest (décision de l'artisan).
- **Ouvert, décision d'éditeur** : la durée de l'arc complet sur mobile (3 jours aujourd'hui
  pour un joueur assidu sur le chemin industriel) — étirer le calendrier ×2 ou ×3.

### 8.7 Garde-fous automatiques

`tests/unit/v2-economie.test.js` échoue si un changement de données casse une propriété voulue :
calendrier tenu à ±50 %, part du jeu entre 25 et 65 % pour le joueur de référence, chemin
artisan entre ×1,2 et ×3 sans quitter l'atelier chaleureux, Sac mixte à 3 h, aucun objet de
puissance jamais acheté, conversion employés → CNC de la dark factory.

Limites du modèle : bots rationnels (un humain achète aussi par envie), patterns d'un même
niveau interchangeables, morceaux connus et savoir-faire hors simulation. Le playtest réel,
instrumenté par le mode dev (§12), reste juge.

## 9. Le pont idle ↔ actif

| Sens | Mécanisme | Chiffre proposé |
|---|---|---|
| idle → actif | chaque déménagement industriel (hangar, usine, dark factory) rend les lieux de jeu moins chers | ×0,75 par déménagement |
| actif → idle | chaque lieu de jeu augmente la demande (on vend plus de pans) | ×1,09 par lieu |
| actif → idle | morceaux d'atelier (*L'Internationale*…), sous conditions | ×3 pendant 60 s, recharge 10 min |
| partagé | la collection (gammes, tonalités) nourrit les deux : les autoclickers frappent l'instrument | décidé |
| choix | descendre dans l'usine (idle, hors-ligne fort) ou rester artisan (clic) | facultatif, succès |

Décidé : l'autoclic dépend de l'instrument (la valeur de note), pas du Sac : le Sac reste la
récompense du joueur qui joue.

## 10. Instruments : tout le jeu en 10 notes — Décidé

- Tous les instruments ont 10 notes (exigences PANArt). Notes supplémentaires : extension
  future.
- **Disposition et rendu — l'illustration de l'artisan** (version 4, corrigée) : un ding
  ovale, plus large que haut, au centre et une couronne de **9** notes en zigzag, de la plus
  grande (en bas) à la plus petite (en haut). Les 10 notes sont le ding + 9 : pas de cyclope.
  Le jeu affiche l'illustration SVG de l'artisan (`docs/assets-sources/pan/`), en trois
  finitions au choix dans le Sac : **nitruré** (par défaut), **ember**, **inox**. Les zones de frappe sont lues dans le SVG lui-même (les
  contours de chaque champ et de chaque fossette) : dessin et frappe coïncident. Après une
  retouche dans Inkscape, `npm run v2:pan` régénère géométrie et images.
- Le premier essai (le trait de crayon du croquis 04 posé sur un bronze vectoriel) a été jugé
  peu satisfaisant par l'artisan et remplacé par cette illustration.
- Pourquoi : un pattern est un geste, une **disposition unique** donne sa valeur à la mémoire
  du geste ; plus de notes = difficulté sans intérêt ; la Conception se réduit à gamme ×
  tonalité.
- Données : `src/data/master-pans.js` (11 pans figés) devient une liste de gammes en 10 notes
  et une liste de tonalités.
- **Corrigé en V2** : le « C Sabye » du build V1 avait les intervalles d'un Kurd (mineur). Le
  catalogue donne un Sabye majeur (E / B C♯ D♯ E F♯ G♯ B C♯), avec la quinte en note 1 (et non
  la quarte, comme je l'avais écrit à tort) : c'est cette version qu'utilise la V2.
- **Numérotation — lue sur le dessin v4** : les champs y décroissent en zigzag, en alternant
  gauche / droite depuis le bas, comme sur un vrai pan. 1 en bas (côté gauche), 2 en bas à
  droite, 3 à gauche, 4 à droite, 5 à gauche, 6 à droite en haut, 7 en haut à gauche, 8 en
  haut à droite, 9 en haut. Une seule ligne à changer (`ORDRE_CHAMPS`, dans
  `src/data/v2/numerotation-pan.js`) pour renuméroter tout le jeu.

## 11. Technique, mobile, accessibilité

**Mobile d'abord — Décidé** : portrait mobile, desktop jouable, hébergé sur le site, app à
terme (le site statique sans build facilite une PWA ou un wrapper natif).

| Sujet | Exigence proposée |
|---|---|
| Latence | frappe → son < 50 ms sur un Android milieu de gamme : `pointerdown`, échantillons pré-décodés, Web Audio |
| Multi-touch | deux pouces jouent deux notes simultanées (doubles croches) ; `touch-action: none` sur le pan |
| Swipe contre frappe | le balayage part du bord ou hors du pan ; une frappe ne fait jamais glisser un panneau |
| Fluidité | 60 images/s ; décors en WebP, ≤ 300 Ko par calque, chargés au fil des lieux ; premier chargement ≤ 2 Mo |
| Accessibilité | cibles tactiles ≥ 44 px ; jamais d'information portée par la couleur seule (verrou = hachures + texte) ; « réduire les animations » coupe glitch, huile, lévitation ; vibration optionnelle |
| Sauvegarde | `localStorage`, clé `panidle_save_v2`, JSON versionné ; hors-ligne crédité au chargement (§8.2) |
| Migration V1 → V2 | **Proposition** : pas de conversion (économies incompatibles). La sauvegarde V1 est gardée en copie, le joueur repart à zéro avec un badge « Pionnier » |

## 12. Outils de dev et méthode d'équilibrage

**Existe déjà (sur le jeu actuel)** — le mode dev, activé par `?dev` à la fin de l'adresse
(invisible sinon, `?dev=0` pour le couper) :

| Onglet | Ce qu'il fait |
|---|---|
| Partie | temps de jeu, ♫/s, gain par frappe, part jouée / idle, **courbes comparées à la partie précédente**, premières fois (achats, jalons) avec l'écart à la partie d'avant ; accélérer le temps (×10, ×60), sauter des heures |
| Rentabilité | pour chaque achat possible : coût, gain, **temps de retour**, attente |
| Réglages | leviers globaux (croissance des prix, × production, × gains actifs), × prix par famille, chaque valeur une par une ; appliquer tout de suite ou **appliquer et recommencer une partie** ; export / import des réglages |
| Données | export de la partie en JSON (tout) et CSV (courbes, événements), historique des parties, nouvelle partie |

**Pour la V2** : même architecture (enregistreur, rentabilité, réglages, historique),
branchée sur `economie.js`. Plus la simulation et le calibrage (§8.4).

**Méthode** : jouer (mode dev actif) → exporter → comparer à la simulation (le joueur
réel est-il plus rapide ou plus lent que son profil ?) → ajuster le calendrier ou un
réglage → recommencer une partie → comparer les courbes.

## 13. Modèle de données V2 (esquisse)

```js
{
  version: 2,
  pans, totalFabrique, totalFrappes, derniereSauvegarde,
  lieuJeu: 'rue', lieuProd: 'atelier',
  autoclickers: { marteau, marteau_pneumatique },
  employes: { apprenti, ouvrier, accordeur, master_tuner },
  equipements: ['torches', …],
  collection: { gammes: ['kurd', …], tonalites: ['D', …] },
  instrument: { gamme: 'kurd', tonalite: 'D' },
  inventaire: { accompagnateurs: [], metronome: { possede, bpmMax, bpm }, patterns: [] },
  sac: { emplacements: 2, assignes: [/* ids ou null */] },
  recharges: { /* id de pattern → instant de fin */ },
  morceaux: { /* id → { reussi, meilleurScore } */ },
  succes: [],
  reglages: { volumes…, metronomeAudible, reduireAnimations },
  recit: { introVue, jalonsVus: [] },
  marketing: { ctaVus: [] },
}
```

## 14. Plan de construction

Chaque phase a un critère « Done si » vérifié par un test automatisé, comme le plan du GDD
(système de readiness existant, `tests/readiness/phase-manifest.mjs`).

| Phase | Contenu | Done si | État |
|---|---|---|---|
| V2-0 Socle | état V2, sauvegarde v2, migration V1, moteur branché sur `economie.js` | les gains du moteur égalent les formules de `economie.js` ; sauvegarder puis recharger rend la même partie | ✅ |
| V2-1 Instrument | pan 10 notes, l'illustration de l'artisan, numérotation, frappe = gain, multi-touch | une frappe sur chaque note rapporte ; le pan a 10 notes | ✅ |
| V2-2 Navigation | panneaux Sac ⇠ Handpan ⇢ Boutique, desktop côte à côte | les onglets changent de panneau ; taper une note ne fait pas glisser | ✅ |
| V2-3 Boutique | les 4 rayons, tous les objets au prix calibré, verrous | chaque objet de `economie.js` s'achète à son prix, pas avant son déblocage | ✅ |
| V2-4 Sac | emplacements, assignation libre, retrait annoncé au changement d'instrument | assigner un accompagnateur change le gain de la frappe suivante | ✅ |
| V2-5 Patterns | reconnaissance au vol, recharge, macros qui illuminent | jouer D-D-D-D avec Dévotion assigné paie le bonus ; le rejouer pendant sa recharge ne le paie pas | ✅ |
| V2-6 Rythme | métronome, tempo réglable, bonus en rythme | une frappe sur le temps rapporte ×2, hors temps ×1 | ✅ |
| V2-7 Idle | autoclickers et établis, employés et promotions, équipements, hors-ligne au taux du lieu, dark factory | production et hors-ligne égalent les formules ; la dark factory convertit les employés en CNC | ✅ |
| V2-8 Double histoire | décors animés par lieu, pan flottant, bandeau et ambiances de Boutique | changer de lieu change le décor ; déménager change l'ambiance ; « réduire les animations » les fige | ✅ en placeholders (rue = peinture de l'artisan) |
| V2-9 Morceaux et succès | morceaux de jeu et d'atelier, succès « Rester artisan », « Pionnier » | jouer la suite de patterns d'un morceau sur le bon instrument déclenche son effet | ✅ avec morceaux provisoires |
| V2-10 Polish et playtest | mode dev V2, playtests instrumentés, recalibrage, art, sons | manuel | 🟡 mode dev fait ; playtest et art à venir |

Non commencé : liens vers les fiches produit Mistral Pans (marketing de la V1, à reporter),
améliorations de savoir-faire, prestige, PWA / app.


## 15. Écart avec le build actuel

| Sujet | Build actuel | V2 |
|---|---|---|
| Direction artistique | fond sombre, aurore bleu-vert, pan gris | décors peints par lieu, pan bronze qui flotte, Boutique à ambiances |
| Navigation | 3 onglets à boutons | panneaux à balayer |
| Équipement | 3 emplacements réservés aux patterns | le Sac : emplacements achetés, non typés |
| Jouer un pattern | bouton « Jouer », mode dédié | reconnaissance au vol, recharge, macros |
| Didgeridoo, backing track, percussions | achats permanents | Music Shop, actifs seulement dans le Sac |
| Métronome | 90 BPM fixe | tempo choisi, plafond qui s'achète |
| Handpans | 11 pans figés, 9 à 13 notes, valeur propre | collection gamme × tonalité, tous en 10 notes, valeur partagée |
| Production idle | les employés produisent ; les Marteaux boostent le clic | les marteaux produisent (plafonnés par les établis) ; employés et équipements multiplient |
| Bâtiments | 8 bâtiments, certains en exemplaires multiples | 4 lieux de production uniques, facultatifs |
| Améliorations génériques (36), Accordage Ultime | présents | **Proposition** : remplacés par les savoir-faire (§7.1) et, plus tard, le prestige (§17) |
| Équilibrage | constantes posées à la main | calendrier cible → prix calibrés, simulation, mode dev |

## 16. Ce qui manque (questions ouvertes)

**Contenu à fournir par l'artisan** (les placeholders portent un \* dans le jeu)
1. **Gammes** : confirmer la sélection et l'ordre (§7.2), les notes exactes en 10 notes
   (la 10ᵉ note), le ding de chaque gamme si une tonalité doit être imposée. La numérotation
   est lue sur le dessin v4 (zigzag) : à confirmer d'un coup d'œil dans le jeu.
2. **Patterns** : les tablatures (positions + rythme) — 7 patterns sur 11 sont provisoires.
3. **Morceaux** : les vrais morceaux (suite de patterns + gamme + tonalité), dont *New York*
   (Sam Maher, C♯ Kurd 9) et *L'Internationale* ; l'accord des artistes pour les morceaux
   récents.
4. **Orchestre** : confirmer le shaker (ou un autre premier musicien) et compléter si besoin
   (§7.3) ; à terme, de vrais enregistrements de drones accordés.
5. **Atelier** : le nom de l'employé de l'atelier chaleureux (« compagnon » est provisoire),
   l'équipement propre à la dark factory (« four de nitruration automatique » provisoire),
   éventuellement d'autres autoclickers.
6. **Textes** : intro, cartes postales des lieux, textes des ateliers, succès
   (`src/data/v2/recit.js`, tous provisoires).
7. **Art** : décors, bandeaux, icônes, plaque-enseigne (`docs/DIRECTION_ARTISTIQUE.md`).

**Décisions**
8. **Ordre de déblocage et prix** : après le premier playtest (décidé).
9. **Durée de l'arc complet sur mobile** (§8.6).
10. **Valeur de note partagée par la collection** (§7.2) ; **établis, promotions, hors-ligne au
    taux du lieu** (§7.1) : codés ainsi, à valider en jouant.
11. **Améliorations génériques et Accordage Ultime** : remplacés par les savoir-faire et le
    prestige ? (absents de la V2 pour l'instant)
12. **Reconnaissance** : tolérances de rythme (±30 % niveau 2, ±25 % niveau 3) à juger en jouant.
13. **Style graphique** : à choisir (`docs/DIRECTION_ARTISTIQUE.md` recommande la « gouache
    découpée »).
14. **Bascule** : quand la V2 remplace la V1 à la racine du site.

**Détails des croquis**
15. Petits ronds devant les items de l'Atelier (croquis 02).
16. Le tag sur le mur de la rue (croquis 03) : sens particulier, ou ambiance ?

## 17. Pistes (non décidées)

- **Prestige : le retour à l'atelier.** Quand l'usine touche le fond, on plaque tout : la
  production repart du petit atelier doré, on garde ce qui a été gagné côté jeu plus un bonus
  permanent. L'artisanat a le dernier mot.
- **Enchaînements** : jouer deux patterns différents à la suite donne un bonus de chaîne ;
  pousse à jongler et donne de la valeur aux patterns « contenu ».
- **Objets du décor interactifs**, façon cookie doré : le papier froissé de la rue comme
  tablature trouvée.
- **Accompagnateurs accordés** : un drone ne booste que si l'instrument est dans sa tonalité.

---

## Historique

- **2026-11-28** — Croquis 01 et 02 : deux écrans, le Sac, les 4 rayons, patterns = gestes,
  niveaux, morceaux connus, tout en 10 notes, mobile d'abord.
- **2026-11-28** — Panneaux à balayer, macros, reconnaissance au vol. Croquis 03 (la rue).
- **2026-11-28** — La double histoire ; recharge des patterns.
- **2026-11-28** — Modèle idle (marteaux autoclickers, employés et équipements
  multiplicateurs, CNC), pont idle ↔ actif, descente facultative, décors.
- **2026-11-29** — Autoclic dépendant de l'instrument seul (décidé). Économie V2 chiffrée,
  calendrier cible et calibrage des prix, simulation de 5 profils sur 2 chemins, garde-fous.
  Mode dev sur le jeu actuel. Plan de construction en phases.
- **2026-11-29** — Listes de l'artisan (11 lieux de jeu, 5 lieux de production dont la dark
  factory qui convertit les employés en CNC, orchestre, catalogue des gammes). **V2 jouable
  sous `/v2/`** : phases V2-0 à V2-9 faites (placeholders pour l'art, les patterns, les
  morceaux et les textes), mode dev V2, tests unitaires et navigateur. Direction artistique
  documentée.
- **2026-12-08** — Croquis 04 : le handpan du jeu (ding ovale + couronne de 9). Disposition
  mesurée sur le dessin, trait de crayon de l'artisan intégré au rendu, trois styles.
- **2026-12-08** — L'artisan fournit une illustration SVG du handpan en trois finitions
  (nitruré, ember, inox) : elle devient le handpan du jeu (géométrie lue dans le SVG, images
  pré-rendues, papier gardé sous la coque pour que l'aquarelle reste opaque).
- **2026-12-09** — Handpan v4 corrigé (couronne en zigzag, ding horizontal, sans papier) :
  numérotation lue sur le dessin, support blanc sous la coque. Décor de la rue miteuse
  dessiné en SVG : importé (`npm run v2:decors`), herbe animée au vent.
- **2026-12-09** — Livraison « atelier crayon » : pan version jeu (contour appuyé, coque
  opaque) et son ombre animée, rue au format jeu 1440 × 2340, maquette mobile ; le pan flotte
  devant la ligne de sol du décor. Outils de l'artisan rangés dans `docs/assets-sources/`.
- **2026-12-09** — Écran de jeu dégagé (demande de l'artisan) : plus d'étiquette du lieu ; le
  prochain spot passe en tête de la Boutique, avec une pastille sur l'onglet quand il est
  payable. Mégot de la rue réduit.
- **2026-12-09** — Pancoin (pièce, icône, symbole ₱) et plaque du compteur dessinés par
  l'artisan, en nitruré et bronze : la plaque prend le métal du pan, ₱ remplace ♫ dans les
  sommes, la pièce sert aussi d'icône d'onglet et d'écran d'accueil.
