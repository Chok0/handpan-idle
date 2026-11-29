# Équilibrage V2 — résultats de simulation

_Généré par `node tests/simulation/v2/simuler.mjs --rapport docs/equilibrage-v2-simulation.md` à partir de `src/data/v2/economie.js`. Ne pas éditer à la main : changer les données et relancer._

Temps = temps de jeu en ligne cumulé (le hors-ligne n'est pas compté ici : il ne fait qu'accélérer la partie idle).

Profils : **Actif** joue 60 % du temps (3 frappes/s), **Équilibré** 30 % (2,5 frappes/s), **Contemplatif** 8 % (2 frappes/s). Chemin **industriel** : tous les déménagements ; **artisan** : jamais quitter le petit atelier.

## Quand arrive quoi

| Jalon | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| Lieu de jeu : Place du marché (provisoire) | 3 min | 3 min | 9 min | 9 min | 31 min | 31 min |
| Lieu de jeu : Terrasse de café (provisoire) | 10 min | 10 min | 25 min | 25 min | 1 h 04 | 1 h 04 |
| Lieu de jeu : Kiosque du parc (provisoire) | 28 min | 28 min | 1 h 05 | 1 h 05 | 2 h 21 | 3 h 12 |
| Lieu de jeu : Scène de festival (provisoire) | 1 h 12 | 1 h 23 | 2 h 27 | 3 h 21 | 4 h 20 | 13 h 28 |
| Lieu de jeu : Forêt enchantée | 3 h 08 | 4 h 35 | 5 h 43 | 11 h 36 | 8 h 38 | 55 h 48 |
| Lieu de jeu : Sommet de la montagne | 6 h 35 | 9 h 26 | 12 h 06 | 24 h 48 | 15 h 44 | — |
| Déménagement : Hangar | 31 min | — | 1 h 08 | — | 1 h 12 | — |
| Déménagement : Usine | 1 h 40 | — | 2 h 33 | — | 4 h 01 | — |
| Déménagement : Dark factory | 5 h 52 | — | 6 h 37 | — | 8 h 06 | — |
| CNC à handpan | 6 h 58 | — | 9 h 55 | — | 12 h 49 | — |
| Gamme Amara | 2 min | 2 min | 6 min | 6 min | 22 min | 22 min |
| Gamme Celtic Minor | 8 min | 8 min | 20 min | 20 min | 52 min | 52 min |
| Gamme Pygmy | 20 min | 20 min | 46 min | 46 min | 1 h 48 | 1 h 54 |
| Gamme Hijaz | 55 min | 55 min | 1 h 57 | 2 h 11 | 3 h 30 | 8 h 09 |
| Gamme Sabye | 2 h 09 | 2 h 28 | 4 h 08 | 6 h 03 | 6 h 15 | 26 h 48 |
| Gamme Integral (provisoire) | 4 h 15 | 5 h 42 | 7 h 35 | 14 h 33 | 9 h 56 | 71 h 37 |
| Gamme Annaziska | 6 h 51 | 8 h 13 | 11 h 35 | 21 h 26 | 14 h 42 | — |
| Tonalité Mi | 5 min | 5 min | 14 min | 14 min | 43 min | 43 min |
| Tonalité Do | 22 min | 22 min | 52 min | 52 min | 1 h 55 | 2 h 16 |
| Tonalité Fa | 1 h 01 | 1 h 03 | 2 h 08 | 2 h 32 | 3 h 47 | 9 h 43 |
| Tonalité Do# | 3 h 18 | 3 h 18 | 4 h 58 | 8 h 12 | 7 h 21 | 37 h 58 |
| Tonalité Sol | 5 h 51 | 7 h 28 | 10 h 22 | 19 h 22 | 13 h 23 | — |
| **Fin du contenu** | **6 h 58** | **9 h 26** | **12 h 06** | **24 h 48** | **16 h** | non atteinte (81 h 11) |

## Équilibre idle ↔ actif

| | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| Part des ♫ gagnée en jouant | 88 % | 100 % | 36 % | 100 % | 4 % | 99 % |
| Revenu en jouant ÷ production idle (fin) | ×6.4 | ×21823.9 | ×4.2 | ×15819.4 | ×1.8 | ×2571.9 |

## Temps de retour des objets nouveaux (médiane, par tranche de jeu)

_Exemplaires répétés exclus (marteaux, employés) : après un déménagement, remplir les nouveaux établis se fait d'une traite, et c'est voulu._

| Tranche | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| 0 s → 10 min | 2 min (9) | 2 min (9) | 4 min (6) | 4 min (6) | 6 min (1) | 6 min (1) |
| 10 min → 1 h | 8 min (13) | 8 min (11) | 9 min (9) | 9 min (9) | 11 min (9) | 11 min (9) |
| 1 h → 3 h | 48 min (8) | 48 min (6) | 23 min (11) | 1 h 07 (6) | 26 min (10) | 1 h 14 (5) |
| 3 h → 8 h | 52 min (13) | 1 h 01 (9) | 1 h 18 (10) | 2 h (5) | 1 h 12 (9) | 1 h 37 (4) |
| 8 h → fin | — | 1 h 15 (2) | 1 h 51 (7) | 3 h 11 (11) | 3 h 13 (12) | 12 h 25 (14) |

_Entre parenthèses : nombre d'achats dans la tranche. Cible : ~30 s à 2 min au début, quelques minutes au milieu, 10 à 20 min à la fin._

## Rythme des nouveautés

| | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| Plus longue attente sans rien de nouveau | 43 min (vers 5 h 52) | 1 h 17 (vers 3 h 18) | 1 h 31 (vers 8 h 23) | 3 h 23 (vers 8 h 12) | 2 h 31 (vers 10 h 18) | 17 h 50 (vers 37 h 58) |
| Objets nouveaux achetés | 43 | 37 | 43 | 37 | 41 | 33 |

## Le Sac : décision vivante ou stratégie dominante ?

Composition du meilleur Sac (patterns / accompagnateurs / métronome) aux points de contrôle :

| Temps | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---|---|---|---|---|---|
| 10 min | 1 P · 1 A · M | 1 P · 1 A · M | 0 P · 1 A · M | 0 P · 1 A · M | 1 P · 0 A · – | 1 P · 0 A · – |
| 1 h | 2 P · 1 A · M | 2 P · 1 A · M | 1 P · 1 A · M | 1 P · 1 A · M | 1 P · 1 A · M | 1 P · 1 A · M |
| 3 h | 2 P · 2 A · M | 2 P · 2 A · M | 2 P · 1 A · M | 2 P · 1 A · M | 1 P · 2 A · M | 1 P · 1 A · M |
| 8 h | — | 3 P · 2 A · M | 3 P · 2 A · M | 2 P · 2 A · M | 2 P · 1 A · M | 2 P · 1 A · M |

_P = patterns, A = accompagnateurs, M = métronome. Un Sac qui mélange les trois au fil du jeu = aucune option ne domine._

## Contenu jamais acheté (contenu mort ?)

- Actif, industriel : pat:banana_groove, pat:la_balance, pat:niv1_d, pat:niv2_c, pat:niv2_d, emp:master_tuner
- Actif, artisan : pat:banana_groove, pat:la_balance, pat:niv1_d, pat:niv2_c, pat:niv2_d, equip:presse_manuelle, equip:presse_hydraulique, equip:cnc, emp:ouvrier, emp:accordeur, emp:master_tuner, auto:marteau_pneumatique
- Équilibré, industriel : pat:banana_groove, pat:la_balance, pat:niv1_d, pat:niv2_c, pat:niv2_d
- Équilibré, artisan : pat:banana_groove, pat:la_balance, pat:niv1_d, pat:niv2_c, pat:niv2_d, equip:presse_manuelle, equip:presse_hydraulique, equip:cnc, emp:ouvrier, emp:accordeur, emp:master_tuner, auto:marteau_pneumatique
- Contemplatif, industriel : pat:banana_groove, pat:la_balance, pat:niv1_d, pat:niv2_c, pat:niv2_d, pat:niv3_b, pat:niv3_c
- Contemplatif, artisan : acc:violoncelle, pat:banana_groove, pat:la_balance, pat:niv1_d, pat:niv2_c, pat:niv2_d, equip:presse_manuelle, equip:presse_hydraulique, equip:cnc, emp:ouvrier, emp:accordeur, emp:master_tuner, auto:marteau_pneumatique

## En temps réel : sessions courtes sur mobile

Hors-ligne crédité au taux du lieu de production (Petit atelier doré 10 %, Hangar 20 %, Usine 35 %, Dark factory 60 %), plafonné à 12 h par absence.

- **Mobile assidu** : 15 min à 8 h, 15 min à 13 h, 20 min à 21 h (joue 75 % de la session).
- **Mobile occasionnel** : 5 min à 12 h, 8 min à 21 h (joue 50 % de la session).

| Jalon | Mobile assidu ind. | Mobile assidu art. | Mobile occasionnel ind. | Mobile occasionnel art. |
|---|---:|---:|---:|---:|
| Place du marché (provisoire) | j 0.3 | j 0.3 | j 0.9 | j 0.9 |
| Terrasse de café (provisoire) | j 0.3 | j 0.3 | j 1.5 | j 1.5 |
| Kiosque du parc (provisoire) | j 0.5 | j 0.5 | j 2.5 | j 2.5 |
| Scène de festival (provisoire) | j 0.9 | j 1.3 | j 3.5 | j 7.9 |
| Forêt enchantée | j 1.9 | j 4.5 | j 4.9 | j 29.9 |
| Sommet de la montagne | j 3.9 | j 9.3 | j 6.9 | j 65.9 |
| Déménagement : Hangar | j 0.5 | — | j 2.9 | — |
| Déménagement : Usine | j 1.3 | — | j 3.9 | — |
| Déménagement : Dark factory | j 4.3 | — | j 5.9 | — |
| CNC à handpan | j 4.3 | — | j 7.5 | — |
| Temps de jeu en ligne total | 3 h 24 | 7 h 30 | 1 h 31 | 14 h 16 |
| Part des ♫ gagnée en jouant | 68 % | 100 % | 6 % | 100 % |

## Chemin artisan

Pour un joueur équilibré, atteindre le sommet sans usine prend **24 h 48** contre **12 h 06** en industriel (×2.0).

