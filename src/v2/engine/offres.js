// Catalogue des achats V2 — pur. UNE seule définition de « ce qu'on peut acheter, à quel
// prix, à quelle condition », partagée par le moteur (achats réels), l'interface (Boutique)
// et la simulation d'équilibrage (bots). Si une règle change ici, les trois suivent.
//
// Chaque offre : { cle, nom, detail, rayon, famille, prix, repetable, statut, raison, appliquer }
//   rayon   : 'atelier' | 'conception' | 'music' | 'studio' | 'jeu'
//   statut  : 'dispo' (achetable si on a les pans) | 'verrouille' | 'max' | 'possede'
//   appliquer(etat) : applique l'achat à un état (sans toucher aux pans).
import * as E from '../../data/v2/economie.js';

const nomLieuProd = (id) => E.LIEUX_PROD[E.indexLieuProd(id)].nom;

function fmtPct(x) {
  return `+${Math.round(x * 100)} %`;
}

export function listerOffres(etat) {
  const o = [];

  // -- Lieux de jeu : un seul à la fois, dans l'ordre -----------------------------------
  E.LIEUX_JEU.forEach((l, i) => {
    if (i === 0) return;
    const statut = i <= etat.lieuJeu ? 'possede' : i === etat.lieuJeu + 1 ? 'dispo' : 'verrouille';
    o.push({
      cle: `jeu:${l.id}`, nom: l.nom, detail: `audience ×${l.audience} sur les gains en jouant · demande ×${l.demande}`,
      rayon: 'jeu', famille: 'lieu de jeu', prix: E.coutLieuJeu(etat, i), statut,
      raison: statut === 'verrouille' ? `après ${E.LIEUX_JEU[i - 1].nom}` : null,
      appliquer: (s) => { s.lieuJeu = i; },
    });
  });

  // -- Atelier : déménagements -------------------------------------------------------------
  E.LIEUX_PROD.forEach((l, i) => {
    if (i === 0) return;
    const statut = i <= etat.lieuProd ? 'possede' : i === etat.lieuProd + 1 ? 'dispo' : 'verrouille';
    const effets = [`production ×${l.mult}`, l.plafond ? `${l.plafond} employés max` : 'aucun employé', `hors-ligne ${Math.round(l.horsLigne * 100)} %`];
    if (l.remiseJeu < 1) effets.push(`lieux de jeu −${Math.round((1 - l.remiseJeu) * 100)} %`);
    o.push({
      cle: `prod:${l.id}`, nom: `Déménager : ${l.nom}`,
      detail: l.renvoie
        ? `Tous les employés sont renvoyés et remplacés par des CNC. ${effets.join(' · ')}`
        : effets.join(' · '),
      rayon: 'atelier', famille: 'déménagement', prix: l.cout, statut, artisan: !!l.artisan, renvoie: !!l.renvoie,
      raison: statut === 'verrouille' ? `après ${E.LIEUX_PROD[i - 1].nom}` : null,
      appliquer: (s) => E.appliquerDemenagement(s, i),
    });
  });

  // -- Atelier : autoclickers ---------------------------------------------------------------
  for (const a of E.AUTOCLICKERS) {
    const n = etat.autoclickers[a.id] || 0;
    const atteint = E.lieuProdAtteint(etat, a.lieu);
    const max = E.etablisMax(etat, a.id);
    let statut = 'dispo';
    let raison = null;
    if (!atteint) { statut = 'verrouille'; raison = `au ${nomLieuProd(a.lieu)}`; } else if (n >= max) { statut = 'max'; raison = `établis pleins (${max})`; }
    o.push({
      cle: `auto:${a.id}`, nom: a.nom, detail: `${a.frappesParS} frappe/s · ${n}/${max}`,
      rayon: 'atelier', famille: 'autoclicker', repetable: true, possede: n,
      prix: E.coutExemplaire(a.coutBase, n), statut, raison,
      appliquer: (s) => { s.autoclickers[a.id] = (s.autoclickers[a.id] || 0) + 1; },
    });
  }

  // -- Atelier : employés (embauche, puis promotion) ---------------------------------------
  const plafond = E.LIEUX_PROD[etat.lieuProd].plafond;
  const total = E.nbEmployes(etat);
  E.EMPLOYES.forEach((e, i) => {
    const n = etat.employes[e.id] || 0;
    const atteint = E.lieuProdAtteint(etat, e.lieu);
    let statut = 'dispo';
    let raison = null;
    if (!atteint) { statut = 'verrouille'; raison = `au ${nomLieuProd(e.lieu)}`; } else if (plafond === 0) { statut = 'max'; raison = 'usine automatisée'; } else if (total >= plafond) { statut = 'max'; raison = `plafond (${plafond}) : promouvoir`; }
    o.push({
      cle: `emp:${e.id}`, nom: e.nom, detail: `${fmtPct(e.bonus)} sur les autoclickers · ${n} en poste`,
      rayon: 'atelier', famille: 'employé', repetable: true, possede: n,
      prix: E.coutExemplaire(e.coutBase, n), statut, raison,
      appliquer: (s) => { s.employes[e.id] = (s.employes[e.id] || 0) + 1; },
    });
    if (i > 0 && atteint && plafond > 0) {
      const source = E.EMPLOYES[i - 1];
      const dispo = (etat.employes[source.id] || 0) > 0;
      o.push({
        cle: `promo:${e.id}`, nom: `Promouvoir : ${source.nom} → ${e.nom}`, detail: `sans prendre de place en plus`,
        rayon: 'atelier', famille: 'employé', repetable: true,
        prix: Math.ceil(E.PROMOTION * E.coutExemplaire(e.coutBase, n)),
        statut: dispo ? 'dispo' : 'verrouille', raison: dispo ? null : `aucun ${source.nom.toLowerCase()}`,
        appliquer: (s) => { s.employes[source.id] -= 1; s.employes[e.id] = (s.employes[e.id] || 0) + 1; },
      });
    }
  });

  // -- Atelier : équipements, emplacements du Sac ------------------------------------------
  for (const q of E.EQUIPEMENTS) {
    const possede = etat.equipements.includes(q.id);
    const atteint = E.lieuProdAtteint(etat, q.lieu);
    o.push({
      cle: `equip:${q.id}`, nom: q.nom, detail: `production ×${q.mult}`,
      rayon: 'atelier', famille: 'équipement', prix: q.cout,
      statut: possede ? 'possede' : atteint ? 'dispo' : 'verrouille', raison: atteint ? null : `au ${nomLieuProd(q.lieu)}`,
      appliquer: (s) => { s.equipements.push(q.id); },
    });
  }
  E.EMPLACEMENTS.forEach((prix, i) => {
    const numero = E.EMPLACEMENTS_DEPART + i + 1;
    const statut = etat.emplacements >= numero ? 'possede' : etat.emplacements === numero - 1 ? 'dispo' : 'verrouille';
    o.push({
      cle: `slot:${numero}`, nom: `${numero}e emplacement du Sac`, detail: 'une place de plus pour un pattern ou un musicien',
      rayon: 'atelier', famille: 'emplacement', prix, statut, raison: statut === 'verrouille' ? `après le ${numero - 1}e` : null,
      appliquer: (s) => { s.emplacements += 1; },
    });
  });

  // -- Conception : gammes et tonalités (dans l'ordre) ---------------------------------------
  const prochaineGamme = E.GAMMES.find((g) => !etat.gammes.includes(g.id));
  for (const g of E.GAMMES) {
    if (g.cout === 0) continue;
    const possede = etat.gammes.includes(g.id);
    const statut = possede ? 'possede' : g === prochaineGamme ? 'dispo' : 'verrouille';
    o.push({
      cle: `gamme:${g.id}`, nom: `Gamme ${g.nom}`, detail: `${g.collection} — ${g.caractere} Valeur de note ×${E.MULT_PAR_GAMME}.`,
      rayon: 'conception', famille: 'gamme', prix: g.cout, statut, raison: statut === 'verrouille' ? 'gamme précédente d\'abord' : null,
      appliquer: (s) => { s.gammes.push(g.id); },
    });
  }
  const prochaineTon = E.TONALITES.find((t) => !etat.tonalites.includes(t.id));
  for (const t of E.TONALITES) {
    if (t.cout === 0) continue;
    const possede = etat.tonalites.includes(t.id);
    const statut = possede ? 'possede' : t === prochaineTon ? 'dispo' : 'verrouille';
    o.push({
      cle: `ton:${t.id}`, nom: `Tonalité ${t.nom} (${t.id})`, detail: `toutes vos gammes en ${t.nom}. Valeur de note ×${E.MULT_PAR_TONALITE}.`,
      rayon: 'conception', famille: 'tonalité', prix: t.cout, statut, raison: statut === 'verrouille' ? 'tonalité précédente d\'abord' : null,
      appliquer: (s) => { s.tonalites.push(t.id); },
    });
  }

  // -- Music Shop : métronome, tempo, orchestre ----------------------------------------------
  o.push({
    cle: 'metronome', nom: E.METRONOME.nom, detail: `dans le Sac : frappe en rythme ×${E.METRONOME.bonusEnRythme}`,
    rayon: 'music', famille: 'métronome', prix: E.METRONOME.cout, statut: etat.metronome ? 'possede' : 'dispo',
    appliquer: (s) => { s.metronome = true; },
  });
  if (etat.metronome) {
    const fini = etat.bpmMax >= E.BPM_MAX;
    o.push({
      cle: 'bpm', nom: `Métronome : BPM +${E.PALIER_BPM}`, detail: `tempo maximal ${etat.bpmMax} → ${Math.min(E.BPM_MAX, etat.bpmMax + E.PALIER_BPM)} BPM`,
      rayon: 'music', famille: 'tempo', repetable: true, prix: E.prixPalierBpm(etat.bpmMax),
      statut: fini ? 'max' : 'dispo', raison: fini ? `${E.BPM_MAX} BPM maximum` : null,
      appliquer: (s) => { s.bpmMax = Math.min(E.BPM_MAX, s.bpmMax + E.PALIER_BPM); },
    });
  }
  for (const a of E.ACCOMPAGNATEURS) {
    o.push({
      cle: `acc:${a.id}`, nom: a.nom, detail: `dans le Sac : ${fmtPct(a.bonus)} sur les gains en jouant`,
      rayon: 'music', famille: 'accompagnateur', prix: a.cout, statut: etat.accompagnateurs.includes(a.id) ? 'possede' : 'dispo',
      appliquer: (s) => { s.accompagnateurs.push(a.id); },
    });
  }

  // -- Studio : patterns ----------------------------------------------------------------------
  for (const p of E.PATTERNS) {
    const niv = E.NIVEAUX_PATTERN[p.niveau];
    o.push({
      cle: `pat:${p.id}`, nom: p.nom, detail: `${p.tab.join('-')} · niveau ${p.niveau} : chaque note ×${niv.mult}, recharge ${niv.rechargeS} s`,
      rayon: 'studio', famille: `pattern niv. ${p.niveau}`, prix: p.cout, statut: etat.patterns.includes(p.id) ? 'possede' : 'dispo',
      appliquer: (s) => { s.patterns.push(p.id); },
    });
  }

  return o;
}

export function trouverOffre(etat, cle) {
  return listerOffres(etat).find((x) => x.cle === cle) || null;
}
