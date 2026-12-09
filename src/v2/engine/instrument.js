// Instrument V2 : une gamme (structure d'intervalles) jouée dans une tonalité (note du ding).
// Pur : calcule les notes réelles (nom + octave + numéro MIDI) des 10 champs de l'instrument.
import { GAMMES } from '../../data/v2/economie.js';

const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const NOMS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// Le ding se place entre La2 et Sol♯3 : registre usuel des dings de handpan.
const DING_MIN_MIDI = 45; // A2

/** Étiquettes de tablature des 10 champs : ding, puis couronne de 9 notes du grave à l'aigu. */
export const POSITIONS = ['D', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function midiDuDing(tonalite) {
  const pc = PC[tonalite];
  if (pc === undefined) throw new Error(`Tonalité inconnue : ${tonalite}`);
  let midi = 12 * 4 + pc; // octave 3 (C3 = 48)
  while (midi < DING_MIN_MIDI) midi += 12;
  while (midi >= DING_MIN_MIDI + 12) midi -= 12;
  return midi;
}

export function nomDeNote(midi) {
  return `${NOMS[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

export function getGamme(id) {
  const g = GAMMES.find((x) => x.id === id);
  if (!g) throw new Error(`Gamme inconnue : ${id}`);
  return g;
}

/** Les 10 notes de l'instrument : [{ position, nom, midi }], index 0 = ding, 1-9 = couronne. */
export function notesInstrument(gammeId, tonalite) {
  const ding = midiDuDing(tonalite);
  return getGamme(gammeId).intervalles.map((iv, i) => ({
    position: POSITIONS[i],
    midi: ding + iv,
    nom: nomDeNote(ding + iv),
  }));
}

/** Index de note (0-9) d'un élément de tablature ('D' ou 1-9). */
export function indexDePosition(pos) {
  return pos === 'D' ? 0 : Number(pos);
}

/** Nom lisible : « Kurd en Ré (D) ». */
export function nomInstrument(gammeId, tonaliteId, tonalites) {
  const t = tonalites.find((x) => x.id === tonaliteId);
  return `${getGamme(gammeId).nom} en ${t ? t.nom : tonaliteId}`;
}
