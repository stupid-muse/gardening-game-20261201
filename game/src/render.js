// Sunnypatch — the painter. One canvas, repainted from scratch on every
// frame: nothing is cached between frames, so what is on screen is always
// a pure function of the garden state, the pointer and the clock. The
// module is organised as a pen (the small vocabulary of shapes and words
// everything is built from), a set of marks and figures, the panels and
// beds of the play screen, and the two full-screen cards.

import {
  BEDS, CANVAS_H, CANVAS_W, CROPS, CROP_INDEX, DAY_ENERGY, CAN_CAPACITY,
  SEASONS, SEASON_DAYS, TOTAL_DAYS, basketRect, bedRect, calendarCellRect,
  canGaugeRect, endDayButtonRect, againButtonRect, pauseButtonRect,
  seedBuyRect, seedCardRect, seasonIndexForDay, soundButtonRect,
  startButtonRect, todayCardRect, toolButtonRect, wellButtonRect,
} from './config.js';
import { TOOL_LABEL, bedIsRipe, priceFor, stageOf, todaysWeather } from './world.js';

const UI = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";
const DISPLAY = "Georgia, 'Times New Roman', serif";
const CREAM = 'rgba(255, 251, 235, 0.94)';
const CARD_EDGE = '#c9a86a';
const INK = '#3d2a18';
const FADED_INK = '#5b4636';
const HIGHLIGHT = '#e8890c';

// ---------------------------------------------------------------------------
// The pen: every mark the game makes, in one place
// ---------------------------------------------------------------------------

function makePen(g) {
  const pen = {
    g,
    // Trace a rounded-rectangle path; filling or stroking is up to the caller.
    box(x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    },
    fillBox(x, y, w, h, r, colour) {
      pen.box(x, y, w, h, r);
      g.fillStyle = colour;
      g.fill();
    },
    panel(x, y, w, h, fill) {
      pen.box(x, y, w, h, 12);
      g.fillStyle = fill ?? CREAM;
      g.fill();
      g.strokeStyle = CARD_EDGE;
      g.lineWidth = 2;
      g.stroke();
    },
    ring(x, y, w, h, r, colour, width) {
      pen.box(x, y, w, h, r);
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.stroke();
    },
    disc(x, y, r, colour) {
      g.fillStyle = colour;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    },
    oval(x, y, rx, ry, colour, tilt = 0, from = 0, to = Math.PI * 2) {
      g.fillStyle = colour;
      g.beginPath();
      g.ellipse(x, y, rx, ry, tilt, from, to);
      g.fill();
    },
    // One line of text. The font string is assembled exactly the way the
    // canvas shorthand expects: weight, size, family.
    say(text, x, y, size, colour, opts = {}) {
      g.font = `${opts.weight ?? ''} ${size}px ${opts.font ?? UI}`;
      g.fillStyle = colour;
      g.textAlign = opts.align ?? 'left';
      g.textBaseline = 'alphabetic';
      g.fillText(text, x, y);
    },
  };
  return pen;
}

// ---------------------------------------------------------------------------
// Small marks: coin, droplet, sprout, basket — drawn, never typeset
// ---------------------------------------------------------------------------

function coinMark(pen, x, y, r = 8) {
  pen.disc(x, y, r, '#ffd94d');
  pen.g.beginPath();
  pen.g.arc(x, y, r, 0, Math.PI * 2);
  pen.g.strokeStyle = '#c9930a';
  pen.g.lineWidth = 1.5;
  pen.g.stroke();
  pen.say('C', x, y + r * 0.38, Math.round(r * 1.15), '#c9930a', { align: 'center', weight: 'bold' });
}

function dropMark(pen, x, y, s = 10) {
  const g = pen.g;
  g.fillStyle = '#4d8fd1';
  g.beginPath();
  g.moveTo(x, y - s);
  g.quadraticCurveTo(x + s * 0.9, y + s * 0.2, x, y + s * 0.8);
  g.quadraticCurveTo(x - s * 0.9, y + s * 0.2, x, y - s);
  g.fill();
}

function sproutMark(pen, x, y, s = 10) {
  pen.oval(x - s * 0.45, y - s * 0.2, s * 0.5, s * 0.28, '#4da34a', -0.5);
  pen.oval(x + s * 0.45, y - s * 0.2, s * 0.5, s * 0.28, '#4da34a', 0.5);
  const g = pen.g;
  g.strokeStyle = '#4da34a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - s * 0.2);
  g.lineTo(x, y + s * 0.8);
  g.stroke();
}

function basketMark(pen, x, y, s = 10) {
  const g = pen.g;
  g.fillStyle = '#b08954';
  g.beginPath();
  g.moveTo(x - s, y - s * 0.2);
  g.lineTo(x + s, y - s * 0.2);
  g.lineTo(x + s * 0.7, y + s * 0.8);
  g.lineTo(x - s * 0.7, y + s * 0.8);
  g.closePath();
  g.fill();
  g.strokeStyle = '#8a6d3f';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y - s * 0.2, s * 0.7, Math.PI, 0);
  g.stroke();
}

// ---------------------------------------------------------------------------
// Crops at every age. STAGE_ART is indexed by the stage world.stageOf
// reports; the ripe stage hands over to RIPE_ART, one painter per crop.
// ---------------------------------------------------------------------------

function leaf(pen, x, y, length, tilt, tone) {
  const g = pen.g;
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  pen.oval(0, -length / 2, length * 0.28, length / 2, tone);
  g.restore();
}

// A rosette of leaves: `lengths` from left to right, each tilted a little
// further than the last and nudged sideways to match.
function leafSpray(pen, cx, base, tone, lengths) {
  const middle = (lengths.length - 1) / 2;
  lengths.forEach((len, i) => {
    const off = i - middle;
    leaf(pen, cx + off * 8, base, len, off * 0.38, tone);
  });
}

function artSown(pen, geo) {
  pen.oval(geo.cx, geo.soil, 14, 5, '#654628');
  for (const dx of [-5, 0, 5]) pen.disc(geo.cx + dx, geo.soil - 2, 2, '#38260f');
}

function artSprout(pen, geo, crop) {
  leaf(pen, geo.cx - 3, geo.soil, 18, -0.5, crop.leafTone);
  leaf(pen, geo.cx + 3, geo.soil, 18, 0.5, crop.leafTone);
  pen.disc(geo.cx, geo.soil - 12, 3, '#7ec850');
}

function artLeafy(pen, geo, crop) {
  leafSpray(pen, geo.cx, geo.soil, crop.leafTone, [24, 28, 30, 28, 24]);
}

function artBudding(pen, geo, crop) {
  leafSpray(pen, geo.cx, geo.soil, crop.leafTone, [30, 34, 36, 34, 30]);
  pen.g.globalAlpha = 0.85;
  for (const [dx, dy, r] of [[-8, -14, 5], [9, -18, 5], [0, -10, 4]]) {
    pen.disc(geo.cx + dx, geo.soil + dy, r, crop.fruitTone);
  }
  pen.g.globalAlpha = 1;
}

function ripeCarrot(pen, geo) {
  for (const dx of [-10, 2, 12]) {
    pen.oval(geo.cx + dx, geo.soil - 2 + geo.bob, 7, 9, geo.tone, 0, Math.PI, 0);
  }
}

function ripeLettuce(pen, geo, crop) {
  pen.disc(geo.cx, geo.soil - 14 + geo.bob, 17, geo.tone);
  pen.disc(geo.cx - 5, geo.soil - 18 + geo.bob, 8, crop.fruitTone);
}

function ripeTomato(pen, geo) {
  for (const [dx, dy, r] of [[-11, -16, 9], [10, -20, 9], [0, -10, 8], [-3, -26, 7]]) {
    pen.disc(geo.cx + dx, geo.soil + dy + geo.bob, r, geo.tone);
  }
  pen.disc(geo.cx - 14, geo.soil - 19 + geo.bob, 3, 'rgba(255,255,255,0.5)');
}

function ripePumpkin(pen, geo) {
  const g = pen.g;
  const cy = geo.soil - 12 + geo.bob;
  pen.oval(geo.cx, cy, 20, 15, geo.tone);
  g.strokeStyle = '#c96a10';
  g.lineWidth = 2;
  for (const inset of [12, 20, 28]) {
    g.beginPath();
    g.ellipse(geo.cx, cy, 20 - Math.abs(inset - 20) * 0.6, 15, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = '#3e8f3e';
  g.fillRect(geo.cx - 2, geo.soil - 30 + geo.bob, 4, 8);
}

const RIPE_ART = { carrot: ripeCarrot, lettuce: ripeLettuce, tomato: ripeTomato };

function artRipe(pen, geo, crop, bed, t) {
  leafSpray(pen, geo.cx, geo.soil + geo.bob, crop.leafTone, [32, 36, 40, 36, 32]);
  pen.g.fillStyle = crop.ripeTone;
  (RIPE_ART[bed.crop.kind] ?? ripePumpkin)(pen, { ...geo, tone: crop.ripeTone }, crop);
  const twinkle = 0.5 + 0.5 * Math.sin(t * 4);
  pen.g.fillStyle = `rgba(255, 235, 120, ${0.4 + 0.6 * twinkle})`;
  pen.g.font = '16px sans-serif';
  pen.g.textAlign = 'center';
  pen.g.fillText('✦', geo.cx + 26, geo.soil - 34 + geo.bob);
  pen.g.fillText('✦', geo.cx - 28, geo.soil - 22 + geo.bob);
}

const STAGE_ART = [artSown, artSprout, artLeafy, artBudding, artRipe];

function drawCrop(pen, bed, rect, t) {
  const stage = stageOf(bed);
  if (stage === -1 || stage === 9) return;
  const crop = CROP_INDEX.get(bed.crop.kind);
  const geo = {
    cx: rect.x + rect.w / 2,
    soil: rect.y + rect.h - 16,
    bob: stage === 4 ? Math.sin(t * 2 + bed.crop.kind.length) * 2 : 0,
  };
  STAGE_ART[stage](pen, geo, crop, bed, t);
}

// ---------------------------------------------------------------------------
// Pip the gardener and her watering can
// ---------------------------------------------------------------------------

function drawCan(pen, x, y, t, pouring) {
  const g = pen.g;
  pen.fillBox(x, y, 26, 16, 4, '#7fb3d5');
  g.strokeStyle = '#5a8fb0';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y + 4);
  g.lineTo(x - 12, y - 6);
  g.moveTo(x + 26, y + 6);
  g.lineTo(x + 40, y + 16);
  g.stroke();
  pen.disc(x + 42, y + 17, 4, '#5a8fb0');
  if (pouring) {
    for (let i = 0; i < 4; i += 1) {
      const dy = (t * 90 + i * 14) % 34;
      pen.disc(x + 40 + i * 2, y + 22 + dy, 2.5, '#7ec8f0');
    }
  }
}

function drawPip(pen, x, y, t, isWatering) {
  const g = pen.g;
  g.save();
  g.translate(x + Math.sin(t * 1.5) * 2, y);
  g.fillStyle = '#5b4636';
  g.fillRect(-9, -26, 7, 26);
  g.fillRect(3, -26, 7, 26);
  g.fillStyle = '#3f9e4d';
  g.beginPath();
  g.moveTo(-14, -52);
  g.lineTo(14, -52);
  g.lineTo(18, -22);
  g.lineTo(-18, -22);
  g.closePath();
  g.fill();
  g.strokeStyle = '#f2c89b';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-10, -48);
  g.lineTo(16, -38);
  g.moveTo(10, -48);
  g.lineTo(20, -40);
  g.stroke();
  pen.disc(0, -62, 11, '#f2c89b');
  pen.oval(0, -70, 22, 6, '#e8c85a');
  g.fillStyle = '#e8c85a';
  g.beginPath();
  g.arc(0, -71, 11, Math.PI, 0);
  g.fill();
  g.fillStyle = '#d9382b';
  g.fillRect(-11, -72, 22, 3);
  drawCan(pen, 18, -46, t, isWatering);
  g.restore();
}

// The can follows the pointer while the water tool is held.
function drawHandCan(pen, mouse, t) {
  const g = pen.g;
  g.save();
  g.translate(mouse.x, mouse.y);
  pen.fillBox(-6, -14, 30, 18, 4, '#7fb3d5');
  g.strokeStyle = '#5a8fb0';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-6, -10);
  g.lineTo(-20, -20);
  g.moveTo(24, -8);
  g.lineTo(38, 2);
  g.stroke();
  pen.disc(40, 3, 4, '#5a8fb0');
  if (mouse.down) {
    for (let i = 0; i < 4; i += 1) {
      const dy = (t * 90 + i * 14) % 30;
      pen.disc(38 + i * 2, 8 + dy, 2.5, '#7ec8f0');
    }
  }
  g.restore();
}

// ---------------------------------------------------------------------------
// Weather glyphs for the calendar and the today card
// ---------------------------------------------------------------------------

function sunMark(pen, x, y, size) {
  pen.disc(x, y, size * 0.42, '#f2b705');
  const g = pen.g;
  g.strokeStyle = '#f2b705';
  g.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55);
    g.lineTo(x + Math.cos(a) * size * 0.72, y + Math.sin(a) * size * 0.72);
    g.stroke();
  }
}

function rainMark(pen, x, y, size) {
  const g = pen.g;
  g.fillStyle = '#8fa8bf';
  g.beginPath();
  g.arc(x - 5, y - 3, size * 0.28, 0, Math.PI * 2);
  g.arc(x + 5, y - 3, size * 0.28, 0, Math.PI * 2);
  g.arc(x, y - 7, size * 0.3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#4d8fd1';
  g.lineWidth = 2;
  for (const dx of [-8, 0, 8]) {
    g.beginPath();
    g.moveTo(x + dx, y + 8);
    g.lineTo(x + dx - 2, y + 15);
    g.stroke();
  }
}

function cloudMark(pen, x, y, size) {
  const g = pen.g;
  g.fillStyle = '#b8c4cc';
  g.beginPath();
  g.arc(x - 6, y, size * 0.26, 0, Math.PI * 2);
  g.arc(x + 5, y - 2, size * 0.3, 0, Math.PI * 2);
  g.arc(x + 2, y + 3, size * 0.26, 0, Math.PI * 2);
  g.fill();
}

const WEATHER_MARKS = { sun: sunMark, rain: rainMark, cloud: cloudMark };

function weatherMark(pen, kind, x, y, size) {
  (WEATHER_MARKS[kind] ?? cloudMark)(pen, x, y, size);
}

// ---------------------------------------------------------------------------
// The left column: seed pouch above, harvest basket below
// ---------------------------------------------------------------------------

function drawPouchCard(pen, garden, crop, i) {
  const r = seedCardRect(i);
  const chosen = garden.chosenSeed === crop.id && garden.tool === 'plant';
  pen.panel(r.x, r.y, r.w, r.h, chosen ? '#fff3c4' : undefined);
  if (chosen) pen.ring(r.x, r.y, r.w, r.h, 12, HIGHLIGHT, 3);
  pen.fillBox(r.x + 10, r.y + 12, 44, 52, 6, crop.leafTone);
  pen.g.fillStyle = 'rgba(255,255,255,0.85)';
  pen.g.fillRect(r.x + 16, r.y + 20, 32, 4);
  pen.g.fillRect(r.x + 16, r.y + 28, 24, 4);
  pen.say(`×${garden.seedPouch[crop.id]}`, r.x + 32, r.y + 58, 13, '#ffffff', { align: 'center', weight: 'bold' });
  pen.say(crop.name, r.x + 64, r.y + 26, 16, INK, { weight: 'bold' });
  pen.say(`${crop.growDays}d · ${crop.tagline}`, r.x + 64, r.y + 46, 12, '#7a6a55');
  pen.say(`Sells ${priceFor(garden, crop)} coins`, r.x + 64, r.y + 64, 12, '#8a6d1f');
  const season = SEASONS[crop.lovesSeason];
  pen.fillBox(r.x + 64, r.y + 72, 62, 18, 9, season.tint);
  pen.say(`♥ ${season.name}`, r.x + 95, r.y + 85, 11, '#ffffff', { align: 'center', weight: 'bold' });
  const b = seedBuyRect(i);
  pen.fillBox(b.x, b.y, b.w, b.h, 6, garden.coins >= crop.seedCost ? '#3f9e4d' : '#b8b0a0');
  coinMark(pen, b.x + 10, b.y + 11, 6);
  pen.say(`BUY ${crop.seedCost}`, b.x + b.w / 2 + 5, b.y + 15, 11, '#ffffff', { align: 'center', weight: 'bold' });
}

function drawPouch(pen, garden) {
  sproutMark(pen, 20, 78, 9);
  pen.say('Seed Pouch', 36, 84, 20, FADED_INK, { font: DISPLAY, weight: 'bold' });
  CROPS.forEach((crop, i) => drawPouchCard(pen, garden, crop, i));
  pen.say('Click a packet to plant it · keys 1–4', 12, 92 + CROPS.length * 108 + 2, 12, '#7a6a55');
}

function drawBasketPanel(pen, garden) {
  const r = basketRect();
  pen.panel(r.x, r.y, r.w, r.h);
  basketMark(pen, r.x + 20, r.y + 18, 9);
  pen.say('Harvest Basket', r.x + 36, r.y + 24, 17, FADED_INK, { font: DISPLAY, weight: 'bold' });
  CROPS.forEach((crop, i) => {
    const y = r.y + 48 + i * 22;
    pen.disc(r.x + 22, y - 4, 7, crop.ripeTone);
    pen.say(crop.short, r.x + 36, y, 14, INK);
    pen.say(`× ${garden.basket[crop.id]}`, r.x + 130, y, 14, INK, { weight: 'bold' });
    pen.say(`${garden.tally.earnedPerCrop[crop.id]} coins`, r.x + 224, y, 13, '#8a6d1f', { align: 'right' });
  });
  pen.say(`Total earned: ${garden.tally.earned} coins`, r.x + 12, r.y + 150, 13, FADED_INK, { weight: 'bold' });
}

// ---------------------------------------------------------------------------
// The right column: season calendar, today card, day buttons, garden news
// ---------------------------------------------------------------------------

const WEATHER_NOTES = {
  rain: 'Rain today — the beds water themselves!',
  cloud: 'Cloudy today — steady growing weather.',
  sun: 'Sunny today — water often, crops love it.',
};

function drawCalendar(pen, garden) {
  pen.say('Season Calendar', 906, 84, 20, FADED_INK, { font: DISPLAY, weight: 'bold' });
  SEASONS.forEach((season, s) => {
    pen.say(season.name, 906, 92 + s * 62 + 26, 14, FADED_INK, { weight: 'bold' });
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const day = s * SEASON_DAYS + d + 1;
      const cell = calendarCellRect(s, d);
      const isToday = day === garden.day;
      const isPast = day < garden.day;
      pen.fillBox(cell.x, cell.y, cell.w, cell.h, 8, isToday ? '#fff3c4' : isPast ? '#e8e0cc' : '#ffffff');
      pen.ring(cell.x, cell.y, cell.w, cell.h, 8, isToday ? HIGHLIGHT : CARD_EDGE, isToday ? 3 : 1.5);
      pen.g.globalAlpha = isPast ? 0.45 : 1;
      pen.say(String(day), cell.x + cell.w / 2, cell.y + 15, 11, INK, { align: 'center', weight: 'bold' });
      weatherMark(pen, garden.forecast[day - 1], cell.x + cell.w / 2, cell.y + 27, 13);
      pen.g.globalAlpha = 1;
    }
  });
  const card = todayCardRect();
  pen.panel(card.x, card.y, card.w, card.h);
  const weather = todaysWeather(garden);
  weatherMark(pen, weather, card.x + 20, card.y + 17, 18);
  pen.say(WEATHER_NOTES[weather], card.x + 40, card.y + 22, 14, INK);
}

function drawSideButtons(pen, garden) {
  const end = endDayButtonRect();
  pen.fillBox(end.x, end.y, end.w, end.h, 12, HIGHLIGHT);
  pen.fillBox(end.x, end.y, end.w, 22, 12, 'rgba(255,255,255,0.25)');
  const endText = garden.day >= TOTAL_DAYS ? '☾ Finish the season' : '☾ End Day  →  Tomorrow';
  pen.say(endText, end.x + end.w / 2, end.y + 35, 20, '#ffffff', { align: 'center', weight: 'bold' });
  const well = wellButtonRect();
  pen.fillBox(well.x, well.y, well.w, well.h, 12, '#4d8fd1');
  dropMark(pen, well.x + 52, well.y + 27, 11);
  pen.say(`Well — refill the can  (${garden.canWater}/${CAN_CAPACITY})`, well.x + well.w / 2 + 8, well.y + 35, 17, '#ffffff', { align: 'center', weight: 'bold' });
  pen.say('Garden news', 906, 486, 16, FADED_INK, { font: DISPLAY, weight: 'bold' });
  garden.news.slice(-4).forEach((line, i) => {
    pen.say(`• ${line}`, 906, 510 + i * 22, 13, FADED_INK);
  });
}

// ---------------------------------------------------------------------------
// The tool row and the watering-can gauge under the beds
// ---------------------------------------------------------------------------

const TOOL_HINTS = {
  plant: 'Plant seeds (W: water, H: harvest)',
  water: 'Water a bed (1 water, 1 energy)',
  harvest: 'Click ripe crops to gather',
};

const TOOL_ICONS = { plant: sproutMark, water: dropMark, harvest: basketMark };

function drawToolRow(pen, garden) {
  pen.say('Tools', BEDS.left, 532, 15, FADED_INK, { font: DISPLAY, weight: 'bold' });
  ['plant', 'water', 'harvest'].forEach((tool, i) => {
    const r = toolButtonRect(i);
    const active = garden.tool === tool;
    pen.panel(r.x, r.y, r.w, r.h, active ? '#fff3c4' : undefined);
    if (active) pen.ring(r.x, r.y, r.w, r.h, 12, HIGHLIGHT, 3);
    TOOL_ICONS[tool](pen, r.x + r.w / 2, r.y + 18, 9);
    pen.say(TOOL_LABEL[tool], r.x + r.w / 2, r.y + 44, 15, INK, { align: 'center', weight: 'bold' });
  });
  const gauge = canGaugeRect();
  pen.panel(gauge.x, gauge.y, gauge.w, gauge.h);
  dropMark(pen, gauge.x + 18, gauge.y + 14, 8);
  pen.say('Water in can', gauge.x + 32, gauge.y + 20, 13, FADED_INK);
  pen.fillBox(gauge.x + 12, gauge.y + 28, gauge.w - 24, 14, 7, '#dcebf5');
  const fill = (gauge.w - 24) * (garden.canWater / CAN_CAPACITY);
  if (fill > 0) pen.fillBox(gauge.x + 12, gauge.y + 28, Math.max(fill, 14), 14, 7, '#4d8fd1');
  pen.say(`${garden.canWater}/${CAN_CAPACITY}`, gauge.x + gauge.w - 12, gauge.y + 20, 13, INK, { align: 'right', weight: 'bold' });
  pen.say(TOOL_HINTS[garden.tool], BEDS.left, 614, 14, '#7a6a55');
}

// ---------------------------------------------------------------------------
// The beds: soil, furrows, weeds, the crop, and its troubles
// ---------------------------------------------------------------------------

const SOIL_TONES = ['#9a6b40', '#7a5230', '#5d3d22'];
const WEED_BLADES = [[-14, 22], [-4, 30], [8, 24], [16, 18]];
const APHID_SPOTS = [[-8, 0], [4, -6], [10, 2], [-2, -10]];

function drawBed(pen, garden, bed, index, t, mouse) {
  const r = bedRect(index % BEDS.cols, Math.floor(index / BEDS.cols));
  const cx = r.x + r.w / 2;
  const g = pen.g;
  pen.fillBox(r.x, r.y, r.w, r.h, 10, SOIL_TONES[bed.moisture]);
  pen.ring(r.x, r.y, r.w, r.h, 10, '#6b4a2b', 2);
  g.strokeStyle = 'rgba(0,0,0,0.15)';
  g.lineWidth = 3;
  for (const fy of [r.y + 28, r.y + 56, r.y + 82]) {
    g.beginPath();
    g.moveTo(r.x + 10, fy);
    g.lineTo(r.x + r.w - 10, fy);
    g.stroke();
  }
  if (bed.weedy) {
    g.strokeStyle = '#7a8f5a';
    g.lineWidth = 3;
    for (const [dx, h] of WEED_BLADES) {
      g.beginPath();
      g.moveTo(cx + dx, r.y + r.h - 14);
      g.quadraticCurveTo(cx + dx - 6, r.y + r.h - 14 - h, cx + dx - 10, r.y + r.h - 14 - h - 6);
      g.stroke();
    }
    pen.say('weed!', cx, r.y + 18, 12, '#e8e0cc', { align: 'center', weight: 'bold' });
  }
  drawCrop(pen, bed, r, t);
  if (bed.crop !== null && bed.crop.withered) {
    const base = r.y + r.h - 16;
    g.strokeStyle = '#8a6d4b';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx - 12, base);
    g.lineTo(cx - 4, base - 26);
    g.moveTo(cx + 10, base);
    g.lineTo(cx + 4, base - 20);
    g.stroke();
    pen.say('withered', cx, r.y + 18, 12, '#ffd9a0', { align: 'center', weight: 'bold' });
  }
  if (bed.crop !== null && bed.crop.aphids) {
    const base = r.y + r.h - 30;
    for (const [dx, dy] of APHID_SPOTS) pen.disc(cx + dx, base + dy, 3, '#2b2b2b');
    pen.say('aphids! click to shoo', cx, r.y + 18, 11, '#ffe08a', { align: 'center', weight: 'bold' });
  }
  if (bedIsRipe(bed)) {
    pen.say('READY', cx, r.y + 16, 12, '#ffffff', { align: 'center', weight: 'bold' });
  }
  if (mouse && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
    pen.ring(r.x, r.y, r.w, r.h, 10, 'rgba(255, 255, 255, 0.8)', 3);
  }
}

function drawBedGrid(pen, garden, t, mouse) {
  garden.beds.forEach((bed, index) => drawBed(pen, garden, bed, index, t, mouse));
}

// ---------------------------------------------------------------------------
// Chrome: the sky behind everything, the top bar, the lawn in front
// ---------------------------------------------------------------------------

function drawBackdrop(pen, garden, t) {
  const g = pen.g;
  const season = SEASONS[seasonIndexForDay(garden.day)];
  const grad = g.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(1, season.skyLow);
  g.fillStyle = grad;
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const sunX = 1180;
  const sunY = 90 + Math.sin(t * 0.2) * 4;
  pen.disc(sunX, sunY, 52, 'rgba(255, 223, 77, 0.25)');
  pen.disc(sunX, sunY, 34, '#ffdf4d');
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t * 12 + i * 420) % 1500) - 120;
    const cy = 70 + i * 46;
    g.beginPath();
    g.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    g.ellipse(cx + 36, cy + 6, 38, 13, 0, 0, Math.PI * 2);
    g.fill();
  }
}

function drawHeaderBar(pen, garden) {
  const g = pen.g;
  g.fillStyle = 'rgba(93, 61, 34, 0.92)';
  g.fillRect(0, 0, CANVAS_W, 54);
  pen.say('⚡ Energy', 16, 34, 17, '#ffe9b0', { weight: 'bold' });
  pen.fillBox(110, 18, 150, 18, 9, 'rgba(0,0,0,0.35)');
  const energyFill = 150 * (garden.energy / DAY_ENERGY);
  if (energyFill > 0) pen.fillBox(110, 18, Math.max(energyFill, 18), 18, 9, '#7ec850');
  pen.say(`${garden.energy}/${DAY_ENERGY}`, 272, 34, 15, '#ffffff', { weight: 'bold' });
  const score = `${garden.coins}`;
  g.font = `bold 30px ${DISPLAY}`;
  const scoreW = g.measureText(score).width;
  coinMark(pen, CANVAS_W / 2 - scoreW / 2 - 22, 30, 13);
  pen.say(score, CANVAS_W / 2 - scoreW / 2, 38, 30, '#ffd94d', { font: DISPLAY, weight: 'bold' });
  pen.say('SCORE', CANVAS_W / 2, 52, 11, '#ffe9b0', { align: 'center' });
  const season = SEASONS[seasonIndexForDay(garden.day)];
  const dayLine = `Day ${Math.min(garden.day, TOTAL_DAYS)} / ${TOTAL_DAYS}  ·  ${season.name}`;
  pen.say(dayLine, CANVAS_W - 140, 26, 17, '#ffffff', { align: 'right', weight: 'bold' });
  pen.say(`Season ${seasonIndexForDay(garden.day) + 1} of 3`, CANVAS_W - 140, 46, 12, '#ffe9b0', { align: 'right' });
  const sound = soundButtonRect();
  pen.fillBox(sound.x, sound.y, sound.w, sound.h, 8, 'rgba(255,255,255,0.18)');
  pen.say(garden.soundOff ? '✕' : '♪', sound.x + sound.w / 2, sound.y + 25, 18, '#ffffff', { align: 'center' });
  const pause = pauseButtonRect();
  pen.fillBox(pause.x, pause.y, pause.w, pause.h, 8, 'rgba(255,255,255,0.18)');
  g.fillStyle = '#ffffff';
  g.fillRect(pause.x + 12, pause.y + 10, 5, 16);
  g.fillRect(pause.x + 20, pause.y + 10, 5, 16);
}

const FLOWER_SPOTS = [['#ff8fb0', 300, 700], ['#ffd94d', 700, 690], ['#c99df2', 820, 720], ['#ff8fb0', 560, 730]];

function drawLawn(pen, garden, t, mouse) {
  const g = pen.g;
  pen.fillBox(BEDS.left, 628, 636, 132, 12, '#79b34a');
  for (let i = 0; i < 40; i += 1) {
    const gx = BEDS.left + 12 + ((i * 53) % 612);
    const gy = 648 + ((i * 29) % 92);
    pen.disc(gx, gy, 2, '#8ed081');
  }
  for (const [colour, fx, fy] of FLOWER_SPOTS) {
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      pen.disc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4, colour);
    }
    pen.disc(fx, fy, 3.5, '#fff3c4');
  }
  drawPip(pen, 340, 752, t, garden.tool === 'water' && mouse.down);
  pen.say('Pip, your gardener', 340, 778, 13, '#3d5a22', { align: 'center', weight: 'bold' });
  const beeX = 260 + ((t * 40) % 620);
  const beeY = 660 + Math.sin(t * 2) * 14;
  pen.oval(beeX, beeY, 7, 5, '#ffd94d');
  g.fillStyle = '#3d2a18';
  g.fillRect(beeX - 2, beeY - 5, 3, 10);
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(beeX - 3, beeY - 7, 5, 3, -0.5, 0, Math.PI * 2);
  g.stroke();
  for (const pop of garden.popups) {
    g.globalAlpha = Math.max(0, 1 - pop.age / pop.life);
    pen.say(pop.text, pop.x, pop.y - pop.age * 30, 18, pop.colour, { align: 'center', weight: 'bold' });
    g.globalAlpha = 1;
  }
  for (const mote of garden.motes) {
    g.globalAlpha = Math.max(0, 1 - mote.age / mote.life);
    pen.disc(mote.x, mote.y, mote.r, mote.colour);
    g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// The two full-screen cards: title and season's end
// ---------------------------------------------------------------------------

function drawTitleCard(pen, garden, t) {
  const g = pen.g;
  drawBackdrop(pen, garden, t);
  g.fillStyle = 'rgba(40, 50, 20, 0.45)';
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  pen.panel(CANVAS_W / 2 - 340, 110, 680, 470, 'rgba(255, 251, 235, 0.97)');
  const cx = CANVAS_W / 2;
  pen.say('✦ Sunnypatch ✦', cx, 190, 52, '#3d7a2e', { align: 'center', font: DISPLAY, weight: 'bold' });
  pen.say('A little garden, three seasons, one watering can.', cx, 228, 19, FADED_INK, { align: 'center' });
  pen.say('Plant seeds, keep the soil wet, shoo the aphids,', cx, 268, 17, FADED_INK, { align: 'center' });
  pen.say('and harvest when the crops are ripe. Each crop loves', cx, 292, 17, FADED_INK, { align: 'center' });
  pen.say('one season — plant with the calendar, not against it.', cx, 316, 17, FADED_INK, { align: 'center' });
  pen.say('21 days · Spring → Summer → Autumn', cx, 356, 18, HIGHLIGHT, { align: 'center', weight: 'bold' });
  pen.say('Mouse: plant, water, harvest · 1–4 seeds · W water · N end day', cx, 396, 15, '#7a6a55', { align: 'center' });
  pen.say('R refill the can · M mute · P pause', cx, 420, 15, '#7a6a55', { align: 'center' });
  if (garden.bestScore > 0) {
    pen.say(`Best garden so far: ${garden.bestScore} coins`, cx, 460, 16, '#8a6d1f', { align: 'center', weight: 'bold' });
  }
  const b = startButtonRect();
  const pulse = 1 + 0.03 * Math.sin(t * 3);
  g.save();
  g.translate(cx, b.y + b.h / 2);
  g.scale(pulse, pulse);
  g.translate(-cx, -(b.y + b.h / 2));
  pen.fillBox(b.x, b.y, b.w, b.h, 14, '#3f9e4d');
  pen.say('▶  Start gardening', cx, b.y + 42, 24, '#ffffff', { align: 'center', weight: 'bold' });
  g.restore();
}

function drawFinalCard(pen, garden, t) {
  const g = pen.g;
  drawBackdrop(pen, garden, t);
  g.fillStyle = 'rgba(40, 50, 20, 0.5)';
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  pen.panel(CANVAS_W / 2 - 340, 90, 680, 520, 'rgba(255, 251, 235, 0.97)');
  const cx = CANVAS_W / 2;
  const fin = garden.final;
  pen.say('The season is over', cx, 160, 40, '#8a5a1f', { align: 'center', font: DISPLAY, weight: 'bold' });
  pen.say(fin.title, cx, 205, 26, '#3f9e4d', { align: 'center', font: DISPLAY, weight: 'bold' });
  pen.say(`Final score: ${fin.coins} coins`, cx, 265, 34, INK, { align: 'center', font: DISPLAY, weight: 'bold' });
  const rows = [
    ['Crops harvested', String(fin.picked)],
    ['Seeds planted', String(fin.sown)],
    ['Coins earned from harvests', `${fin.earned} coins`],
    ['Best single harvest', `${garden.tally.bestPick} coins`],
  ];
  rows.forEach(([name, value], i) => {
    const y = 320 + i * 36;
    pen.say(name, cx - 200, y, 18, FADED_INK);
    pen.say(value, cx + 200, y, 18, INK, { align: 'right', weight: 'bold' });
  });
  const basketY = 320 + rows.length * 36 + 8;
  pen.say('Your harvest basket:', cx, basketY, 17, FADED_INK, { align: 'center', weight: 'bold' });
  CROPS.forEach((crop, i) => {
    const fx = cx - 120 + i * 80;
    pen.disc(fx, basketY + 25, 9, crop.ripeTone);
    pen.say(`×${garden.basket[crop.id]}`, fx, basketY + 52, 14, INK, { align: 'center', weight: 'bold' });
  });
  const b = againButtonRect();
  pen.fillBox(b.x, b.y, b.w, b.h, 14, '#3f9e4d');
  pen.say('↻  Plant again', cx, b.y + 37, 22, '#ffffff', { align: 'center', weight: 'bold' });
  if (garden.bestScore > 0) {
    pen.say(`Best garden: ${garden.bestScore} coins`, cx, 596, 15, '#8a6d1f', { align: 'center' });
  }
}

// ---------------------------------------------------------------------------
// The frame itself
// ---------------------------------------------------------------------------

export function paint(g, garden, mouse, t) {
  const pen = makePen(g);
  g.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (garden.screen === 'title') {
    drawTitleCard(pen, garden, t);
    return;
  }
  if (garden.screen === 'over') {
    drawFinalCard(pen, garden, t);
    return;
  }
  drawBackdrop(pen, garden, t);
  drawHeaderBar(pen, garden);
  drawPouch(pen, garden);
  drawBasketPanel(pen, garden);
  drawCalendar(pen, garden);
  drawSideButtons(pen, garden);
  drawBedGrid(pen, garden, t, mouse);
  drawToolRow(pen, garden);
  drawLawn(pen, garden, t, mouse);
  if (mouse && mouse.x >= 0 && garden.tool === 'water') {
    drawHandCan(pen, mouse, t);
  }
  if (garden.paused) {
    g.fillStyle = 'rgba(40, 50, 20, 0.5)';
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);
    pen.say('Paused — press P to keep gardening', CANVAS_W / 2, CANVAS_H / 2, 30, '#ffffff', { align: 'center', font: DISPLAY, weight: 'bold' });
  }
}
