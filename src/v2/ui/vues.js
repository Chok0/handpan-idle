// Vues V2 — fonctions pures qui rendent du HTML à partir du moteur. Les actions passent par
// des attributs data-* (data-acheter, data-assigner, data-retirer…) gérés par main.js.
import * as E from '../../data/v2/economie.js';
import { SUCCES } from '../../data/v2/recit.js';
import { getPattern } from '../engine/moteur.js';
import { getGamme, nomInstrument } from '../engine/instrument.js';
import { pans, duree, esc, PANCOIN } from './format.js';
import { FINITIONS_PAN } from './handpan.js';

// -- Icônes (traits simples, 24×24) — placeholders en attendant les pictos dessinés ---------
const P = {
  marteau: '<path d="M5 7h12l2 4H3z"/><path d="M11 11v10"/>',
  personne: '<circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  equipement: '<path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/>',
  maison: '<path d="M3 20.5h18"/><path d="M4.5 20.5V10L12 4l7.5 6v10.5"/><path d="M9.5 20.5v-5h5v5"/>',
  usine: '<path d="M3 20.5V10l5 3V10l5 3V6h4v14.5z"/><path d="M3 20.5h18"/>',
  case: '<rect x="4" y="6" width="16" height="13" rx="2"/><path d="M9 6V4h6v2"/>',
  pan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="5.5" r="1.2"/><circle cx="17.6" cy="9" r="1.2"/><circle cx="17.6" cy="15" r="1.2"/><circle cx="12" cy="18.5" r="1.2"/><circle cx="6.4" cy="15" r="1.2"/><circle cx="6.4" cy="9" r="1.2"/>',
  tonalite: '<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  metronome: '<path d="M8 21h8l-3-17h-2z"/><path d="M12 15l5-7"/>',
  tempo: '<path d="M4 12h3l2-5 3 10 2-6 2 3h4"/>',
  onde: '<path d="M3 12h2l2-6 3 14 3-11 2.5 6H21"/>',
  pattern: '<path d="M4 18c3-8 5-8 8 0s5 8 8 0"/><circle cx="4" cy="18" r="1.5"/><circle cx="20" cy="18" r="1.5"/>',
  lieu: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  morceau: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  verrou: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
};
export function icone(nom, cls = '') {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[nom] || P.pattern}</svg>`;
}
const ICONE_FAMILLE = {
  'lieu de jeu': 'lieu', déménagement: 'usine', autoclicker: 'marteau', employé: 'personne',
  équipement: 'equipement', emplacement: 'case', gamme: 'pan', tonalité: 'tonalite',
  métronome: 'metronome', tempo: 'tempo', accompagnateur: 'onde',
};
const iconeOffre = (o) => icone(ICONE_FAMILLE[o.famille] || (o.famille.startsWith('pattern') ? 'pattern' : 'case'));

export function iconeObjet(id) {
  if (id === 'metronome') return icone('metronome');
  if (E.ACCOMPAGNATEURS.some((a) => a.id === id)) return icone('onde');
  return icone('pattern');
}

export function nomObjet(id) {
  if (id === 'metronome') return 'Métronome';
  return E.ACCOMPAGNATEURS.find((a) => a.id === id)?.nom || getPattern(id)?.nom || id;
}

function sousTitreObjet(id) {
  if (id === 'metronome') return `frappe en rythme ×${E.METRONOME.bonusEnRythme}`;
  const a = E.ACCOMPAGNATEURS.find((x) => x.id === id);
  if (a) return `+${Math.round(a.bonus * 100)} % en jouant`;
  const p = getPattern(id);
  return p ? `${p.tab.join('-')} · niv. ${p.niveau}` : '';
}

// -- Cartes d'offre ----------------------------------------------------------------------------

function carteOffre(o, stock) {
  const abordable = o.statut === 'dispo' && stock >= o.prix;
  const manque = o.statut === 'dispo' && !abordable ? `il manque ${pans(o.prix - stock)}` : '';
  const verrou = o.statut === 'verrouille' || o.statut === 'max';
  return `<article class="offre offre--${o.statut}${abordable ? ' is-abordable' : ''}${o.renvoie ? ' offre--alerte' : ''}">
    <div class="offre__icone">${verrou ? icone('verrou') : iconeOffre(o)}</div>
    <div class="offre__texte">
      <h4>${esc(o.nom)}${o.possede ? ` <span class="offre__nb">×${o.possede}</span>` : ''}</h4>
      <p>${esc(o.detail)}</p>
      ${o.raison ? `<p class="offre__raison">${esc(o.raison)}</p>` : ''}
    </div>
    ${o.statut === 'possede' ? '<span class="offre__possede">acquis</span>' : `
    <button type="button" class="offre__prix" data-acheter="${esc(o.cle)}" ${abordable ? '' : 'disabled'}
      aria-label="Acheter ${esc(o.nom)} pour ${pans(o.prix)} pans">
      <span>${pans(o.prix)} ${PANCOIN}</span>${manque ? `<small>${manque}</small>` : ''}
    </button>`}
  </article>`;
}

/** Une liste d'offres : disponibles d'abord, puis 2 verrouillées (anticipation), acquis repliés. */
function groupe(titre, offres, stock, { maxVerrouilles = 2 } = {}) {
  if (!offres.length) return '';
  const dispo = offres.filter((o) => o.statut === 'dispo' || o.statut === 'max');
  const verrouilles = offres.filter((o) => o.statut === 'verrouille').slice(0, maxVerrouilles);
  const acquis = offres.filter((o) => o.statut === 'possede');
  if (!dispo.length && !verrouilles.length && !acquis.length) return '';
  return `<section class="groupe">
    <h3>${esc(titre)}</h3>
    ${[...dispo, ...verrouilles].map((o) => carteOffre(o, stock)).join('')}
    ${acquis.length ? `<details class="groupe__acquis"><summary>Déjà acquis (${acquis.length})</summary>${acquis.map((o) => carteOffre(o, stock)).join('')}</details>` : ''}
  </section>`;
}

// -- Boutique ------------------------------------------------------------------------------------

export const RAYONS = [
  { id: 'atelier', nom: 'Atelier' },
  { id: 'conception', nom: 'Conception' },
  { id: 'music', nom: 'Music Shop' },
  { id: 'studio', nom: 'Studio' },
];

export function vueBandeau(moteur) {
  const lieu = E.LIEUX_PROD[moteur.etat.lieuProd];
  return `<div class="bandeau__illu" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="bandeau__texte">
      <p class="bandeau__sur">Votre atelier</p>
      <h2>${esc(lieu.nom)}</h2>
      <p>${esc(lieu.sousTitre)} · ${pans(moteur.productionParSeconde())} ${PANCOIN}/s · hors-ligne ${Math.round(lieu.horsLigne * 100)} %</p>
    </div>`;
}

export function vueRayon(moteur, rayon) {
  const offres = moteur.offres();
  const stock = moteur.etat.pans;
  const de = (f) => offres.filter((o) => o.rayon === rayon && f(o));
  if (rayon === 'atelier') {
    return [
      groupe('Déménager', de((o) => o.famille === 'déménagement'), stock, { maxVerrouilles: 1 }),
      groupe('Autoclickers', de((o) => o.famille === 'autoclicker'), stock),
      groupe('Employés', de((o) => o.famille === 'employé'), stock),
      groupe('Équipements', de((o) => o.famille === 'équipement'), stock),
      groupe('Emplacements du Sac', de((o) => o.famille === 'emplacement'), stock, { maxVerrouilles: 1 }),
    ].join('');
  }
  if (rayon === 'conception') {
    const { gamme, tonalite } = moteur.etat.instrument;
    const g = getGamme(gamme);
    return `<section class="groupe groupe--info">
        <h3>Votre collection</h3>
        <p><strong>${moteur.etat.gammes.length}</strong> gamme${moteur.etat.gammes.length > 1 ? 's' : ''} × <strong>${moteur.etat.tonalites.length}</strong> tonalité${moteur.etat.tonalites.length > 1 ? 's' : ''} · valeur de note ${pans(E.valeurNote(moteur.etat))} ${PANCOIN}</p>
        <p class="muet">Tous vos instruments rapportent pareil : choisissez celui que vous jouez pour la musique (panneau Sac). En main : <strong>${esc(nomInstrument(gamme, tonalite, E.TONALITES))}</strong> — ${esc(g.caractere)}</p>
      </section>
      ${groupe('Gammes', de((o) => o.famille === 'gamme'), stock, { maxVerrouilles: 1 })}
      ${groupe('Tonalités', de((o) => o.famille === 'tonalité'), stock, { maxVerrouilles: 1 })}`;
  }
  if (rayon === 'music') {
    return [
      groupe('Métronome', de((o) => o.famille === 'métronome' || o.famille === 'tempo'), stock),
      groupe("L'orchestre", de((o) => o.famille === 'accompagnateur'), stock),
    ].join('');
  }
  return [1, 2, 3].map((n) => groupe(`Patterns niveau ${n} — ${E.NIVEAUX_PATTERN[n].notes} notes, ×${E.NIVEAUX_PATTERN[n].mult}`, de((o) => o.famille === `pattern niv. ${n}`), stock)).join('')
    + vueRepertoire(moteur);
}

function vueRepertoire(moteur) {
  return `<section class="groupe">
    <h3>Répertoire — morceaux connus</h3>
    <p class="muet">Jouez la suite de patterns, sans pause de plus de ${E.MORCEAU_ENCHAINEMENT_S} s, sur le bon instrument. Morceaux provisoires : les vrais arrivent.</p>
    ${E.MORCEAUX.map((m) => {
      const possedes = m.suite.filter((id) => moteur.etat.patterns.includes(id)).length;
      const instrumentOk = moteur.etat.gammes.includes(m.gamme) && moteur.etat.tonalites.includes(m.tonalite);
      const recharge = Math.max(0, ((moteur.etat.rechargesMorceaux[m.id] || 0) - Date.now()) / 1000);
      return `<article class="offre offre--morceau">
        <div class="offre__icone">${icone('morceau')}</div>
        <div class="offre__texte">
          <h4>${esc(m.nom)}</h4>
          <p>${m.suite.map((id) => esc(getPattern(id)?.nom ?? id)).join(' → ')}</p>
          <p class="offre__raison">${esc(nomInstrument(m.gamme, m.tonalite, E.TONALITES))}${instrumentOk ? '' : ' (pas encore dans votre collection)'} · patterns ${possedes}/${new Set(m.suite).size}
            · ${m.type === 'jeu' ? `gain : ${m.dureeGainS / 60} min de jeu d'un coup` : `atelier ×${m.boost} pendant ${m.dureeS} s`}${recharge ? ` · repos ${duree(recharge)}` : ''}</p>
        </div>
      </article>`;
    }).join('')}
  </section>`;
}

// -- Sac -------------------------------------------------------------------------------------------

export function vueSac(moteur) {
  const e = moteur.etat;
  const inventaire = moteur.inventaire().filter((id) => !e.sac.includes(id));
  const plein = !e.sac.includes(null);
  const prochaines = E.EMPLACEMENTS.slice(e.emplacements - E.EMPLACEMENTS_DEPART).map((prix, i) => ({ numero: e.emplacements + i + 1, prix }));
  const maintenant = Date.now();

  const cases = e.sac.map((id, i) => {
    if (!id) return `<div class="case case--libre"><span>Libre</span></div>`;
    const p = getPattern(id);
    const reste = p ? Math.max(0, (e.recharges[id] || 0) - maintenant) / 1000 : 0;
    return `<button type="button" class="case case--pleine" data-retirer="${i}" aria-label="Retirer ${esc(nomObjet(id))} du Sac">
      ${iconeObjet(id)}<strong>${esc(nomObjet(id))}</strong><small>${esc(sousTitreObjet(id))}${reste ? ` · repos ${Math.ceil(reste)} s` : ''}</small>
    </button>`;
  }).join('') + prochaines.map((c) => `<div class="case case--verrouillee"><span>${c.numero}e emplacement</span><small>${pans(c.prix)} ${PANCOIN} à l'Atelier</small></div>`).join('');

  const gammes = E.GAMMES.filter((g) => e.gammes.includes(g.id));
  const tons = E.TONALITES.filter((t) => e.tonalites.includes(t.id));
  return `
    <section class="sac-bloc">
      <h3>Instrument en main</h3>
      <div class="instrument">
        <label>Gamme <select data-instrument="gamme">${gammes.map((g) => `<option value="${g.id}" ${g.id === e.instrument.gamme ? 'selected' : ''}>${esc(g.nom)}</option>`).join('')}</select></label>
        <label>Tonalité <select data-instrument="tonalite">${tons.map((t) => `<option value="${t.id}" ${t.id === e.instrument.tonalite ? 'selected' : ''}>${esc(t.nom)} (${esc(t.id)})</option>`).join('')}</select></label>
      </div>
      <p class="muet">${esc(getGamme(e.instrument.gamme).collection)} — ${esc(getGamme(e.instrument.gamme).caractere)}</p>
    </section>

    <section class="sac-bloc">
      <h3>Le Sac <span class="muet">${e.sac.filter(Boolean).length}/${e.sac.length}</span></h3>
      <div class="cases">${cases}</div>
      <p class="muet">Touchez un objet du Sac pour le ranger. Patterns, musiciens et métronome multiplient les pans gagnés en jouant.</p>
    </section>

    <section class="sac-bloc">
      <h3>Inventaire</h3>
      ${inventaire.length ? `<div class="inventaire">${inventaire.map((id) => `
        <button type="button" class="objet" data-assigner="${esc(id)}" ${plein ? 'disabled' : ''}>
          ${iconeObjet(id)}<span><strong>${esc(nomObjet(id))}</strong><small>${esc(sousTitreObjet(id))}</small></span>
        </button>`).join('')}</div>${plein ? '<p class="muet">Sac plein : rangez un objet pour en mettre un autre.</p>' : ''}`
        : '<p class="muet">Rien en réserve. Les patterns s\'achètent au Studio, les musiciens au Music Shop.</p>'}
    </section>

    ${e.metronome ? `<section class="sac-bloc">
      <h3>Métronome</h3>
      <div class="tempo">
        <button type="button" class="rond" data-bpm="-5" aria-label="Ralentir">‹</button>
        <span><strong>${e.bpm}</strong> BPM <small>(max ${e.bpmMax})</small></span>
        <button type="button" class="rond" data-bpm="5" aria-label="Accélérer">›</button>
      </div>
      <label class="bascule"><input type="checkbox" data-reglage="metronomeAudible" ${e.reglages.metronomeAudible ? 'checked' : ''}> Tic audible</label>
      ${e.sac.includes('metronome') ? '' : '<p class="muet">Mettez le métronome dans le Sac pour compter les frappes en rythme.</p>'}
    </section>` : ''}

    <section class="sac-bloc">
      <h3>Réglages</h3>
      <label class="bascule"><input type="checkbox" data-reglage="muet" ${e.reglages.muet ? 'checked' : ''}> Couper le son</label>
      <label class="bascule"><input type="checkbox" data-reglage="numeros" ${e.reglages.numeros ? 'checked' : ''}> Numéros de tablature sur le handpan</label>
      <label class="curseur">Finition du handpan <select data-reglage="stylePan">${FINITIONS_PAN.map((f) => `<option value="${f.id}" ${f.id === e.reglages.stylePan ? 'selected' : ''}>${esc(f.nom)}</option>`).join('')}</select></label>
      <label class="curseur">Orchestre <input type="range" min="0" max="1" step="0.05" value="${e.reglages.volumeOrchestre}" data-reglage="volumeOrchestre"></label>
    </section>

    ${e.succes.length ? `<section class="sac-bloc"><h3>Succès</h3><div class="succes">${e.succes.map((id) => `<span class="badge" title="${esc(SUCCES[id]?.texte)}">${esc(SUCCES[id]?.nom ?? id)}</span>`).join('')}</div></section>` : ''}
  `;
}

// -- Panneau de jeu --------------------------------------------------------------------------

/** Le prochain lieu de jeu, s'il en reste un à acheter. */
function prochainSpot(moteur) {
  return moteur.offres().find((o) => o.famille === 'lieu de jeu' && o.statut === 'dispo') || null;
}

/** Vrai quand le prochain lieu de jeu est payable (pastille sur l'onglet Boutique). */
export function spotAbordable(moteur) {
  const s = prochainSpot(moteur);
  return !!s && moteur.etat.pans >= s.prix;
}

/**
 * En tête de la Boutique, sous l'atelier : le prochain lieu de jeu. L'écran de jeu reste
 * dégagé (le décor dit déjà où l'on joue) ; les deux côtés de la double histoire, atelier et
 * spot, se lisent l'un sous l'autre.
 */
export function vueProchainSpot(moteur) {
  const s = prochainSpot(moteur);
  if (!s) return '<p class="spot__fin">Vous jouez au sommet du monde.</p>';
  return `<h3>Prochain spot</h3>${carteOffre(s, moteur.etat.pans)}`;
}

export function vueMacros(moteur, maintenant = Date.now()) {
  const pats = moteur.etat.sac.map(getPattern).filter(Boolean);
  if (!pats.length) return '<p class="macros__vide">Mettez un pattern dans le Sac pour le voir ici.</p>';
  return pats.map((p) => {
    const total = E.NIVEAUX_PATTERN[p.niveau].rechargeS * 1000;
    const reste = Math.max(0, (moteur.etat.recharges[p.id] || 0) - maintenant);
    const pct = reste ? 1 - reste / total : 1;
    return `<button type="button" class="macro${reste ? ' is-recharge' : ''}" data-macro="${p.id}" style="--p:${pct.toFixed(3)}"
        aria-label="${esc(p.nom)} : ${esc(p.tab.join(' '))}. Toucher pour voir les notes.">
      <span class="macro__anneau"></span>
      <strong>${esc(p.nom.replace('*', ''))}</strong>
      <small>${esc(p.tab.join('·'))}</small>
    </button>`;
  }).join('');
}
