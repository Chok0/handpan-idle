#!/usr/bin/env node
// Simulation de l'équilibrage V2 (proposition de src/data/v2/economie.js).
//
// Trois profils de joueurs × deux chemins (industriel : tous les déménagements ; artisan :
// jamais d'usine). Chaque bot achète, à chaque décision, l'achat qui minimise
// « attente + temps de retour » — ce que fait un joueur attentif, qui économise pour un achat
// nettement meilleur plutôt que de dépenser au premier prix venu. La simulation est pilotée
// par les événements (on saute directement au prochain achat), donc instantanée.
//
// Ce qu'elle vérifie (tests de « décisions ouvertes », cf. fun-flow-design) :
//   - le rythme : quand arrive chaque lieu, chaque déménagement, la CNC ;
//   - la part du jeu actif dans les ♫ gagnés (équilibre idle ↔ actif) ;
//   - le temps de retour des achats au fil du jeu (ni trivial, ni interminable) ;
//   - le Sac : le meilleur Sac mélange-t-il patterns et accompagnateurs (décision vivante)
//     ou un seul type écrase-t-il tout (stratégie dominante) ?
//   - les achats jamais faits (contenu mort) ;
//   - le chemin artisan reste-t-il faisable, et à quel prix en temps ?
//
// Usage : node tests/simulation/v2/simuler.mjs [--rapport chemin.md] [--json]
import { writeFileSync } from 'node:fs';
import * as E from '../../../src/data/v2/economie.js';

export const PROFILS = {
  actif: {
    nom: 'Actif', partJouee: 0.6, frappesParS: 3, precisionRythme: 0.8,
    reussite: { 1: 0.95, 2: 0.85, 3: 0.7 },
  },
  equilibre: {
    nom: 'Équilibré', partJouee: 0.3, frappesParS: 2.5, precisionRythme: 0.7,
    reussite: { 1: 0.9, 2: 0.75, 3: 0.55 },
  },
  contemplatif: {
    nom: 'Contemplatif', partJouee: 0.08, frappesParS: 2, precisionRythme: 0.6,
    reussite: { 1: 0.85, 2: 0.6, 3: 0.4 },
  },
};

// Profils « calendrier » : sessions courtes sur mobile, hors-ligne entre deux (crédité au
// taux du lieu de production, plafonné à 12 h par absence). Mesure le temps RÉEL en jours.
export const CALENDRIERS = {
  mobile_assidu: {
    nom: 'Mobile assidu', joueur: { ...PROFILS.actif, partJouee: 0.75 },
    sessions: [[8 * 3600, 15 * 60], [13 * 3600, 15 * 60], [21 * 3600, 20 * 60]],
  },
  mobile_occasionnel: {
    nom: 'Mobile occasionnel', joueur: { ...PROFILS.equilibre, partJouee: 0.5 },
    sessions: [[12 * 3600, 5 * 60], [21 * 3600, 8 * 60]],
  },
};
export const PLAFOND_HORS_LIGNE_S = 12 * 3600;

const HORIZON_S = 80 * 3600;
const HORIZON_CALENDRIER_S = 120 * 86400;
const POINTS_DE_CONTROLE_S = [10 * 60, 3600, 3 * 3600, 8 * 3600];

function cloner(etat) {
  return structuredClone(etat);
}

function candidats(etat, chemin) {
  const c = [];
  const suivant = (liste, possedes) => liste.find((x) => !possedes.includes(x.id));

  if (etat.lieuJeu + 1 < E.LIEUX_JEU.length) {
    const i = etat.lieuJeu + 1;
    c.push({ key: `jeu:${E.LIEUX_JEU[i].id}`, nom: E.LIEUX_JEU[i].nom, famille: 'lieu de jeu', cout: E.coutLieuJeu(etat, i), appliquer: (s) => { s.lieuJeu = i; } });
  }
  if (chemin === 'industriel' && etat.lieuProd + 1 < E.LIEUX_PROD.length) {
    const i = etat.lieuProd + 1;
    c.push({ key: `prod:${E.LIEUX_PROD[i].id}`, nom: E.LIEUX_PROD[i].nom, famille: 'déménagement', cout: E.LIEUX_PROD[i].cout, appliquer: (s) => { s.lieuProd = i; } });
  }
  for (const a of E.AUTOCLICKERS) {
    if (!E.lieuProdAtteint(etat, a.lieu) || etat.autoclickers[a.id] >= E.etablisMax(etat, a.id)) continue;
    c.push({ key: `auto:${a.id}`, nom: a.nom, famille: 'autoclicker', repetable: true, cout: E.coutExemplaire(a.coutBase, etat.autoclickers[a.id]), appliquer: (s) => { s.autoclickers[a.id] += 1; } });
  }
  if (E.nbEmployes(etat) < E.LIEUX_PROD[etat.lieuProd].plafond) {
    for (const e of E.EMPLOYES) {
      if (!E.lieuProdAtteint(etat, e.lieu)) continue;
      c.push({ key: `emp:${e.id}`, nom: e.nom, famille: 'employé', repetable: true, cout: E.coutExemplaire(e.coutBase, etat.employes[e.id]), appliquer: (s) => { s.employes[e.id] += 1; } });
    }
  }
  E.EMPLOYES.forEach((e, i) => {
    if (i === 0 || !E.lieuProdAtteint(etat, e.lieu)) return;
    const source = E.EMPLOYES[i - 1].id;
    if (etat.employes[source] < 1) return;
    c.push({ key: `promo:${e.id}`, nom: `Promotion ${e.nom}`, famille: 'employé', repetable: true, cout: Math.ceil(E.PROMOTION * E.coutExemplaire(e.coutBase, etat.employes[e.id])), appliquer: (s) => { s.employes[source] -= 1; s.employes[e.id] += 1; } });
  });
  for (const q of E.EQUIPEMENTS) {
    if (!E.lieuProdAtteint(etat, q.lieu) || etat.equipements.includes(q.id)) continue;
    c.push({ key: `equip:${q.id}`, nom: q.nom, famille: 'équipement', cout: q.cout, appliquer: (s) => { s.equipements.push(q.id); } });
  }
  const g = suivant(E.GAMMES, etat.gammes);
  if (g) c.push({ key: `gamme:${g.id}`, nom: `Gamme ${g.nom}`, famille: 'gamme', cout: g.cout, appliquer: (s) => { s.gammes.push(g.id); } });
  const t = suivant(E.TONALITES, etat.tonalites);
  if (t) c.push({ key: `ton:${t.id}`, nom: `Tonalité ${t.nom}`, famille: 'tonalité', cout: t.cout, appliquer: (s) => { s.tonalites.push(t.id); } });
  const slot = etat.emplacements - E.EMPLACEMENTS_DEPART;
  if (slot < E.EMPLACEMENTS.length) {
    c.push({ key: `slot:${etat.emplacements + 1}`, nom: `${etat.emplacements + 1}e emplacement du Sac`, famille: 'emplacement', cout: E.EMPLACEMENTS[slot], appliquer: (s) => { s.emplacements += 1; } });
  }
  for (const a of E.ACCOMPAGNATEURS) {
    if (etat.accompagnateurs.includes(a.id)) continue;
    c.push({ key: `acc:${a.id}`, nom: a.nom, famille: 'accompagnateur', cout: a.cout, appliquer: (s) => { s.accompagnateurs.push(a.id); } });
  }
  if (!etat.metronome) c.push({ key: 'metronome', nom: 'Métronome', famille: 'métronome', cout: E.METRONOME.cout, appliquer: (s) => { s.metronome = true; } });
  for (const p of E.PATTERNS) {
    if (etat.patterns.includes(p.id)) continue;
    c.push({ key: `pat:${p.id}`, nom: `Pattern « ${p.nom} »`, famille: `pattern niv. ${p.niveau}`, cout: p.cout, appliquer: (s) => { s.patterns.push(p.id); } });
  }
  return c;
}

/**
 * Contenu « fini » : tous les objets uniques du chemin sont achetés (lieux, gammes, tonalités,
 * équipements, emplacements, Music Shop). Les patterns n'en font pas partie : au-delà de ceux
 * qui tiennent dans le Sac, ce sont des contenus musicaux que le bot n'achète pas pour la
 * puissance.
 */
function contenuTermine(etat, chemin) {
  const equipementsDuChemin = E.EQUIPEMENTS.filter((q) => chemin === 'industriel' || q.lieu === 'atelier');
  return (
    etat.lieuJeu === E.LIEUX_JEU.length - 1 &&
    (chemin === 'artisan' || etat.lieuProd === E.LIEUX_PROD.length - 1) &&
    equipementsDuChemin.every((q) => etat.equipements.includes(q.id)) &&
    etat.gammes.length === E.GAMMES.length &&
    etat.tonalites.length === E.TONALITES.length &&
    etat.emplacements === E.EMPLACEMENTS_DEPART + E.EMPLACEMENTS.length &&
    etat.accompagnateurs.length === E.ACCOMPAGNATEURS.length &&
    etat.metronome
  );
}

function compositionSac(sac) {
  const pats = sac.filter((id) => E.PATTERNS.some((p) => p.id === id)).length;
  const acc = sac.filter((id) => E.ACCOMPAGNATEURS.some((a) => a.id === id)).length;
  const metro = sac.includes('metronome') ? 1 : 0;
  return { patterns: pats, accompagnateurs: acc, metronome: metro, taille: sac.length };
}

/** Session en cours à l'instant t (calendrier), ou null hors session. */
function session(cal, t) {
  const jour = Math.floor(t / 86400) * 86400;
  for (const [debut, duree] of cal.sessions) {
    if (t >= jour + debut && t < jour + debut + duree) return { fin: jour + debut + duree };
  }
  return null;
}

function prochaineSession(cal, t) {
  const jour = Math.floor(t / 86400) * 86400;
  for (const [debut] of cal.sessions) if (jour + debut > t) return jour + debut;
  return jour + 86400 + cal.sessions[0][0];
}

/**
 * @param {string} profilId - clé de PROFILS, ou de CALENDRIERS avec { calendrier: true }
 * @param {'industriel'|'artisan'} chemin
 */
export function simuler(profilId, chemin, { calendrier = false } = {}) {
  const cal = calendrier ? CALENDRIERS[profilId] : null;
  const joueur = cal ? cal.joueur : PROFILS[profilId];
  const horizon = cal ? HORIZON_CALENDRIER_S : HORIZON_S;
  let tEnLigne = 0;
  const trace = []; // [t, revenu moyen] à chaque achat : sert au prix du contenu musical
  let etat = E.etatInitial();
  etat.sac = E.meilleurSac(etat, joueur);
  let t = 0;
  let banque = 0;
  let gainsActifs = 0;
  let gainsIdle = 0;
  const jalons = {};
  const achats = [];
  const controles = [];
  let prochainControle = 0;
  const avant = { jalon: (k) => { if (jalons[k] === undefined) jalons[k] = t; } };

  const avancer = (dt) => {
    // Points de contrôle (composition du Sac, revenus) traversés pendant l'attente.
    while (prochainControle < POINTS_DE_CONTROLE_S.length && t + dt >= POINTS_DE_CONTROLE_S[prochainControle]) {
      controles.push({ t: POINTS_DE_CONTROLE_S[prochainControle], sac: compositionSac(etat.sac), actif: E.gainActif(etat, joueur), idle: E.productionIdle(etat) });
      prochainControle += 1;
    }
    const actif = joueur.partJouee * E.gainActif(etat, joueur);
    const idle = E.productionIdle(etat);
    banque += (actif + idle) * dt;
    gainsActifs += actif * dt;
    gainsIdle += idle * dt;
    t += dt;
    tEnLigne += dt;
  };

  const absence = (jusqua) => {
    const credite = Math.min(jusqua - t, PLAFOND_HORS_LIGNE_S);
    const gain = E.productionIdle(etat) * E.LIEUX_PROD[etat.lieuProd].horsLigne * credite;
    banque += gain;
    gainsIdle += gain;
    t = jusqua;
  };

  while (t < horizon && !contenuTermine(etat, chemin)) {
    let finSession = Infinity;
    if (cal) {
      const s = session(cal, t);
      if (!s) {
        absence(prochaineSession(cal, t));
        continue;
      }
      finSession = s.fin;
    }
    const revenu = E.revenuMoyen(etat, joueur);
    let meilleur = null;
    for (const c of candidats(etat, chemin)) {
      const sim = cloner(etat);
      c.appliquer(sim);
      sim.sac = E.meilleurSac(sim, joueur);
      const delta = E.revenuMoyen(sim, joueur) - revenu;
      // Un déménagement ou un lieu vaut aussi par ce qu'il ouvre : on le crédite d'un
      // horizon de retour plus long plutôt que de l'ignorer quand son Δ immédiat est faible.
      if (delta <= 0) continue;
      const attente = Math.max(0, c.cout - banque) / revenu;
      const retour = c.cout / delta;
      const score = attente + retour;
      if (!meilleur || score < meilleur.score) meilleur = { ...c, sim, delta, attente, retour, score };
    }
    if (!meilleur) break;
    if (t + meilleur.attente > finSession) {
      avancer(finSession - t); // la session se termine avant de pouvoir se l'offrir
      continue;
    }
    if (meilleur.attente > 0) avancer(meilleur.attente);
    trace.push([cal ? tEnLigne : t, revenu]);
    banque -= meilleur.cout;
    etat = meilleur.sim;
    achats.push({ t, key: meilleur.key, nom: meilleur.nom, famille: meilleur.famille, cout: meilleur.cout, retour: meilleur.retour, repetable: !!meilleur.repetable });
    if (!meilleur.repetable) avant.jalon(meilleur.key);
  }
  // En mode calendrier, les jalons sont en temps réel (jours) ; `jalonsEnLigne` garde aussi
  // le temps de jeu effectif.

  const total = gainsActifs + gainsIdle;
  return {
    profil: profilId,
    chemin,
    calendrier: !!cal,
    tEnLigne,
    trace,
    duree: t,
    termine: contenuTermine(etat, chemin),
    jalons,
    achats,
    controles,
    partActive: total ? gainsActifs / total : 0,
    etatFinal: etat,
    revenuFinal: { actif: E.gainActif(etat, joueur), idle: E.productionIdle(etat) },
  };
}

// ------------------------------------------------------------------------------------------
// Analyses
// ------------------------------------------------------------------------------------------

/** Médiane des temps de retour des achats, par tranche de temps de jeu. */
export function retoursParTranche(res, tranches = [[0, 600], [600, 3600], [3600, 3 * 3600], [3 * 3600, 8 * 3600], [8 * 3600, Infinity]]) {
  return tranches.map(([a, b]) => {
    const r = res.achats.filter((x) => !x.repetable && x.t >= a && x.t < b).map((x) => x.retour).sort((p, q) => p - q);
    return { de: a, a: b, n: r.length, mediane: r.length ? r[Math.floor(r.length / 2)] : null, max: r.length ? r[r.length - 1] : null };
  });
}

/** Plus long intervalle sans achat d'un objet NOUVEAU (hors exemplaires répétés). */
export function plusLongueAttenteNouveaute(res) {
  const ts = [0, ...res.achats.filter((a) => !a.repetable).map((a) => a.t), res.duree];
  let max = 0;
  let at = 0;
  for (let i = 1; i < ts.length; i++) {
    if (ts[i] - ts[i - 1] > max) {
      max = ts[i] - ts[i - 1];
      at = ts[i - 1];
    }
  }
  return { duree: max, depuis: at };
}

export function jamaisAchetes(res) {
  const faits = new Set(res.achats.map((a) => a.key.replace(/^promo:/, 'emp:')));
  const tous = [
    ...E.ACCOMPAGNATEURS.map((a) => `acc:${a.id}`),
    ...E.PATTERNS.map((p) => `pat:${p.id}`),
    ...E.EQUIPEMENTS.map((q) => `equip:${q.id}`),
    ...E.EMPLOYES.map((e) => `emp:${e.id}`),
    ...E.AUTOCLICKERS.map((a) => `auto:${a.id}`),
    'metronome',
  ];
  return tous.filter((k) => !faits.has(k));
}

export function toutSimuler() {
  const out = [];
  for (const profil of Object.keys(PROFILS)) {
    for (const chemin of ['industriel', 'artisan']) out.push(simuler(profil, chemin));
  }
  return out;
}

// ------------------------------------------------------------------------------------------
// Rapport
// ------------------------------------------------------------------------------------------

export function duree(s) {
  if (s === undefined || s === null || !Number.isFinite(s)) return '—';
  if (s < 60) return `${Math.round(s)} s`;
  const totalMin = Math.round(s / 60);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

function pct(x) {
  return `${Math.round(x * 100)} %`;
}

function rapport(resultats) {
  const L = [];
  const get = (p, c) => resultats.find((r) => r.profil === p && r.chemin === c);
  L.push('# Équilibrage V2 — résultats de simulation', '');
  L.push('_Généré par `node tests/simulation/v2/simuler.mjs --rapport docs/equilibrage-v2-simulation.md` à partir de `src/data/v2/economie.js`. Ne pas éditer à la main : changer les données et relancer._', '');
  L.push('Temps = temps de jeu en ligne cumulé (le hors-ligne n\'est pas compté ici : il ne fait qu\'accélérer la partie idle).', '');
  L.push('Profils : **Actif** joue 60 % du temps (3 frappes/s), **Équilibré** 30 % (2,5 frappes/s), **Contemplatif** 8 % (2 frappes/s). Chemin **industriel** : tous les déménagements ; **artisan** : jamais quitter le petit atelier.', '');

  L.push('## Quand arrive quoi', '');
  const cols = resultats.map((r) => `${PROFILS[r.profil].nom} ${r.chemin === 'industriel' ? 'ind.' : 'art.'}`);
  L.push(`| Jalon | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---:').join('|')}|`);
  const lignes = [
    ...E.LIEUX_JEU.slice(1).map((l) => [`Lieu de jeu : ${l.nom}`, `jeu:${l.id}`]),
    ...E.LIEUX_PROD.slice(1).map((l) => [`Déménagement : ${l.nom}`, `prod:${l.id}`]),
    ['CNC à handpan', 'equip:cnc'],
    ...E.GAMMES.slice(1).map((g) => [`Gamme ${g.nom}`, `gamme:${g.id}`]),
    ...E.TONALITES.slice(1).map((g) => [`Tonalité ${g.nom}`, `ton:${g.id}`]),
  ];
  for (const [label, key] of lignes) {
    L.push(`| ${label} | ${resultats.map((r) => duree(r.jalons[key])).join(' | ')} |`);
  }
  L.push(`| **Fin du contenu** | ${resultats.map((r) => (r.termine ? `**${duree(r.duree)}**` : `non atteinte (${duree(r.duree)})`)).join(' | ')} |`, '');

  L.push('## Équilibre idle ↔ actif', '');
  L.push(`| | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---:').join('|')}|`);
  L.push(`| Part des ♫ gagnée en jouant | ${resultats.map((r) => pct(r.partActive)).join(' | ')} |`);
  L.push(`| Revenu en jouant ÷ production idle (fin) | ${resultats.map((r) => `×${(r.revenuFinal.actif / Math.max(1e-9, r.revenuFinal.idle)).toFixed(1)}`).join(' | ')} |`, '');

  L.push('## Temps de retour des objets nouveaux (médiane, par tranche de jeu)', '');
  L.push('_Exemplaires répétés exclus (marteaux, employés) : après un déménagement, remplir les nouveaux établis se fait d\'une traite, et c\'est voulu._', '');
  const tranches = retoursParTranche(resultats[0]).map((x) => `${duree(x.de)} → ${x.a === Infinity ? 'fin' : duree(x.a)}`);
  L.push(`| Tranche | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---:').join('|')}|`);
  tranches.forEach((label, i) => {
    L.push(`| ${label} | ${resultats.map((r) => { const x = retoursParTranche(r)[i]; return x.n ? `${duree(x.mediane)} (${x.n})` : '—'; }).join(' | ')} |`);
  });
  L.push('', '_Entre parenthèses : nombre d\'achats dans la tranche. Cible : ~30 s à 2 min au début, quelques minutes au milieu, 10 à 20 min à la fin._', '');

  L.push('## Rythme des nouveautés', '');
  L.push(`| | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---:').join('|')}|`);
  L.push(`| Plus longue attente sans rien de nouveau | ${resultats.map((r) => { const x = plusLongueAttenteNouveaute(r); return `${duree(x.duree)} (vers ${duree(x.depuis)})`; }).join(' | ')} |`);
  L.push(`| Objets nouveaux achetés | ${resultats.map((r) => r.achats.filter((a) => !a.repetable).length).join(' | ')} |`, '');

  L.push('## Le Sac : décision vivante ou stratégie dominante ?', '');
  L.push('Composition du meilleur Sac (patterns / accompagnateurs / métronome) aux points de contrôle :', '');
  L.push(`| Temps | ${cols.join(' | ')} |`, `|---|${cols.map(() => '---').join('|')}|`);
  POINTS_DE_CONTROLE_S.forEach((s, i) => {
    L.push(`| ${duree(s)} | ${resultats.map((r) => { const c = r.controles[i]; return c ? `${c.sac.patterns} P · ${c.sac.accompagnateurs} A · ${c.sac.metronome ? 'M' : '–'}` : '—'; }).join(' | ')} |`);
  });
  L.push('', '_P = patterns, A = accompagnateurs, M = métronome. Un Sac qui mélange les trois au fil du jeu = aucune option ne domine._', '');

  L.push('## Contenu jamais acheté (contenu mort ?)', '');
  for (const r of resultats) {
    const j = jamaisAchetes(r);
    L.push(`- ${PROFILS[r.profil].nom}, ${r.chemin} : ${j.length ? j.join(', ') : 'tout est acheté au moins une fois'}`);
  }
  L.push('');

  L.push('## En temps réel : sessions courtes sur mobile', '');
  L.push(`Hors-ligne crédité au taux du lieu de production (${E.LIEUX_PROD.map((l) => `${l.nom} ${Math.round(l.horsLigne * 100)} %`).join(', ')}), plafonné à ${PLAFOND_HORS_LIGNE_S / 3600} h par absence.`, '');
  for (const [id, cal] of Object.entries(CALENDRIERS)) {
    L.push(`- **${cal.nom}** : ${cal.sessions.map(([d, len]) => `${Math.round(len / 60)} min à ${d / 3600} h`).join(', ')} (joue ${Math.round(cal.joueur.partJouee * 100)} % de la session).`);
  }
  L.push('');
  const calRes = [];
  for (const id of Object.keys(CALENDRIERS)) for (const chemin of ['industriel', 'artisan']) calRes.push(simuler(id, chemin, { calendrier: true }));
  const jours = (s) => (s === undefined ? '—' : `j ${(s / 86400).toFixed(1)}`);
  const ccols = calRes.map((r) => `${CALENDRIERS[r.profil].nom} ${r.chemin === 'industriel' ? 'ind.' : 'art.'}`);
  L.push(`| Jalon | ${ccols.join(' | ')} |`, `|---|${ccols.map(() => '---:').join('|')}|`);
  for (const [label, key] of [
    ...E.LIEUX_JEU.slice(1).map((l) => [l.nom, `jeu:${l.id}`]),
    ...E.LIEUX_PROD.slice(1).map((l) => [`Déménagement : ${l.nom}`, `prod:${l.id}`]),
    ['CNC à handpan', 'equip:cnc'],
  ]) {
    L.push(`| ${label} | ${calRes.map((r) => jours(r.jalons[key])).join(' | ')} |`);
  }
  L.push(`| Temps de jeu en ligne total | ${calRes.map((r) => duree(r.tEnLigne)).join(' | ')} |`);
  L.push(`| Part des ♫ gagnée en jouant | ${calRes.map((r) => pct(r.partActive)).join(' | ')} |`, '');

  const eq = get('equilibre', 'industriel');
  const ea = get('equilibre', 'artisan');
  if (eq && ea) {
    L.push('## Chemin artisan', '');
    L.push(`Pour un joueur équilibré, atteindre le sommet sans usine prend **${duree(ea.jalons['jeu:sommet'])}** contre **${duree(eq.jalons['jeu:sommet'])}** en industriel (×${(ea.jalons['jeu:sommet'] / eq.jalons['jeu:sommet']).toFixed(1)}).`, '');
  }
  return L.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const resultats = toutSimuler();
  const args = process.argv.slice(2);
  const iRapport = args.indexOf('--rapport');
  if (args.includes('--json')) {
    console.log(JSON.stringify(resultats.map(({ achats, etatFinal, ...r }) => r), null, 2));
  } else {
    const md = rapport(resultats);
    if (iRapport >= 0) writeFileSync(args[iRapport + 1], md + '\n');
    console.log(md);
  }
}
