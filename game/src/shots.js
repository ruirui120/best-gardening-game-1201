// Willowdale Rooftop Garden — deterministic screenshot setups.
// One clear job: given ?shot=start|play|end, pose the garden so a screenshot
// is a faithful render of the game's own code. Normal play ignores this.

import { CROPS } from './config.js';
import { cropByKey } from './world.js';

export function applyShotMode(garden, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'start') {
    garden.phase = 'title';
    return true;
  }
  if (shot === 'play') {
    garden.phase = 'playing';
    garden.day = 8; // Summer, mid-year
    garden.weather = 'sunny';
    garden.coins = 63;
    garden.coinsEarned = 47;
    garden.harvests = 9;
    garden.harvestedByCrop = { sproutberry: 5, sunpetal: 3, starcarrot: 1 };
    garden.bestCrop = 'sproutberry';
    garden.seeds = { sproutberry: 4, sunpetal: 2, moonmelon: 1, starcarrot: 3 };
    garden.selectedCrop = 'sunpetal';
    garden.selectedTool = 'can';
    // Beds at several growth stages, a spread of crops and water levels.
    const plan = [
      ['sproutberry', 1.0, 80], ['sunpetal', 0.72, 55], ['moonmelon', 0.4, 90], ['starcarrot', 0.9, 30],
      ['sunpetal', 0.18, 70], ['sproutberry', 0.55, 100], null, ['moonmelon', 0.82, 45],
      ['starcarrot', 0.3, 60], ['sproutberry', 0.0, 100], ['sunpetal', 1.0, 20], null,
    ];
    garden.beds.forEach((bed, i) => {
      const p = plan[i];
      if (!p) { bed.tilled = i % 3 !== 0; return; }
      const [key, progress, water] = p;
      bed.tilled = true;
      bed.crop = key;
      bed.progress = progress;
      bed.water = water;
      bed.dryDays = 0;
      bed.withered = false;
    });
    // one snail nibbling, for life
    garden.snails = [{ bed: 5, nibble: 1 }];
    garden.say('Summer sun — water the beds before they dry out!');
    return true;
  }
  if (shot === 'end') {
    garden.phase = 'ended';
    garden.day = 21;
    garden.coins = 214;
    garden.coinsEarned = 196;
    garden.harvests = 31;
    garden.harvestedByCrop = { sproutberry: 12, sunpetal: 8, moonmelon: 4, starcarrot: 7 };
    garden.bestCrop = 'sproutberry';
    garden.seeds = { sproutberry: 2, sunpetal: 1, moonmelon: 0, starcarrot: 1 };
    return true;
  }
  return false;
}

export function shotMousePosition(shot) {
  // Where to park the cursor for a shot so the tool-in-hand reads clearly.
  if (shot === 'play') return { x: 640, y: 300, inside: true };
  return { x: 640, y: 360, inside: false };
}

export { CROPS, cropByKey };
