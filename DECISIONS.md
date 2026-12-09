# DECISIONS.md — choix faits en l'absence de retour humain

Conformément à la règle générale du GDD (§11) : *"si une valeur numérique n'est pas
spécifiée, choisir une valeur raisonnable cohérente avec les tableaux donnés plutôt que
de s'arrêter — noter le choix dans DECISIONS.md."* Ce document liste ces choix, organisés
par section du GDD (`GDD_HandpanClicker.md`), pour qu'ils soient trouvés et ajustés
facilement lors du playtest (Phase 8).

Toutes les valeurs ci-dessous vivent dans `src/data/*.js` (constantes nommées, jamais en
dur dans le moteur ou l'UI) — les changer ne demande de toucher qu'un seul fichier par
sujet.

---

## §5.2 — Employés

- **Coût de conversion** : le GDD donne une valeur "de base" par palier dans son tableau,
  sans préciser si elle croît avec le nombre déjà converti. Choix : elle suit la même
  formule que le reste du jeu, `coût(n) = coût_conversion_base × 1.15^n`, où `n` est le
  nombre déjà possédé **du palier cible** — cohérent avec le texte "coût direct de chaque
  échelon suit aussi coût(n)=...", lu comme s'appliquant à tout achat de ce palier, direct
  ou par conversion.

## §5.3 — Bâtiments / déblocages de palier

- **Déblocage du niveau 3** : le GDD dit "débloquent l'achat d'Accordeurs/Master Tuners et
  le multiplicateur Presse hydraulique" pour le niveau 3, sans préciser le déclencheur
  exact. Choix : niveau 3 débloqué quand **au moins 1 Atelier ET 1 Showroom** sont
  possédés (`NIVEAU3_UNLOCK_REQUIRES` dans `balance-constants.js`) — les "deux vrais
  espaces" du niveau 2 acquis.
- **Master Tuner : "Bâtiment niveau 3 (palier supérieur)"** — deuxième seuil à l'intérieur
  du niveau 3, non chiffré par le GDD. Choix : total de bâtiments niveau 3 (Usine +
  Entrepôt + Boutique) **≥ 10** (`NIVEAU3_PALIER_SUPERIEUR_COUNT`).

## §5.4 — Multiplicateurs de production

- Hydro formeuse et Presse hydraulique sont "rachetables à coût croissant" sans formule
  donnée. Choix : même formule générale `coût(n) = base × 1.15^n`, cohérente avec le reste
  du jeu plutôt qu'une courbe ad hoc.

## §6.1 — Handpans maîtres

- Le GDD demande un "espace combinatoire volontairement large" mais ne fournit aucune
  donnée concrète. **11 handpans maîtres** ont été composés à la main
  (`src/data/master-pans.js`), inspirés des vraies gammes fabriquées par Mistral Pans
  (Kurd, Amara, Sabye, Celtic Minor, Hijaz, Annaziska, Pygmy — cf. `js/data/scales-data.js`
  du site) mais **stylisés pour le jeu** : plusieurs handpans "maîtres" ont plus de notes
  que leurs équivalents réellement fabriqués (ex. "D Kurd Deluxe 12 notes", "Accordage
  Céleste 13 notes"). C'est une abstraction volontaire de gameplay, pas une prétention de
  faisabilité luthier — à garder en tête si le catalogue réel sert un jour de contrainte de
  cohérence.
- `note_value_base` et `cost` progressent en restant cohérents avec le reste de l'économie
  (bâtiments jusqu'à 40M, Accordage Ultime à partir de 5Md).
- **`product_url`** n'est renseignée que sur une poignée de handpans (kurd9, amara9,
  hijaz9, kurd12deluxe), et pointe vers `https://mistralpans.fr/boutique` (page générique)
  faute de connaître les vraies URLs de fiches produit par gamme — point ouvert explicite
  du GDD (§13 "Liste exacte des product_url par handpan maître"). À raffiner avec de vraies
  URLs de fiches individuelles quand le catalogue en ligne sera audité.

## §6.2 — Améliorateurs de clic passifs

- Question ouverte du GDD (§13) : garder Didgeridoo drone / Backing track comme deux
  paliers uniques, ou les décliner en variantes ? **Choix : paliers uniques pour la V1**
  (plus simple, cohérent avec "peut être conçu... — laissé ouvert"). Le code
  (`PASSIVE_CLICK_UPGRADES` dans `balance-constants.js`) est une liste, donc ajouter des
  variantes plus tard est une extension additive, pas une réécriture.
- **Les bonus se cumulent additivement** (`1 + Σ bonusPct`), pas multiplicativement entre
  eux — lecture la plus naturelle de "+10%" et "+20%" listés côte à côte. Les améliorations
  génériques (§7), elles, se cumulent **multiplicativement** entre elles (voir plus bas) :
  deux mécaniques différentes, deux comportements différents, documentés séparément.

## §6.3 — Percussions

- **Tempo du métronome** : 90 BPM (`METRONOME_BPM`), non spécifié par le GDD — un tempo
  médian raisonnable pour un motif de frappe.
- **Fenêtres de tolérance** par palier (150ms / 100ms / 60ms) et **coûts** de déblocage
  (2 000 / 15 000 / 100 000 ♫) : valeurs par défaut, candidates de choix pour l'ajustement
  en playtest (Phase 8).

## §6.4 — Patterns

- Le GDD décrit le format d'un pattern mais ne donne aucun exemple concret. **6 patterns**
  ont été composés à la main (`src/data/patterns.js`), de difficulté croissante (1 à 6),
  tous jouables dès le handpan de départ à 9 notes (le plus exigeant utilise l'index 8, la
  9ᵉ note).
- **`coutDeblocage`** (coût pour débloquer un pattern) : champ ajouté aux données — le GDD
  dit "Achat : ... avec des ♫" mais ne donne pas de barème. Choix : `≈ 4 × gain_de_base`
  (heuristique "s'amortit en ~4 parties réussies").
- **Fenêtre de tolérance interne au pattern** : 250ms par défaut (`PATTERN_HIT_TOLERANCE_MS`
  dans `patterns-runtime.js`), indépendante des fenêtres de tolérance des Percussions
  (qui jugent l'alignement sur le métronome global, pas sur le tempo propre au pattern).
- **Seuil de déclenchement du combo rythme** : le GDD donne la formule du gain final mais
  pas la condition exacte d'activation de `bonus_rythme_actif`. Choix : le bonus de palier
  de percussion s'applique **si au moins 80% des frappes du pattern sont tombées "sur le
  temps"** du métronome global (`RHYTHM_COMBO_THRESHOLD`), sinon `bonus_rythme_actif = 1`.
  Comportement tout-ou-rien assumé, cohérent avec une formule multiplicative à un seul
  facteur `bonus_rythme_actif`.
- **Pendant un pattern actif, les clics n'alimentent pas directement le compteur** : le
  gain est crédité en une fois à la fin du pattern (mini-jeu à mode dédié, cf. "mini-jeu
  type Simon/rythme" du GDD). C'est un choix d'implémentation, pas une règle du GDD.
- **`GameEngine.cancelPattern()`** : capacité d'abandon ajoutée pour la sécurité UX (éviter
  de bloquer un joueur qui a démarré un pattern par erreur) — absente du GDD, ajout mineur.

## §7 — Améliorations génériques & Accordage Ultime

- **~36 améliorations génériques**, générées par `src/data/generic-upgrades.js`
  (`generateGenericUpgrades()`) à partir de 4 catégories de seuils (production à vie,
  effectif, collection de handpans maîtres, endurance/clics) — dans la fourchette 30-40
  demandée par le GDD, et **littéralement générées par un template**, pas écrites une par
  une, comme demandé.
- **Cumul multiplicatif** entre améliorations génériques (`×2, ×2...` lu comme un produit),
  à la différence des améliorateurs de clic passifs du §6.2 (additifs) — deux mécaniques
  distinctes du GDD, traitées différemment à dessein.
- **Coûts des paliers génériques** : ordres de grandeur choisis pour rester cohérents avec
  l'économie du jeu à chaque seuil (voir commentaires dans `generic-upgrades.js`) ; premiers
  candidats à l'ajustement par simulation accélérée (Phase 8 du GDD).
- **Accordage Ultime** : coût de base 5 milliards ♫, croissance ×3 par achat (plus raide que
  le taux général ×1.15, pour rester un sink de toute fin de partie), +5% de production
  globale permanente par achat. **Déblocage** : possession d'au moins 1 Master Tuner — lu
  comme "amélioration de fin de partie", donc gagné après avoir atteint le sommet de la
  branche Atelier.
- **"Production globale" de l'Accordage Ultime s'applique aussi au clic**, pas seulement à
  la production idle — lecture large de "production globale permanente", cohérente avec le
  pilier de design (§1) qui veut que les deux branches restent connectées jusqu'au bout.

## §8 — Audio

- Synthèse des notes : sinusoïde fondamentale + 3 harmoniques légèrement désaccordées
  (façon métal frappé) + enveloppe ADSR courte (attaque ~6ms, chute exponentielle
  ~1.4s) — le GDD demande "oscillateur sine + harmoniques + enveloppe ADSR courte" sans
  chiffrer ; valeurs choisies pour un rendu plausible, ajustables dans
  `src/audio/synth.js`.
- **Backing track et métronome** utilisent un scheduler `setInterval` plutôt qu'un
  ordonnancement à l'échantillon près (`AudioContext.currentTime` look-ahead). C'est une
  simplification connue (dérive possible sur de longues sessions) — voir aussi
  `MIGRATION.md` si une meilleure précision devient nécessaire.

## §9/§10.1 — UI, rendu SVG

- Look & feel copié de `js/features/handpan-player.js` et `css/style.css` du site
  (algorithme de placement des notes en cercle, coque en gradient radial, ripple de
  frappe) — cf. `MIGRATION.md` pour le chemin de convergence si le jeu rejoint le site.
- **Respiration idle** et **nombres flottants** utilisent explicitement `Math.sin` comme
  demandé par le GDD (§10.1) ; le ripple de frappe reste en keyframes CSS (le GDD ne
  l'exige pas explicitement en `Math.sin`, seulement "procédural / pas d'asset importé" —
  un `@keyframes` écrit à la main satisfait cette contrainte).
- **Bug corrigé pendant le build, à retenir** : une règle CSS `.offline-modal { display:
  flex }` écrasait le `display: none` par défaut du navigateur pour l'attribut `[hidden]`
  (l'auteur gagne sur l'agent utilisateur à spécificité égale) — la modale restait
  cliquable même "cachée". Corrigé par une règle globale `[hidden] { display: none
  !important; }` en tête de `game.css`. Détecté par
  `tests/e2e/phase9-marketing.spec.js` — exactement le genre de bug qu'une suite e2e doit
  attraper.

## §10 — Architecture technique

- **Fichiers de données en `.js` (ES modules), pas en `.json`** comme suggéré par le GDD.
  Motif : une page ouverte directement en `file://` ne peut de toute façon pas faire de
  `fetch()` sur des JSON locaux (CORS), et les modules ES eux-mêmes sont bloqués en
  `file://` dans les navigateurs — la page a donc **toujours** besoin d'être servie en
  http(s) (serveur de dev local, ou déploiement GitHub Pages/Netlify), que les données
  soient en `.js` ou en `.json`. Des modules `.js` qui `export const X = [...]` évitent un
  aller-retour réseau supplémentaire et restent "des fichiers de données séparés, chargés
  au démarrage" au sens du GDD. Voir aussi `README.md` (section "Lancer en local").
- **Note importante pour la suite** : "standalone" (§14 du prompt utilisateur) veut donc
  dire "site statique déployable tel quel" (ce que fait GitHub Pages), pas "double-cliquer
  sur index.html" — cohérent avec la demande explicite d'un déploiement via GitHub Action.

### Déploiement Pages resté cassé pendant plusieurs runs — deux causes distinctes

Le job `deploy` est resté en échec (ou `skipped`) jusqu'au run #10 alors que la CI/CD
existe depuis le run #1.
Deux problèmes indépendants, découverts l'un après l'autre :

1. **`github.event.repository.default_branch` était périmé.** Le dépôt est parti sans
   branche `main` (défaut = `claude/document-consultation-rogezn`), renommée ensuite. La
   condition `if` du job `deploy` compare `github.ref` à cette valeur pour ne déployer que
   depuis la branche par défaut — mais sur plusieurs runs suivants, elle continuait de ne
   pas matcher `main` (job `skipped`, jamais exécuté), sans doute une valeur mise en cache
   côté Actions au moment du renommage. Le déploiement n'a donc, en pratique, jamais été
   tenté avant le run #9.
2. **`Settings → Pages → Build and deployment → Source` n'était pas sur "GitHub
   Actions".** Une fois la condition ci-dessus satisfaite, le job `deploy` s'est enfin
   déclenché — et a échoué en ~1-2 s, **sans exécuter la moindre étape** (`Set up job`
   absent, logs introuvables : 404). Cette signature — rejet avant attribution d'un runner,
   reproductible à l'identique sur deux runs consécutifs — distingue un problème de
   configuration du dépôt d'une panne dans le script. Non observable depuis l'API GitHub
   Actions (aucun message d'erreur exposé par `get_check_run`/`get_job_logs` pour ce genre
   de rejet) : seul un accès à `Settings → Pages` permet de le voir et de le corriger. Le
   README documentait déjà ce prérequis — l'admettre en pratique a quand même demandé un
   aller-retour, faute d'y avoir accès.
3. **Bug indépendant trouvé au passage** : le dossier de déploiement ne copiait que
   `index.html`, `css/` et `src/` — pas `ressources/` (échantillons audio du bloc A,
   polices auto-hébergées du bloc B). Même une fois 1. et 2. réglés, le site déployé serait
   retombé silencieusement en synthèse audio et police système. Corrigé dans le même passage
   (`cp -r index.html css src ressources dist/`).

## Bug réel trouvé par la simulation accélérée (Phase 8) — corrigé

`tests/simulation/run-simulation.mjs` (bot glouton qui joue le jeu en accéléré) a mis en
évidence qu'un joueur assidu qui cumule plusieurs centaines d'exemplaires de chaque bâtiment
niveau 2/3 et multiplicateur (Atelier, Showroom, Usine, Entrepôt, Boutique, Hydro formeuse,
Presse hydraulique) fait dépasser à `globalProductionMultiplier` la limite d'un nombre
flottant double (~1.8×10³⁰⁸) : ce sont **7 multiplicateurs `mult^n` indépendants** qui se
multiplient entre eux (chacun explicitement spécifié par le GDD §5.3/§5.4, formule non
remise en cause), et leurs exposants s'additionnent en espace logarithmique — au bout de
~400-450 exemplaires de chacun (atteint en seulement ~76 minutes de jeu simulé par un bot
qui réinvestit optimalement à chaque tick, donc bien plus tard en jeu réel, mais
inévitablement un jour pour un joueur assidu), le produit devient `Infinity`. Conséquence
sans le correctif : `state.handpans` devient `Infinity`, la sauvegarde JSON (`§10`) est
corrompue, et l'UI afficherait "Infinity ♫".

**Correctif** (`clampFinite`/`SAFE_MAX` dans `src/engine/economy.js`, appliqué dans
`globalProductionMultiplier`, `productionPerSecond`, `computeClickGain` et à chaque
incrément de `state.handpans`/`totalHandpansMade` dans `game.js`) : plafond de sécurité
**numérique** à 10³⁰⁰ — pas un plafond de jeu. Aucun coût ni jalon du contenu actuel ne s'en
approche ; il n'écrête jamais une partie normale, seulement l'overflow flottant d'un joueur
qui aurait dépassé tout le contenu prévu. C'est le traitement standard de ce problème bien
connu du genre idle game (voir aussi les bibliothèques "grand nombre" type `break_eternity.js`
utilisées par des jeux comme Cookie Clicker) — une vraie ré-écriture en représentation
logarithmique/exponentielle serait la solution "propre" à long terme si le contenu du jeu est
un jour étendu pour viser des nombres réellement astronomiques par design ; hors scope ici.

Verrouillé par un test de régression dédié (`tests/unit/production.test.js`, describe
"Garde-fou anti-overflow") et par le fait que `tests/simulation/run-simulation.mjs` échoue
(exit code 1) si `problemCount > 0` — le système de readiness (§ ci-dessous) l'exécute
automatiquement.

## Refonte graphique — palette sombre, aurore, listes (bloc B)

Retour de l'artisan : « on a quand même l'impression d'être sur un site web plus qu'un jeu ».
Direction retenue : fond sombre repris du site, **pan gris** pour qu'il ressorte, blanc et
teal pour les textes et les surbrillances, aurore boréale animée en arrière-plan.

- **Palette (`css/theme.css`)** : `--color-bg: #100E0C`, surfaces `#1E1B17`, texte `#F3EFE8`,
  accent teal `#17A2AE`. Les **notes du handpan restent grises** (`--color-note-tonal`) :
  c'est le seul objet clair de l'écran, donc le sujet.
- **Aurore** : trois rideaux flous en `mix-blend-mode: screen`, animés uniquement en
  `transform`/`opacity` (composés par le GPU, aucun coût pour la boucle de jeu). Ce qui les
  fait lire comme une aurore et non comme un simple lavis teal, c'est un **masque en rais** —
  et ces rais doivent être **irréguliers** (`linear-gradient` à stops en %) : une première
  version en `repeating-linear-gradient` donnait un store vénitien.
- **Cartes d'achat → lignes pleine largeur.** Depuis le filtrage des menus (bloc A), une
  section ne contient souvent qu'un ou deux items : la grille de vignettes les tassait dans
  une colonne de 245 px en laissant les deux tiers de l'écran vides. Chaque item est
  désormais une ligne (médaillon · libellé · prix), dans une colonne centrée de 760 px.
- **Médaillons de rubrique** (`#icon-hammer`, `-worker`, `-building`, `-score`, `-drum`,
  `-wave`, `-spark`, `-tuning`) : réponse au « manque d'assets visuels ». SVG dessinés à la
  main dans le sprite d'`index.html`, aucune image importée — cohérent avec la contrainte
  « procédural » du GDD.
- **Polices auto-hébergées** (`css/fonts.css` + `ressources/fonts/`, 152 Ko pour les trois
  familles en latin). Le `<link>` Google Fonts laissait TOUT le jeu en police de secours dès
  que le CDN était injoignable, et la charte du site proscrit les dépendances CDN.
  Régénération : `node scripts/fetch-fonts.mjs`.
- **Mise en contexte et jalons narratifs** (`src/data/story.js`) : une intro au premier
  lancement, puis neuf jalons déclenchés par des prédicats sur l'état (`when(state)`), une
  seule fois chacun (`state.story.beatsSeen`, persisté). Sans l'intro, on arrivait sur un
  disque gris posé dans le vide.

### Deux bugs réels attrapés en regardant l'écran (pas par les tests)

- **Le halo du pan élargissait le viewport mobile.** `.handpan-visual-wrap::before` faisait
  128 % de la largeur du pan : un élément absolu déborde la largeur de défilement de son
  conteneur, et Chrome élargissait alors le viewport de mise en page (390 px demandés,
  427 px obtenus) — les modales se centraient **hors de l'écran**. Le rayonnement extérieur
  passe désormais par des `drop-shadow` (qui ne participent pas à la mise en page) et le
  pseudo-élément pulsé est confiné au disque. Piège associé : `overflow-x: clip` sur `<html>`
  corrigeait bien la largeur mais **bloquait le défilement vertical** — une valeur `clip` sur
  un axe force l'autre à `clip`.
- **Le handpan est redessiné à la taille du conteneur** (`ResizeObserver`), il n'est pas
  rétréci en CSS : une unité SVG doit valoir un pixel, parce que les nombres flottants sont
  des `div` positionnées en pixels par-dessus le SVG.
- **Les nombres flottants sont sur pastille sombre.** Ils passent au-dessus de la coque, qui
  est **claire** : ni le teal ni le blanc n'y tenaient.

## Patterns équipés — extension du §6.4 (demande post-lancement)

Le carnet de partitions n'existait qu'à un seul endroit (Collection) : jouer un pattern
imposait de quitter l'écran principal, malgré la mise en avant du §6.4 comme mécanique
centrale. Extension demandée après coup : jusqu'à `MAX_PATTERNS_EQUIPPED` (3) patterns
débloqués peuvent être **équipés**, ce qui les rend jouables depuis l'écran principal.

- **Choix : refuser au-delà de 3, pas remplacer automatiquement.** `equipPattern` échoue
  (`emplacements_pleins`) plutôt que d'éjecter le plus ancien équipé. Un remplacement
  implicite aurait désarmé un choix du joueur sans le lui dire — cohérent avec le principe
  déjà en place ailleurs (jamais de rétrogradation silencieuse d'un statut, cf. `patchRow`
  côté Mistral Pans Website). Déséquiper reste un geste explicite, un clic.
- **Équiper n'est pas une condition pour jouer.** Le bouton « Jouer » de la Collection reste
  disponible pour tout pattern débloqué, équipé ou non — équiper ajoute seulement un accès
  depuis l'écran principal, ça ne restreint rien qui existait déjà.
- **Bandeau REPLIABLE plutôt que panneau fixe.** La refonte du bloc B fait tenir l'instrument
  sur toute la hauteur disponible (`min-height: calc(100vh - 168px)`) — un panneau à 3 cartes
  en permanence à l'écran serait revenu en arrière sur cet objectif. Le bandeau est donc un
  bouton pilule (« Patterns équipés (n/3) ▾ ») qui déplie son contenu à la demande, et se
  replie tout seul dès qu'un pattern démarre (le statut de pattern prend sa place).
- **Le bandeau se referme AUSSI quand on lance un pattern depuis la Collection**, pas
  seulement depuis lui-même : `startPatternFlow()` (point d'entrée unique des deux chemins)
  ferme le panneau, plutôt que de dupliquer cette logique à chaque appelant.
- **Rafraîchi au même rythme que les écrans boutique (2 Hz)**, mais inconditionnellement
  (pas seulement `activeTab !== 'principal'`) : c'est le seul élément dynamique de l'écran
  principal en dehors de la boucle de rendu 60 Hz existante (topbar, métronome visuel). Le
  coût est nul panneau fermé — `renderEquippedPatterns()` s'arrête après avoir mis à jour le
  seul libellé du bouton.

## Marteaux : achat refusé sans effectif (§5.1)

Signalé après coup : un Marteau acheté à 0 employé ne rapportait déjà rien
(`bonus_marteaux = (...) × nb_employés_total`, c'est LA mécanique de synergie clic↔idle
voulue par le GDD, pas un oubli) — mais rien n'empêchait de cliquer « Acheter » quand même.
La carte affichait déjà un avertissement en sous-titre, ce qui rendait le piège plus visible
sans l'empêcher : le joueur pouvait dépenser sa toute première monnaie sur un objet à effet
strictement nul.

- **Le garde-fou est posé dans `purchases.buyTool`** (moteur), pas seulement dans l'UI :
  `employeeTotalCount(state) === 0` → `fail('sans_effectif')`, avant même le test de prix.
  Cohérent avec le principe déjà en place partout ailleurs dans `purchases.js` — chaque achat
  vérifie ses propres préconditions côté moteur, l'UI se contente de refléter l'état avec
  `extraDisabled`.
- **La formule §5.1 n'a pas changé** — seule la possibilité d'un achat sans effet est
  retirée. Les deux options proposées (rendre les Marteaux gratuits par défaut, ou
  simplement verrouiller l'achat après le 1er employé) ne sont pas équivalentes : la
  première aurait supprimé la mécanique de synergie elle-même (§5.1, explicitement désignée
  comme LE pilier clic↔idle du jeu dans les commentaires du moteur) ; la seconde — retenue —
  ne fait que fermer la fenêtre où l'achat ne sert à rien.
- S'applique aux deux Marteaux (`marteau` et `marteau_pneumatique`) puisque la formule les
  traite de façon identique, pas seulement au premier.
- **Bug e2e révélé au passage** : `phase4-marteaux.spec.js` embauchait désormais un employé
  juste avant un clic simulé — et le 1er employé déclenche un jalon narratif. Sa modale
  (`position: fixed`, plein écran) intercepte le VRAI clic qui suit, **même avec
  `{ force: true }`** : ce flag ne bypass que les vérifications d'actionnabilité de
  Playwright, pas le point d'impact réel du clic navigateur, qui atterrit sur ce qui est
  visuellement au-dessus au moment du clic. `dismissModals()` avant le clic, comme partout
  ailleurs dans la suite e2e.

## Mode dev et moteur entièrement piloté par les données (outillage d'équilibrage)

Demande de l'artisan : « extraire les données de mes parties et moduler mes courbes de
progression avant un reset ».

- **Le moteur codait en dur une partie de ses valeurs.** `globalProductionMultiplier` et
  `employeesMax` utilisaient `1.1`, `1.15`, `5`, `15`… au lieu de lire `multPer`,
  `employeesMaxPer`, `mult` dans `balance-constants.js` : changer ces champs ne changeait
  rien. Ils lisent désormais les tables (mêmes valeurs, tests inchangés). C'est la condition
  pour qu'un réglage du mode dev, qui écrit dans ces tables, ait un effet.
- **Les réglages écrivent dans les tables de données**, que le moteur relit à chaque calcul :
  aucun câblage supplémentaire par valeur. Seuls trois leviers sans champ propre passent par
  `src/data/tuning-runtime.js` (croissance des prix, × production idle, × gains actifs), neutres
  par défaut. Appliquer repart toujours des valeurs d'origine (capturées au chargement) :
  appliquer deux fois ne multiplie pas deux fois.
- **Le moteur n'est pas modifié pour l'enregistrement** : `src/dev/session.js` enveloppe ses
  méthodes publiques (tick, click, achats, jalons) seulement en mode dev.
- **Les réglages ne s'appliquent qu'en mode dev**, sur l'appareil qui les a posés : un joueur
  ordinaire ne peut jamais hériter d'une courbe de test.
- **Une partie accélérée, trichée ou réglée en cours de route est marquée comme telle** dans
  ses exports et l'historique : sinon on compare des courbes qui ne se comparent pas.
- **« Appliquer et recommencer »** archive la partie (résumé + courbes compactes, 48 points par
  métrique) avant d'effacer la sauvegarde : c'est ce qui permet de superposer la courbe
  suivante à la précédente.
- Couleurs des courbes (teal = partie en cours, orange pointillé = précédente) validées pour
  la vision des couleurs et le contraste sur le fond `#1E1B17` ; le gris initialement prévu
  pour la partie précédente échouait au contrôle.

## V2 — choix d'implémentation

- **La V2 vit à côté de la V1** (`/v2/`), pas à sa place : la V1 reste en ligne et ses tests
  restent verts tant que la V2 n'a pas été jouée par l'artisan. La bascule consistera à
  déplacer `v2/index.html` à la racine.
- **Un seul catalogue d'achats** (`src/v2/engine/offres.js`) sert au moteur, à la Boutique et
  à la simulation : une règle de déblocage ne peut pas diverger entre ce que le joueur voit
  et ce que l'équilibrage a simulé.
- **L'état du jeu étend celui de l'économie sans renommer ses champs** : les formules de
  `economie.js` s'appliquent directement à la partie (test : une frappe rapporte exactement
  `gainFrappe(état)`).
- **Reconnaissance des patterns** : suffixe des dernières frappes ; une pause de plus de
  2,5 s coupe la phrase ; le plus long l'emporte (un court en attente est payé si le long
  échoue ou si le joueur s'arrête 1,5 s) ; les frappes d'un pattern payé ne servent pas
  deux fois ; rythme jugé à tempo libre par les proportions des intervalles. Pendant un
  morceau entamé, le pattern attendu ignore sa recharge.
- **Instrument** : le ding se place entre La2 et Sol♯3 ; la 10ᵉ note (cyclope) prolonge la
  gamme d'un degré ; les notes sont jouées avec l'échantillon Mistral Pans le plus proche,
  transposé (`playbackRate`) — les 25 échantillons ne couvrent pas toutes les tonalités.
- **Orchestre** : drones synthétisés et accordés sur le ding, faute d'enregistrements ; ils
  redémarrent quand la tonalité ou le tempo change.
- **Décors** : placeholders procéduraux (dégradés, silhouettes SVG, particules canvas, effets
  CSS) ; la rue utilise la peinture de l'artisan. Un lieu passe aux vrais dessins en
  déclarant ses `calques` (parallaxe automatique). Tout se fige avec « réduire les animations ».
- **Mode dev** : le panneau V1 est devenu générique via un adaptateur (`src/dev/
  adaptateur-v1.js`, `src/v2/dev/adaptateur-v2.js`) ; la V2 a ses propres clés de stockage
  (réglages, partie, historique) pour ne jamais mélanger les courbes des deux versions.
- **Serveur de dev** : sert `index.html` pour un dossier (`/v2/` → `/v2/index.html`), comme
  GitHub Pages, et les types MIME des images, polices et sons.

## V2 — Pancoin et plaque du compteur dessinés (SVG de l'artisan)

- **Livraison** : la pièce Pancoin (logo à trait fin, icône à trait épais), le symbole ₱ (une
  couleur, `currentColor`) et le bandeau du compteur en deux métaux, nitruré et bronze.
  Sources gardées sous leurs noms dans `docs/assets-sources/interface/` ;
  `npm run v2:interface` produit les images du jeu dans `ressources/v2/interface/`.
- **La plaque prend le métal du pan** : nitruré → nitruré, ember → bronze, inox → nitruré
  (métal froid, plus proche de l'inox que le bronze). Choisi parce que le bandeau nitruré
  porte le nom d'une finition du pan ; à changer dans `FINITIONS_PAN` (`src/v2/ui/handpan.js`)
  si l'artisan préfère un autre accord, ou un bronze fixe comme sur la maquette.
- **Une plaque qui s'allonge sans se déformer** : le bandeau est coupé en trois tranches
  (ailes de 300, centre de 400 sur 1000). Les ailes gardent leurs proportions, seul le
  centre, droit, s'étire sous le nombre (« 300 », puis « 1,23 M »). Le centre passe 2 px
  sous chaque aile : un `border-image` d'une seule image laissait une couture d'un pixel aux
  jointures dans Chrome.
- **Où va quoi** : l'icône (trait épais) dans la plaque, à 28 px, où le trait fin se perdrait ;
  le logo (trait fin) en grand, à 96 px, dans la modale « L'atelier a tourné sans vous » ;
  l'icône encore pour l'onglet du navigateur (64 px) et l'écran d'accueil iOS (180 px, sur le
  fond du jeu, iOS refuse la transparence) ; le symbole ₱ remplace le ♫ partout où une somme
  s'écrit (prix, ₱/s de l'atelier, valeur de note, gains de morceau). Il est posé en masque
  CSS, donc il prend la couleur du texte (sombre sur les boutons orange, clair ailleurs).
- Le mot reste « handpans » dans les textes (« 1,2 k handpans fabriqués ») : renommer la
  monnaie en Pancoin est un choix de récit à confirmer. Le mode dev garde ♫ dans ses
  libellés texte.
- Au passage, le prix est centré verticalement dans son bouton (il collait au haut quand la
  carte était plus haute que le bouton).

## V2 — écran de jeu dégagé : le prochain spot passe dans la Boutique

- **Demande de l'artisan** : retirer l'étiquette du lieu (le décor le montre) et sortir le
  « Prochain spot » de l'écran de jeu, où il prenait trop de place.
- **Où le mettre** : en tête de la Boutique, sous le bandeau de l'atelier et au-dessus des
  rayons, donc visible quel que soit le rayon. C'est là que se font tous les achats, et les
  deux trajectoires de la double histoire (atelier qui s'assombrit, spots qui
  s'embellissent) s'y lisent l'une sous l'autre. Même carte que les autres offres.
- **Garder l'envie d'avancer sans encombrer le jeu** : une pastille sur l'onglet Boutique
  (téléphone) quand le prochain spot est payable ; elle s'efface dans la Boutique. Sur
  ordinateur, la Boutique est toujours à l'écran.
- La place libérée en haut : les messages remontent sous le compteur, et le pan peut grandir
  là où la hauteur le limitait (colonne de jeu sur ordinateur : 385 → 440 px). Sur téléphone
  en portrait, c'est la largeur qui le limite : la taille de la maquette ne change pas.
- Le mégot de la rue est réduit à 60 % dans le générateur de l'artisan (`MEG`), le reste du
  décor reste identique à l'octet.

## V2 — livraison « atelier crayon » : pan jeu, ombre, rue 1440 × 2340, maquette

- **Le jeu affiche le pan « jeu »** (`pan_jeu.py` de l'artisan) : même géométrie que la v4
  (vérifié : clipPath identiques), contour appuyé et traits épaissis pour ~320 px à l'écran,
  et un `<circle id="fond-opaque">` de la couleur de la tôle sous la peinture. L'importeur
  le reconnaît et n'ajoute plus son disque blanc (qui aurait pu dépasser d'un liseré). La v4
  de référence est gardée dans `pan/reference/`.
- **L'ombre est le dessin de l'artisan** (`pan/ombre.svg`, flou gaussien) : pré-rendue en
  WebP (13 Ko) pour ne pas re-flouter à chaque image pendant l'animation. Même repère que le
  pan (800 unités) : affichée à la largeur du pan, elle tombe juste.
- **Le pan flotte devant la ligne de sol du décor** (maquette `docs/croquis/05`) au lieu d'être
  calé en bas de sa zone : chaque décor déclare `ligneSol` (pied du mur de la rue : 0,6) ; la
  scène calcule où cette ligne tombe à l'écran en CSS (unités de conteneur : hauteur affichée
  du dessin = max(panneau, largeur × ratio), cadré en bas) et pose le bas de la coque 5 %
  plus bas, l'ombre 3 % sous la coque, le nom de l'instrument 12 % sous la ligne. Taille du
  pan : 84 % de la largeur, bornée par la hauteur libre sous l'affiche, 200 à 440 px. Mesuré
  sur 390 × 717 : même taille et même hauteur que la maquette, au pixel près. Téléphone en
  paysage : règle à part (le dessin n'y montre que le trottoir).
- **Décor rue au format jeu 1440 × 2340**, pré-rendu à sa hauteur d'origine (235 Ko) : c'est
  la taille exacte d'un téléphone 3×. Le graffiti a son calque (`tag`), l'herbe reste animée.
- Les outils de l'artisan (app « Atelier crayon », générateurs Python, sources du décor) sont
  rangés dans `docs/assets-sources/atelier-crayon/` : les assets sont reproductibles. Rien
  n'en est déployé. Les rendus PNG de la livraison ne sont pas versionnés (reproductibles).
- **Écarts avec la maquette laissés tels quels** : elle n'affiche ni les numéros sur les notes
  (réglage du Sac, actif par défaut), ni le revenu par seconde, ni le prix du prochain spot.

## V2 — handpan v4 et décor de rue dessiné (SVG de l'artisan)

- **Handpan v4 = la référence.** Il remplace la v3 dans `docs/assets-sources/pan/` (même
  structure : clipPath c1…c10, calques, `surface`). Couronne en zigzag, ding horizontal.
- **Le calque « fond » est vide en v4** et la peinture ne couvre qu'à ~80 % (filtre
  `pigment`) : posé tel quel, le pan laisse voir le décor. L'importeur glisse sous la
  peinture un **disque blanc** à la forme du pan (coque + jupe, r = 375) — la page blanche sur
  laquelle l'artisan le voit dans Inkscape. Si un papier revient dans « fond », c'est lui qui
  est découpé. Effet secondaire : l'alpha est net (0 ou 255), les WebP passent de ~470 Ko
  à 77-98 Ko.
- **Numérotation déduite du dessin**, plus de taille seule : les champs décroissent en
  zigzag gauche / droite depuis le bas (4, 6, 1, 8, 2, 9, 3, 7, 5 dans les identifiants du
  SVG). Deux tests le gardent : tailles décroissantes, côtés alternés. Les tablatures
  (positions D, 1…9) ne changent pas : seul le champ dessiné qui porte chaque note change.
- **Décors dessinés : un SVG par lieu** (`docs/assets-sources/decors/<lieu>.svg`), importé par
  `scripts/v2/importer-decors.mjs` (`npm run v2:decors`) en un WebP opaque (2 000 px de haut,
  posé sur blanc, même raison que le pan) + un petit WebP rogné par **calque animé**, et
  `src/data/v2/decors-dessines.js`. Un calque animé est reconnu à son identifiant Inkscape
  (`herbe` → effet `vent`) ; le jeu le replace dans le dessin et l'anime en CSS autour de sa
  base (`transform-box: view-box`). Pourquoi pas le SVG en direct : 350 Ko de traits filtrés,
  re-filtrés à chaque image sur mobile.
- **Cadrage** : le dessin est cadré bas-centré et rogné sur les côtés (`xMidYMax slice`) ; sur
  un téléphone on voit ~63 % de sa largeur, sur la colonne desktop presque tout.
- **La parallaxe par calques déclarés à la main est retirée** (aucun lieu ne l'utilisait) ; si
  un décor arrive dessiné en plans de profondeur, elle se branche dans le même importeur.
- La peinture de la rue (croquis 03) n'est plus dans le jeu ; elle reste dans `docs/croquis/`.

## V2 — le handpan illustré (SVG de l'artisan, trois finitions)

- **Remplace l'essai « trait de crayon »** (section suivante), jugé peu satisfaisant.
- **Géométrie lue dans le SVG**, pas mesurée sur une image : les `clipPath` c1…c10 décrivent
  exactement le contour de chaque champ et de sa fossette (centre, rayons, rotation). Le
  script `scripts/v2/importer-pan.mjs` les écrit dans `src/data/v2/disposition-pan.js` ; un
  test vérifie que ce fichier est à jour avec le SVG.
- **Images pré-rendues** (WebP 920 px, une par finition, seule la finition choisie se charge) :
  le SVG fait 360 Ko avec ~1 000 hachures et des filtres de turbulence, trop lourd à
  re-filtrer à chaque image sur mobile pendant la lévitation.
- **Le papier est gardé sous la coque** : l'aquarelle est faite de pigments translucides posés
  sur le papier ; sans lui, le décor se voyait à travers le pan. Le calque « Fond papier » est
  découpé à la coque (+ 9 px de rebord) : opaque dedans, transparent autour.
- **Numérotation** : les `note-1…9` du SVG suivent l'ordre de lecture du dessin ; l'ordre
  musical est dans `numerotation-pan.js` (édité à la main, proposé par taille décroissante).

## V2 — premier essai : le handpan d'après le croquis 04 (remplacé)

- **Mesure** : photo redressée (orientation EXIF), mise en niveaux de gris, fond du papier
  estimé par un flou large et divisé (on garde l'« encre » quelle que soit la lumière). Pour
  chaque note, des rayons partent d'un centre estimé ; on garde le point de trait le plus
  éloigné dans une plage autour du rayon attendu, puis on ajuste une ellipse (moindres
  carrés). Les notes L et BL, dont le contour touche la coque, sont corrigées à la main.
- **Calque de trait** : alpha = encre normalisée (seuil doux), couleur graphite, tout ce qui
  sort de la coque effacé, recadré sur le carré de la coque, 1024 px, WebP (≈ 200 Ko). Les
  coordonnées de `disposition-pan.js` sont exprimées dans ce même carré : dessin et zones de
  frappe coïncident par construction.
- **Numérotation** : proposée par taille décroissante (le plus grand champ sonne le plus
  grave). C'est une hypothèse à confirmer par l'artisan ; `ORDRE_CHAMPS` suffit à la changer.
- **Lisibilité** : halo clair sous les chiffres (ils croisent le trait) ; sur les fossettes de
  moins de 16 px, seul le numéro est affiché (le nom de note reste lu par les lecteurs d'écran).

## Notes de testing (pas des bugs produit)

- **Clics `{ force: true }` sur `.note-group` dans les tests e2e** : la respiration idle
  (§10.1) anime `transform: scale(...)` sur chaque note en continu. Playwright refuse de
  cliquer un élément dont la position/apparence "bouge" (vérification de stabilité), ce qui
  n'a aucun sens pour un vrai clic souris — un humain clique très bien sur une note qui
  respire à 3%. D'où `{ force: true }` dans les specs qui cliquent une note.
- **`tests/e2e/phase2-save.spec.js` ferme le premier onglet puis réinjecte la sauvegarde
  via `addInitScript`.** `main.js` sauvegarde sur `beforeunload` (correct en usage réel), et
  tant que le premier onglet vit, sa boucle de jeu continue de sauvegarder — autosave, jalon
  narratif — et ré-horodate la sauvegarde à « maintenant », ce qui annule l'absence simulée.
  Fermer l'onglet puis écrire le `localStorage` **avant** le chargement des scripts du second
  est la seule séquence déterministe.
- **`tests/e2e/helpers.js` est le point de passage obligé des specs.** Deux détails les
  cassent silencieusement sinon : la mise en contexte du premier lancement recouvre l'écran
  tant qu'on ne la ferme pas, et les jalons narratifs s'ouvrent **au tour de boucle suivant**
  (10 Hz) — regarder l'écran juste après un achat ne montre rien, et la modale s'interpose
  ensuite au milieu du test. D'où `dismissModals()`, qui n'abandonne qu'après deux tours
  vides d'affilée. Les assertions sur le compteur portent sur le **nombre** (`panCount()`) et
  non sur son texte : la monnaie s'affiche avec une icône SVG depuis le bloc A, et les
  anciennes assertions `toHaveText('0 ♫')` étaient restées rouges sans être relancées.

## Divers

- **Référence de fréquence** : A4 = 440 Hz, tempérament égal — standard, non discuté par le
  GDD mais nécessaire pour `noteToFrequency`.
- **Format des nombres** : suffixes K/M/B/T/Qa/Qi/Sx/Sp/Oc/No/Dc façon idle game classique
  (`formatNumber` dans `economy.js`), bascule en notation scientifique au-delà.
- **Plafond de production hors-ligne** : 12h (`OFFLINE_CAP_SECONDS`), pour éviter un
  nombre absurde en cas de dérive d'horloge système et donner un motif de revenir
  régulièrement — le GDD ne fixe pas de plafond.
