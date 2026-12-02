// Willowdale Rooftop Garden — bootstrap and game loop.
// One clear job: wire Garden + Input + Renderer + Audio together and run
// requestAnimationFrame. Exposes window.__garden for play-testing.

import { Garden } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { applyShotMode, shotMousePosition } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : (Date.now() % 2147483647);

const garden = new Garden(seed);
const audio = new AudioEngine();
const renderer = new Renderer(canvas);
let muted = false;

const shot = params.get('shot');
const inShot = applyShotMode(garden, params);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

const hooks = {
  onStart() {
    garden.startYear();
    audio.ensure();
    audio.setSeasonPad(garden.season.key);
    audio.dayChime();
    announce('The year has begun. Till a bed, plant a seed, water it.');
  },
  onRestart() {
    garden.restart();
    audio.ensure();
    audio.setSeasonPad(garden.season.key);
    audio.dayChime();
    announce('A new year begins.');
  },
  onPause() {
    if (garden.phase === 'playing') { garden.phase = 'paused'; announce('Paused.'); }
    else if (garden.phase === 'paused') { garden.phase = 'playing'; announce('Resumed.'); }
  },
  onEndDay() {
    const before = garden.season.key;
    const res = garden.endDay();
    if (res === 'ended') { audio.chime(); announce(`The year is done. Final score ${garden.score}.`); }
    else if (res === 'advanced') {
      audio.dayChime();
      if (garden.season.key !== before) audio.setSeasonPad(garden.season.key);
      announce(`Day ${garden.day}, ${garden.season.name}. Weather: ${garden.weather}.`);
    }
  },
  onMute() {
    muted = !muted;
    if (audio.master) audio.master.gain.value = muted ? 0 : 0.35;
  },
};

const input = new Input(canvas, garden, audio, hooks);

if (inShot) {
  const pos = shotMousePosition(shot);
  // park the cursor where the shot needs it (watering can over a bed)
  input.mouse = { ...pos };
}

// Expose for automated play-testing (headless Chrome) — read-only play handle.
window.__garden = garden;
window.__willowdale = { garden, input, audio, hooks };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  garden.tick(dt);
  renderer.draw(garden, input, muted);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
