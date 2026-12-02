// Willowdale Rooftop Garden — game state and rules.
// One clear job: beds, crops, water, days, seasons, weather, snails, coins.
// Rendering never mutates this; input calls these methods.

import { BED_COLS, BED_ROWS, CROPS, DAYS_PER_SEASON, SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS } from './config.js';
import { Rng } from './random.js';

export function seasonForDay(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function cropByKey(key) {
  return CROPS.find((c) => c.key === key);
}

export function newBed() {
  return { tilled: false, crop: null, progress: 0, water: 0, dryDays: 0, withered: false };
}

export class Garden {
  constructor(seed) {
    this.rng = new Rng(seed);
    this.day = 1;
    this.coins = START_COINS;
    this.coinsEarned = 0;
    this.harvests = 0;
    this.harvestedByCrop = {};
    this.seeds = { ...START_SEEDS };
    this.beds = [];
    for (let i = 0; i < BED_COLS * BED_ROWS; i++) this.beds.push(newBed());
    this.weather = this.rollWeather();
    this.snails = []; // { bed, nibble }
    this.selectedCrop = 'sproutberry';
    this.selectedTool = 'can';
    this.phase = 'title'; // title | playing | paused | ended
    this.message = '';
    this.messageUntil = 0;
    this.bestCrop = null;
    this.particles = [];
    this.petals = [];
    for (let i = 0; i < 26; i++) this.petals.push(this.spawnPetal(true));
  }

  get season() { return seasonForDay(this.day); }
  get score() { return this.coinsEarned + this.harvests; }
  get daysLeftInSeason() { return DAYS_PER_SEASON - ((this.day - 1) % DAYS_PER_SEASON); }

  rollWeather() {
    const r = this.rng.float();
    if (r < 0.22) return 'rain';
    if (r < 0.52) return 'cloudy';
    return 'sunny';
  }

  spawnPetal(anywhere) {
    return {
      x: this.rng.float() * 1280,
      y: anywhere ? this.rng.float() * 720 : -12,
      size: 3 + this.rng.float() * 5,
      speed: 0.25 + this.rng.float() * 0.5,
      drift: this.rng.float() * 0.6 - 0.3,
      hue: this.rng.pick(['#ff9fb2', '#ffd94d', '#ffffff', '#ffb37a']),
      spin: this.rng.float() * Math.PI * 2,
    };
  }

  say(text, ms = 2200) {
    this.message = text;
    this.messageUntil = performance.now() + ms;
  }

  bedAt(col, row) { return this.beds[row * BED_COLS + col]; }

  stageOf(bed) {
    if (!bed.crop) return -1;
    if (bed.withered) return 4;
    return Math.min(3, Math.floor(bed.progress * 4));
  }

  growthRate(crop) {
    if (crop.refuses === this.season.key) return 0;
    return crop.fav.includes(this.season.key) ? 1.5 : 1;
  }

  // --- tools ---
  tillBed(bed) {
    if (bed.withered) { Object.assign(bed, newBed(), { tilled: true }); return 'cleared'; }
    if (!bed.tilled) { bed.tilled = true; return 'tilled'; }
    return null;
  }

  plantBed(bed) {
    if (!bed.tilled || bed.crop) return null;
    const crop = cropByKey(this.selectedCrop);
    if ((this.seeds[crop.key] || 0) <= 0) return 'no-seed';
    if (crop.refuses === this.season.key) return 'refused';
    this.seeds[crop.key]--;
    bed.crop = crop.key;
    bed.progress = 0;
    bed.water = Math.max(bed.water, 30);
    bed.dryDays = 0;
    bed.withered = false;
    return 'planted';
  }

  waterBed(bed) {
    if (!bed.crop || bed.withered) return null;
    if (bed.water >= 100) return 'full';
    bed.water = 100;
    bed.dryDays = 0;
    return 'watered';
  }

  harvestBed(bed) {
    if (!bed.crop || bed.withered) return null;
    if (this.stageOf(bed) < 3) return 'not-ready';
    const crop = cropByKey(bed.crop);
    this.coins += crop.sell;
    this.coinsEarned += crop.sell;
    this.harvests++;
    this.harvestedByCrop[crop.key] = (this.harvestedByCrop[crop.key] || 0) + 1;
    if (!this.bestCrop || this.harvestedByCrop[crop.key] > this.harvestedByCrop[this.bestCrop]) {
      this.bestCrop = crop.key;
    }
    Object.assign(bed, newBed(), { tilled: true, water: 40 });
    return 'harvested';
  }

  buySeed(key) {
    const crop = cropByKey(key);
    if (this.coins < crop.cost) return false;
    this.coins -= crop.cost;
    this.seeds[key] = (this.seeds[key] || 0) + 1;
    return true;
  }

  // --- snails ---
  spawnSnail() {
    const planted = this.beds.map((b, i) => ({ b, i })).filter(({ b }) => b.crop && !b.withered);
    if (planted.length === 0) return;
    const pick = planted[this.rng.int(0, planted.length - 1)];
    if (this.snails.some((s) => s.bed === pick.i)) return;
    this.snails.push({ bed: pick.i, nibble: 0 });
    this.say('A snail is nibbling a crop — click it to shoo it away!');
  }

  shooSnailAt(bedIndex) {
    const i = this.snails.findIndex((s) => s.bed === bedIndex);
    if (i === -1) return false;
    this.snails.splice(i, 1);
    return true;
  }

  // --- day cycle ---
  endDay() {
    if (this.phase !== 'playing') return;
    // growth happens overnight for watered crops
    for (const bed of this.beds) {
      if (!bed.crop || bed.withered) continue;
      if (bed.water > 0) {
        const crop = cropByKey(bed.crop);
        bed.progress = Math.min(1, bed.progress + this.growthRate(crop) / crop.growthDays);
        bed.dryDays = 0;
      } else {
        bed.dryDays++;
        if (bed.dryDays >= 2) { bed.withered = true; }
      }
      // dry out: sunny dries fastest
      bed.water = Math.max(0, bed.water - (this.weather === 'sunny' ? 40 : this.weather === 'cloudy' ? 28 : 0));
    }
    // snails nibble overnight
    for (const s of [...this.snails]) {
      const bed = this.beds[s.bed];
      if (bed.crop && !bed.withered) {
        bed.progress = Math.max(0, bed.progress - 0.18);
        s.nibble++;
        if (s.nibble >= 3) { this.snails.splice(this.snails.indexOf(s), 1); }
      } else {
        this.snails.splice(this.snails.indexOf(s), 1);
      }
    }
    // rain during the day just ended waters every planted bed for free
    if (this.weather === 'rain') {
      for (const bed of this.beds) if (bed.crop) bed.water = 100;
    }
    if (this.rng.chance(0.45)) this.spawnSnail();
    this.day++;
    if (this.day > TOTAL_DAYS) {
      this.phase = 'ended';
      return 'ended';
    }
    this.weather = this.rollWeather();
    if (this.weather === 'rain') {
      for (const bed of this.beds) if (bed.crop) bed.water = 100;
      this.say('Rain! Every bed is watered for free.');
    } else if (this.weather === 'sunny') {
      this.say(`Day ${this.day} — ${this.season.name}. Bright sun, beds dry fast.`);
    } else {
      this.say(`Day ${this.day} — ${this.season.name}. A soft cloudy day.`);
    }
    return 'advanced';
  }

  startYear() {
    this.phase = 'playing';
    this.say('Welcome to Willowdale! Till a bed, plant a seed, water it.');
  }

  restart() {
    const seed = this.rng.int(1, 999999);
    const fresh = new Garden(seed);
    Object.assign(this, fresh);
    this.phase = 'playing';
  }

  // --- particles & petals (visual only) ---
  burstWater(x, y) {
    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x: x + (this.rng.float() - 0.5) * 60, y,
        vx: (this.rng.float() - 0.5) * 1.6, vy: 1 + this.rng.float() * 2,
        life: 0.5 + this.rng.float() * 0.4, age: 0,
        color: this.rng.pick(['#7ec8f0', '#bfe8ff', '#ffffff']),
        size: 2 + this.rng.float() * 3,
      });
    }
  }

  burstSparkle(x, y, color) {
    for (let i = 0; i < 12; i++) {
      const a = this.rng.float() * Math.PI * 2;
      const sp = 0.8 + this.rng.float() * 1.8;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6,
        life: 0.6 + this.rng.float() * 0.4, age: 0,
        color, size: 2 + this.rng.float() * 3,
      });
    }
  }

  tick(dt) {
    for (const p of this.particles) { p.age += dt; p.x += p.vx; p.y += p.vy; p.vy += 0.03; }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const p of this.petals) {
      p.y += p.speed; p.x += p.drift + Math.sin(p.y / 40) * 0.3; p.spin += 0.01;
      if (p.y > 730) Object.assign(p, this.spawnPetal(false));
    }
  }
}
