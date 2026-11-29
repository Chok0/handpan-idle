// Audio V2 — notes du handpan (vrais échantillons Mistral Pans, transposés au plus proche),
// orchestre en drones dans la tonalité de l'instrument, métronome calé sur l'horloge.
// Tout est créé au premier geste du joueur (politique autoplay des navigateurs).

// Échantillons disponibles dans ressources/audio (nom de fichier → MIDI).
const ECHANTILLONS = [
  'A2', 'C3', 'D3', 'E3', 'F3', 'G3', 'Gs3', 'A3', 'As3', 'B3', 'C4', 'Cs4', 'D4', 'Ds4', 'E4',
  'F4', 'Fs4', 'G4', 'Gs4', 'A4', 'As4', 'B4', 'C5', 'D5', 'E5',
];
const PC = { C: 0, Cs: 1, D: 2, Ds: 3, E: 4, F: 5, Fs: 6, G: 7, Gs: 8, A: 9, As: 10, B: 11 };
function midiDeFichier(nom) {
  const m = nom.match(/^([A-G]s?)(\d)$/);
  return 12 * (Number(m[2]) + 1) + PC[m[1]];
}
const ECHANTILLONS_MIDI = ECHANTILLONS.map((f) => ({ fichier: f, midi: midiDeFichier(f) }));

export function echantillonLePlusProche(midi) {
  let best = ECHANTILLONS_MIDI[0];
  for (const e of ECHANTILLONS_MIDI) if (Math.abs(e.midi - midi) < Math.abs(best.midi - midi)) best = e;
  return best;
}

const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export class AudioV2 {
  constructor({ base = '../ressources/audio/' } = {}) {
    this.base = base;
    this.ctx = null;
    this.buffers = new Map();
    this.enCours = new Map();
    this.voix = new Map(); // id d'accompagnateur → { stop() }
    this.cleOrchestre = '';
    this.metroTimer = null;
    this.ext = '.mp3';
  }

  demarrer() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    this.maitre = this.ctx.createGain();
    this.maitre.connect(this.ctx.destination);
    this.busNotes = this.ctx.createGain();
    this.busNotes.connect(this.maitre);
    this.busOrchestre = this.ctx.createGain();
    this.busOrchestre.gain.value = 0.6;
    this.busOrchestre.connect(this.maitre);
    this.busMetro = this.ctx.createGain();
    this.busMetro.gain.value = 0.5;
    this.busMetro.connect(this.maitre);
    try {
      this.ext = document.createElement('audio').canPlayType('audio/flac') ? '.flac' : '.mp3';
    } catch { /* mp3 */ }
  }

  volumes({ muet, volume, volumeOrchestre }) {
    if (!this.ctx) return;
    this.maitre.gain.value = muet ? 0 : volume;
    this.busOrchestre.gain.value = volumeOrchestre;
  }

  async _charger(fichier) {
    if (this.buffers.has(fichier)) return this.buffers.get(fichier);
    if (this.enCours.has(fichier)) return this.enCours.get(fichier);
    const p = (async () => {
      try {
        const r = await fetch(`${this.base}${fichier}${this.ext}`);
        if (!r.ok) throw new Error(r.status);
        const b = await this.ctx.decodeAudioData(await r.arrayBuffer());
        this.buffers.set(fichier, b);
        return b;
      } catch {
        return null;
      } finally {
        this.enCours.delete(fichier);
      }
    })();
    this.enCours.set(fichier, p);
    return p;
  }

  prechargerInstrument(notes) {
    if (!this.ctx) return;
    for (const n of notes) this._charger(echantillonLePlusProche(n.midi).fichier);
  }

  /** Joue une note : échantillon le plus proche, transposé ; repli synthèse s'il manque. */
  note(midi, { velocite = 1 } = {}) {
    if (!this.ctx) return;
    const e = echantillonLePlusProche(midi);
    const buffer = this.buffers.get(e.fichier);
    const t = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.gain.value = 0.9 * velocite;
    g.connect(this.busNotes);
    if (buffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = Math.pow(2, (midi - e.midi) / 12);
      src.connect(g);
      src.start(t);
      return;
    }
    this._charger(e.fichier);
    // Repli : métal frappé synthétique (fondamentale + partiels légèrement inharmoniques).
    [[1, 1], [2.01, 0.35], [3.02, 0.15]].forEach(([mult, amp]) => {
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.frequency.value = freq(midi) * mult;
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.35 * amp * velocite, t + 0.006);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + 1.7);
    });
  }

  // -- Orchestre ---------------------------------------------------------------------------

  /** Démarre/arrête les voix selon le Sac ; les accorde sur le ding de l'instrument. */
  synchroniserOrchestre(idsSac, midiDing, bpm) {
    if (!this.ctx) return;
    const cle = `${midiDing}|${bpm}`;
    const voulues = new Set(idsSac.filter((id) => VOIX[id]));
    if (cle !== this.cleOrchestre) {
      for (const v of this.voix.values()) v.stop();
      this.voix.clear();
      this.cleOrchestre = cle;
    }
    for (const [id, v] of this.voix) {
      if (!voulues.has(id)) { v.stop(); this.voix.delete(id); }
    }
    for (const id of voulues) {
      if (!this.voix.has(id)) this.voix.set(id, VOIX[id](this.ctx, this.busOrchestre, midiDing, bpm));
    }
  }

  // -- Métronome (grille alignée sur l'horloge absolue, comme le moteur) -------------------

  metronome(actif, bpm) {
    if (!this.ctx) return;
    const cle = actif ? bpm : 0;
    if (cle === this.metroCle) return;
    this.metroCle = cle;
    clearTimeout(this.metroTimer);
    if (!actif) return;
    const temps = 60000 / bpm;
    const planifier = () => {
      const now = Date.now();
      const attente = temps - (now % temps);
      this.metroTimer = setTimeout(() => {
        const n = Math.round(Date.now() / temps);
        this._tic(n % 4 === 0);
        planifier();
      }, attente);
    };
    planifier();
  }

  _tic(fort) {
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.value = fort ? 1760 : 1320;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g).connect(this.busMetro);
    o.start(t);
    o.stop(t + 0.06);
  }
}

// ------------------------------------------------------------------------------------------
// Voix de l'orchestre — synthèse Web Audio, en attendant d'éventuels enregistrements.
// Chaque voix renvoie { stop() } et s'accorde sur le ding (tonique) de l'instrument.
// ------------------------------------------------------------------------------------------

function osc(ctx, type, f, dest, gain) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.value = gain;
  o.connect(g).connect(dest);
  o.start();
  return { o, g };
}

function enveloppe(ctx, dest, attaque = 2) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(1, ctx.currentTime + attaque);
  g.connect(dest);
  return g;
}

function arreter(ctx, sortie, noeuds, timers = []) {
  return {
    stop() {
      timers.forEach(clearInterval);
      const t = ctx.currentTime;
      sortie.gain.cancelScheduledValues(t);
      sortie.gain.setValueAtTime(sortie.gain.value, t);
      sortie.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      setTimeout(() => noeuds.forEach((n) => { try { n.stop(); } catch { /* déjà arrêté */ } }), 900);
    },
  };
}

const VOIX = {
  // Didgeridoo : bourdon grave, souffle filtré qui « wah » lentement.
  didgeridoo(ctx, dest, ding) {
    const sortie = enveloppe(ctx, dest, 1.5);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 400;
    filtre.Q.value = 6;
    filtre.connect(sortie);
    const { o } = osc(ctx, 'sawtooth', freq(ding - 12), filtre, 0.18);
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.35;
    lfoG.gain.value = 220;
    lfo.connect(lfoG).connect(filtre.frequency);
    lfo.start();
    return arreter(ctx, sortie, [o, lfo]);
  },

  // Tanpura : cycle pincé quinte–octave–octave–tonique, longues résonances.
  tanpura(ctx, dest, ding) {
    const sortie = enveloppe(ctx, dest, 0.5);
    const cycle = [ding + 7, ding + 12, ding + 12, ding];
    let i = 0;
    const pincer = () => {
      const t = ctx.currentTime;
      const f = freq(cycle[i++ % cycle.length]);
      [[1, 0.12], [2, 0.05], [3, 0.03], [4.01, 0.02]].forEach(([m, a]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f * m;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(a, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
        o.connect(g).connect(sortie);
        o.start(t);
        o.stop(t + 3.3);
      });
    };
    pincer();
    const timer = setInterval(pincer, 1100);
    return arreter(ctx, sortie, [], [timer]);
  },

  // Drone de violoncelle : archet tenu, tonique et quinte, vibrato léger.
  violoncelle(ctx, dest, ding) {
    const sortie = enveloppe(ctx, dest, 3);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 1400;
    filtre.connect(sortie);
    const a = osc(ctx, 'sawtooth', freq(ding - 12), filtre, 0.07);
    const b = osc(ctx, 'sawtooth', freq(ding - 5), filtre, 0.05);
    const vib = ctx.createOscillator();
    const vibG = ctx.createGain();
    vib.frequency.value = 5;
    vibG.gain.value = 1.2;
    vib.connect(vibG);
    vibG.connect(a.o.frequency);
    vibG.connect(b.o.frequency);
    vib.start();
    return arreter(ctx, sortie, [a.o, b.o, vib]);
  },

  // Synthé dark drone : deux scies désaccordées, filtre qui respire très lentement.
  dark_synth(ctx, dest, ding) {
    const sortie = enveloppe(ctx, dest, 4);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 300;
    filtre.Q.value = 4;
    filtre.connect(sortie);
    const a = osc(ctx, 'sawtooth', freq(ding - 24) * 1.003, filtre, 0.09);
    const b = osc(ctx, 'sawtooth', freq(ding - 24) * 0.997, filtre, 0.09);
    const c = osc(ctx, 'square', freq(ding - 12), filtre, 0.03);
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoG.gain.value = 250;
    lfo.connect(lfoG).connect(filtre.frequency);
    lfo.start();
    return arreter(ctx, sortie, [a.o, b.o, c.o, lfo]);
  },

  // Shruti box : anches tonique–quinte–octave, souffle du soufflet.
  shruti(ctx, dest, ding) {
    const sortie = enveloppe(ctx, dest, 3);
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.value = 1800;
    filtre.connect(sortie);
    const souffle = ctx.createGain();
    souffle.gain.value = 0.8;
    souffle.connect(filtre);
    const voix = [0, 7, 12].map((iv) => osc(ctx, 'square', freq(ding + iv - 12), souffle, 0.025));
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 0.18;
    lfoG.gain.value = 0.2;
    lfo.connect(lfoG).connect(souffle.gain);
    lfo.start();
    return arreter(ctx, sortie, [...voix.map((v) => v.o), lfo]);
  },

  // Shaker : bruit filtré en croches, calé sur le tempo.
  shaker(ctx, dest, ding, bpm) {
    const sortie = enveloppe(ctx, dest, 0.2);
    const duree = 0.08;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duree), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    let n = 0;
    const secouer = () => {
      const src = ctx.createBufferSource();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = buf;
      f.type = 'highpass';
      f.frequency.value = 5000;
      g.gain.value = n++ % 2 === 0 ? 0.12 : 0.06;
      src.connect(f).connect(g).connect(sortie);
      src.start();
    };
    const timer = setInterval(secouer, 60000 / bpm / 2);
    return arreter(ctx, sortie, [], [timer]);
  },
};
