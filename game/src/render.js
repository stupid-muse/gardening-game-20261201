// Sunnypatch — all drawing lives here: one canvas, painted fresh each
// frame. Sky in the season's colours, the soil beds with a crop at every
// stage of its life, Pip the gardener with her watering can, the seed
// pouch and harvest basket on the left, the season calendar on the right.

import {
  BEDS, CANVAS_H, CANVAS_W, CROPS, CROP_INDEX, DAY_ENERGY, CAN_CAPACITY,
  SEASONS, SEASON_DAYS, TOTAL_DAYS, basketRect, bedRect, calendarCellRect,
  canGaugeRect, endDayButtonRect, againButtonRect, pauseButtonRect,
  seedBuyRect, seedCardRect, seasonIndexForDay, soundButtonRect,
  startButtonRect, todayCardRect, toolButtonRect, wellButtonRect,
} from './config.js';
import { TOOL_LABEL, bedIsRipe, priceFor, stageOf, todaysWeather } from './world.js';

const UI_FONT = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";
const DISPLAY_FONT = "Georgia, 'Times New Roman', serif";

function roundedRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function cardPanel(g, x, y, w, h, fill) {
  roundedRect(g, x, y, w, h, 12);
  g.fillStyle = fill ?? 'rgba(255, 251, 235, 0.94)';
  g.fill();
  g.strokeStyle = '#c9a86a';
  g.lineWidth = 2;
  g.stroke();
}

function label(g, text, x, y, size, colour, align, font, weight) {
  g.font = `${weight ?? ''} ${size}px ${font ?? UI_FONT}`;
  g.fillStyle = colour;
  g.textAlign = align ?? 'left';
  g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
}

// ---- little pictograms, drawn not typeset (no emoji font needed) ----------

function drawCoin(g, x, y, r) {
  g.fillStyle = '#ffd94d';
  g.beginPath();
  g.arc(x, y, r ?? 8, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#c9930a';
  g.lineWidth = 1.5;
  g.stroke();
  label(g, 'C', x, y + (r ?? 8) * 0.38, Math.round((r ?? 8) * 1.15), '#c9930a', 'center', UI_FONT, 'bold');
}

function drawDrop(g, x, y, s) {
  const size = s ?? 10;
  g.fillStyle = '#4d8fd1';
  g.beginPath();
  g.moveTo(x, y - size);
  g.quadraticCurveTo(x + size * 0.9, y + size * 0.2, x, y + size * 0.8);
  g.quadraticCurveTo(x - size * 0.9, y + size * 0.2, x, y - size);
  g.fill();
}

function drawSprout(g, x, y, s) {
  const size = s ?? 10;
  g.fillStyle = '#4da34a';
  g.beginPath();
  g.ellipse(x - size * 0.45, y - size * 0.2, size * 0.5, size * 0.28, -0.5, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.ellipse(x + size * 0.45, y - size * 0.2, size * 0.5, size * 0.28, 0.5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#4da34a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - size * 0.2);
  g.lineTo(x, y + size * 0.8);
  g.stroke();
}

function drawBasketMark(g, x, y, s) {
  const size = s ?? 10;
  g.fillStyle = '#b08954';
  g.beginPath();
  g.moveTo(x - size, y - size * 0.2);
  g.lineTo(x + size, y - size * 0.2);
  g.lineTo(x + size * 0.7, y + size * 0.8);
  g.lineTo(x - size * 0.7, y + size * 0.8);
  g.closePath();
  g.fill();
  g.strokeStyle = '#8a6d3f';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(x, y - size * 0.2, size * 0.7, Math.PI, 0);
  g.stroke();
}

// ---- crops ------------------------------------------------------------------

function oneLeaf(g, x, y, length, angle, colour) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.fillStyle = colour;
  g.beginPath();
  g.ellipse(0, -length / 2, length * 0.28, length / 2, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function leafFan(g, cx, base, crop, lengths) {
  lengths.forEach((len, i) => {
    const spread = (i - (lengths.length - 1) / 2) * 0.38;
    const dx = (i - (lengths.length - 1) / 2) * 8;
    oneLeaf(g, cx + dx, base, len, spread, crop.leafTone);
  });
}

function paintCrop(g, bed, rect, t) {
  const stage = stageOf(bed);
  if (stage === -1 || stage === 9) return;
  const crop = CROP_INDEX.get(bed.crop.kind);
  const cx = rect.x + rect.w / 2;
  const soil = rect.y + rect.h - 16;
  if (stage === 0) {
    // Just sown: a low mound and three dark seed specks.
    g.fillStyle = '#654628';
    g.beginPath();
    g.ellipse(cx, soil, 14, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#38260f';
    for (const dx of [-5, 0, 5]) {
      g.beginPath();
      g.arc(cx + dx, soil - 2, 2, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  if (stage === 1) {
    oneLeaf(g, cx - 3, soil, 18, -0.5, crop.leafTone);
    oneLeaf(g, cx + 3, soil, 18, 0.5, crop.leafTone);
    g.fillStyle = '#7ec850';
    g.beginPath();
    g.arc(cx, soil - 12, 3, 0, Math.PI * 2);
    g.fill();
    return;
  }
  if (stage === 2) {
    leafFan(g, cx, soil, crop, [24, 28, 30, 28, 24]);
    return;
  }
  if (stage === 3) {
    leafFan(g, cx, soil, crop, [30, 34, 36, 34, 30]);
    g.fillStyle = crop.fruitTone;
    g.globalAlpha = 0.85;
    for (const [dx, dy, r] of [[-8, -14, 5], [9, -18, 5], [0, -10, 4]]) {
      g.beginPath();
      g.arc(cx + dx, soil + dy, r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    return;
  }
  // Stage 4 — ripe and bobbing, with a sparkle to say "pick me".
  const bob = Math.sin(t * 2 + bed.crop.kind.length) * 2;
  leafFan(g, cx, soil + bob, crop, [32, 36, 40, 36, 32]);
  g.fillStyle = crop.ripeTone;
  if (bed.crop.kind === 'carrot') {
    for (const dx of [-10, 2, 12]) {
      g.beginPath();
      g.ellipse(cx + dx, soil - 2 + bob, 7, 9, 0, Math.PI, 0);
      g.fill();
    }
  } else if (bed.crop.kind === 'lettuce') {
    g.beginPath();
    g.arc(cx, soil - 14 + bob, 17, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = crop.fruitTone;
    g.beginPath();
    g.arc(cx - 5, soil - 18 + bob, 8, 0, Math.PI * 2);
    g.fill();
  } else if (bed.crop.kind === 'tomato') {
    for (const [dx, dy, r] of [[-11, -16, 9], [10, -20, 9], [0, -10, 8], [-3, -26, 7]]) {
      g.beginPath();
      g.arc(cx + dx, soil + dy + bob, r, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.beginPath();
    g.arc(cx - 14, soil - 19 + bob, 3, 0, Math.PI * 2);
    g.fill();
  } else {
    g.beginPath();
    g.ellipse(cx, soil - 12 + bob, 20, 15, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#c96a10';
    g.lineWidth = 2;
    for (const inset of [12, 20, 28]) {
      g.beginPath();
      g.ellipse(cx, soil - 12 + bob, 20 - Math.abs(inset - 20) * 0.6, 15, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#3e8f3e';
    g.fillRect(cx - 2, soil - 30 + bob, 4, 8);
  }
  const twinkle = 0.5 + 0.5 * Math.sin(t * 4);
  g.fillStyle = `rgba(255, 235, 120, ${0.4 + 0.6 * twinkle})`;
  g.font = '16px sans-serif';
  g.textAlign = 'center';
  g.fillText('✦', cx + 26, soil - 34 + bob);
  g.fillText('✦', cx - 28, soil - 22 + bob);
}

// ---- Pip and her can ----------------------------------------------------------

function paintPip(g, x, y, t, isWatering) {
  const sway = Math.sin(t * 1.5) * 2;
  g.save();
  g.translate(x + sway, y);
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
  g.fillStyle = '#f2c89b';
  g.beginPath();
  g.arc(0, -62, 11, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#e8c85a';
  g.beginPath();
  g.ellipse(0, -70, 22, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.arc(0, -71, 11, Math.PI, 0);
  g.fill();
  g.fillStyle = '#d9382b';
  g.fillRect(-11, -72, 22, 3);
  paintCan(g, 18, -46, t, isWatering);
  g.restore();
}

function paintCan(g, x, y, t, pouring) {
  g.fillStyle = '#7fb3d5';
  roundedRect(g, x, y, 26, 16, 4);
  g.fill();
  g.strokeStyle = '#5a8fb0';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x, y + 4);
  g.lineTo(x - 12, y - 6);
  g.moveTo(x + 26, y + 6);
  g.lineTo(x + 40, y + 16);
  g.stroke();
  g.fillStyle = '#5a8fb0';
  g.beginPath();
  g.arc(x + 42, y + 17, 4, 0, Math.PI * 2);
  g.fill();
  if (pouring) {
    g.fillStyle = '#7ec8f0';
    for (let i = 0; i < 4; i += 1) {
      const dy = (t * 90 + i * 14) % 34;
      g.beginPath();
      g.arc(x + 40 + i * 2, y + 22 + dy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function paintHandCan(g, mouse, t) {
  g.save();
  g.translate(mouse.x, mouse.y);
  g.fillStyle = '#7fb3d5';
  roundedRect(g, -6, -14, 30, 18, 4);
  g.fill();
  g.strokeStyle = '#5a8fb0';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-6, -10);
  g.lineTo(-20, -20);
  g.moveTo(24, -8);
  g.lineTo(38, 2);
  g.stroke();
  g.fillStyle = '#5a8fb0';
  g.beginPath();
  g.arc(40, 3, 4, 0, Math.PI * 2);
  g.fill();
  if (mouse.down) {
    g.fillStyle = '#7ec8f0';
    for (let i = 0; i < 4; i += 1) {
      const dy = (t * 90 + i * 14) % 30;
      g.beginPath();
      g.arc(38 + i * 2, 8 + dy, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

// ---- side panels ---------------------------------------------------------------

function paintWeatherMark(g, kind, x, y, size) {
  if (kind === 'sun') {
    g.fillStyle = '#f2b705';
    g.beginPath();
    g.arc(x, y, size * 0.42, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#f2b705';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55);
      g.lineTo(x + Math.cos(a) * size * 0.72, y + Math.sin(a) * size * 0.72);
      g.stroke();
    }
  } else if (kind === 'rain') {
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
  } else {
    g.fillStyle = '#b8c4cc';
    g.beginPath();
    g.arc(x - 6, y, size * 0.26, 0, Math.PI * 2);
    g.arc(x + 5, y - 2, size * 0.3, 0, Math.PI * 2);
    g.arc(x + 2, y + 3, size * 0.26, 0, Math.PI * 2);
    g.fill();
  }
}

function paintSeedPouch(g, garden) {
  drawSprout(g, 20, 78, 9);
  label(g, 'Seed Pouch', 36, 84, 20, '#5b4636', 'left', DISPLAY_FONT, 'bold');
  CROPS.forEach((crop, i) => {
    const r = seedCardRect(i);
    const chosen = garden.chosenSeed === crop.id && garden.tool === 'plant';
    cardPanel(g, r.x, r.y, r.w, r.h, chosen ? '#fff3c4' : undefined);
    if (chosen) {
      g.strokeStyle = '#e8890c';
      g.lineWidth = 3;
      roundedRect(g, r.x, r.y, r.w, r.h, 12);
      g.stroke();
    }
    g.fillStyle = crop.leafTone;
    roundedRect(g, r.x + 10, r.y + 12, 44, 52, 6);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillRect(r.x + 16, r.y + 20, 32, 4);
    g.fillRect(r.x + 16, r.y + 28, 24, 4);
    label(g, `×${garden.seedPouch[crop.id]}`, r.x + 32, r.y + 58, 13, '#ffffff', 'center', UI_FONT, 'bold');
    label(g, crop.name, r.x + 64, r.y + 26, 16, '#3d2a18', 'left', UI_FONT, 'bold');
    label(g, `${crop.growDays}d · ${crop.tagline}`, r.x + 64, r.y + 46, 12, '#7a6a55');
    label(g, `Sells ${priceFor(garden, crop)} coins`, r.x + 64, r.y + 64, 12, '#8a6d1f');
    const season = SEASONS[crop.lovesSeason];
    g.fillStyle = season.tint;
    roundedRect(g, r.x + 64, r.y + 72, 62, 18, 9);
    g.fill();
    label(g, `♥ ${season.name}`, r.x + 95, r.y + 85, 11, '#ffffff', 'center', UI_FONT, 'bold');
    const b = seedBuyRect(i);
    g.fillStyle = garden.coins >= crop.seedCost ? '#3f9e4d' : '#b8b0a0';
    roundedRect(g, b.x, b.y, b.w, b.h, 6);
    g.fill();
    drawCoin(g, b.x + 10, b.y + 11, 6);
    label(g, `BUY ${crop.seedCost}`, b.x + b.w / 2 + 5, b.y + 15, 11, '#ffffff', 'center', UI_FONT, 'bold');
  });
  label(g, 'Click a packet to plant it · keys 1–4', 12, 92 + CROPS.length * 108 + 2, 12, '#7a6a55');
}

function paintBasket(g, garden) {
  const r = basketRect();
  cardPanel(g, r.x, r.y, r.w, r.h);
  drawBasketMark(g, r.x + 20, r.y + 18, 9);
  label(g, 'Harvest Basket', r.x + 36, r.y + 24, 17, '#5b4636', 'left', DISPLAY_FONT, 'bold');
  let y = r.y + 48;
  for (const crop of CROPS) {
    g.fillStyle = crop.ripeTone;
    g.beginPath();
    g.arc(r.x + 22, y - 4, 7, 0, Math.PI * 2);
    g.fill();
    label(g, crop.short, r.x + 36, y, 14, '#3d2a18');
    label(g, `× ${garden.basket[crop.id]}`, r.x + 130, y, 14, '#3d2a18', 'left', UI_FONT, 'bold');
    label(g, `${garden.tally.earnedPerCrop[crop.id]} coins`, r.x + 224, y, 13, '#8a6d1f', 'right');
    y += 22;
  }
  label(g, `Total earned: ${garden.tally.earned} coins`, r.x + 12, r.y + 150, 13, '#5b4636', 'left', UI_FONT, 'bold');
}

function paintCalendar(g, garden) {
  label(g, 'Season Calendar', 906, 84, 20, '#5b4636', 'left', DISPLAY_FONT, 'bold');
  SEASONS.forEach((season, s) => {
    label(g, season.name, 906, 92 + s * 62 + 26, 14, '#5b4636', 'left', UI_FONT, 'bold');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const day = s * SEASON_DAYS + d + 1;
      const cell = calendarCellRect(s, d);
      const isToday = day === garden.day;
      const isPast = day < garden.day;
      g.fillStyle = isToday ? '#fff3c4' : isPast ? '#e8e0cc' : '#ffffff';
      roundedRect(g, cell.x, cell.y, cell.w, cell.h, 8);
      g.fill();
      g.strokeStyle = isToday ? '#e8890c' : '#c9a86a';
      g.lineWidth = isToday ? 3 : 1.5;
      g.stroke();
      g.globalAlpha = isPast ? 0.45 : 1;
      label(g, String(day), cell.x + cell.w / 2, cell.y + 15, 11, '#3d2a18', 'center', UI_FONT, 'bold');
      paintWeatherMark(g, garden.forecast[day - 1], cell.x + cell.w / 2, cell.y + 27, 13);
      g.globalAlpha = 1;
    }
  });
  const card = todayCardRect();
  cardPanel(g, card.x, card.y, card.w, card.h);
  const weather = todaysWeather(garden);
  paintWeatherMark(g, weather, card.x + 20, card.y + 17, 18);
  const note = weather === 'rain'
    ? 'Rain today — the beds water themselves!'
    : weather === 'cloud'
      ? 'Cloudy today — steady growing weather.'
      : 'Sunny today — water often, crops love it.';
  label(g, note, card.x + 40, card.y + 22, 14, '#3d2a18');
}

function paintRightButtons(g, garden) {
  const end = endDayButtonRect();
  g.fillStyle = '#e8890c';
  roundedRect(g, end.x, end.y, end.w, end.h, 12);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.25)';
  roundedRect(g, end.x, end.y, end.w, 22, 12);
  g.fill();
  label(g, garden.day >= TOTAL_DAYS ? '☾ Finish the season' : '☾ End Day  →  Tomorrow', end.x + end.w / 2, end.y + 35, 20, '#ffffff', 'center', UI_FONT, 'bold');
  const well = wellButtonRect();
  g.fillStyle = '#4d8fd1';
  roundedRect(g, well.x, well.y, well.w, well.h, 12);
  g.fill();
  drawDrop(g, well.x + 52, well.y + 27, 11);
  label(g, `Well — refill the can  (${garden.canWater}/${CAN_CAPACITY})`, well.x + well.w / 2 + 8, well.y + 35, 17, '#ffffff', 'center', UI_FONT, 'bold');
  label(g, 'Garden news', 906, 486, 16, '#5b4636', 'left', DISPLAY_FONT, 'bold');
  let y = 510;
  for (const line of garden.news.slice(-4)) {
    label(g, `• ${line}`, 906, y, 13, '#5b4636');
    y += 22;
  }
}

function paintToolbelt(g, garden) {
  label(g, 'Tools', BEDS.left, 532, 15, '#5b4636', 'left', DISPLAY_FONT, 'bold');
  const hints = {
    plant: 'Plant seeds (W: water, H: harvest)',
    water: 'Water a bed (1 water, 1 energy)',
    harvest: 'Click ripe crops to gather',
  };
  ['plant', 'water', 'harvest'].forEach((tool, i) => {
    const r = toolButtonRect(i);
    const active = garden.tool === tool;
    cardPanel(g, r.x, r.y, r.w, r.h, active ? '#fff3c4' : undefined);
    if (active) {
      g.strokeStyle = '#e8890c';
      g.lineWidth = 3;
      roundedRect(g, r.x, r.y, r.w, r.h, 12);
      g.stroke();
    }
    if (tool === 'plant') drawSprout(g, r.x + r.w / 2, r.y + 18, 9);
    if (tool === 'water') drawDrop(g, r.x + r.w / 2, r.y + 18, 9);
    if (tool === 'harvest') drawBasketMark(g, r.x + r.w / 2, r.y + 18, 9);
    label(g, TOOL_LABEL[tool], r.x + r.w / 2, r.y + 44, 15, '#3d2a18', 'center', UI_FONT, 'bold');
  });
  const gauge = canGaugeRect();
  cardPanel(g, gauge.x, gauge.y, gauge.w, gauge.h);
  drawDrop(g, gauge.x + 18, gauge.y + 14, 8);
  label(g, 'Water in can', gauge.x + 32, gauge.y + 20, 13, '#5b4636');
  g.fillStyle = '#dcebf5';
  roundedRect(g, gauge.x + 12, gauge.y + 28, gauge.w - 24, 14, 7);
  g.fill();
  const fill = (gauge.w - 24) * (garden.canWater / CAN_CAPACITY);
  if (fill > 0) {
    g.fillStyle = '#4d8fd1';
    roundedRect(g, gauge.x + 12, gauge.y + 28, Math.max(fill, 14), 14, 7);
    g.fill();
  }
  label(g, `${garden.canWater}/${CAN_CAPACITY}`, gauge.x + gauge.w - 12, gauge.y + 20, 13, '#3d2a18', 'right', UI_FONT, 'bold');
  label(g, hints[garden.tool], BEDS.left, 614, 14, '#7a6a55');
}

// ---- the beds themselves -----------------------------------------------------

function paintBeds(g, garden, t, mouse) {
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) {
      const index = row * BEDS.cols + col;
      const bed = garden.beds[index];
      const r = bedRect(col, row);
      g.fillStyle = bed.moisture === 2 ? '#5d3d22' : bed.moisture === 1 ? '#7a5230' : '#9a6b40';
      roundedRect(g, r.x, r.y, r.w, r.h, 10);
      g.fill();
      g.strokeStyle = '#6b4a2b';
      g.lineWidth = 2;
      g.stroke();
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
        for (const [dx, h] of [[-14, 22], [-4, 30], [8, 24], [16, 18]]) {
          g.beginPath();
          g.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 14);
          g.quadraticCurveTo(r.x + r.w / 2 + dx - 6, r.y + r.h - 14 - h, r.x + r.w / 2 + dx - 10, r.y + r.h - 14 - h - 6);
          g.stroke();
        }
        label(g, 'weed!', r.x + r.w / 2, r.y + 18, 12, '#e8e0cc', 'center', UI_FONT, 'bold');
      }
      paintCrop(g, bed, r, t);
      if (bed.crop !== null && bed.crop.withered) {
        const cx = r.x + r.w / 2;
        const base = r.y + r.h - 16;
        g.strokeStyle = '#8a6d4b';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - 12, base);
        g.lineTo(cx - 4, base - 26);
        g.moveTo(cx + 10, base);
        g.lineTo(cx + 4, base - 20);
        g.stroke();
        label(g, 'withered', cx, r.y + 18, 12, '#ffd9a0', 'center', UI_FONT, 'bold');
      }
      if (bed.crop !== null && bed.crop.aphids) {
        const cx = r.x + r.w / 2;
        const base = r.y + r.h - 30;
        g.fillStyle = '#2b2b2b';
        for (const [dx, dy] of [[-8, 0], [4, -6], [10, 2], [-2, -10]]) {
          g.beginPath();
          g.arc(cx + dx, base + dy, 3, 0, Math.PI * 2);
          g.fill();
        }
        label(g, 'aphids! click to shoo', cx, r.y + 18, 11, '#ffe08a', 'center', UI_FONT, 'bold');
      }
      if (bedIsRipe(bed)) {
        label(g, 'READY', r.x + r.w / 2, r.y + 16, 12, '#ffffff', 'center', UI_FONT, 'bold');
      }
      if (mouse && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
        g.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        g.lineWidth = 3;
        roundedRect(g, r.x, r.y, r.w, r.h, 10);
        g.stroke();
      }
    }
  }
}

// ---- chrome: top bar, sky, foreground strip ------------------------------------

function paintTopBar(g, garden) {
  g.fillStyle = 'rgba(93, 61, 34, 0.92)';
  g.fillRect(0, 0, CANVAS_W, 54);
  label(g, '⚡ Energy', 16, 34, 17, '#ffe9b0', 'left', UI_FONT, 'bold');
  g.fillStyle = 'rgba(0,0,0,0.35)';
  roundedRect(g, 110, 18, 150, 18, 9);
  g.fill();
  const energyFill = 150 * (garden.energy / DAY_ENERGY);
  if (energyFill > 0) {
    g.fillStyle = '#7ec850';
    roundedRect(g, 110, 18, Math.max(energyFill, 18), 18, 9);
    g.fill();
  }
  label(g, `${garden.energy}/${DAY_ENERGY}`, 272, 34, 15, '#ffffff', 'left', UI_FONT, 'bold');
  const score = `${garden.coins}`;
  g.font = `bold 30px ${DISPLAY_FONT}`;
  const scoreW = g.measureText(score).width;
  drawCoin(g, CANVAS_W / 2 - scoreW / 2 - 22, 30, 13);
  label(g, score, CANVAS_W / 2 - scoreW / 2, 38, 30, '#ffd94d', 'left', DISPLAY_FONT, 'bold');
  label(g, 'SCORE', CANVAS_W / 2, 52, 11, '#ffe9b0', 'center');
  const season = SEASONS[seasonIndexForDay(garden.day)];
  label(g, `Day ${Math.min(garden.day, TOTAL_DAYS)} / ${TOTAL_DAYS}  ·  ${season.name}`, CANVAS_W - 140, 26, 17, '#ffffff', 'right', UI_FONT, 'bold');
  label(g, `Season ${seasonIndexForDay(garden.day) + 1} of 3`, CANVAS_W - 140, 46, 12, '#ffe9b0', 'right');
  const sound = soundButtonRect();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  roundedRect(g, sound.x, sound.y, sound.w, sound.h, 8);
  g.fill();
  label(g, garden.soundOff ? '✕' : '♪', sound.x + sound.w / 2, sound.y + 25, 18, '#ffffff', 'center');
  const pause = pauseButtonRect();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  roundedRect(g, pause.x, pause.y, pause.w, pause.h, 8);
  g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(pause.x + 12, pause.y + 10, 5, 16);
  g.fillRect(pause.x + 20, pause.y + 10, 5, 16);
}

function paintSky(g, garden, t) {
  const season = SEASONS[seasonIndexForDay(garden.day)];
  const grad = g.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(1, season.skyLow);
  g.fillStyle = grad;
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const sunX = 1180;
  const sunY = 90 + Math.sin(t * 0.2) * 4;
  g.fillStyle = 'rgba(255, 223, 77, 0.25)';
  g.beginPath();
  g.arc(sunX, sunY, 52, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffdf4d';
  g.beginPath();
  g.arc(sunX, sunY, 34, 0, Math.PI * 2);
  g.fill();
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

function paintForeground(g, garden, t, mouse) {
  g.fillStyle = '#79b34a';
  roundedRect(g, BEDS.left, 628, 636, 132, 12);
  g.fill();
  g.fillStyle = '#8ed081';
  for (let i = 0; i < 40; i += 1) {
    const gx = BEDS.left + 12 + ((i * 53) % 612);
    const gy = 648 + ((i * 29) % 92);
    g.beginPath();
    g.arc(gx, gy, 2, 0, Math.PI * 2);
    g.fill();
  }
  for (const [colour, fx, fy] of [['#ff8fb0', 300, 700], ['#ffd94d', 700, 690], ['#c99df2', 820, 720], ['#ff8fb0', 560, 730]]) {
    g.fillStyle = colour;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      g.beginPath();
      g.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#fff3c4';
    g.beginPath();
    g.arc(fx, fy, 3.5, 0, Math.PI * 2);
    g.fill();
  }
  paintPip(g, 340, 752, t, garden.tool === 'water' && mouse.down);
  label(g, 'Pip, your gardener', 340, 778, 13, '#3d5a22', 'center', UI_FONT, 'bold');
  const beeX = 260 + ((t * 40) % 620);
  const beeY = 660 + Math.sin(t * 2) * 14;
  g.fillStyle = '#ffd94d';
  g.beginPath();
  g.ellipse(beeX, beeY, 7, 5, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#3d2a18';
  g.fillRect(beeX - 2, beeY - 5, 3, 10);
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(beeX - 3, beeY - 7, 5, 3, -0.5, 0, Math.PI * 2);
  g.stroke();
  for (const pop of garden.popups) {
    g.globalAlpha = Math.max(0, 1 - pop.age / pop.life);
    label(g, pop.text, pop.x, pop.y - pop.age * 30, 18, pop.colour, 'center', UI_FONT, 'bold');
    g.globalAlpha = 1;
  }
  for (const mote of garden.motes) {
    g.globalAlpha = Math.max(0, 1 - mote.age / mote.life);
    g.fillStyle = mote.colour;
    g.beginPath();
    g.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
  }
}

// ---- whole screens ---------------------------------------------------------------

function paintTitle(g, garden, t) {
  paintSky(g, garden, t);
  g.fillStyle = 'rgba(40, 50, 20, 0.45)';
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  cardPanel(g, CANVAS_W / 2 - 340, 110, 680, 470, 'rgba(255, 251, 235, 0.97)');
  label(g, '✦ Sunnypatch ✦', CANVAS_W / 2, 190, 52, '#3d7a2e', 'center', DISPLAY_FONT, 'bold');
  label(g, 'A little garden, three seasons, one watering can.', CANVAS_W / 2, 228, 19, '#5b4636', 'center');
  label(g, 'Plant seeds, keep the soil wet, shoo the aphids,', CANVAS_W / 2, 268, 17, '#5b4636', 'center');
  label(g, 'and harvest when the crops are ripe. Each crop loves', CANVAS_W / 2, 292, 17, '#5b4636', 'center');
  label(g, 'one season — plant with the calendar, not against it.', CANVAS_W / 2, 316, 17, '#5b4636', 'center');
  label(g, '21 days · Spring → Summer → Autumn', CANVAS_W / 2, 356, 18, '#e8890c', 'center', UI_FONT, 'bold');
  label(g, 'Mouse: plant, water, harvest · 1–4 seeds · W water · N end day', CANVAS_W / 2, 396, 15, '#7a6a55', 'center');
  label(g, 'R refill the can · M mute · P pause', CANVAS_W / 2, 420, 15, '#7a6a55', 'center');
  if (garden.bestScore > 0) {
    label(g, `Best garden so far: ${garden.bestScore} coins`, CANVAS_W / 2, 460, 16, '#8a6d1f', 'center', UI_FONT, 'bold');
  }
  const b = startButtonRect();
  const pulse = 1 + 0.03 * Math.sin(t * 3);
  g.save();
  g.translate(CANVAS_W / 2, b.y + b.h / 2);
  g.scale(pulse, pulse);
  g.translate(-CANVAS_W / 2, -(b.y + b.h / 2));
  g.fillStyle = '#3f9e4d';
  roundedRect(g, b.x, b.y, b.w, b.h, 14);
  g.fill();
  label(g, '▶  Start gardening', CANVAS_W / 2, b.y + 42, 24, '#ffffff', 'center', UI_FONT, 'bold');
  g.restore();
}

function paintFinal(g, garden, t) {
  paintSky(g, garden, t);
  g.fillStyle = 'rgba(40, 50, 20, 0.5)';
  g.fillRect(0, 0, CANVAS_W, CANVAS_H);
  cardPanel(g, CANVAS_W / 2 - 340, 90, 680, 520, 'rgba(255, 251, 235, 0.97)');
  label(g, 'The season is over', CANVAS_W / 2, 160, 40, '#8a5a1f', 'center', DISPLAY_FONT, 'bold');
  const fin = garden.final;
  label(g, fin.title, CANVAS_W / 2, 205, 26, '#3f9e4d', 'center', DISPLAY_FONT, 'bold');
  label(g, `Final score: ${fin.coins} coins`, CANVAS_W / 2, 265, 34, '#3d2a18', 'center', DISPLAY_FONT, 'bold');
  const rows = [
    ['Crops harvested', String(fin.picked)],
    ['Seeds planted', String(fin.sown)],
    ['Coins earned from harvests', `${fin.earned} coins`],
    ['Best single harvest', `${garden.tally.bestPick} coins`],
  ];
  let y = 320;
  for (const [name, value] of rows) {
    label(g, name, CANVAS_W / 2 - 200, y, 18, '#5b4636');
    label(g, value, CANVAS_W / 2 + 200, y, 18, '#3d2a18', 'right', UI_FONT, 'bold');
    y += 36;
  }
  y += 8;
  label(g, 'Your harvest basket:', CANVAS_W / 2, y, 17, '#5b4636', 'center', UI_FONT, 'bold');
  y += 30;
  CROPS.forEach((crop, i) => {
    const cx = CANVAS_W / 2 - 120 + i * 80;
    g.fillStyle = crop.ripeTone;
    g.beginPath();
    g.arc(cx, y - 5, 9, 0, Math.PI * 2);
    g.fill();
    label(g, `×${garden.basket[crop.id]}`, cx, y + 22, 14, '#3d2a18', 'center', UI_FONT, 'bold');
  });
  const b = againButtonRect();
  g.fillStyle = '#3f9e4d';
  roundedRect(g, b.x, b.y, b.w, b.h, 14);
  g.fill();
  label(g, '↻  Plant again', CANVAS_W / 2, b.y + 37, 22, '#ffffff', 'center', UI_FONT, 'bold');
  if (garden.bestScore > 0) {
    label(g, `Best garden: ${garden.bestScore} coins`, CANVAS_W / 2, 596, 15, '#8a6d1f', 'center');
  }
}

export function paint(g, garden, mouse, t) {
  g.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (garden.screen === 'title') {
    paintTitle(g, garden, t);
    return;
  }
  if (garden.screen === 'over') {
    paintFinal(g, garden, t);
    return;
  }
  paintSky(g, garden, t);
  paintTopBar(g, garden);
  paintSeedPouch(g, garden);
  paintBasket(g, garden);
  paintCalendar(g, garden);
  paintRightButtons(g, garden);
  paintBeds(g, garden, t, mouse);
  paintToolbelt(g, garden);
  paintForeground(g, garden, t, mouse);
  if (mouse && mouse.x >= 0 && garden.tool === 'water') {
    paintHandCan(g, mouse, t);
  }
  if (garden.paused) {
    g.fillStyle = 'rgba(40, 50, 20, 0.5)';
    g.fillRect(0, 0, CANVAS_W, CANVAS_H);
    label(g, 'Paused — press P to keep gardening', CANVAS_W / 2, CANVAS_H / 2, 30, '#ffffff', 'center', DISPLAY_FONT, 'bold');
  }
}
