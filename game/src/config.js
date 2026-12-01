// Sunnypatch — layout, crops, seasons and tuning in one place.
// Every screen position the game uses lives here, so the renderer and the
// input handler always agree about where a button or a garden bed is.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const TOP_H = 56;
export const DAYS_TOTAL = 21;
export const DAYS_PER_SEASON = 7;
export const ENERGY_MAX = 20;
export const TANK_MAX = 10;
export const START_COINS = 12;

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', leaf: '#5da83c', sky: ['#bfe8ff', '#e8f7d9'] },
  { name: 'Summer', color: '#f2b705', leaf: '#3f9e4d', sky: ['#8fd4ff', '#fff3c4'] },
  { name: 'Autumn', color: '#e07840', leaf: '#c96a2e', sky: ['#ffd9a0', '#ffe9c9'] },
];

// Crops: each pays off on its own schedule and loves one season. In its
// season a crop grows one extra step a day and sells for half as much again,
// so the choice is always "plant now, or wait for the season that rewards it".
export const CROPS = [
  {
    id: 'lettuce', name: 'Sunny Lettuce', short: 'Lettuce',
    cost: 2, sell: 5, days: 1, season: 0,
    blurb: 'Fast and friendly',
    leaf: '#69b34c', ripe: '#8ed081', fruit: '#c9f2a8',
  },
  {
    id: 'carrot', name: 'Crunchy Carrot', short: 'Carrot',
    cost: 3, sell: 9, days: 2, season: 0,
    blurb: 'Sweet under the soil',
    leaf: '#4da34a', ripe: '#e8823a', fruit: '#ff9d4d',
  },
  {
    id: 'tomato', name: 'Ruby Tomato', short: 'Tomato',
    cost: 5, sell: 18, days: 3, season: 1,
    blurb: 'Loves the summer sun',
    leaf: '#3e8f3e', ripe: '#d9382b', fruit: '#ff5a4d',
  },
  {
    id: 'pumpkin', name: 'Golden Pumpkin', short: 'Pumpkin',
    cost: 8, sell: 32, days: 4, season: 2,
    blurb: 'Slow, heavy, golden',
    leaf: '#2f7d33', ripe: '#e8890c', fruit: '#ffb020',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

// ---- geometry -----------------------------------------------------------

export const GARDEN = { x: 252, y: 96, cols: 6, rows: 4, plot: 96, gap: 12 };
export const LEFT = { x: 8, w: 232 };
export const RIGHT = { x: 900, w: 372 };

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap),
    w: GARDEN.plot,
    h: GARDEN.plot,
  };
}

export function plotIndexAt(x, y) {
  if (x < GARDEN.x || y < GARDEN.y) return -1;
  const col = Math.floor((x - GARDEN.x) / (GARDEN.plot + GARDEN.gap));
  const row = Math.floor((y - GARDEN.y) / (GARDEN.plot + GARDEN.gap));
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return -1;
  const r = plotRect(col, row);
  if (x > r.x + r.w || y > r.y + r.h) return -1;
  return row * GARDEN.cols + col;
}

export function plotColRow(index) {
  return { col: index % GARDEN.cols, row: Math.floor(index / GARDEN.cols) };
}

// Seed cards in the left panel: one per crop, in CROPS order.
export function seedCardRect(i) {
  return { x: LEFT.x, y: 96 + i * 108, w: LEFT.w, h: 100 };
}

export function buyButtonRect(i) {
  const r = seedCardRect(i);
  return { x: r.x + r.w - 62, y: r.y + r.h - 30, w: 54, h: 22 };
}

// Toolbelt under the garden: three tools, then the water tank gauge.
export function toolRect(i) {
  return { x: GARDEN.x + i * 118, y: 540, w: 108, h: 52 };
}

export function tankRect() {
  return { x: GARDEN.x + 3 * 118 + 8, y: 540, w: 268, h: 52 };
}

// Season calendar: three rows (one per season) of seven day cells.
export function calendarCellRect(season, dayInSeason) {
  const x0 = RIGHT.x + 64;
  const y0 = 96 + season * 62;
  return { x: x0 + dayInSeason * 44, y: y0, w: 38, h: 38 };
}

export function endDayRect() {
  return { x: RIGHT.x, y: 330, w: RIGHT.w, h: 54 };
}

export function wellRect() {
  return { x: RIGHT.x, y: 396, w: RIGHT.w, h: 54 };
}

export function muteRect() {
  return { x: VIEW_W - 92, y: 10, w: 36, h: 36 };
}

export function pauseRect() {
  return { x: VIEW_W - 48, y: 10, w: 36, h: 36 };
}

export function startButtonRect() {
  return { x: VIEW_W / 2 - 130, y: 520, w: 260, h: 64 };
}

export function restartButtonRect() {
  return { x: VIEW_W / 2 - 130, y: 640, w: 260, h: 56 };
}

export function inRect(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
