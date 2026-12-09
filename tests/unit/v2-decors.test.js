// Décors V2 dessinés par l'artisan (docs/assets-sources/decors/<lieu>.svg → npm run v2:decors).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { DECORS_DESSINES } from '../../src/data/v2/decors-dessines.js';
import { LIEUX_JEU } from '../../src/data/v2/economie.js';
import { DECORS } from '../../src/v2/ui/decors.js';
import { lireDecor, masquerCalques, seulementCalque, CALQUES_ANIMES } from '../../scripts/v2/importer-decors.mjs';

const SOURCES = 'docs/assets-sources/decors';
const sources = readdirSync(SOURCES).filter((f) => f.endsWith('.svg'));

describe('Décors dessinés', () => {
  it('chaque SVG source est un lieu de jeu, importé et à jour (sinon : npm run v2:decors)', () => {
    expect(sources.length).toBeGreaterThan(0);
    const lieux = LIEUX_JEU.map((l) => l.id);
    for (const f of sources) {
      const lieu = f.replace(/\.svg$/, '');
      expect(lieux, f).toContain(lieu);
      const d = DECORS_DESSINES[lieu];
      expect(d, `${lieu} absent de decors-dessines.js`).toBeTruthy();
      const info = lireDecor(readFileSync(`${SOURCES}/${f}`, 'utf8'));
      expect({ l: d.l, h: d.h }).toEqual({ l: info.largeur, h: info.hauteur });
      expect(d.animes.map((a) => a.calque)).toEqual(info.animes);
    }
    expect(Object.keys(DECORS_DESSINES).sort()).toEqual(sources.map((f) => f.replace(/\.svg$/, '')).sort());
  });

  it('les images existent et chaque calque animé tient dans le dessin', () => {
    for (const [lieu, d] of Object.entries(DECORS_DESSINES)) {
      expect(existsSync(d.image), d.image).toBe(true);
      expect(DECORS[lieu], `${lieu} doit garder une entrée (particules) dans DECORS`).toBeTruthy();
      for (const a of d.animes) {
        expect(existsSync(a.image), a.image).toBe(true);
        expect(CALQUES_ANIMES[a.calque]).toBe(a.effet);
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.y).toBeGreaterThanOrEqual(0);
        expect(a.x + a.l).toBeLessThanOrEqual(d.l + 0.5);
        expect(a.y + a.h).toBeLessThanOrEqual(d.h + 0.5);
      }
    }
  });

  it('la rue miteuse : mur, trottoir, plaque d\'égout, et son herbe qui ondule', () => {
    const svg = readFileSync(`${SOURCES}/rue_miteuse.svg`, 'utf8');
    const info = lireDecor(svg);
    expect(info.calques).toEqual(expect.arrayContaining(['couleur', 'trait', 'herbe']));
    expect(info.animes).toEqual(['herbe']);
    // L'herbe est au pied du mur, à droite.
    const [herbe] = DECORS_DESSINES.rue_miteuse.animes;
    expect(herbe.x / info.largeur).toBeGreaterThan(0.6);
    expect((herbe.y + herbe.h) / info.hauteur).toBeCloseTo(0.6, 1); // pied du mur
  });

  it('masquer un calque, ou ne garder que lui', () => {
    const svg = readFileSync(`${SOURCES}/rue_miteuse.svg`, 'utf8');
    expect(masquerCalques(svg, ['herbe'])).toContain('<g id="herbe" display="none"');
    const seul = seulementCalque(svg, 'herbe');
    expect(seul).toContain('<g id="couleur" display="none"');
    expect(seul).toContain('<g id="trait" display="none"');
    expect(seul).not.toContain('<g id="herbe" display="none"');
  });
});
