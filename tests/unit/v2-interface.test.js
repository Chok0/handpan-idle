// Éléments d'interface V2 dessinés par l'artisan (docs/assets-sources/interface/ →
// npm run v2:interface) : plaque du compteur par métal, pièce Pancoin, symbole ₱, icônes.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { nettoyerSvg, metauxBandeau, COUPES, TRANCHES, PIECES } from '../../scripts/v2/importer-interface.mjs';
import { FINITIONS_PAN, FINITION_DEFAUT, metalPlaque } from '../../src/v2/ui/handpan.js';
import { PANCOIN } from '../../src/v2/ui/format.js';

const SOURCES = 'docs/assets-sources/interface';
const SORTIE = 'ressources/v2/interface';
const sources = readdirSync(SOURCES);

/** Largeur × hauteur d'une image WebP (VP8, VP8L ou VP8X) ou PNG, lue dans l'en-tête. */
function dimensions(fichier) {
  const b = readFileSync(fichier);
  if (b.toString('ascii', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  expect(b.toString('ascii', 0, 4) + b.toString('ascii', 8, 12), fichier).toBe('RIFFWEBP');
  const bloc = b.toString('ascii', 12, 16);
  if (bloc === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (bloc === 'VP8L') {
    const v = b.readUInt32LE(21);
    return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

describe('Interface dessinée', () => {
  it('chaque bandeau est coupé en trois tranches à jour (sinon : npm run v2:interface)', () => {
    const metaux = metauxBandeau(sources);
    expect(metaux).toEqual(['bronze', 'nitrure']);
    for (const metal of metaux) {
      const svg = readFileSync(`${SOURCES}/bandeau_${metal}.svg`, 'utf8');
      const [L, H] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
      const bornes = [0, ...COUPES, L];
      TRANCHES.forEach((t, i) => {
        const f = `${SORTIE}/bandeau-${metal}-${t}.webp`;
        expect(existsSync(f), f).toBe(true);
        expect(dimensions(f), f).toEqual([bornes[i + 1] - bornes[i], H]);
      });
    }
  });

  it('chaque finition du pan a une plaque livrée ; une finition inconnue prend celle par défaut', () => {
    const metaux = metauxBandeau(sources);
    for (const f of FINITIONS_PAN) expect(metaux, f.id).toContain(metalPlaque(f.id));
    expect(metalPlaque('nitrure')).toBe('nitrure');
    expect(metalPlaque('ember')).toBe('bronze');
    expect(metalPlaque('inconnue')).toBe(metalPlaque(FINITION_DEFAUT));
  });

  it('pièces et icônes pré-rendues à leur taille', () => {
    for (const [source, sortie, cote] of PIECES) {
      expect(sources, source).toContain(source);
      expect(dimensions(`${SORTIE}/${sortie}`), sortie).toEqual([cote, cote]);
    }
    expect(dimensions(`${SORTIE}/apple-touch-icon.png`)).toEqual([180, 180]);
  });

  it('le symbole servi au navigateur est la source nettoyée, à jour', () => {
    const servi = readFileSync(`${SORTIE}/pancoin-symbole.svg`, 'utf8');
    expect(servi).toBe(nettoyerSvg(readFileSync(`${SOURCES}/pancoin_symbole.svg`, 'utf8')));
    expect(servi).not.toMatch(/metadata|c2pa/);
    expect(servi).toMatch(/fill="currentColor"/);
  });

  it('nettoyerSvg retire le manifeste et son espace de noms, rien d\'autre', () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" xmlns:c2pa="http://c2pa.org/manifest"><path d="M0 0"/><metadata><c2pa:manifest>AAA</c2pa:manifest></metadata></svg>';
    expect(nettoyerSvg(svg)).toBe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0"/></svg>\n');
  });

  it('le symbole en ligne est décoratif (la somme se lit sans lui)', () => {
    expect(PANCOIN).toMatch(/class="pancoin"/);
    expect(PANCOIN).toMatch(/aria-hidden="true"/);
  });

  it('chaque image d\'interface citée par la feuille de style et la page existe', () => {
    const css = readFileSync('css/v2/jeu.css', 'utf8');
    const html = readFileSync('v2/index.html', 'utf8');
    const cites = [
      ...[...css.matchAll(/url\('\.\.\/\.\.\/(ressources\/v2\/interface\/[^']+)'\)/g)].map((m) => m[1]),
      ...[...html.matchAll(/"\.\.\/(ressources\/v2\/interface\/[^"]+)"/g)].map((m) => m[1]),
    ];
    expect(cites.length).toBeGreaterThanOrEqual(10);
    for (const f of cites) expect(existsSync(f), f).toBe(true);
  });
});
