// Disposition du handpan mesurée sur le croquis 04 de l'artisan.
import { describe, it, expect } from 'vitest';
import { CHAMPS, COQUE, ORDRE_CHAMPS, champsOrdonnes } from '../../src/data/v2/disposition-pan.js';
import { positionsNotes } from '../../src/v2/ui/handpan.js';

const taille = (c) => (c.ext.rx + c.ext.ry) / 2;

describe('Disposition du handpan (croquis 04)', () => {
  it('10 champs : le ding et une couronne de 9, chacun numéroté une seule fois', () => {
    expect(Object.keys(CHAMPS)).toHaveLength(10);
    expect(ORDRE_CHAMPS).toHaveLength(10);
    expect(new Set(ORDRE_CHAMPS).size).toBe(10);
    expect(ORDRE_CHAMPS[0]).toBe('ding');
    expect(ORDRE_CHAMPS.every((id) => CHAMPS[id])).toBe(true);
  });

  it('chaque champ tient dans la coque, et sa fossette dans le champ', () => {
    for (const { id, ext, int } of champsOrdonnes()) {
      const d = Math.hypot((ext.x - COQUE.x) / COQUE.rx, (ext.y - COQUE.y) / COQUE.ry);
      expect(d + Math.max(ext.rx, ext.ry) / COQUE.rx, id).toBeLessThan(1.02);
      expect(int.rx).toBeLessThan(ext.rx);
      expect(int.ry).toBeLessThan(ext.ry);
    }
  });

  it('les champs ne se chevauchent pas (zones de frappe distinctes)', () => {
    const c = champsOrdonnes();
    for (let i = 0; i < c.length; i++) {
      for (let j = i + 1; j < c.length; j++) {
        const dist = Math.hypot(c[i].ext.x - c[j].ext.x, c[i].ext.y - c[j].ext.y);
        expect(dist, `${c[i].id}/${c[j].id}`).toBeGreaterThan(taille(c[i]) * 0.9 + taille(c[j]) * 0.9);
      }
    }
  });

  it('numérotation proposée : du plus grand champ (grave) au plus petit (aigu)', () => {
    const couronne = champsOrdonnes().slice(1).map(taille);
    for (let i = 1; i < couronne.length; i++) expect(couronne[i]).toBeLessThanOrEqual(couronne[i - 1] + 0.001);
  });

  it('les positions en pixels suivent la taille du pan', () => {
    const p = positionsNotes(400);
    expect(p).toHaveLength(10);
    expect(p[0].ext.x).toBeCloseTo(CHAMPS.ding.ext.x * 400);
  });
});
