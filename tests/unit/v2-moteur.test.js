// Moteur V2 : instrument, reconnaissance des patterns, frappes, achats, Sac, morceaux,
// hors-ligne et migration. Critères « Done si » des phases V2-0 à V2-9 côté moteur.
import { describe, it, expect, beforeEach } from 'vitest';
import * as E from '../../src/data/v2/economie.js';
import { notesInstrument, midiDuDing } from '../../src/v2/engine/instrument.js';
import { creerSuivi, suivreFrappe, expirerAttente, ecartRythme } from '../../src/v2/engine/reconnaissance.js';
import { MoteurV2, getPattern } from '../../src/v2/engine/moteur.js';
import { CLE_SAUVEGARDE, CLE_V1, CLE_ARCHIVE_V1 } from '../../src/v2/engine/etat.js';

class FauxStockage {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}

beforeEach(() => {
  globalThis.localStorage = new FauxStockage();
});

/** Moteur riche, pour tester sans rejouer toute la progression. */
function moteurAvec(pans = 1e15) {
  const m = new MoteurV2({ maintenant: 0 });
  m.etat.pans = pans;
  return m;
}

describe('Instrument 10 notes', () => {
  it('place le ding entre La2 et Sol♯3', () => {
    expect(midiDuDing('A')).toBe(45);
    expect(midiDuDing('G#')).toBe(56);
    expect(midiDuDing('D')).toBe(50);
  });

  it('calcule les 10 notes d\'un D Kurd (ding, 8 champs, cyclope)', () => {
    const notes = notesInstrument('kurd', 'D').map((n) => n.nom);
    expect(notes).toEqual(['D3', 'A3', 'A#3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'A#4']);
    expect(notesInstrument('kurd', 'D').map((n) => n.position)).toEqual(['D', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });

  it('toutes les gammes ont 10 notes strictement montantes', () => {
    for (const g of E.GAMMES) {
      expect(g.intervalles).toHaveLength(10);
      for (let i = 1; i < 10; i++) expect(g.intervalles[i]).toBeGreaterThan(g.intervalles[i - 1]);
    }
  });
});

describe('Reconnaissance des patterns au vol', () => {
  const court = { id: 'court', tab: ['D', 1], niveau: 1, rythme: [1] };
  const long = { id: 'long', tab: ['D', 1, 'D', 3], niveau: 1, rythme: [1, 1, 1] };
  const jouer = (suivi, indices, eligibles, pas = 400) =>
    indices.flatMap((index, i) => suivreFrappe(suivi, { index, t: 1000 + i * pas }, eligibles));

  it('reconnaît Dévotion après quatre dings', () => {
    const devotion = getPattern('devotion');
    expect(jouer(creerSuivi(), [0, 0, 0], [devotion])).toEqual([]);
    expect(jouer(creerSuivi(), [0, 0, 0, 0], [devotion])).toEqual([devotion]);
  });

  it('les mêmes frappes ne paient pas deux fois', () => {
    const devotion = getPattern('devotion');
    expect(jouer(creerSuivi(), [0, 0, 0, 0, 0], [devotion])).toEqual([devotion]);
  });

  it('chevauchement : le plus long l\'emporte, le court est payé si le long échoue', () => {
    expect(jouer(creerSuivi(), [0, 1, 0, 3], [court, long])).toEqual([long]);
    expect(jouer(creerSuivi(), [0, 1, 5], [court, long])).toEqual([court]);
    const s = creerSuivi();
    expect(jouer(s, [0, 1], [court, long])).toEqual([]);
    expect(expirerAttente(s, 1400 + 2000)).toBe(court); // le joueur s'est arrêté
  });

  it('le rythme compte au niveau 2, quel que soit le tempo', () => {
    const vague = getPattern('vague'); // croches, croches, croches, noire…
    const idx = [1, 3, 5, 7, 8, 6, 4, 2];
    const jouerRythme = (unite) => {
      const s = creerSuivi();
      let t = 0;
      const out = [];
      idx.forEach((index, i) => {
        out.push(...suivreFrappe(s, { index, t }, [vague]));
        t += (vague.rythme[i] ?? 1) * unite;
      });
      return out;
    };
    expect(jouerRythme(300)).toEqual([vague]); // lent
    expect(jouerRythme(120)).toEqual([vague]); // rapide
    // Même ordre, mais à intervalles égaux : le rythme est faux.
    const s = creerSuivi();
    const out = idx.flatMap((index, i) => suivreFrappe(s, { index, t: i * 250 }, [vague]));
    expect(out).toEqual([]);
    expect(ecartRythme([0, 100, 200], [1, 1])).toBeCloseTo(0);
  });
});

describe('Moteur : frappes et Sac', () => {
  it('une frappe rapporte exactement la formule de economie.js', () => {
    const m = moteurAvec(0);
    const r = m.frapper(0, 1_000_000);
    expect(r.gain).toBeCloseTo(E.gainFrappe(m.etat));
    expect(m.etat.pans).toBeCloseTo(r.gain);
  });

  it('un accompagnateur assigné change le gain de la frappe suivante', () => {
    const m = moteurAvec();
    const avant = m.gainFrappeLibre();
    expect(m.acheter('acc:shaker').ok).toBe(true); // s'assigne tout seul dans une case libre
    expect(m.etat.sac).toContain('shaker');
    expect(m.gainFrappeLibre()).toBeCloseTo(avant * (1 + E.ACCOMPAGNATEURS[0].bonus));
    m.retirer(m.etat.sac.indexOf('shaker'));
    expect(m.gainFrappeLibre()).toBeCloseTo(avant);
  });

  it('métronome dans le Sac : sur le temps ×2, hors du temps ×1', () => {
    const m = moteurAvec();
    m.acheter('metronome');
    const temps = m.dureeTempsMs();
    const libre = m.gainFrappeLibre(false);
    expect(m.frapper(1, temps * 1000).gain).toBeCloseTo(libre * 2);
    expect(m.frapper(1, temps * 1000 + temps / 2).gain).toBeCloseTo(libre);
  });

  it('un pattern assigné paie son bonus, puis se recharge', () => {
    const m = moteurAvec();
    m.acheter('pat:devotion');
    const t0 = 1_000_000;
    const jouer4 = (t) => [0, 1, 2, 3].map((i) => m.frapper(0, t + i * 500));
    const r = jouer4(t0);
    expect(r[3].patterns).toHaveLength(1);
    expect(r[3].patterns[0].bonus).toBeGreaterThan(0);
    // Pendant la recharge (8 s), le même pattern ne repaie pas.
    expect(jouer4(t0 + 3000).flatMap((x) => x.patterns)).toEqual([]);
    expect(jouer4(t0 + 20_000)[3].patterns).toHaveLength(1);
  });

  it('un emplacement acheté peut rester vide ; le Sac refuse au-delà', () => {
    const m = moteurAvec();
    expect(m.etat.sac).toEqual([null, null]);
    m.acheter('slot:3');
    expect(m.etat.sac).toEqual([null, null, null]);
    ['pat:devotion', 'pat:banana_groove', 'pat:la_balance', 'pat:escalier'].forEach((k) => m.acheter(k));
    expect(m.etat.sac.filter(Boolean)).toHaveLength(3);
    expect(m.assigner('escalier').ok).toBe(false);
  });
});

describe('Moteur : achats et progression', () => {
  it('refuse un achat trop cher ou verrouillé', () => {
    const m = moteurAvec(0);
    expect(m.acheter('jeu:metro')).toMatchObject({ ok: false, raison: 'trop_cher' });
    m.etat.pans = 1e15;
    expect(m.acheter('jeu:plage').ok).toBe(false); // pas avant le terrain vague
    expect(m.acheter('auto:marteau_pneumatique').ok).toBe(false); // pas avant le hangar
  });

  it('chaque objet de economie.js s\'achète à son prix', () => {
    const m = moteurAvec(1e6);
    const offre = m.offres().find((o) => o.cle === 'jeu:metro');
    expect(offre.prix).toBe(E.coutLieuJeu(m.etat, 1));
    m.acheter('jeu:metro');
    expect(m.etat.pans).toBe(1e6 - offre.prix);
    expect(m.etat.lieuJeu).toBe(1);
  });

  it('acheter une gamme ou une tonalité fait jouer le nouvel instrument', () => {
    const m = moteurAvec();
    m.acheter('gamme:amara');
    expect(m.etat.instrument.gamme).toBe('amara');
    m.acheter('ton:E');
    expect(m.etat.instrument).toEqual({ gamme: 'amara', tonalite: 'E' });
    expect(m.choisirInstrument('kurd', 'D').ok).toBe(true);
    expect(m.choisirInstrument('hijaz', 'D').ok).toBe(false); // pas possédée
  });

  it('dark factory : les employés sont renvoyés et deviennent des CNC', () => {
    const m = moteurAvec();
    for (const cle of ['prod:atelier', 'prod:hangar', 'prod:usine']) expect(m.acheter(cle).ok).toBe(true);
    for (let i = 0; i < 4; i++) m.acheter('emp:apprenti');
    expect(E.nbEmployes(m.etat)).toBe(4);
    expect(m.acheter('prod:dark_factory').ok).toBe(true);
    expect(E.nbEmployes(m.etat)).toBe(0);
    expect(m.etat.autoclickers.cnc).toBe(4);
    expect(m.offres().find((o) => o.cle === 'emp:apprenti').statut).toBe('max');
  });

  it('la production idle égale la formule, et le hors-ligne suit le taux du lieu', () => {
    const m = moteurAvec();
    for (let i = 0; i < 3; i++) m.acheter('auto:marteau');
    m.etat.pans = 0;
    m.tick(10, 0);
    expect(m.etat.pans).toBeCloseTo(E.productionIdle(m.etat) * 10);
    m.sauvegarder(0);
    const m2 = new MoteurV2();
    const rapport = m2.charger(3600 * 1000);
    expect(rapport.horsLigne.taux).toBe(E.LIEUX_PROD[0].horsLigne);
    expect(rapport.horsLigne.gain).toBeCloseTo(E.productionIdle(m.etat) * 3600 * 0.1);
  });

  it('rester artisan jusqu\'au dernier lieu de jeu débloque le succès', () => {
    const m = moteurAvec();
    m.acheter('prod:atelier');
    for (const l of E.LIEUX_JEU.slice(1)) expect(m.acheter(`jeu:${l.id}`).ok).toBe(true);
    expect(m.etat.succes).toContain('rester_artisan');
  });
});

describe('Moteur : morceaux connus', () => {
  it('la suite de patterns d\'un morceau sur le bon instrument déclenche son effet', () => {
    const m = moteurAvec();
    m.acheter('slot:3');
    m.acheter('slot:4');
    ['pat:devotion', 'pat:banana_groove', 'pat:la_balance'].forEach((k) => m.acheter(k));
    const avant = m.etat.pans;
    let t = 1_000_000;
    const jouer = (indices) => indices.map((i) => { t += 400; return m.frapper(i, t); });
    jouer([0, 0, 0, 0]); // Dévotion
    jouer([0, 1, 0, 2]); // Banana Groove
    jouer([0, 4, 0, 5]); // La Balance
    const fin = jouer([0, 0, 0, 0]); // Dévotion encore : sa recharge est suspendue (morceau en cours)
    expect(fin[3].morceau).toMatchObject({ id: 'premier_air', type: 'jeu' });
    expect(m.etat.pans - avant).toBeGreaterThan(E.MORCEAUX[0].dureeGainS * m.gainFrappeLibre());
    expect(m.etat.succes).toContain('premier_morceau');
  });
});

describe('Migration V1 → V2', () => {
  it('une partie V1 est mise de côté et le joueur devient pionnier', () => {
    localStorage.setItem(CLE_V1, '{"version":1,"handpans":42}');
    const m = new MoteurV2();
    const rapport = m.charger(0);
    expect(rapport.pionnier).toBe(true);
    expect(m.etat.succes).toContain('pionnier');
    expect(localStorage.getItem(CLE_ARCHIVE_V1)).toContain('42');
    expect(localStorage.getItem(CLE_V1)).not.toBeNull(); // jamais supprimée
    m.sauvegarder(0);
    expect(JSON.parse(localStorage.getItem(CLE_SAUVEGARDE)).version).toBe(2);
  });
});
