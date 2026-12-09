// Handpan V2 : géométrie lue dans l'illustration de l'artisan (docs/assets-sources/pan/).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { CHAMPS, COQUE, FINITIONS, imageFinition } from '../../src/data/v2/disposition-pan.js';
import { ORDRE_CHAMPS } from '../../src/data/v2/numerotation-pan.js';
import { positionsNotes, FINITIONS_PAN } from '../../src/v2/ui/handpan.js';
import { lireGeometrie, supportSousLaCoque } from '../../scripts/v2/importer-pan.mjs';

const SOURCES = 'docs/assets-sources/pan';
const taille = (c) => (c.ext.rx + c.ext.ry) / 2;

describe('Handpan illustré (SVG de l\'artisan)', () => {
  it('la géométrie du jeu est à jour avec le SVG (sinon : npm run v2:pan)', () => {
    const svg = readFileSync(`${SOURCES}/handpan-nitrure.svg`, 'utf8');
    expect(lireGeometrie(svg)).toEqual({ coque: COQUE, champs: CHAMPS });
  });

  it('chaque finition a son SVG source et son image pré-rendue', () => {
    const sources = readdirSync(SOURCES).filter((f) => /^handpan-.*\.svg$/.test(f)).map((f) => f.replace(/^handpan-|\.svg$/g, ''));
    expect(FINITIONS.sort()).toEqual(sources.sort());
    for (const f of FINITIONS) expect(existsSync(imageFinition(f)), f).toBe(true);
    for (const f of FINITIONS_PAN) expect(FINITIONS).toContain(f.id);
    expect(existsSync('ressources/v2/pan/ombre.webp'), 'ombre pré-rendue').toBe(true);
  });

  it('le pan « jeu » est déjà opaque : le jeu ne lui ajoute rien', () => {
    for (const f of FINITIONS) {
      const svg = readFileSync(`${SOURCES}/handpan-${f}.svg`, 'utf8');
      expect(svg, f).toContain('id="fond-opaque"');
      expect(supportSousLaCoque(svg)).toBe(svg);
    }
  });

  it('sans fond opaque (référence v4), un support blanc à la forme du pan', () => {
    const svg = readFileSync(`${SOURCES}/reference/handpan-v4-inox.svg`, 'utf8');
    const decoupe = supportSousLaCoque(svg);
    expect(decoupe).toMatch(/<g id="fond"[^>]*clip-path="url\(#fond-coque\)"><circle [^>]*fill="#fff"/);
    expect(decoupe).toContain('<clipPath id="fond-coque"><circle');
    expect(decoupe).toContain('id="notes"');
  });

  it('10 champs (ding + 9), chacun numéroté une seule fois', () => {
    expect(Object.keys(CHAMPS)).toHaveLength(10);
    expect(ORDRE_CHAMPS).toHaveLength(10);
    expect(new Set(ORDRE_CHAMPS).size).toBe(10);
    expect(ORDRE_CHAMPS[0]).toBe('ding');
    expect(ORDRE_CHAMPS.every((id) => CHAMPS[id])).toBe(true);
  });

  it('chaque champ tient dans la coque, sa fossette dans le champ, sans chevauchement', () => {
    const c = ORDRE_CHAMPS.map((id) => ({ id, ...CHAMPS[id] }));
    for (const { id, ext, int } of c) {
      const d = Math.hypot(ext.x - COQUE.x, ext.y - COQUE.y);
      expect(d + Math.max(ext.rx, ext.ry), id).toBeLessThan(COQUE.rx * 1.02);
      expect(int.rx).toBeLessThan(ext.rx);
    }
    for (let i = 0; i < c.length; i++) {
      for (let j = i + 1; j < c.length; j++) {
        const dist = Math.hypot(c[i].ext.x - c[j].ext.x, c[i].ext.y - c[j].ext.y);
        expect(dist, `${c[i].id}/${c[j].id}`).toBeGreaterThan((taille(c[i]) + taille(c[j])) * 0.95);
      }
    }
  });

  it('numérotation : du plus grand champ (grave) au plus petit (aigu)…', () => {
    const couronne = ORDRE_CHAMPS.slice(1).map((id) => taille(CHAMPS[id]));
    for (let i = 1; i < couronne.length; i++) expect(couronne[i]).toBeLessThanOrEqual(couronne[i - 1] + 1e-9);
  });

  it('… en zigzag : les notes alternent gauche / droite et montent depuis le bas', () => {
    const couronne = ORDRE_CHAMPS.slice(1).map((id) => CHAMPS[id].ext);
    const cotes = couronne.map((c) => Math.sign(c.x - COQUE.x));
    for (let i = 1; i < cotes.length; i++) expect(cotes[i], ORDRE_CHAMPS[i + 1]).toBe(-cotes[i - 1]);
    expect(couronne[0].y).toBeGreaterThan(COQUE.y + COQUE.ry * 0.6); // note 1 : en bas
    expect(couronne[8].y).toBeLessThan(COQUE.y - COQUE.ry * 0.6); // note 9 : en haut
  });

  it('les positions en pixels suivent la taille du pan', () => {
    const p = positionsNotes(400);
    expect(p).toHaveLength(10);
    expect(p[0].ext.x).toBeCloseTo(CHAMPS.ding.ext.x * 400);
  });
});
