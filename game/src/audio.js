// Willowdale Rooftop Garden — all sound, synthesized with WebAudio.
// One clear job: plips, chimes and a gentle plucked melody. No audio files.

const MELODY = [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5]; // scale steps of a pentatonic loop
const BASE_FREQ = 261.63; // middle C

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.melodyTimer = null;
    this.melodyStep = 0;
    this.padNodes = [];
    this.enabled = true;
  }

  // Must be called from a user gesture at least once; safe to call any time.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      this.startMelodyLoop();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!this.ctx || !this.master) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch { /* audio is garnish, never fatal */ }
  }

  plip() { // water droplet
    this.tone(880, 0.16, 'sine', 0.5, 0, 320);
    this.tone(1320, 0.1, 'sine', 0.18, 0.03, 660);
  }

  plant() { // soft thud + rustle
    this.tone(220, 0.12, 'triangle', 0.35, 0, 140);
    this.tone(520, 0.08, 'sine', 0.15, 0.02);
  }

  till() {
    this.tone(160, 0.1, 'square', 0.12, 0, 90);
  }

  chime() { // harvest sparkle
    this.tone(523.25, 0.35, 'sine', 0.4);
    this.tone(659.25, 0.35, 'sine', 0.35, 0.07);
    this.tone(783.99, 0.5, 'sine', 0.35, 0.14);
  }

  coin() {
    this.tone(987.77, 0.12, 'sine', 0.3);
    this.tone(1318.5, 0.22, 'sine', 0.3, 0.08);
  }

  shoo() {
    this.tone(700, 0.12, 'triangle', 0.25, 0, 1100);
  }

  wither() {
    this.tone(330, 0.3, 'sawtooth', 0.08, 0, 180);
  }

  dayChime() {
    this.tone(392, 0.25, 'sine', 0.25);
    this.tone(523.25, 0.4, 'sine', 0.25, 0.12);
  }

  // A slow plucked pentatonic loop, one note every ~0.9 s.
  startMelodyLoop() {
    if (this.melodyTimer || !this.ctx) return;
    const step = () => {
      if (!this.ctx) return;
      const n = MELODY[this.melodyStep % MELODY.length];
      const freq = BASE_FREQ * Math.pow(2, n / 12);
      this.tone(freq, 0.8, 'triangle', 0.10);
      this.tone(freq * 2, 0.5, 'sine', 0.04);
      this.melodyStep++;
    };
    step();
    this.melodyTimer = setInterval(step, 900);
  }

  // Soft pad chord for the current season; called when the season changes.
  setSeasonPad(seasonKey) {
    if (!this.ctx || !this.master) return;
    const chords = {
      spring: [261.63, 329.63, 392.0],
      summer: [293.66, 369.99, 440.0],
      autumn: [246.94, 311.13, 369.99],
      winter: [220.0, 277.18, 329.63],
    };
    const notes = chords[seasonKey] || chords.spring;
    for (const n of this.padNodes) { try { n.stop(); } catch { /* already stopped */ } }
    this.padNodes = [];
    try {
      for (const f of notes) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.value = 0.035;
        osc.connect(gain);
        gain.connect(this.master);
        osc.start();
        this.padNodes.push(osc);
      }
    } catch { /* pad is garnish */ }
  }
}
