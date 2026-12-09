// PanIdle V2 — assemblage : moteur, audio, handpan, décors, panneaux, boucle de jeu.
import * as E from '../data/v2/economie.js';
import { INTRO, PIONNIER, SUCCES } from '../data/v2/recit.js';
import { MoteurV2, getPattern } from './engine/moteur.js';
import { indicesDuPattern } from './engine/reconnaissance.js';
import { nomInstrument } from './engine/instrument.js';
import { AudioV2 } from './audio/audio.js';
import { HandpanV2, metalPlaque } from './ui/handpan.js';
import { monterDecor } from './ui/decors.js';
import { RAYONS, vueBandeau, vueRayon, vueSac, vueProchainSpot, spotAbordable, vueMacros, nomObjet } from './ui/vues.js';
import { pans, duree, esc, PANCOIN } from './ui/format.js';
import { bootDevV2 } from './dev/adaptateur-v2.js';

const $ = (id) => document.getElementById(id);
const reduit = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// Mode dev (`?dev`) : réglages appliqués AVANT le chargement, pour que le crédit hors-ligne
// soit déjà calculé avec eux. Hors mode dev, ne fait rien.
const dev = bootDevV2();
const hooks = dev.hooks; // timeScale : accéléré par le mode dev

const moteur = new MoteurV2();
const rapport = moteur.charger();
const audio = new AudioV2();

// ---------------------------------------------------------------------------------------
// Handpan
// ---------------------------------------------------------------------------------------
const pan = new HandpanV2($('pan'), { surFrappe: frapper });
let cleInstrument = '';

function monterInstrument() {
  const { gamme, tonalite } = moteur.etat.instrument;
  const { numeros, stylePan } = moteur.etat.reglages;
  const cle = `${gamme}|${tonalite}|${numeros}|${stylePan}`;
  if (cle === cleInstrument) return;
  cleInstrument = cle;
  const notes = moteur.notes();
  pan.definirNotes(notes, { numeros, finition: stylePan });
  document.querySelector('.plaque').dataset.metal = metalPlaque(stylePan);
  audio.prechargerInstrument(notes);
  $('instrument-nom').textContent = nomInstrument(gamme, tonalite, E.TONALITES);
}

function frapper(index) {
  demarrerAudio();
  const r = moteur.frapper(index, Date.now());
  audio.note(moteur.notes()[index].midi, { velocite: r.enRythme ? 1 : 0.85 });
  pan.flottant(index, `+${pans(r.gain)}`, { classe: r.enRythme ? 'is-rythme' : '' });
  for (const p of r.patterns) {
    pan.flottant(index, `${getPattern(p.id).nom.replace('*', '')} +${pans(p.bonus)}`, { classe: 'is-pattern' });
  }
  if (r.morceau) annoncerMorceau(r.morceau);
}

let audioDemarre = false;
function demarrerAudio() {
  audio.demarrer();
  if (!audioDemarre && audio.ctx) {
    audioDemarre = true;
    audio.prechargerInstrument(moteur.notes());
  }
}

// ---------------------------------------------------------------------------------------
// Décor du lieu de jeu
// ---------------------------------------------------------------------------------------
let decorCourant = null;
let decorLieu = null;
function monterDecorLieu() {
  const id = E.LIEUX_JEU[moteur.etat.lieuJeu].id;
  if (id === decorLieu) return;
  decorLieu = id;
  decorCourant?.arreter();
  decorCourant = monterDecor($('decor'), id, { mouvementReduit: reduit });
}

// ---------------------------------------------------------------------------------------
// Panneaux (carrousel sur mobile, côte à côte sur grand écran)
// ---------------------------------------------------------------------------------------
const conteneur = $('panneaux');
const panneaux = { sac: $('panneau-sac'), jeu: $('panneau-jeu'), boutique: $('panneau-boutique') };
let panneauActif = 'jeu';

function allerA(nom, { doux = true } = {}) {
  const el = panneaux[nom];
  conteneur.scrollTo({ left: el.offsetLeft - conteneur.offsetLeft, behavior: doux && !reduit ? 'smooth' : 'auto' });
  marquerActif(nom);
}
function marquerActif(nom) {
  panneauActif = nom;
  document.querySelectorAll('[data-panneau]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.panneau === nom)));
}
document.querySelector('.onglets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-panneau]');
  if (b) allerA(b.dataset.panneau);
});
if (typeof IntersectionObserver !== 'undefined') {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) marquerActif(en.target.id.replace('panneau-', ''));
  }, { root: conteneur, threshold: 0.6 });
  Object.values(panneaux).forEach((p) => io.observe(p));
}
requestAnimationFrame(() => allerA('jeu', { doux: false }));

// ---------------------------------------------------------------------------------------
// Rendu des vues (seulement si le HTML a changé : garde focus et état des <details>)
// ---------------------------------------------------------------------------------------
let rayon = 'atelier';
const dernierHtml = new Map();
function poser(el, html) {
  if (dernierHtml.get(el) === html) return;
  // Ne pas réécrire un panneau pendant que le joueur manipule un champ dedans.
  const actif = document.activeElement;
  if (actif && el.contains(actif) && /SELECT|INPUT/.test(actif.tagName)) return;
  const ouverts = [...el.querySelectorAll('details[open] > summary')].map((s) => s.textContent);
  dernierHtml.set(el, html);
  el.innerHTML = html;
  el.querySelectorAll('details > summary').forEach((s) => { if (ouverts.includes(s.textContent)) s.parentElement.open = true; });
}

function rendreRayons() {
  poser($('rayons'), RAYONS.map((r) => `<button type="button" role="tab" data-rayon="${r.id}" aria-selected="${r.id === rayon}">${r.nom}</button>`).join(''));
}

const ongletBoutique = document.querySelector('.onglets [data-panneau="boutique"]');
function rendre() {
  const lieuProd = E.LIEUX_PROD[moteur.etat.lieuProd].id;
  const classe = `panneau panneau--boutique theme-${lieuProd}`;
  if (panneaux.boutique.className !== classe) panneaux.boutique.className = classe;
  poser($('bandeau'), vueBandeau(moteur));
  rendreRayons();
  poser($('rayon'), vueRayon(moteur, rayon));
  poser($('sac'), vueSac(moteur));
  poser($('spot'), vueProchainSpot(moteur));
  ongletBoutique.classList.toggle('a-signal', spotAbordable(moteur));
  monterInstrument();
  monterDecorLieu();
}

function rendreMacros() {
  poser($('macros'), vueMacros(moteur));
}

// ---------------------------------------------------------------------------------------
// Actions (délégation)
// ---------------------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const achat = e.target.closest('[data-acheter]');
  if (achat && !achat.disabled) return acheter(achat.dataset.acheter);
  const ray = e.target.closest('[data-rayon]');
  if (ray) {
    rayon = ray.dataset.rayon;
    $('rayon').scrollTop = 0;
    return rendre();
  }
  const ass = e.target.closest('[data-assigner]');
  if (ass && !ass.disabled) {
    moteur.assigner(ass.dataset.assigner);
    return apresAction();
  }
  const ret = e.target.closest('[data-retirer]');
  if (ret) {
    moteur.retirer(Number(ret.dataset.retirer));
    return apresAction();
  }
  const bpm = e.target.closest('[data-bpm]');
  if (bpm) {
    moteur.regler('bpm', moteur.etat.bpm + Number(bpm.dataset.bpm));
    return apresAction();
  }
  const macro = e.target.closest('[data-macro]');
  if (macro) return montrerPattern(macro.dataset.macro);
});

document.addEventListener('change', (e) => {
  const inst = e.target.closest('[data-instrument]');
  if (inst) {
    const sel = (k) => document.querySelector(`[data-instrument="${k}"]`).value;
    const r = moteur.choisirInstrument(sel('gamme'), sel('tonalite'));
    if (r.retires?.length) toast(`Retirés du Sac (incompatibles) : ${r.retires.map(nomObjet).join(', ')}`);
    inst.blur();
    return apresAction();
  }
  const reg = e.target.closest('[data-reglage]');
  if (reg) {
    const valeur = reg.type === 'checkbox' ? reg.checked : reg.tagName === 'SELECT' ? reg.value : Number(reg.value);
    moteur.regler(reg.dataset.reglage, valeur);
    if (reg.type === 'checkbox' || reg.tagName === 'SELECT') reg.blur();
    apresAction();
  }
});

function apresAction() {
  moteur.sauvegarder();
  rendre();
  rendreMacros();
}

async function acheter(cle) {
  const offre = moteur.offres().find((o) => o.cle === cle);
  if (offre?.renvoie) {
    const ok = await confirmer('Passer à la dark factory ?',
      `Tous vos employés (${E.nbEmployes(moteur.etat)}) seront renvoyés et remplacés par des CNC. L'usine tournera seule, la nuit aussi. Il n'y a pas de retour en arrière.`,
      'Automatiser', 'Garder mes employés');
    if (!ok) return;
  }
  const r = moteur.acheter(cle);
  if (!r.ok) return;
  demarrerAudio();
  apresAction();
}

/** Guide lumineux : les notes du pattern s'allument dans l'ordre, au tempo, sans son. */
function montrerPattern(id) {
  const p = getPattern(id);
  if (!p) return;
  const temps = 60000 / moteur.etat.bpm;
  pan.illuminer(indicesDuPattern(p), p.rythme.map((r) => r * temps));
}

// ---------------------------------------------------------------------------------------
// Annonces : toasts, modales
// ---------------------------------------------------------------------------------------
function toast(html, { classe = '', ms = 4200 } = {}) {
  const t = document.createElement('div');
  t.className = `toast ${classe}`;
  t.innerHTML = html;
  t.title = 'Toucher pour fermer';
  t.addEventListener('click', () => t.remove());
  $('toasts').prepend(t);
  setTimeout(() => t.classList.add('is-parti'), ms);
  setTimeout(() => t.remove(), ms + 400);
}

function annoncerMorceau(m) {
  if (m.enRecharge) return toast(`<strong>${esc(m.nom)}</strong> — déjà joué il y a peu, le public reprend son souffle.`);
  const effet = m.type === 'jeu' ? `+${pans(m.gain)} ${PANCOIN}` : `l'atelier tourne ×${m.boost} pendant ${m.dureeS} s`;
  toast(`<strong>Morceau : ${esc(m.nom)}</strong><br>${effet}`, { classe: 'toast--morceau', ms: 6000 });
}

function traiterEvenements() {
  for (const ev of moteur.lireEvenements()) {
    if (ev.type === 'lieu-jeu') toast(`<strong>${esc(ev.nom)}</strong><br>${esc(ev.texte)}`, { classe: 'toast--lieu', ms: 5000 });
    if (ev.type === 'lieu-prod') toast(`<strong>${esc(ev.nom)}</strong><br>${esc(ev.texte)}`, { classe: 'toast--prod', ms: 5000 });
    if (ev.type === 'succes') toast(`<strong>Succès : ${esc(SUCCES[ev.id]?.nom ?? ev.id)}</strong><br>${esc(SUCCES[ev.id]?.texte ?? '')}`, { classe: 'toast--succes', ms: 6000 });
  }
}

let resoudreModale = null;
function modale(titre, texte, ok, annuler = null, { piece = false } = {}) {
  $('modale-piece').hidden = !piece;
  $('modale-titre').textContent = titre;
  $('modale-texte').textContent = texte;
  $('modale-ok').textContent = ok;
  let btnAnnuler = $('modale-annuler');
  if (annuler) {
    if (!btnAnnuler) {
      btnAnnuler = document.createElement('button');
      btnAnnuler.id = 'modale-annuler';
      btnAnnuler.type = 'button';
      btnAnnuler.className = 'bouton bouton--second';
      $('modale-ok').after(btnAnnuler);
      btnAnnuler.addEventListener('click', () => fermerModale(false));
    }
    btnAnnuler.textContent = annuler;
    btnAnnuler.hidden = false;
  } else if (btnAnnuler) btnAnnuler.hidden = true;
  $('modale').hidden = false;
  $('modale-ok').focus();
  return new Promise((r) => { resoudreModale = r; });
}
function fermerModale(v) {
  $('modale').hidden = true;
  resoudreModale?.(v);
  resoudreModale = null;
}
$('modale-ok').addEventListener('click', () => {
  demarrerAudio();
  fermerModale(true);
});
const confirmer = (t, x, ok, non) => modale(t, x, ok, non);

async function accueil() {
  if (rapport.pionnier) await modale(PIONNIER.titre, PIONNIER.texte, PIONNIER.cta);
  if (!moteur.etat.recit.introVue) {
    await modale(INTRO.titre, INTRO.texte, INTRO.cta);
    moteur.etat.recit.introVue = true;
    moteur.sauvegarder();
  } else if (rapport.horsLigne) {
    const h = rapport.horsLigne;
    await modale("L'atelier a tourné sans vous",
      `Absence de ${duree(h.absenceS)}${h.absenceS > h.crediteS ? ` (comptée ${duree(h.crediteS)})` : ''} : ${pans(h.gain)} handpans fabriqués, à ${Math.round(h.taux * 100)} % du rythme de l'atelier.`,
      'Récupérer', null, { piece: true });
  }
}

// ---------------------------------------------------------------------------------------
// Boucle de jeu : simulation 10 Hz, affichage 60 Hz, vues 4 Hz
// ---------------------------------------------------------------------------------------
let derniereSim = performance.now();
let derniereVue = 0;
let derniereMacro = 0;

function synchroniserAudio() {
  if (!audio.ctx) return;
  const e = moteur.etat;
  audio.volumes(e.reglages);
  audio.synchroniserOrchestre(e.sac.filter(Boolean).map((id) => E.ACCOMPAGNATEURS.find((a) => a.id === id)?.son).filter(Boolean),
    moteur.notes()[0].midi, e.bpm);
  audio.metronome(e.sac.includes('metronome') && e.reglages.metronomeAudible, e.bpm);
}

function boucle(t) {
  if (t - derniereSim >= 100) {
    moteur.tick(((t - derniereSim) / 1000) * hooks.timeScale, Date.now());
    derniereSim = t;
    traiterEvenements();
    synchroniserAudio();
  }
  $('compteur').textContent = pans(moteur.etat.pans);
  $('rythme').textContent = `${pans(moteur.productionParSeconde())} /s`;

  const led = $('metro-led');
  const metro = moteur.etat.sac.includes('metronome');
  led.hidden = !metro;
  if (metro) led.classList.toggle('is-temps', moteur.estEnRythme(Date.now()));

  const boost = moteur.multBoostAtelier();
  const elBoost = $('boost');
  elBoost.hidden = boost === 1;
  if (boost !== 1) elBoost.textContent = `Atelier ×${boost} — ${Math.ceil((moteur.etat.boostAtelier.jusqua - Date.now()) / 1000)} s`;

  if (t - derniereVue > 250) {
    rendre();
    derniereVue = t;
  }
  if (t - derniereMacro > 200) {
    rendreMacros();
    derniereMacro = t;
  }
  requestAnimationFrame(boucle);
}

rendre();
rendreMacros();
requestAnimationFrame(boucle);
accueil();

document.addEventListener('pointerdown', () => demarrerAudio(), { once: true });
window.addEventListener('beforeunload', () => moteur.sauvegarder());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') moteur.sauvegarder();
});

// Exposé pour les tests e2e et le mode dev.
window.PanIdleV2 = { moteur, hooks, audio, E, allerA };

if (dev.enabled) {
  Promise.all([import('../dev/panel.js'), import('./dev/adaptateur-v2.js')]).then(([{ mountDevPanel }, { adaptateurV2 }]) => {
    const h = rapport.horsLigne;
    window.PanIdleV2.devPanel = mountDevPanel({
      engine: moteur,
      hooks,
      offlineReport: h ? { cappedSeconds: h.crediteS, earned: h.gain } : null,
      overrides: dev.overrides,
      adapter: adaptateurV2(moteur),
    });
  });
}
