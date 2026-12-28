// Gabarits des assets à dessiner (docs/assets-sources/a-dessiner/, npm run v2:gabarits).
import { describe, it, expect } from 'vitest';
import { LIEUX_JEU, LIEUX_PROD } from '../../src/data/v2/economie.js';
import { gabarits } from '../../scripts/v2/generer-gabarits.mjs';
import { lireDecor, masquerCalques, seulementCalque } from '../../scripts/v2/importer-decors.mjs';

const G = gabarits();

describe('Gabarits', () => {
  it('chaque lieu a son décor (sauf la rue, déjà dessinée), chaque atelier son bandeau et sa texture', () => {
    for (const { id } of LIEUX_JEU.slice(1)) expect(G[`decors/${id}.svg`], id).toBeTruthy();
    for (const { id } of LIEUX_PROD) {
      expect(G[`ateliers/${id}-bandeau.svg`], id).toBeTruthy();
      expect(G[`ateliers/${id}-texture.svg`], id).toBeTruthy();
    }
    expect(Object.keys(G).filter((f) => f.startsWith('icones/'))).toHaveLength(53);
    for (const [f, svg] of Object.entries(G)) expect(svg, f).not.toMatch(/undefined|NaN|var\(/);
  });

  it('les décors ont le format du jeu et des repères que l\'import masque', () => {
    for (const [f, svg] of Object.entries(G).filter(([k]) => k.startsWith('decors/'))) {
      const info = lireDecor(svg);
      expect([info.largeur, info.hauteur], f).toEqual([1440, 2340]);
      expect(info.gabarits).toEqual(['gabarit-placeholder', 'gabarit-reperes']);
      expect(new Set(info.calques).size).toBe(info.calques.length);
    }
  });
});

describe('Import d\'un SVG réenregistré par Inkscape', () => {
  const svg = `<svg viewBox="0 0 10 10">
  <g
     inkscape:groupmode="layer"
     id="herbe"
     inkscape:label="Herbe"
     style="display:inline"><g
       inkscape:groupmode="layer"
       id="layer7"><path d="M0 0"/></g></g>
  <g
     inkscape:groupmode="layer"
     id="sol"
     style="display:inline;opacity:1" />
</svg>`;

  it('lit les calques de premier niveau, quel que soit l\'ordre des attributs', () => {
    expect(lireDecor(svg).calques).toEqual(['herbe', 'sol']);
    expect(lireDecor(svg).animes).toEqual(['herbe']);
  });

  it('masque malgré display:inline, et garde les sous-calques du calque isolé', () => {
    expect(masquerCalques(svg, ['herbe'])).toMatch(/id="herbe" display="none"[^>]*style=""/);
    const seul = seulementCalque(svg, 'herbe');
    expect(seul).toMatch(/id="sol" display="none"/);
    expect(seul).not.toMatch(/id="(herbe|layer7)" display/);
  });
});
