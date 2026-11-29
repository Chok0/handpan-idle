#!/usr/bin/env node
// Calibrage des prix V2 sur le calendrier cible (src/data/v2/calendrier.js).
//
// Boucle simple : on simule le joueur de référence, on regarde QUAND il achète chaque objet,
// et on corrige le prix de chacun dans le bon sens (trop tôt → plus cher, trop tard → moins
// cher), avec amortissement pour ne pas osciller. Une vingtaine de passes suffit. Les prix
// sont ensuite arrondis à deux chiffres significatifs (des prix « de boutique »), puis écrits
// dans src/data/v2/prix.js.
//
// Usage : node tests/simulation/v2/calibrer.mjs [--passes 30] [--sec]  (--sec : n'écrit rien)
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../../../src/data/v2/economie.js';
import { CALENDRIER_MIN, PROFIL_REFERENCE } from '../../../src/data/v2/calendrier.js';
import { simuler, duree } from './simuler.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const FICHIER_PRIX = path.resolve(ICI, '../../../src/data/v2/prix.js');

/** Accès en lecture/écriture au prix d'une clé de calendrier, dans les tables vivantes. */
function acces(cle) {
  const [famille, id] = cle.includes(':') ? cle.split(':') : [cle, null];
  const tables = {
    jeu: E.LIEUX_JEU, prod: E.LIEUX_PROD, equip: E.EQUIPEMENTS, gamme: E.GAMMES,
    ton: E.TONALITES, acc: E.ACCOMPAGNATEURS, pat: E.PATTERNS,
  };
  if (famille === 'metronome') return { lire: () => E.METRONOME.cout, ecrire: (v) => { E.METRONOME.cout = v; } };
  if (famille === 'slot') {
    const i = Number(id) - E.EMPLACEMENTS_DEPART - 1;
    return { lire: () => E.EMPLACEMENTS[i], ecrire: (v) => { E.EMPLACEMENTS[i] = v; } };
  }
  const obj = tables[famille]?.find((x) => x.id === id);
  if (!obj) throw new Error(`Clé de calendrier inconnue : ${cle}`);
  return { lire: () => obj.cout, ecrire: (v) => { obj.cout = v; } };
}

const SECONDES_DE_REVENU_CONTENU = 90;

/** Revenu moyen du joueur de référence à l'instant t (dernier achat avant t). */
function revenuA(trace, t) {
  let r = trace.length ? trace[0][1] : 1;
  for (const [tt, rr] of trace) {
    if (tt > t) break;
    r = rr;
  }
  return r;
}

export function arrondiBoutique(v) {
  if (v < 100) return Math.max(1, Math.round(v));
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}

export function calibrer({ passes = 30, amortissement = 0.6 } = {}) {
  const cles = Object.keys(CALENDRIER_MIN);
  const acc = Object.fromEntries(cles.map((c) => [c, acces(c)]));
  const jamais = Object.fromEntries(cles.map((c) => [c, 0]));
  let dernier = null;

  for (let passe = 0; passe < passes; passe++) {
    const res = simuler(PROFIL_REFERENCE.profil, PROFIL_REFERENCE.chemin);
    let erreur = 0;
    for (const c of cles) {
      const cible = CALENDRIER_MIN[c] * 60;
      const obtenu = res.jalons[c];
      let facteur;
      if (obtenu === undefined) {
        // Jamais acheté : soit trop cher, soit sans valeur pour le bot (ex. un pattern de plus
        // quand le Sac est plein). On baisse un peu, puis on abandonne pour ne pas brader.
        jamais[c] += 1;
        facteur = jamais[c] <= 4 ? 0.7 : 1;
        erreur += 1;
      } else {
        const ratio = cible / Math.max(1, obtenu);
        facteur = Math.min(3, Math.max(1 / 3, Math.pow(ratio, amortissement)));
        erreur += Math.abs(Math.log(ratio));
      }
      acc[c].ecrire(Math.max(1, acc[c].lire() * facteur));
    }
    dernier = { passe, erreurMoyenne: erreur / cles.length };
  }

  // Contenu musical (jamais acheté pour la puissance) : ~1 min 30 de revenus à la date cible.
  const ref = simuler(PROFIL_REFERENCE.profil, PROFIL_REFERENCE.chemin);
  // Seuls les patterns peuvent être du contenu musical ; un autre objet jamais acheté garde
  // son prix calibré (il est signalé « jamais » dans le tableau : c'est un défaut à corriger).
  const contenu = new Set(cles.filter((c) => c.startsWith('pat:') && ref.jalons[c] === undefined));
  for (const c of contenu) {
    // Jamais moins cher qu'un pattern « puissance » du même niveau : sinon le contenu prend sa
    // place dans le Sac et décale tout le calendrier.
    const niveau = E.PATTERNS.find((p) => `pat:${p.id}` === c)?.niveau;
    const plancher = Math.max(0, ...cles
      .filter((k) => !contenu.has(k) && E.PATTERNS.find((p) => `pat:${p.id}` === k)?.niveau === niveau)
      .map((k) => acc[k].lire()));
    acc[c].ecrire(Math.max(plancher, revenuA(ref.trace, CALENDRIER_MIN[c] * 60) * SECONDES_DE_REVENU_CONTENU));
  }

  // Prix de boutique, puis vérification finale avec les prix arrondis.
  for (const c of cles) acc[c].ecrire(arrondiBoutique(acc[c].lire()));
  const res = simuler(PROFIL_REFERENCE.profil, PROFIL_REFERENCE.chemin);
  const lignes = cles.map((c) => ({
    cle: c,
    prix: acc[c].lire(),
    cibleS: CALENDRIER_MIN[c] * 60,
    obtenuS: res.jalons[c],
    contenu: contenu.has(c),
  }));
  return { lignes, dernier, res };
}

function ecrirePrix(lignes) {
  const corps = lignes
    .map((l) => `  '${l.cle}': ${l.prix}, // cible ${duree(l.cibleS)}, ${l.contenu ? 'contenu musical (~1 min 30 de revenus)' : `obtenu ${duree(l.obtenuS)}`}`)
    .join('\n');
  writeFileSync(FICHIER_PRIX, `// FICHIER GÉNÉRÉ par \`npm run v2:calibrer\` — ne pas éditer à la main.
// Prix calibrés pour tenir le calendrier de \`calendrier.js\` (joueur de référence :
// ${PROFIL_REFERENCE.profil}, chemin ${PROFIL_REFERENCE.chemin}). Pour changer un prix, changer la
// date cible de l'objet dans le calendrier et relancer la calibration.
export const PRIX = {
${corps}
};
`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const iPasses = args.indexOf('--passes');
  const passes = iPasses >= 0 ? Number(args[iPasses + 1]) : 30;
  const { lignes, dernier } = calibrer({ passes });
  const ecart = (l) => (l.contenu ? 'contenu' : l.obtenuS ? `${Math.round((l.obtenuS / l.cibleS - 1) * 100)} %` : 'jamais');
  console.log(`Calibrage : ${passes} passes, écart moyen (log) à la dernière passe : ${dernier.erreurMoyenne.toFixed(3)}`);
  console.table(lignes.map((l) => ({ objet: l.cle, prix: l.prix, cible: duree(l.cibleS), obtenu: duree(l.obtenuS), ecart: ecart(l) })));
  if (!args.includes('--sec')) {
    ecrirePrix(lignes);
    console.log(`Prix écrits dans ${path.relative(process.cwd(), FICHIER_PRIX)}`);
  }
}
