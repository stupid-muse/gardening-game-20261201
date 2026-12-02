// Sunnypatch — every constant the game shares: the canvas size, the garden
// grid, the four crops, the three seasons, and the rectangles the renderer
// draws and the input handler hit-tests. One source of truth for geometry,
// so what you see is exactly what you can click.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const BAR_H = 54;

export const SEASON_DAYS = 7;
export const TOTAL_DAYS = 21;
export const DAY_ENERGY = 20;
export const CAN_CAPACITY = 10;
export const OPENING_COINS = 12;

// The three seasons, in order. `skyTop`/`skyLow` tint the background,
// `tint` colours the calendar row and the crop's season badge.
export const SEASONS = [
  { name: 'Spring', tint: '#79c94f', leaf: '#57a83a', skyTop: '#aee2ff', skyLow: '#eaf8dc' },
  { name: 'Summer', tint: '#f0b400', leaf: '#37914a', skyTop: '#8fd2ff', skyLow: '#fdf3c2' },
  { name: 'Autumn', tint: '#dd7434', leaf: '#bd6229', skyTop: '#ffcf96', skyLow: '#ffeccb' },
];

// One entry per crop. `growDays` is how many watered nights it needs to
// ripen; `lovesSeason` is the index into SEASONS where it grows a bonus
// step each night and sells for 50% more.
export const CROPS = [
  {
    id: 'lettuce', name: 'Sunny Lettuce', short: 'Lettuce',
    seedCost: 2, salePrice: 5, growDays: 1, lovesSeason: 0,
    tagline: 'Quick and cheerful', leafTone: '#6cb84e', ripeTone: '#93d67f', fruitTone: '#cdf5ab',
  },
  {
    id: 'carrot', name: 'Crunchy Carrot', short: 'Carrot',
    seedCost: 3, salePrice: 9, growDays: 2, lovesSeason: 0,
    tagline: 'Sweet roots below', leafTone: '#4da34a', ripeTone: '#e8823a', fruitTone: '#ffa14f',
  },
  {
    id: 'tomato', name: 'Ruby Tomato', short: 'Tomato',
    seedCost: 5, salePrice: 18, growDays: 3, lovesSeason: 1,
    tagline: 'Drinks in the sun', leafTone: '#3c8c3c', ripeTone: '#d03428', fruitTone: '#ff6152',
  },
  {
    id: 'pumpkin', name: 'Golden Pumpkin', short: 'Pumpkin',
    seedCost: 8, salePrice: 32, growDays: 4, lovesSeason: 2,
    tagline: 'Slow, round, rich', leafTone: '#2e7a30', ripeTone: '#e8890c', fruitTone: '#ffb52a',
  },
];

export const CROP_INDEX = new Map(CROPS.map((c) => [c.id, c]));

export function seasonIndexForDay(day) {
  const clamped = Math.max(1, Math.min(TOTAL_DAYS, day));
  return Math.floor((clamped - 1) / SEASON_DAYS);
}

// ---- where things are -----------------------------------------------------

export const BEDS = { left: 250, top: 92, cols: 6, rows: 4, cell: 96, gap: 12 };
export const POUCH_X = 8;
export const POUCH_W = 230;
export const SIDE_X = 902;
export const SIDE_W = 370;

export function bedRect(col, row) {
  return {
    x: BEDS.left + col * (BEDS.cell + BEDS.gap),
    y: BEDS.top + row * (BEDS.cell + BEDS.gap),
    w: BEDS.cell,
    h: BEDS.cell,
  };
}

export function bedAtPoint(x, y) {
  const col = Math.floor((x - BEDS.left) / (BEDS.cell + BEDS.gap));
  const row = Math.floor((y - BEDS.top) / (BEDS.cell + BEDS.gap));
  if (col < 0 || col >= BEDS.cols || row < 0 || row >= BEDS.rows) return -1;
  const r = bedRect(col, row);
  return x <= r.x + r.w && y <= r.y + r.h ? row * BEDS.cols + col : -1;
}

export function bedColRow(index) {
  return { col: index % BEDS.cols, row: Math.floor(index / BEDS.cols) };
}

export function bedCentre(index) {
  const { col, row } = bedColRow(index);
  const r = bedRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// Seed pouch cards down the left edge, one per crop.
export function seedCardRect(i) {
  return { x: POUCH_X, y: 92 + i * 108, w: POUCH_W, h: 100 };
}

export function seedBuyRect(i) {
  const card = seedCardRect(i);
  return { x: card.x + card.w - 64, y: card.y + card.h - 30, w: 56, h: 22 };
}

export function basketRect() {
  return { x: POUCH_X, y: 540, w: POUCH_W, h: 176 };
}

// Tool buttons under the beds, then the watering-can gauge.
export function toolButtonRect(i) {
  return { x: BEDS.left + i * 118, y: 540, w: 108, h: 52 };
}

export function canGaugeRect() {
  return { x: BEDS.left + 3 * 118 + 8, y: 540, w: 274, h: 52 };
}

// Season calendar on the right: one row of seven day cells per season.
export function calendarCellRect(season, dayInSeason) {
  return { x: SIDE_X + 66 + dayInSeason * 44, y: 92 + season * 62, w: 38, h: 38 };
}

export function todayCardRect() {
  return { x: SIDE_X, y: 286, w: SIDE_W, h: 34 };
}

export function endDayButtonRect() {
  return { x: SIDE_X, y: 332, w: SIDE_W, h: 54 };
}

export function wellButtonRect() {
  return { x: SIDE_X, y: 398, w: SIDE_W, h: 54 };
}

export function soundButtonRect() {
  return { x: CANVAS_W - 92, y: 9, w: 36, h: 36 };
}

export function pauseButtonRect() {
  return { x: CANVAS_W - 48, y: 9, w: 36, h: 36 };
}

export function startButtonRect() {
  return { x: CANVAS_W / 2 - 130, y: 520, w: 260, h: 64 };
}

export function againButtonRect() {
  return { x: CANVAS_W / 2 - 130, y: 636, w: 260, h: 56 };
}

export function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
