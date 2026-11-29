# Équilibrage V2 — résultats de simulation

_Généré par `node tests/simulation/v2/simuler.mjs --rapport docs/equilibrage-v2-simulation.md` à partir de `src/data/v2/economie.js`. Ne pas éditer à la main : changer les données et relancer._

Temps = temps de jeu en ligne cumulé (le hors-ligne n'est pas compté ici : il ne fait qu'accélérer la partie idle).

Profils : **Actif** joue 60 % du temps (3 frappes/s), **Équilibré** 30 % (2,5 frappes/s), **Contemplatif** 8 % (2 frappes/s). Chemin **industriel** : tous les déménagements ; **artisan** : jamais quitter le petit atelier.

## Quand arrive quoi

| Jalon | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| Lieu de jeu : Station de métro | 2 min | 2 min | 5 min | 5 min | 28 min | 28 min |
| Lieu de jeu : Terrain vague | 5 min | 5 min | 14 min | 14 min | 42 min | 42 min |
| Lieu de jeu : Plage ensoleillée | 12 min | 12 min | 28 min | 28 min | 1 h 16 | 1 h 12 |
| Lieu de jeu : Rue charmante | 21 min | 21 min | 49 min | 49 min | 2 h 10 | 2 h 11 |
| Lieu de jeu : Parc fleuri | 38 min | 38 min | 1 h 25 | 1 h 28 | 2 h 42 | 4 h 38 |
| Lieu de jeu : Monument parisien | 1 h | 1 h 09 | 1 h 59 | 2 h 45 | 3 h 51 | 10 h 04 |
| Lieu de jeu : Forêt ancestrale | 1 h 47 | 2 h 19 | 3 h 43 | 5 h 37 | 4 h 55 | 23 h 33 |
| Lieu de jeu : Montagne majestueuse | 2 h 50 | 4 h 31 | 5 h 11 | 11 h 22 | 7 h 46 | 53 h 20 |
| Lieu de jeu : Nuit étoilée au bord du lac | 4 h 53 | 6 h 42 | 8 h 48 | 17 h 12 | 12 h | 85 h 05 |
| Lieu de jeu : Paradis | 6 h 21 | 9 h 04 | 12 h 23 | 23 h 43 | 17 h 19 | — |
| Déménagement : Atelier chaleureux | 8 min | 8 min | 8 min | 8 min | 22 min | 22 min |
| Déménagement : Hangar préfabriqué | 41 min | — | 49 min | — | 1 h | — |
| Déménagement : Usine multi-étages | 2 h 04 | — | 2 h 45 | — | 3 h 05 | — |
| Déménagement : Dark factory | 4 h 55 | — | 6 h 34 | — | 8 h 11 | — |
| Gamme Amara | 2 min | 2 min | 6 min | 6 min | 19 min | 19 min |
| Gamme Pygmy | 7 min | 7 min | 18 min | 18 min | 49 min | 49 min |
| Gamme Sabye | 17 min | 17 min | 37 min | 37 min | 1 h 24 | 1 h 36 |
| Gamme La Sirena | 33 min | 33 min | 1 h 15 | 1 h 16 | 2 h 24 | 3 h 53 |
| Gamme Hijaz | 1 h 12 | 1 h 24 | 2 h 21 | 3 h 21 | 3 h 37 | 12 h 46 |
| Gamme Equinox | 2 h 04 | 2 h 30 | 3 h 38 | 6 h 04 | 4 h 45 | 25 h 48 |
| Gamme Integral | 3 h 37 | 4 h 58 | 5 h 53 | 12 h 33 | 7 h 12 | 59 h 39 |
| Gamme Akebono | 4 h 35 | 6 h 04 | 8 h 27 | 15 h 31 | 11 h 20 | 75 h 50 |
| Gamme Low Pygmy | 6 h 40 | 8 h 22 | 11 h 48 | 21 h 47 | 15 h 40 | — |
| Tonalité Mi | 6 min | 6 min | 11 min | 11 min | 35 min | 35 min |
| Tonalité Fa | 15 min | 15 min | 32 min | 32 min | 1 h 11 | 1 h 21 |
| Tonalité Do | 40 min | 40 min | 1 h 31 | 1 h 35 | 2 h 37 | 5 h 06 |
| Tonalité Sol | 1 h 29 | 1 h 45 | 3 h 03 | 4 h 13 | 4 h 02 | 16 h 51 |
| Tonalité Do♯ | 3 h 24 | 4 h 41 | 4 h 40 | 11 h 49 | 6 h 13 | 55 h 44 |
| Tonalité La | 4 h 05 | 5 h 40 | 7 h 05 | 14 h 26 | 10 h 34 | 69 h 53 |
| Tonalité Fa♯ | 6 h 29 | 8 h | 11 h 05 | 20 h 46 | 13 h 38 | — |
| **Fin du contenu** | **6 h 40** | **9 h 04** | **12 h 23** | **23 h 43** | **18 h 27** | non atteinte (85 h 05) |

## Équilibre idle ↔ actif

| | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| Part des ♫ gagnée en jouant | 85 % | 100 % | 62 % | 100 % | 17 % | 99 % |
| Revenu en jouant ÷ production idle (fin) | ×18.4 | ×14447.3 | ×13.1 | ×10472.4 | ×7.7 | ×2060.4 |

## Temps de retour des objets nouveaux (médiane, par tranche de jeu)

_Exemplaires répétés exclus (marteaux, employés) : après un déménagement, remplir les nouveaux établis se fait d'une traite, et c'est voulu._

| Tranche | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| 0 s → 10 min | 2 min (12) | 2 min (12) | 3 min (7) | 3 min (7) | 7 min (1) | 7 min (1) |
| 10 min → 1 h | 9 min (14) | 7 min (12) | 13 min (12) | 13 min (12) | 14 min (13) | 14 min (12) |
| 1 h → 3 h | 28 min (11) | 37 min (8) | 18 min (11) | 25 min (6) | 26 min (12) | 59 min (6) |
| 3 h → 8 h | 45 min (15) | 54 min (11) | 1 h 16 (13) | 1 h 19 (7) | 1 h 35 (12) | 1 h 32 (5) |
| 8 h → fin | — | 56 min (3) | 1 h 10 (9) | 2 h 41 (14) | 3 h 33 (13) | 11 h 59 (17) |

_Entre parenthèses : nombre d'achats dans la tranche. Cible : ~30 s à 2 min au début, quelques minutes au milieu, 10 à 20 min à la fin._

## Rythme des nouveautés

| | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---:|---:|---:|---:|---:|---:|
| Plus longue attente sans rien de nouveau | 43 min (vers 5 h 04) | 1 h 03 (vers 2 h 48) | 1 h 23 (vers 8 h 59) | 2 h 46 (vers 6 h 49) | 2 h 02 (vers 13 h 38) | 14 h 29 (vers 29 h 26) |
| Objets nouveaux achetés | 52 | 46 | 52 | 46 | 51 | 41 |

## Le Sac : décision vivante ou stratégie dominante ?

Composition du meilleur Sac (patterns / accompagnateurs / métronome) aux points de contrôle :

| Temps | Actif ind. | Actif art. | Équilibré ind. | Équilibré art. | Contemplatif ind. | Contemplatif art. |
|---|---|---|---|---|---|---|
| 10 min | 1 P · 1 A · M | 1 P · 1 A · M | 0 P · 1 A · M | 0 P · 1 A · M | 1 P · 0 A · – | 1 P · 0 A · – |
| 1 h | 2 P · 1 A · M | 2 P · 1 A · M | 1 P · 1 A · M | 1 P · 1 A · M | 1 P · 1 A · M | 1 P · 1 A · M |
| 3 h | 2 P · 2 A · M | 2 P · 2 A · M | 2 P · 1 A · M | 2 P · 1 A · M | 2 P · 1 A · M | 1 P · 1 A · M |
| 8 h | — | 3 P · 2 A · M | 2 P · 2 A · M | 2 P · 2 A · M | 2 P · 2 A · M | 2 P · 1 A · M |

_P = patterns, A = accompagnateurs, M = métronome. Un Sac qui mélange les trois au fil du jeu = aucune option ne domine._

## Contenu jamais acheté (contenu mort ?)

- Actif, industriel : pat:banana_groove, pat:la_balance, pat:escalier, pat:galop, pat:pont, auto:cnc
- Actif, artisan : pat:banana_groove, pat:la_balance, pat:escalier, pat:galop, pat:pont, equip:presse_manuelle, equip:presse_hydraulique, equip:nitruration, emp:accordeur, emp:master_tuner, auto:marteau_pneumatique, auto:cnc
- Équilibré, industriel : pat:banana_groove, pat:la_balance, pat:escalier, pat:galop, pat:pont, auto:cnc
- Équilibré, artisan : pat:banana_groove, pat:la_balance, pat:escalier, pat:galop, pat:pont, equip:presse_manuelle, equip:presse_hydraulique, equip:nitruration, emp:accordeur, emp:master_tuner, auto:marteau_pneumatique, auto:cnc
- Contemplatif, industriel : pat:banana_groove, pat:la_balance, pat:escalier, pat:galop, pat:pont, pat:orage, auto:cnc
- Contemplatif, artisan : acc:shruti, pat:banana_groove, pat:la_balance, pat:escalier, pat:galop, pat:pont, pat:orage, equip:presse_manuelle, equip:presse_hydraulique, equip:nitruration, emp:accordeur, emp:master_tuner, auto:marteau_pneumatique, auto:cnc

## En temps réel : sessions courtes sur mobile

Hors-ligne crédité au taux du lieu de production (Petit atelier bric-à-brac 10 %, Atelier chaleureux 10 %, Hangar préfabriqué 20 %, Usine multi-étages 35 %, Dark factory 60 %), plafonné à 12 h par absence.

- **Mobile assidu** : 15 min à 8 h, 15 min à 13 h, 20 min à 21 h (joue 75 % de la session).
- **Mobile occasionnel** : 5 min à 12 h, 8 min à 21 h (joue 50 % de la session).

| Jalon | Mobile assidu ind. | Mobile assidu art. | Mobile occasionnel ind. | Mobile occasionnel art. |
|---|---:|---:|---:|---:|
| Station de métro | j 0.3 | j 0.3 | j 0.5 | j 0.5 |
| Terrain vague | j 0.3 | j 0.3 | j 0.9 | j 0.9 |
| Plage ensoleillée | j 0.3 | j 0.3 | j 1.5 | j 1.5 |
| Rue charmante | j 0.5 | j 0.5 | j 1.9 | j 1.9 |
| Parc fleuri | j 0.6 | j 0.6 | j 2.9 | j 2.9 |
| Monument parisien | j 0.9 | j 1.3 | j 3.9 | j 5.9 |
| Forêt ancestrale | j 1.5 | j 2.3 | j 4.9 | j 12.9 |
| Montagne majestueuse | j 1.9 | j 4.3 | j 5.9 | j 28.5 |
| Nuit étoilée au bord du lac | j 2.5 | j 6.5 | j 7.5 | j 44.5 |
| Paradis | j 3.3 | j 8.9 | j 8.5 | j 61.9 |
| Déménagement : Atelier chaleureux | j 0.3 | j 0.3 | j 0.9 | j 0.9 |
| Déménagement : Hangar préfabriqué | j 0.9 | — | j 3.5 | — |
| Déménagement : Usine multi-étages | j 1.6 | — | j 5.5 | — |
| Déménagement : Dark factory | j 2.9 | — | j 7.5 | — |
| Temps de jeu en ligne total | 2 h 45 | 7 h 11 | 1 h 49 | 13 h 25 |
| Part des ♫ gagnée en jouant | 34 % | 100 % | 6 % | 99 % |

## Chemin artisan

Pour un joueur équilibré, atteindre le dernier lieu de jeu sans usine prend **23 h 43** contre **12 h 23** en industriel (×1.9).

