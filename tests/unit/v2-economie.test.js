// Équilibrage V2 (proposition) : formules pures et garde-fous de conception.
// Ces tests ne figent pas les nombres (ils bougeront au playtest) mais les PROPRIÉTÉS que
// l'équilibrage doit garder : calendrier tenu, aucun choix dominant dans le Sac, chemin
// artisan faisable mais plus long, équilibre idle ↔ actif pour le joueur de référence.
import { describe, it, expect } from 'vitest';
import * as E from '../../src/data/v2/economie.js';
import { CALENDRIER_MIN, PROFIL_REFERENCE } from '../../src/data/v2/calendrier.js';
import { simuler, PROFILS } from '../simulation/v2/simuler.mjs';

const joueur = PROFILS.equilibre;

describe('Formules V2', () => {
  it('la valeur de note dépend de la collection, pas de l\'instrument joué', () => {
    const etat = E.etatInitial();
    expect(E.valeurNote(etat)).toBe(1);
    etat.gammes.push('amara');
    etat.tonalites.push('E');
    expect(E.valeurNote(etat)).toBeCloseTo(E.MULT_PAR_GAMME * E.MULT_PAR_TONALITE);
  });

  it('les autoclickers dépendent de l\'instrument (valeur de note) mais pas du Sac', () => {
    const etat = E.etatInitial();
    etat.autoclickers.marteau = 10;
    const base = E.productionIdle(etat);
    etat.gammes.push('amara');
    expect(E.productionIdle(etat)).toBeCloseTo(base * E.MULT_PAR_GAMME);
    etat.accompagnateurs.push('shaker');
    etat.sac = ['shaker'];
    expect(E.productionIdle(etat)).toBeCloseTo(base * E.MULT_PAR_GAMME);
  });

  it('les patterns saturent : on ne joue pas plus de notes qu\'on n\'en frappe', () => {
    const tous = E.PATTERNS.map((p) => p.id);
    const mult = E.multPatterns(tous, joueur);
    const plafond = 1 + Math.max(...Object.values(E.NIVEAUX_PATTERN).map((n) => n.mult - 1));
    expect(mult).toBeLessThanOrEqual(plafond);
    expect(E.multPatterns([], joueur)).toBe(1);
    // Un deuxième pattern rapporte, mais moins que le double du premier une fois saturé.
    expect(E.multPatterns(['devotion', 'banana_groove'], joueur)).toBeGreaterThan(E.multPatterns(['devotion'], joueur));
  });

  it('les lieux de production rendent les lieux de jeu moins chers (pont idle → actif)', () => {
    const etat = E.etatInitial();
    const avant = E.coutLieuJeu(etat, 2);
    etat.lieuProd = 1;
    expect(E.coutLieuJeu(etat, 2)).toBeLessThan(avant);
  });

  it('le prix des exemplaires suit 1,15^n', () => {
    expect(E.coutExemplaire(100, 0)).toBe(100);
    expect(E.coutExemplaire(100, 2)).toBe(Math.ceil(100 * 1.15 * 1.15));
  });
});

describe('Garde-fous de l\'équilibrage (simulation)', () => {
  const ref = simuler(PROFIL_REFERENCE.profil, PROFIL_REFERENCE.chemin);
  const artisan = simuler(PROFIL_REFERENCE.profil, 'artisan');

  it('le joueur de référence tient le calendrier cible (±40 %) sur les objets de puissance', () => {
    const horsCalendrier = Object.entries(CALENDRIER_MIN)
      .filter(([cle]) => ref.jalons[cle] !== undefined)
      .filter(([cle, min]) => {
        const ratio = ref.jalons[cle] / (min * 60);
        return ratio < 0.6 || ratio > 1.4;
      })
      .map(([cle]) => cle);
    expect(horsCalendrier).toEqual([]);
    expect(ref.termine).toBe(true);
  });

  it('équilibre idle ↔ actif : entre 25 % et 65 % des ♫ viennent du jeu pour le joueur de référence', () => {
    expect(ref.partActive).toBeGreaterThan(0.25);
    expect(ref.partActive).toBeLessThan(0.65);
  });

  it('le chemin artisan est faisable, plus long, mais pas plus de 3 fois', () => {
    const t = artisan.jalons['jeu:sommet'];
    expect(t).toBeDefined();
    expect(t / ref.jalons['jeu:sommet']).toBeGreaterThan(1.2);
    expect(t / ref.jalons['jeu:sommet']).toBeLessThan(3);
  });

  it('le Sac reste un vrai choix : à 3 h, le meilleur Sac mélange patterns et accompagnateurs', () => {
    const c = ref.controles.find((x) => x.t === 3 * 3600);
    expect(c.sac.patterns).toBeGreaterThan(0);
    expect(c.sac.accompagnateurs).toBeGreaterThan(0);
  });

  it('aucun objet de puissance n\'est mort : tout sauf le contenu musical est acheté', () => {
    const uniques = new Set(ref.achats.filter((a) => !a.repetable).map((a) => a.key));
    const morts = Object.keys(CALENDRIER_MIN)
      .filter((k) => !k.startsWith('pat:'))
      .filter((k) => !uniques.has(k));
    expect(morts).toEqual([]);
  });
});
