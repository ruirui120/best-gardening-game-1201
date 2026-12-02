// Willowdale Rooftop Garden — everything drawn on the canvas.
// One clear job: turn a Garden into pixels. Never mutates state.

import {
  BED_COLS, BED_ROWS, CAL_H, CROPS, DAYS_PER_SEASON, END_DAY_BTN, GARDEN, HUD_H, MUTE_BTN,
  PALETTE, PANEL_W, PAUSE_BTN, RESTART_BTN, SEASONS, STAGE_NAMES, START_BTN,
  TOOLS, TOTAL_DAYS, VIEW_H, VIEW_W, bedRect, buyButtonRect, pointInRect,
  seedRowRect, toolButtonRect,
} from './config.js';
import { cropByKey, seasonForDay } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(garden, input, muted) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.drawSky(garden);
    this.drawRooftop(garden);
    this.drawPetals(garden);
    this.drawHud(garden, muted);
    if (garden.phase === 'title') { this.drawTitle(garden); return; }
    this.drawPanel(garden);
    this.drawBeds(garden, input);
    this.drawCalendar(garden);
    this.drawParticles(garden);
    this.drawMessage(garden);
    if (garden.phase === 'playing') {
      this.drawToolInHand(garden, input);
      this.drawTooltip(garden, input);
    }
    if (garden.phase === 'paused') this.drawPaused();
    if (garden.phase === 'ended') this.drawEndScreen(garden);
  }

  // --- backdrop ---
  drawSky(garden) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, garden.season.sky);
    grad.addColorStop(0.55, '#fdf3d0');
    grad.addColorStop(1, '#f7e3b0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // sun / moon
    ctx.fillStyle = garden.season.key === 'winter' ? '#fff8dc' : '#ffd94d';
    ctx.beginPath(); ctx.arc(1150, 110, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.25)';
    ctx.beginPath(); ctx.arc(1150, 110, 52, 0, Math.PI * 2); ctx.fill();
    // drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[180, 90, 1], [520, 60, 0.7], [860, 120, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40 * s, cy + 6, 46 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRooftop(garden) {
    const ctx = this.ctx;
    // distant rooftops
    ctx.fillStyle = '#b98d5f';
    const roofs = [[0, 470, 180, 90], [150, 500, 220, 60], [900, 480, 200, 80], [1080, 505, 200, 55]];
    for (const [x, y, w, h] of roofs) { ctx.fillRect(x, y, w, h); ctx.fillRect(x - 8, y - 14, w + 16, 14); }
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(340, 430, 26, 130); ctx.fillRect(700, 445, 26, 115);
    // rooftop floor
    ctx.fillStyle = '#a97a4e';
    ctx.fillRect(0, 560, VIEW_W, 160);
    ctx.fillStyle = '#96683f';
    for (let x = 0; x < VIEW_W; x += 64) ctx.fillRect(x, 560, 2, 160);
    // railing
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(0, 540, VIEW_W, 6);
    for (let x = 20; x < VIEW_W; x += 60) ctx.fillRect(x, 540, 5, 22);
    // potted flowers at the edges
    this.drawPot(40, 600, '#e23b4e');
    this.drawPot(1240, 600, '#f2b705');
  }

  drawPot(x, y, color) {
    const ctx = this.ctx;
    ctx.fillStyle = '#b5651d';
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 10, y + 22); ctx.lineTo(x - 10, y + 22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(x + dx, y - 6, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.stroke();
  }

  drawPetals(garden) {
    const ctx = this.ctx;
    for (const p of garden.petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.hue;
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // --- HUD ---
  drawHud(garden, muted) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('WILLOWDALE ROOFTOP GARDEN', 18, HUD_H / 2);
    ctx.font = 'bold 19px system-ui, sans-serif';
    const items = [
      `Coins ${garden.coins}`,
      `Day ${Math.min(garden.day, TOTAL_DAYS)}/${TOTAL_DAYS}`,
      garden.season.name,
      `Score ${garden.score}`,
      this.weatherLabel(garden.weather),
    ];
    let x = 470;
    for (const item of items) {
      const w = ctx.measureText(item).width;
      ctx.fillStyle = 'rgba(253,246,227,0.14)';
      roundRect(ctx, x - 10, 12, w + 20, 40, 10); ctx.fill();
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(item, x, HUD_H / 2);
      x += w + 34;
    }
    this.drawSmallButton(MUTE_BTN, muted ? 'Muted' : 'Sound');
    this.drawSmallButton(PAUSE_BTN, garden.phase === 'paused' ? 'Resume' : 'Pause');
  }

  weatherLabel(w) {
    return w === 'rain' ? 'Rain' : w === 'cloudy' ? 'Cloudy' : 'Sunny';
  }

  drawSmallButton(r, label) {
    const ctx = this.ctx;
    ctx.fillStyle = '#4a3626';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
    ctx.textAlign = 'left';
  }

  // --- left panel: seeds, harvests, tools ---
  drawPanel(garden) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, HUD_H, PANEL_W, VIEW_H - HUD_H - CAL_H);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(PANEL_W - 3, HUD_H, 3, VIEW_H - HUD_H - CAL_H);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('SEEDS  ·  click to plant', 16, 96);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('Keys 1–4 pick a seed · + buys one', 16, 114);

    CROPS.forEach((crop, i) => {
      const r = seedRowRect(i);
      const selected = garden.selectedCrop === crop.key;
      ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf4';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
      // crop dot
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(r.x + 22, r.y + 22, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.arc(r.x + 16, r.y + 14, 5, 0, Math.PI * 2); ctx.fill();
      // name + count + cost
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText(crop.name, r.x + 42, r.y + 20);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.fillText(`x${garden.seeds[crop.key] || 0} seeds · ${crop.cost} coins`, r.x + 42, r.y + 38);
      ctx.fillText(crop.blurb, r.x + 42, r.y + 54);
      // buy button
      const b = buyButtonRect(i);
      ctx.fillStyle = garden.coins >= crop.cost ? '#3f9e4d' : '#b8a88f';
      roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', b.x + b.w / 2, b.y + b.h / 2 + 7);
      ctx.textAlign = 'left';
    });

    // harvest inventory
    const hy = 128 + CROPS.length * 70 + 6;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('HARVEST BASKET', 16, hy);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    // two rows of two so two-digit counts never collide
    CROPS.forEach((crop, i) => {
      const n = garden.harvestedByCrop[crop.key] || 0;
      const hx = 16 + (i % 2) * 124;
      const hyy = hy + 18 + Math.floor(i / 2) * 20;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(hx + 8, hyy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(`${crop.short} x${n}`, hx + 20, hyy + 5);
    });
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`Total harvests: ${garden.harvests}  ·  Coins earned: ${garden.coinsEarned}`, 16, hy + 64);

    // tools
    const ty = 508;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('TOOLS  ·  Q W E R', 16, ty - 8);
    TOOLS.forEach((tool, i) => {
      const r = toolButtonRect(i);
      const selected = garden.selectedTool === tool.key;
      ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf4';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
      this.drawToolIcon(tool.key, r.x + r.w / 2, r.y + r.h / 2, 1);
      ctx.fillStyle = PALETTE.inkSoft;
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tool.hotkey, r.x + r.w / 2, r.y + r.h - 6);
      ctx.textAlign = 'left';
    });
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    const tool = TOOLS.find((t) => t.key === garden.selectedTool);
    ctx.fillText(tool ? `${tool.name}: ${tool.hint}` : '', 16, ty + 78, PANEL_W - 32);
    ctx.fillText('Space pauses · N ends the day', 16, ty + 98);
  }

  drawToolIcon(key, cx, cy, scale) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.lineWidth = 2.5;
    if (key === 'trowel') {
      ctx.fillStyle = '#c9ccd4';
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, 2); ctx.lineTo(0, 10); ctx.lineTo(-9, 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a5a33'; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 16); ctx.stroke();
    } else if (key === 'seeds') {
      ctx.fillStyle = '#e8c07a';
      for (const [dx, dy] of [[-6, -4], [5, -6], [0, 4], [-2, 8]]) { ctx.beginPath(); ctx.ellipse(dx, dy, 4, 6, 0.4, 0, Math.PI * 2); ctx.fill(); }
    } else if (key === 'can') {
      this.drawCanShape(0, 0, 1);
    } else if (key === 'basket') {
      ctx.fillStyle = '#b5651d';
      ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(12, -4); ctx.lineTo(9, 12); ctx.lineTo(-9, 12); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a5a33'; ctx.beginPath(); ctx.moveTo(-12, -4); ctx.quadraticCurveTo(0, -18, 12, -4); ctx.stroke();
      ctx.fillStyle = '#e23b4e'; ctx.beginPath(); ctx.arc(-4, -6, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2b705'; ctx.beginPath(); ctx.arc(5, -6, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawCanShape(x, y, s) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // body
    ctx.fillStyle = '#5b8c5a';
    roundRect(ctx, -13, -8, 24, 18, 5); ctx.fill();
    ctx.fillStyle = '#4a7a49';
    ctx.fillRect(-13, -8, 24, 5);
    // handle
    ctx.strokeStyle = '#4a7a49'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-14, 1, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    // spout
    ctx.strokeStyle = '#5b8c5a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(11, -2); ctx.lineTo(22, -10); ctx.stroke();
    // rose head
    ctx.fillStyle = '#7fa8c9';
    ctx.beginPath(); ctx.arc(24, -11, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // --- garden beds ---
  drawBeds(garden, input) {
    const ctx = this.ctx;
    for (let row = 0; row < BED_ROWS; row++) {
      for (let col = 0; col < BED_COLS; col++) {
        const idx = row * BED_COLS + col;
        this.drawBed(garden, idx, bedRect(col, row), input.hoverBed === idx);
      }
    }
    // snails
    for (const s of garden.snails) {
      const r = bedRect(s.bed % BED_COLS, Math.floor(s.bed / BED_COLS));
      this.drawSnail(r.x + r.w - 34, r.y + 22);
    }
    // End Day button (only while a year is in progress)
    if (garden.phase === 'playing' || garden.phase === 'paused') {
      ctx.fillStyle = '#e07b39';
      roundRect(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 10); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`End Day ${garden.day}  ▸  (N)`, END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 26);
      ctx.textAlign = 'left';
    }
  }

  drawBed(garden, idx, r, hovered) {
    const ctx = this.ctx;
    const bed = garden.beds[idx];
    // wooden frame
    ctx.fillStyle = PALETTE.wood;
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12); ctx.fill();
    // soil
    ctx.fillStyle = bed.tilled ? PALETTE.tilled : PALETTE.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 9); ctx.fill();
    if (bed.tilled) {
      ctx.strokeStyle = PALETTE.tilledLight;
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(r.x + 12, r.y + (i * r.h) / 4); ctx.lineTo(r.x + r.w - 12, r.y + (i * r.h) / 4); ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (const [dx, dy] of [[30, 30], [90, 70], [150, 40], [180, 100], [60, 110]]) {
        ctx.beginPath(); ctx.ellipse(r.x + dx, r.y + dy, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (bed.crop) this.drawCrop(bed, r);
    // water bar
    if (bed.crop && !bed.withered) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, r.x + 12, r.y + r.h - 18, r.w - 24, 9, 4); ctx.fill();
      ctx.fillStyle = bed.water > 50 ? '#4da6e8' : bed.water > 20 ? '#e8a54d' : '#e05b4d';
      roundRect(ctx, r.x + 12, r.y + r.h - 18, (r.w - 24) * (bed.water / 100), 9, 4); ctx.fill();
    }
    if (hovered) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11); ctx.stroke();
    }
  }

  drawCrop(bed, r) {
    const ctx = this.ctx;
    const crop = cropByKey(bed.crop);
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 26;
    const stage = bed.withered ? 4 : Math.min(3, Math.floor(bed.progress * 4));
    ctx.save();
    ctx.translate(cx, baseY);
    if (stage === 4) {
      // withered: brown drooping stems
      ctx.strokeStyle = '#8a6a3f'; ctx.lineWidth = 3;
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath(); ctx.moveTo(dx, 0); ctx.quadraticCurveTo(dx + 6, -14, dx + 14, -8); ctx.stroke();
      }
      ctx.fillStyle = '#a8874f';
      ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('WITHERED', 0, -26);
      ctx.restore();
      return;
    }
    if (stage === 0) {
      ctx.fillStyle = crop.fruit;
      for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.arc(dx, -4, 4, 0, Math.PI * 2); ctx.fill(); }
    } else if (stage === 1) {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx, -16); ctx.stroke();
        ctx.fillStyle = crop.leaf;
        ctx.beginPath(); ctx.ellipse(dx - 5, -14, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(dx + 5, -14, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (stage === 2) {
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4;
      for (const dx of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx, -30); ctx.stroke(); }
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, s] of [[-18, -26, 12], [0, -34, 14], [18, -26, 12], [-8, -18, 10], [8, -18, 10]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, s, s * 0.6, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.flower;
      ctx.beginPath(); ctx.arc(0, -40, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      // mature: full plant with fruit
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 5;
      for (const dx of [-22, 0, 22]) { ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx, -34); ctx.stroke(); }
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, s] of [[-24, -30, 16], [0, -42, 18], [24, -30, 16], [-12, -20, 13], [12, -20, 13]]) {
        ctx.beginPath(); ctx.ellipse(dx, dy, s, s * 0.62, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      const fruits = bed.crop === 'moonmelon'
        ? [[-14, -18, 11], [12, -26, 11]]
        : bed.crop === 'starcarrot'
          ? [[-16, -8, 8], [0, -6, 8], [16, -8, 8]]
          : [[-18, -34, 8], [0, -46, 8], [18, -34, 8], [-8, -22, 7], [10, -22, 7]];
      for (const [dx, dy, rad] of fruits) { ctx.beginPath(); ctx.arc(dx, dy, rad, 0, Math.PI * 2); ctx.fill(); }
      if (bed.crop === 'sunpetal') {
        ctx.fillStyle = crop.flower;
        for (const [dx, dy] of [[-18, -34], [0, -46], [18, -34]]) {
          for (let p = 0; p < 6; p++) {
            const a = (p / 6) * Math.PI * 2;
            ctx.beginPath(); ctx.ellipse(dx + Math.cos(a) * 8, dy + Math.sin(a) * 8, 5, 3, a, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      // ready glow
      ctx.strokeStyle = 'rgba(255,217,77,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -26, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7a4e00';
      ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('READY!', 0, -58);
    }
    ctx.restore();
    // stage label
    ctx.fillStyle = 'rgba(46,33,24,0.75)';
    roundRect(ctx, r.x + 8, r.y + 8, 92, 20, 6); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`${crop.short} · ${STAGE_NAMES[stage]}`, r.x + 14, r.y + 22);
  }

  drawSnail(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a86f35'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#8a6a4f';
    ctx.beginPath(); ctx.ellipse(x + 2, y + 10, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6a4f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 6, y - 8); ctx.lineTo(x - 8, y - 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 2, y - 8); ctx.lineTo(x - 3, y - 15); ctx.stroke();
  }

  // --- season calendar strip ---
  drawCalendar(garden) {
    const ctx = this.ctx;
    const y0 = VIEW_H - CAL_H;
    ctx.fillStyle = '#2e2118';
    ctx.fillRect(0, y0, VIEW_W, CAL_H);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('THE YEAR — 20 DAYS', 18, y0 + 20);
    const cellW = 56, gap = 4, startX = 18, cellY = y0 + 30, cellH = 34;
    for (let d = 1; d <= TOTAL_DAYS; d++) {
      const s = seasonForDay(d);
      const x = startX + (d - 1) * (cellW + gap);
      const isCurrent = d === garden.day && garden.phase !== 'ended';
      const isPast = d < garden.day || garden.phase === 'ended';
      ctx.fillStyle = isCurrent ? '#ffffff' : s.color;
      ctx.globalAlpha = isPast && !isCurrent ? 0.45 : 1;
      roundRect(ctx, x, cellY, cellW, cellH, 6); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = isCurrent ? '#2e2118' : '#fff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(d), x + cellW / 2, cellY + 22);
      ctx.textAlign = 'left';
      if (isCurrent) {
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath(); ctx.moveTo(x + cellW / 2 - 8, cellY - 8); ctx.lineTo(x + cellW / 2 + 8, cellY - 8); ctx.lineTo(x + cellW / 2, cellY + 1); ctx.closePath(); ctx.fill();
      }
    }
    // season labels under the cells
    ctx.font = '12px system-ui, sans-serif';
    SEASONS.forEach((s, i) => {
      const x = startX + i * DAYS_PER_SEASON * (cellW + gap);
      ctx.fillStyle = s.color;
      ctx.fillText(`${s.name} (${s.days})`, x, y0 + 74);
    });
  }

  // --- particles, message, tool in hand, tooltip ---
  drawParticles(garden) {
    const ctx = this.ctx;
    for (const p of garden.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawMessage(garden) {
    if (!garden.message || performance.now() > garden.messageUntil) return;
    const ctx = this.ctx;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const w = ctx.measureText(garden.message).width + 32;
    const x = (VIEW_W - w) / 2, y = VIEW_H - CAL_H - 44;
    ctx.fillStyle = 'rgba(46,33,24,0.88)';
    roundRect(ctx, x, y, w, 32, 16); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(garden.message, VIEW_W / 2, y + 17);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  drawToolInHand(garden, input) {
    if (!input.mouse.inside) return;
    const ctx = this.ctx;
    const { x, y } = input.mouse;
    if (garden.selectedTool === 'can') {
      ctx.save();
      ctx.translate(x + 18, y - 14);
      ctx.rotate(-0.25);
      this.drawCanShape(0, 0, 1.6);
      ctx.restore();
      // droplets falling from the spout
      ctx.fillStyle = '#7ec8f0';
      for (const [dx, dy] of [[38, 6], [44, 16], [34, 18]]) {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.save();
      ctx.translate(x + 14, y - 14);
      this.drawToolIcon(garden.selectedTool, 0, 0, 1.1);
      ctx.restore();
    }
    // selected-tool tag near the cursor
    const tool = TOOLS.find((t) => t.key === garden.selectedTool);
    ctx.font = 'bold 12px system-ui, sans-serif';
    const w = ctx.measureText(tool.name).width + 16;
    ctx.fillStyle = 'rgba(46,33,24,0.85)';
    roundRect(ctx, x + 30, y + 18, w, 22, 8); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.fillText(tool.name, x + 38, y + 33);
  }

  drawTooltip(garden, input) {
    const idx = input.hoverBed;
    if (idx < 0 || !input.mouse.inside) return;
    const ctx = this.ctx;
    const bed = garden.beds[idx];
    const lines = [];
    if (!bed.tilled) lines.push('Untilled soil — use the Trowel (Q)');
    else if (!bed.crop) lines.push('Tilled bed — plant a seed (W)');
    else {
      const crop = cropByKey(bed.crop);
      const stage = bed.withered ? 'Withered' : STAGE_NAMES[Math.min(3, Math.floor(bed.progress * 4))];
      lines.push(`${crop.name} — ${stage}`);
      lines.push(`Water ${Math.round(bed.water)}% · ${bed.withered ? 'clear it with the Trowel' : `grows ${garden.growthRate(crop) === 0 ? 'NOT in ' + garden.season.name : garden.growthRate(crop) > 1 ? 'fast in ' + garden.season.name : 'in ' + garden.season.name}`}`);
      if (!bed.withered) lines.push(`Sells for ${crop.sell} coins when mature`);
    }
    if (garden.snails.some((s) => s.bed === idx)) lines.push('A snail is nibbling here — click it!');
    ctx.font = '13px system-ui, sans-serif';
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 24;
    const h = lines.length * 20 + 14;
    let x = input.mouse.x + 20, y = input.mouse.y + 20;
    if (x + w > VIEW_W - 8) x = input.mouse.x - w - 12;
    if (y + h > VIEW_H - CAL_H - 8) y = input.mouse.y - h - 12;
    ctx.fillStyle = 'rgba(46,33,24,0.92)';
    roundRect(ctx, x, y, w, h, 8); ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    lines.forEach((l, i) => ctx.fillText(l, x + 12, y + 22 + i * 20));
  }

  // --- screens ---
  drawTitle(garden) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(46,33,24,0.45)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    // card
    const cw = 860, ch = 536, cx = (VIEW_W - cw) / 2, cy = 88;
    ctx.fillStyle = '#fdf6e3';
    roundRect(ctx, cx, cy, cw, ch, 18); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4;
    roundRect(ctx, cx, cy, cw, ch, 18); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText('WILLOWDALE', VIEW_W / 2, cy + 78);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#3f9e4d';
    ctx.fillText('ROOFTOP GARDEN', VIEW_W / 2, cy + 118);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('A rooftop garden above the clouds. Twenty days, four seasons,', VIEW_W / 2, cy + 158);
    ctx.fillText('one year to grow the best harvest in Willowdale.', VIEW_W / 2, cy + 182);
    // mini garden strip
    const stripY = cy + 210;
    const crops = ['sproutberry', 'sunpetal', 'moonmelon', 'starcarrot'];
    crops.forEach((key, i) => {
      const bx = cx + 60 + i * 200;
      ctx.fillStyle = PALETTE.tilled;
      roundRect(ctx, bx, stripY, 160, 90, 10); ctx.fill();
      const fake = { crop: key, progress: [0.1, 0.45, 0.75, 1][i], withered: false, water: 80 };
      this.drawCrop(fake, { x: bx, y: stripY, w: 160, h: 90 });
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(cropByKey(key).name, bx + 80, stripY + 116);
    });
    // controls
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.font = '15px system-ui, sans-serif';
    const controls = [
      'Click a bed to use the selected tool  ·  Q trowel  ·  W seeds  ·  E can  ·  R basket',
      'Keys 1–4 pick a seed  ·  N ends the day  ·  Space pauses  ·  Click snails to shoo them',
      'Rain waters every bed for free. Crops only grow while watered.',
    ];
    controls.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, cy + 360 + i * 24));
    // start button
    ctx.fillStyle = '#3f9e4d';
    roundRect(ctx, START_BTN.x, START_BTN.y, START_BTN.w, START_BTN.h, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Start the year  ▸', VIEW_W / 2, START_BTN.y + 38);
    ctx.textAlign = 'left';
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(46,33,24,0.55)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    ctx.fillStyle = '#fdf6e3';
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('Paused', VIEW_W / 2, 340);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press Space or P to keep gardening', VIEW_W / 2, 380);
    ctx.textAlign = 'left';
  }

  drawEndScreen(garden) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(46,33,24,0.55)';
    ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
    const cw = 640, ch = 430, cx = (VIEW_W - cw) / 2, cy = 120;
    ctx.fillStyle = '#fdf6e3';
    roundRect(ctx, cx, cy, cw, ch, 18); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4;
    roundRect(ctx, cx, cy, cw, ch, 18); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.font = 'bold 38px system-ui, sans-serif';
    ctx.fillText('The Year Is Done!', VIEW_W / 2, cy + 66);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText('Twenty days above the clouds — here is your harvest.', VIEW_W / 2, cy + 98);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    const best = garden.bestCrop ? cropByKey(garden.bestCrop).name : '—';
    const rows = [
      [`Final Score`, `${garden.score}`],
      [`Harvests`, `${garden.harvests}`],
      [`Coins earned`, `${garden.coinsEarned}`],
      [`Best crop`, best],
    ];
    rows.forEach(([label, value], i) => {
      const y = cy + 150 + i * 44;
      ctx.textAlign = 'left';
      ctx.fillText(label, cx + 90, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = i === 0 ? '#b8860b' : PALETTE.ink;
      ctx.fillText(value, cx + cw - 90, y);
      ctx.fillStyle = PALETTE.ink;
    });
    ctx.textAlign = 'center';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    const verdict = garden.score >= 200 ? 'A legendary rooftop harvest!' : garden.score >= 100 ? 'A fine year in the garden.' : 'A quiet year — try planting faster crops next time.';
    ctx.fillText(verdict, VIEW_W / 2, cy + 340);
    ctx.fillStyle = '#3f9e4d';
    roundRect(ctx, RESTART_BTN.x, RESTART_BTN.y, RESTART_BTN.w, RESTART_BTN.h, 12); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Grow another year  (R)', VIEW_W / 2, RESTART_BTN.y + 36);
    ctx.textAlign = 'left';
  }
}
