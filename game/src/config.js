// Willowdale Rooftop Garden — shared constants: crops, seasons, layout.
// One clear job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// --- layout (logical pixels, canvas is 1280x720) ---
export const HUD_H = 64;          // top bar
export const CAL_H = 80;          // season calendar strip at the bottom
export const PANEL_W = 264;       // left seed/tool panel
export const GARDEN = { x: 264, y: 64, w: 1016, h: 576 };
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_W = 222;
export const BED_H = 150;
export const BED_GAP_X = 26;
export const BED_GAP_Y = 22;
export const BED_ORIGIN = { x: 296, y: 86 };

// --- the year ---
export const DAYS_PER_SEASON = 5;
export const SEASONS = [
  { key: 'spring', name: 'Spring', color: '#7ec850', light: '#bfe8a8', sky: '#a8d8f0', days: '1–5' },
  { key: 'summer', name: 'Summer', color: '#f2b705', light: '#ffe08a', sky: '#8ec9ee', days: '6–10' },
  { key: 'autumn', name: 'Autumn', color: '#e07b39', light: '#f7c49a', sky: '#e8c49a', days: '11–15' },
  { key: 'winter', name: 'Winter', color: '#7fa8c9', light: '#cfe3f2', sky: '#c3d4e2', days: '16–20' },
];
export const TOTAL_DAYS = 20;

// --- crops: four original varieties ---
// growthDays: days of watered growth to reach mature at rate 1.
// fav: seasons where growth is 1.5x. refuses: season where it will not grow.
export const CROPS = [
  {
    key: 'sproutberry', name: 'Sproutberry', short: 'Berry',
    cost: 4, sell: 9, growthDays: 3,
    fav: ['spring', 'summer'], refuses: 'winter',
    blurb: 'Fast & cheap',
    leaf: '#3f9e4d', fruit: '#e23b4e', flower: '#ff8fa3',
  },
  {
    key: 'sunpetal', name: 'Sunpetal', short: 'Petal',
    cost: 7, sell: 16, growthDays: 4,
    fav: ['summer'], refuses: 'winter',
    blurb: 'Golden blooms',
    leaf: '#4d8a3f', fruit: '#f2b705', flower: '#ffd94d',
  },
  {
    key: 'moonmelon', name: 'Moonmelon', short: 'Melon',
    cost: 12, sell: 30, growthDays: 6,
    fav: ['autumn'], refuses: 'spring',
    blurb: 'Slow & precious',
    leaf: '#2f7d5b', fruit: '#9fd8c9', flower: '#cfe8ff',
  },
  {
    key: 'starcarrot', name: 'Starcarrot', short: 'Carrot',
    cost: 6, sell: 14, growthDays: 4,
    fav: ['spring', 'summer', 'autumn', 'winter'], refuses: null,
    blurb: 'Hardy · any season',
    leaf: '#5da24a', fruit: '#ef7d2e', flower: '#ffb37a',
  },
];

export const TOOLS = [
  { key: 'trowel', name: 'Trowel', hotkey: 'Q', hint: 'Till soil · clear withered' },
  { key: 'seeds', name: 'Seeds', hotkey: 'W', hint: 'Plant the selected seed' },
  { key: 'can', name: 'Watering Can', hotkey: 'E', hint: 'Water a bed (crops only grow wet)' },
  { key: 'basket', name: 'Basket', hotkey: 'R', hint: 'Harvest mature crops' },
];

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature'];

// --- economy / starting stock ---
export const START_COINS = 40;
export const START_SEEDS = { sproutberry: 6, sunpetal: 3, moonmelon: 1, starcarrot: 2 };

// --- hit geometry: one source of truth for render.js and input.js ---
export function bedRect(col, row) {
  return {
    x: BED_ORIGIN.x + col * (BED_W + BED_GAP_X),
    y: BED_ORIGIN.y + row * (BED_H + BED_GAP_Y),
    w: BED_W, h: BED_H,
  };
}
export function seedRowRect(i) { return { x: 16, y: 128 + i * 70, w: 232, h: 62 }; }
export function buyButtonRect(i) { return { x: 196, y: 134 + i * 70, w: 40, h: 50 }; }
export function toolButtonRect(i) { return { x: 16 + i * 58, y: 508, w: 52, h: 52 }; }
export const END_DAY_BTN = { x: 1052, y: 596, w: 192, h: 40 };
export const START_BTN = { x: 490, y: 544, w: 300, h: 56 };
export const RESTART_BTN = { x: 490, y: 478, w: 300, h: 56 };
export const PAUSE_BTN = { x: 1216, y: 12, w: 52, h: 40 };
export const MUTE_BTN = { x: 1156, y: 12, w: 52, h: 40 };

export function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}
export const PALETTE = {
  soilDark: '#5d3a22', soil: '#7a4e2d', soilLight: '#96683f',
  tilled: '#4a2c17', tilledLight: '#6b4423',
  grass: '#69a84f', leaf: '#3f9e4d',
  wood: '#8a5a33', woodDark: '#6b4423',
  panel: '#fdf6e3', panelEdge: '#e0cfa8',
  ink: '#2e2118', inkSoft: '#6b5a49',
  hud: '#2e2118', hudText: '#fdf6e3',
  gold: '#f2b705',
};
