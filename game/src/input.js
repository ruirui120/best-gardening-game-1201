// Willowdale Rooftop Garden — mouse and keyboard input.
// One clear job: turn pointer/key events into game actions via the Garden.

import {
  BED_COLS, BED_ROWS, CROPS, END_DAY_BTN, MUTE_BTN, PAUSE_BTN, RESTART_BTN,
  START_BTN, bedRect, buyButtonRect, pointInRect, seedRowRect, toolButtonRect,
} from './config.js';

export class Input {
  constructor(canvas, garden, audio, hooks) {
    this.canvas = canvas;
    this.garden = garden;
    this.audio = audio;
    this.hooks = hooks; // { onEndDay, onStart, onRestart, onPause, onMute }
    this.mouse = { x: 640, y: 360, inside: false };
    this.hoverBed = -1;
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointerleave', () => { this.mouse.inside = false; this.hoverBed = -1; });
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('blur', () => { this.hoverBed = -1; });
  }

  toLogical(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (this.canvas.width / r.width),
      y: (e.clientY - r.top) * (this.canvas.height / r.height),
    };
  }

  onMove(e) {
    const p = this.toLogical(e);
    this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.inside = true;
    this.hoverBed = this.bedIndexAt(p.x, p.y);
  }

  bedIndexAt(x, y) {
    if (this.garden.phase !== 'playing') return -1;
    for (let row = 0; row < BED_ROWS; row++) {
      for (let col = 0; col < BED_COLS; col++) {
        if (pointInRect(x, y, bedRect(col, row))) return row * BED_COLS + col;
      }
    }
    return -1;
  }

  onDown(e) {
    e.preventDefault();
    this.audio.ensure();
    const p = this.toLogical(e);
    this.mouse.x = p.x; this.mouse.y = p.y;
    const g = this.garden;

    if (g.phase === 'title') {
      if (pointInRect(p.x, p.y, START_BTN)) this.hooks.onStart();
      return;
    }
    if (g.phase === 'ended') {
      if (pointInRect(p.x, p.y, RESTART_BTN)) this.hooks.onRestart();
      return;
    }
    if (g.phase === 'paused') {
      if (pointInRect(p.x, p.y, PAUSE_BTN)) this.hooks.onPause();
      return;
    }

    // playing: HUD buttons first
    if (pointInRect(p.x, p.y, PAUSE_BTN)) { this.hooks.onPause(); return; }
    if (pointInRect(p.x, p.y, MUTE_BTN)) { this.hooks.onMute(); return; }
    if (pointInRect(p.x, p.y, END_DAY_BTN)) { this.hooks.onEndDay(); return; }

    // snail shooing beats everything on a bed
    const bedIdx = this.bedIndexAt(p.x, p.y);
    if (bedIdx >= 0) {
      if (g.shooSnailAt(bedIdx)) {
        this.audio.shoo();
        const r = bedRect(bedIdx % BED_COLS, Math.floor(bedIdx / BED_COLS));
        g.burstSparkle(r.x + r.w / 2, r.y + 30, '#ffd94d');
        g.say('Shooed! The snail scuttles off the roof.');
        return;
      }
    }

    // seed rows: select crop, or the + button buys one
    for (let i = 0; i < CROPS.length; i++) {
      if (pointInRect(p.x, p.y, buyButtonRect(i))) {
        if (g.buySeed(CROPS[i].key)) { this.audio.coin(); g.say(`Bought 1 ${CROPS[i].name} seed.`); }
        else g.say('Not enough coins for that seed.');
        return;
      }
      if (pointInRect(p.x, p.y, seedRowRect(i))) {
        g.selectedCrop = CROPS[i].key;
        g.selectedTool = 'seeds';
        this.audio.plant();
        return;
      }
    }

    // tool buttons
    const tools = ['trowel', 'seeds', 'can', 'basket'];
    for (let i = 0; i < tools.length; i++) {
      if (pointInRect(p.x, p.y, toolButtonRect(i))) {
        g.selectedTool = tools[i];
        this.audio.plant();
        return;
      }
    }

    // beds: use the selected tool
    if (bedIdx >= 0) this.useToolOnBed(bedIdx);
  }

  useToolOnBed(bedIdx) {
    const g = this.garden;
    const bed = g.beds[bedIdx];
    const r = bedRect(bedIdx % BED_COLS, Math.floor(bedIdx / BED_COLS));
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (g.selectedTool === 'trowel') {
      const res = g.tillBed(bed);
      if (res === 'tilled') { this.audio.till(); g.burstSparkle(cx, cy + 20, '#c9a06a'); }
      else if (res === 'cleared') { this.audio.till(); g.say('Cleared the withered crop.'); }
    } else if (g.selectedTool === 'seeds') {
      const res = g.plantBed(bed);
      if (res === 'planted') { this.audio.plant(); g.burstSparkle(cx, cy, '#9fe870'); g.say('Planted! Keep it watered to grow.'); }
      else if (res === 'no-seed') g.say('No seeds of that kind left — buy more below.');
      else if (res === 'refused') g.say('This crop refuses to grow in this season.');
      else if (!bed.tilled) g.say('Till the bed with the trowel first.');
    } else if (g.selectedTool === 'can') {
      const res = g.waterBed(bed);
      if (res === 'watered') { this.audio.plip(); g.burstWater(cx, cy - 10); }
      else if (res === 'full') g.say('That bed is already soaked.');
      else g.say('Nothing planted here to water.');
    } else if (g.selectedTool === 'basket') {
      const res = g.harvestBed(bed);
      if (res === 'harvested') { this.audio.chime(); this.audio.coin(); g.burstSparkle(cx, cy, '#ffd94d'); g.say('Harvested! Coins in the basket.'); }
      else if (res === 'not-ready') g.say('Not mature yet — keep watering.');
      else g.say('Nothing to harvest here.');
    }
  }

  onKey(e) {
    const g = this.garden;
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'p') {
      e.preventDefault();
      if (g.phase === 'playing' || g.phase === 'paused') this.hooks.onPause();
      return;
    }
    if (g.phase === 'ended' && k === 'r') { this.hooks.onRestart(); return; }
    if (g.phase === 'title' && (k === 'enter' || k === ' ')) { this.hooks.onStart(); return; }
    if (g.phase !== 'playing') return;
    if (k >= '1' && k <= '4') {
      g.selectedCrop = CROPS[Number(k) - 1].key;
      g.selectedTool = 'seeds';
      this.audio.ensure();
      return;
    }
    const toolKeys = { q: 'trowel', w: 'seeds', e: 'can', r: 'basket' };
    if (toolKeys[k]) { g.selectedTool = toolKeys[k]; this.audio.ensure(); return; }
    if (k === 'n') { this.hooks.onEndDay(); return; }
    if (k === 'm') { this.hooks.onMute(); return; }
  }
}
