// Sunnypatch — everything the player sees, drawn on one canvas: sky and
// season light, the beds with crops at every stage of growth, the gardener
// with her watering can, the seed and harvest inventory, the season calendar,
// and the title and game-over screens.

import {
  CROPS, CROP_BY_ID, DAYS_PER_SEASON, DAYS_TOTAL, ENERGY_MAX, GARDEN, LEFT, RIGHT,
  SEASONS, TANK_MAX, VIEW_H, VIEW_W, buyButtonRect, calendarCellRect,
  endDayRect, muteRect, pauseRect, plotRect, restartButtonRect, seedCardRect,
  seasonOf, startButtonRect, tankRect, toolRect, wellRect,
} from './config.js';
import { TOOL_NAMES, growthStage, isRipe, sellPrice, weatherToday } from './world.js';

const FONT = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(255, 251, 235, 0.94)') {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'left', font = FONT, weight = '') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Small drawn icons (this machine has no colour-emoji font, so the game
// draws its own): a gold coin, a water droplet, a sprout and a basket.
function coinIcon(ctx, x, y, r = 8) {
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9930a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#c9930a';
  ctx.font = `bold ${Math.round(r * 1.1)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', x, y + 0.5);
  ctx.textBaseline = 'alphabetic';
}

function dropletIcon(ctx, x, y, s = 10) {
  ctx.fillStyle = '#4d8fd1';
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.9, y + s * 0.2, x, y + s * 0.8);
  ctx.quadraticCurveTo(x - s * 0.9, y + s * 0.2, x, y - s);
  ctx.fill();
}

function sproutIcon(ctx, x, y, s = 10) {
  ctx.fillStyle = '#4da34a';
  ctx.beginPath();
  ctx.ellipse(x - s * 0.45, y - s * 0.2, s * 0.5, s * 0.28, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + s * 0.45, y - s * 0.2, s * 0.5, s * 0.28, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4da34a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.2);
  ctx.lineTo(x, y + s * 0.8);
  ctx.stroke();
}

function basketIcon(ctx, x, y, s = 10) {
  ctx.fillStyle = '#b08954';
  ctx.beginPath();
  ctx.moveTo(x - s, y - s * 0.2);
  ctx.lineTo(x + s, y - s * 0.2);
  ctx.lineTo(x + s * 0.7, y + s * 0.8);
  ctx.lineTo(x - s * 0.7, y + s * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6d3f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.2, s * 0.7, Math.PI, 0);
  ctx.stroke();
}

// ---- plants ---------------------------------------------------------------

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, plot, rect, t) {
  const stage = growthStage(plot);
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 16;
  if (stage === -1 || stage === 5) return;
  const crop = CROP_BY_ID[plot.crop.type];
  if (stage === 0) {
    // Freshly sown: a little mound with seed dots.
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.ellipse(cx, base, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2a18';
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    drawLeaf(ctx, cx - 3, base, 18, -0.5, crop.leaf);
    drawLeaf(ctx, cx + 3, base, 18, 0.5, crop.leaf);
    ctx.fillStyle = '#7ec850';
    ctx.beginPath();
    ctx.arc(cx, base - 12, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 2) {
    for (const [dx, a, len] of [[-12, -0.7, 26], [0, 0, 30], [12, 0.7, 26], [-6, -0.3, 24], [6, 0.3, 24]]) {
      drawLeaf(ctx, cx + dx, base, len, a, crop.leaf);
    }
    return;
  }
  if (stage === 3) {
    for (const [dx, a, len] of [[-16, -0.8, 32], [-7, -0.3, 34], [7, 0.3, 34], [16, 0.8, 32], [0, 0, 36]]) {
      drawLeaf(ctx, cx + dx, base, len, a, crop.leaf);
    }
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.85;
    for (const [dx, dy, r] of [[-8, -14, 5], [9, -18, 5], [0, -10, 4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }
  // Stage 4, ripe: the full plant with its fruit, gently bobbing, sparkling.
  const bob = Math.sin(t * 2 + plot.crop.type.length) * 2;
  for (const [dx, a, len] of [[-18, -0.9, 34], [-8, -0.35, 38], [8, 0.35, 38], [18, 0.9, 34], [0, 0, 40]]) {
    drawLeaf(ctx, cx + dx, base + bob, len, a, crop.leaf);
  }
  ctx.fillStyle = crop.ripe;
  if (plot.crop.type === 'carrot') {
    // Carrots hide: show orange shoulders poking out of the soil.
    for (const dx of [-10, 2, 12]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, base - 2, 7, 9, 0, Math.PI, 0);
      ctx.fill();
    }
  } else if (plot.crop.type === 'lettuce') {
    ctx.beginPath();
    ctx.arc(cx, base - 14 + bob, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx - 5, base - 18 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (plot.crop.type === 'tomato') {
    for (const [dx, dy, r] of [[-11, -16, 9], [10, -20, 9], [0, -10, 8], [-3, -26, 7]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy + bob, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(cx - 14, base - 19 + bob, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Pumpkin: one big golden fruit on the vine.
    ctx.beginPath();
    ctx.ellipse(cx, base - 12 + bob, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a10';
    ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(cx, base - 12 + bob, 20 - Math.abs(dx), 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#3e8f3e';
    ctx.fillRect(cx - 2, base - 30 + bob, 4, 8);
  }
  // Sparkle: this one is ready.
  const tw = 0.5 + 0.5 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255, 235, 120, ${0.4 + 0.6 * tw})`;
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', cx + 26, base - 34 + bob);
  ctx.fillText('✦', cx - 28, base - 22 + bob);
}

// ---- the gardener ---------------------------------------------------------

function drawGardener(ctx, x, y, t, watering) {
  // Pip, the gardener: straw hat, green apron, and a watering can in hand.
  const sway = Math.sin(t * 1.5) * 2;
  ctx.save();
  ctx.translate(x + sway, y);
  // Legs.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-9, -26, 7, 26);
  ctx.fillRect(3, -26, 7, 26);
  // Apron dress.
  ctx.fillStyle = '#3f9e4d';
  ctx.beginPath();
  ctx.moveTo(-14, -52);
  ctx.lineTo(14, -52);
  ctx.lineTo(18, -22);
  ctx.lineTo(-18, -22);
  ctx.closePath();
  ctx.fill();
  // Arms reaching forward to the can.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -48);
  ctx.lineTo(16, -38);
  ctx.moveTo(10, -48);
  ctx.lineTo(20, -40);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -62, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -70, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -71, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d9382b';
  ctx.fillRect(-11, -72, 22, 3);
  // The watering can, held out in front.
  ctx.fillStyle = '#7fb3d5';
  rr(ctx, 18, -46, 26, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#5a8fb0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, -42);
  ctx.lineTo(6, -52);
  ctx.moveTo(44, -40);
  ctx.lineTo(58, -30);
  ctx.stroke();
  ctx.fillStyle = '#5a8fb0';
  ctx.beginPath();
  ctx.arc(60, -29, 4, 0, Math.PI * 2);
  ctx.fill();
  if (watering) {
    ctx.fillStyle = '#7ec8f0';
    for (let i = 0; i < 4; i += 1) {
      const dy = ((t * 90 + i * 14) % 34);
      ctx.beginPath();
      ctx.arc(58 + i * 2, -24 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCanCursor(ctx, x, y, t, watering) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#7fb3d5';
  rr(ctx, -6, -14, 30, 18, 4);
  ctx.fill();
  ctx.strokeStyle = '#5a8fb0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.lineTo(-20, -20);
  ctx.moveTo(24, -8);
  ctx.lineTo(38, 2);
  ctx.stroke();
  ctx.fillStyle = '#5a8fb0';
  ctx.beginPath();
  ctx.arc(40, 3, 4, 0, Math.PI * 2);
  ctx.fill();
  if (watering) {
    ctx.fillStyle = '#7ec8f0';
    for (let i = 0; i < 4; i += 1) {
      const dy = ((t * 90 + i * 14) % 30);
      ctx.beginPath();
      ctx.arc(38 + i * 2, 8 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- panels ---------------------------------------------------------------

function weatherGlyph(ctx, kind, x, y, size) {
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (kind === 'sun') {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * size * 0.55, y + Math.sin(a) * size * 0.55);
      ctx.lineTo(x + Math.cos(a) * size * 0.72, y + Math.sin(a) * size * 0.72);
      ctx.stroke();
    }
  } else if (kind === 'rain') {
    ctx.fillStyle = '#8fa8bf';
    ctx.beginPath();
    ctx.arc(x - 5, y - 3, size * 0.28, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 3, size * 0.28, 0, Math.PI * 2);
    ctx.arc(x, y - 7, size * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4d8fd1';
    ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 8);
      ctx.lineTo(x + dx - 2, y + 15);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#b8c4cc';
    ctx.beginPath();
    ctx.arc(x - 6, y, size * 0.26, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 2, size * 0.3, 0, Math.PI * 2);
    ctx.arc(x + 2, y + 3, size * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textBaseline = 'alphabetic';
}

function drawSeedCards(ctx, state) {
  sproutIcon(ctx, LEFT.x + 12, 78, 9);
  text(ctx, 'Seed Pouch', LEFT.x + 28, 84, 20, '#5b4636', 'left', SERIF, 'bold');
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedCardRect(i);
    const selected = state.selectedSeed === crop.id && state.tool === 'plant';
    panel(ctx, r.x, r.y, r.w, r.h, selected ? '#fff3c4' : 'rgba(255, 251, 235, 0.94)');
    if (selected) {
      ctx.strokeStyle = '#e8890c';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.stroke();
    }
    // Packet: a little seed envelope with the crop's leaf colour.
    ctx.fillStyle = crop.leaf;
    rr(ctx, r.x + 10, r.y + 12, 44, 52, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(r.x + 16, r.y + 20, 32, 4);
    ctx.fillRect(r.x + 16, r.y + 28, 24, 4);
    text(ctx, `×${state.seeds[crop.id]}`, r.x + 32, r.y + 58, 13, '#ffffff', 'center', FONT, 'bold');
    text(ctx, crop.name, r.x + 64, r.y + 26, 16, '#3d2a18', 'left', FONT, 'bold');
    text(ctx, `${crop.days}d · ${crop.blurb}`, r.x + 64, r.y + 46, 12, '#7a6a55', 'left');
    text(ctx, `Sells ${sellPrice(state, crop)} coins`, r.x + 64, r.y + 64, 12, '#8a6d1f', 'left');
    const season = SEASONS[crop.season];
    ctx.fillStyle = season.color;
    rr(ctx, r.x + 64, r.y + 72, 62, 18, 9);
    ctx.fill();
    text(ctx, `♥ ${season.name}`, r.x + 95, r.y + 85, 11, '#ffffff', 'center', FONT, 'bold');
    const b = buyButtonRect(i);
    ctx.fillStyle = state.coins >= crop.cost ? '#3f9e4d' : '#b8b0a0';
    rr(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    coinIcon(ctx, b.x + 10, b.y + 11, 6);
    text(ctx, `BUY ${crop.cost}`, b.x + b.w / 2 + 5, b.y + 15, 11, '#ffffff', 'center', FONT, 'bold');
  }
  text(ctx, 'Click a packet to plant it · keys 1–4', LEFT.x + 4, 96 + CROPS.length * 108 + 2, 12, '#7a6a55');
}

function drawBasket(ctx, state) {
  const y0 = 96 + CROPS.length * 108 + 22;
  panel(ctx, LEFT.x, y0, LEFT.w, 170);
  basketIcon(ctx, LEFT.x + 20, y0 + 18, 9);
  text(ctx, 'Harvest Basket', LEFT.x + 36, y0 + 24, 17, '#5b4636', 'left', SERIF, 'bold');
  let y = y0 + 48;
  for (const crop of CROPS) {
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(LEFT.x + 22, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.short, LEFT.x + 36, y, 14, '#3d2a18');
    text(ctx, `× ${state.basket[crop.id]}`, LEFT.x + 130, y, 14, '#3d2a18', 'left', FONT, 'bold');
    text(ctx, `${state.stats.earnedByCrop[crop.id]} coins`, LEFT.x + 224, y, 13, '#8a6d1f', 'right');
    y += 22;
  }
  text(ctx, `Total earned: ${state.stats.earned} coins`, LEFT.x + 12, y0 + 150, 13, '#5b4636', 'left', FONT, 'bold');
}

function drawCalendar(ctx, state) {
  text(ctx, 'Season Calendar', RIGHT.x + 4, 84, 20, '#5b4636', 'left', SERIF, 'bold');
  for (let s = 0; s < SEASONS.length; s += 1) {
    const season = SEASONS[s];
    text(ctx, season.name, RIGHT.x + 4, 96 + s * 62 + 26, 14, '#5b4636', 'left', FONT, 'bold');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const day = s * DAYS_PER_SEASON + d + 1;
      const r = calendarCellRect(s, d);
      const isToday = day === state.day;
      const isPast = day < state.day;
      ctx.fillStyle = isToday ? '#fff3c4' : isPast ? '#e8e0cc' : '#ffffff';
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = isToday ? '#e8890c' : '#c9a86a';
      ctx.lineWidth = isToday ? 3 : 1.5;
      ctx.stroke();
      ctx.globalAlpha = isPast ? 0.45 : 1;
      text(ctx, String(day), r.x + r.w / 2, r.y + 15, 11, '#3d2a18', 'center', FONT, 'bold');
      weatherGlyph(ctx, state.weather[day - 1], r.x + r.w / 2, r.y + 27, 13);
      ctx.globalAlpha = 1;
    }
  }
  // Today card.
  const weather = weatherToday(state);
  panel(ctx, RIGHT.x, 288, RIGHT.w, 34);
  const label = weather === 'rain' ? 'Rain today — the beds water themselves!'
    : weather === 'cloud' ? 'Cloudy today — steady growing weather.'
    : 'Sunny today — water often, crops love it.';
  weatherGlyph(ctx, weather, RIGHT.x + 20, 305, 18);
  text(ctx, label, RIGHT.x + 40, 309, 14, '#3d2a18');
}

function drawRightButtons(ctx, state) {
  const end = endDayRect();
  ctx.fillStyle = '#e8890c';
  rr(ctx, end.x, end.y, end.w, end.h, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, end.x, end.y, end.w, 22, 12);
  ctx.fill();
  text(ctx, state.day >= 21 ? '☾ Finish the season' : '☾ End Day  →  Tomorrow', end.x + end.w / 2, end.y + 35, 20, '#ffffff', 'center', FONT, 'bold');
  const well = wellRect();
  ctx.fillStyle = '#4d8fd1';
  rr(ctx, well.x, well.y, well.w, well.h, 12);
  ctx.fill();
  dropletIcon(ctx, well.x + 52, well.y + 27, 11);
  text(ctx, `Well — refill the can  (${state.water}/${TANK_MAX})`, well.x + well.w / 2 + 8, well.y + 35, 17, '#ffffff', 'center', FONT, 'bold');
  // Messages / garden news.
  text(ctx, 'Garden news', RIGHT.x + 4, 486, 16, '#5b4636', 'left', SERIF, 'bold');
  let y = 510;
  for (const m of state.messages.slice(-4)) {
    text(ctx, `• ${m}`, RIGHT.x + 4, y, 13, '#5b4636');
    y += 22;
  }
}

function drawToolbelt(ctx, state) {
  text(ctx, 'Tools', GARDEN.x, 532, 15, '#5b4636', 'left', SERIF, 'bold');
  const tools = ['plant', 'water', 'harvest'];
  const hints = { plant: 'Plant seeds (W: water, H: harvest)', water: 'Water a bed (1 water, 1 energy)', harvest: 'Click ripe crops to gather' };
  for (let i = 0; i < tools.length; i += 1) {
    const r = toolRect(i);
    const selected = state.tool === tools[i];
    panel(ctx, r.x, r.y, r.w, r.h, selected ? '#fff3c4' : 'rgba(255, 251, 235, 0.94)');
    if (selected) {
      ctx.strokeStyle = '#e8890c';
      ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.stroke();
    }
    if (tools[i] === 'plant') sproutIcon(ctx, r.x + r.w / 2, r.y + 18, 9);
    if (tools[i] === 'water') dropletIcon(ctx, r.x + r.w / 2, r.y + 18, 9);
    if (tools[i] === 'harvest') basketIcon(ctx, r.x + r.w / 2, r.y + 18, 9);
    text(ctx, TOOL_NAMES[tools[i]], r.x + r.w / 2, r.y + 44, 15, '#3d2a18', 'center', FONT, 'bold');
  }
  const tank = tankRect();
  panel(ctx, tank.x, tank.y, tank.w, tank.h);
  dropletIcon(ctx, tank.x + 18, tank.y + 14, 8);
  text(ctx, 'Water in can', tank.x + 32, tank.y + 20, 13, '#5b4636');
  ctx.fillStyle = '#dcebf5';
  rr(ctx, tank.x + 12, tank.y + 28, tank.w - 24, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#4d8fd1';
  const fillW = Math.min(tank.w - 24, ((tank.w - 24) * state.water) / TANK_MAX);
  if (fillW > 0) {
    rr(ctx, tank.x + 12, tank.y + 28, Math.max(fillW, 14), 14, 7);
    ctx.fill();
  }
  text(ctx, `${state.water}/${TANK_MAX}`, tank.x + tank.w - 12, tank.y + 20, 13, '#3d2a18', 'right', FONT, 'bold');
  text(ctx, hints[state.tool], GARDEN.x, 616, 14, '#7a6a55');
}

// ---- the garden -----------------------------------------------------------

function drawBeds(ctx, state, t, mouse) {
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      const index = row * GARDEN.cols + col;
      const plot = state.plots[index];
      const r = plotRect(col, row);
      // Soil: darker when wet, pale when dry.
      const wet = plot.moisture;
      ctx.fillStyle = wet === 2 ? '#5d3d22' : wet === 1 ? '#7a5230' : '#9a6b40';
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#6b4a2b';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 3;
      for (const fy of [r.y + 28, r.y + 56, r.y + 82]) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }
      if (plot.weed) {
        // Weeds: scraggly grey-green tufts blocking the bed.
        ctx.strokeStyle = '#7a8f5a';
        ctx.lineWidth = 3;
        for (const [dx, h] of [[-14, 22], [-4, 30], [8, 24], [16, 18]]) {
          ctx.beginPath();
          ctx.moveTo(r.x + r.w / 2 + dx, r.y + r.h - 14);
          ctx.quadraticCurveTo(r.x + r.w / 2 + dx - 6, r.y + r.h - 14 - h, r.x + r.w / 2 + dx - 10, r.y + r.h - 14 - h - 6);
          ctx.stroke();
        }
        text(ctx, 'weed!', r.x + r.w / 2, r.y + 18, 12, '#e8e0cc', 'center', FONT, 'bold');
      }
      drawCrop(ctx, plot, r, t);
      if (plot.crop !== null && plot.crop.withered) {
        ctx.strokeStyle = '#8a6d4b';
        ctx.lineWidth = 3;
        const cx = r.x + r.w / 2;
        const base = r.y + r.h - 16;
        ctx.beginPath();
        ctx.moveTo(cx - 12, base);
        ctx.lineTo(cx - 4, base - 26);
        ctx.moveTo(cx + 10, base);
        ctx.lineTo(cx + 4, base - 20);
        ctx.stroke();
        text(ctx, 'withered', cx, r.y + 18, 12, '#ffd9a0', 'center', FONT, 'bold');
      }
      if (plot.crop !== null && plot.crop.pest) {
        // Aphids: tiny dark dots crawling on the leaves.
        const cx = r.x + r.w / 2;
        const base = r.y + r.h - 30;
        ctx.fillStyle = '#2b2b2b';
        for (const [dx, dy] of [[-8, 0], [4, -6], [10, 2], [-2, -10]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, base + dy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        text(ctx, 'aphids! click to shoo', cx, r.y + 18, 11, '#ffe08a', 'center', FONT, 'bold');
      }
      if (isRipe(plot)) {
        text(ctx, 'READY', r.x + r.w / 2, r.y + 16, 12, '#ffffff', 'center', FONT, 'bold');
      }
      // Hover highlight.
      if (mouse && mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 3;
        rr(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
      }
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(93, 61, 34, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  // Energy hearts.
  text(ctx, '⚡ Energy', 16, 34, 17, '#ffe9b0', 'left', FONT, 'bold');
  const ew = 150;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, 110, 18, ew, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  const fillW = Math.min(ew, (ew * state.energy) / ENERGY_MAX);
  if (fillW > 0) {
    rr(ctx, 110, 18, Math.max(fillW, 18), 18, 9);
    ctx.fill();
  }
  text(ctx, `${state.energy}/${ENERGY_MAX}`, 272, 34, 15, '#ffffff', 'left', FONT, 'bold');
  // Score, centre top: a gold coin with the total beside it.
  const scoreText = `${state.coins}`;
  ctx.font = `bold 30px ${SERIF}`;
  const scoreW = ctx.measureText(scoreText).width;
  coinIcon(ctx, VIEW_W / 2 - scoreW / 2 - 22, 30, 13);
  text(ctx, scoreText, VIEW_W / 2 - scoreW / 2, 38, 30, '#ffd94d', 'left', SERIF, 'bold');
  text(ctx, 'SCORE', VIEW_W / 2, 52, 11, '#ffe9b0', 'center');
  // Day and season, right.
  const season = SEASONS[seasonOf(state.day)];
  text(ctx, `Day ${Math.min(state.day, DAYS_TOTAL)} / ${DAYS_TOTAL}  ·  ${season.name}`, VIEW_W - 140, 26, 17, '#ffffff', 'right', FONT, 'bold');
  text(ctx, `Season ${seasonOf(state.day) + 1} of 3`, VIEW_W - 140, 46, 12, '#ffe9b0', 'right');
  // Mute / pause.
  const mute = muteRect();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  text(ctx, state.muted ? '✕' : '♪', mute.x + mute.w / 2, mute.y + 25, 18, '#ffffff', 'center');
  const pause = pauseRect();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, pause.x, pause.y, pause.w, pause.h, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(pause.x + 12, pause.y + 10, 5, 16);
  ctx.fillRect(pause.x + 20, pause.y + 10, 5, 16);
}

function drawBottomGarden(ctx, state, t, mouse) {
  // Grass strip with flowers and the gardener at the foot of the beds.
  ctx.fillStyle = '#79b34a';
  rr(ctx, GARDEN.x, 640, 636, 120, 12);
  ctx.fill();
  ctx.fillStyle = '#8ed081';
  for (let i = 0; i < 40; i += 1) {
    const gx = GARDEN.x + 12 + ((i * 53) % 612);
    const gy = 660 + ((i * 29) % 80);
    ctx.beginPath();
    ctx.arc(gx, gy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flowers.
  const flowers = [['#ff8fb0', 300, 700], ['#ffd94d', 700, 690], ['#c99df2', 820, 720], ['#ff8fb0', 560, 730]];
  for (const [color, fx, fy] of flowers) {
    ctx.fillStyle = color;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pip the gardener, watering can in hand, at the foot of the beds.
  drawGardener(ctx, 340, 752, t, state.tool === 'water' && mouse.down);
  text(ctx, 'Pip, your gardener', 340, 778, 13, '#3d5a22', 'center', FONT, 'bold');
  // A bee drifting across the garden.
  const bx = 260 + ((t * 40) % 620);
  const by = 660 + Math.sin(t * 2) * 14;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(bx, by, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d2a18';
  ctx.fillRect(bx - 2, by - 5, 3, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bx - 3, by - 7, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.stroke();
  // Floating score popups.
  for (const f of state.floating) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.ttl);
    text(ctx, f.text, f.x, f.y - f.age * 30, 18, f.color, 'center', FONT, 'bold');
    ctx.globalAlpha = 1;
  }
  // Water droplets while watering.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.ttl);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---- screens --------------------------------------------------------------

function drawTitle(ctx, state, t) {
  // Sky and garden behind the title card.
  drawPlayBackground(ctx, state, t);
  ctx.fillStyle = 'rgba(40, 50, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 340, 110, 680, 470, 'rgba(255, 251, 235, 0.97)');
  text(ctx, '✦ Sunnypatch ✦', VIEW_W / 2, 190, 52, '#3d7a2e', 'center', SERIF, 'bold');
  text(ctx, 'A little garden, three seasons, one watering can.', VIEW_W / 2, 228, 19, '#5b4636', 'center');
  text(ctx, 'Plant seeds, keep the soil wet, shoo the aphids,', VIEW_W / 2, 268, 17, '#5b4636', 'center');
  text(ctx, 'and harvest when the crops are ripe. Each crop loves', VIEW_W / 2, 292, 17, '#5b4636', 'center');
  text(ctx, 'one season — plant with the calendar, not against it.', VIEW_W / 2, 316, 17, '#5b4636', 'center');
  text(ctx, '21 days · Spring → Summer → Autumn', VIEW_W / 2, 356, 18, '#e8890c', 'center', FONT, 'bold');
  text(ctx, 'Mouse: plant, water, harvest · 1–4 seeds · W water · N end day', VIEW_W / 2, 396, 15, '#7a6a55', 'center');
  text(ctx, 'R refill the can · M mute · P pause', VIEW_W / 2, 420, 15, '#7a6a55', 'center');
  if (state.best > 0) text(ctx, `Best garden so far: ${state.best} coins`, VIEW_W / 2, 460, 16, '#8a6d1f', 'center', FONT, 'bold');
  const b = startButtonRect();
  const pulse = 1 + 0.03 * Math.sin(t * 3);
  ctx.save();
  ctx.translate(VIEW_W / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-VIEW_W / 2, -(b.y + b.h / 2));
  ctx.fillStyle = '#3f9e4d';
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  text(ctx, '▶  Start gardening', VIEW_W / 2, b.y + 42, 24, '#ffffff', 'center', FONT, 'bold');
  ctx.restore();
}

function drawGameOver(ctx, state, t) {
  drawPlayBackground(ctx, state, t);
  ctx.fillStyle = 'rgba(40, 50, 20, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 340, 90, 680, 520, 'rgba(255, 251, 235, 0.97)');
  text(ctx, 'The season is over', VIEW_W / 2, 160, 40, '#8a5a1f', 'center', SERIF, 'bold');
  const over = state.over;
  text(ctx, over.rating, VIEW_W / 2, 205, 26, '#3f9e4d', 'center', SERIF, 'bold');
  text(ctx, `Final score: ${over.coins} coins`, VIEW_W / 2, 265, 34, '#3d2a18', 'center', SERIF, 'bold');
  const rows = [
    ['Crops harvested', String(over.harvested)],
    ['Seeds planted', String(over.planted)],
    ['Coins earned from harvests', `${over.earned} coins`],
    ['Best single harvest', `${state.stats.bestDay} coins`],
  ];
  let y = 320;
  for (const [label, value] of rows) {
    text(ctx, label, VIEW_W / 2 - 200, y, 18, '#5b4636');
    text(ctx, value, VIEW_W / 2 + 200, y, 18, '#3d2a18', 'right', FONT, 'bold');
    y += 36;
  }
  // Basket tally.
  y += 8;
  text(ctx, 'Your harvest basket:', VIEW_W / 2, y, 17, '#5b4636', 'center', FONT, 'bold');
  y += 30;
  for (const crop of CROPS) {
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 120 + (CROPS.indexOf(crop)) * 80, y - 5, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `×${state.basket[crop.id]}`, VIEW_W / 2 - 120 + (CROPS.indexOf(crop)) * 80, y + 22, 14, '#3d2a18', 'center', FONT, 'bold');
  }
  const b = restartButtonRect();
  ctx.fillStyle = '#3f9e4d';
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  text(ctx, '↻  Plant again', VIEW_W / 2, b.y + 37, 22, '#ffffff', 'center', FONT, 'bold');
  if (state.best > 0) text(ctx, `Best garden: ${state.best} coins`, VIEW_W / 2, 596, 15, '#8a6d1f', 'center');
}

function drawPlayBackground(ctx, state, t) {
  const season = SEASONS[seasonOf(Math.min(state.day, DAYS_TOTAL))];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(1, season.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun.
  const sx = 1180;
  const sy = 90 + Math.sin(t * 0.2) * 4;
  ctx.fillStyle = '#ffdf4d';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 223, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(sx, sy, 52, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t * 12 + i * 420) % 1500) - 120;
    const cy = 70 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36, cy + 6, 38, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(40, 50, 20, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Paused — press P to keep gardening', VIEW_W / 2, VIEW_H / 2, 30, '#ffffff', 'center', SERIF, 'bold');
}

export function draw(ctx, state, mouse, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
    return;
  }
  if (state.screen === 'over') {
    drawGameOver(ctx, state, t);
    return;
  }
  drawPlayBackground(ctx, state, t);
  drawTopBar(ctx, state);
  drawSeedCards(ctx, state);
  drawBasket(ctx, state);
  drawCalendar(ctx, state);
  drawRightButtons(ctx, state);
  drawBeds(ctx, state, t, mouse);
  drawToolbelt(ctx, state);
  drawBottomGarden(ctx, state, t, mouse);
  // Watering can follows the hand (the mouse) while the water tool is out.
  if (mouse && mouse.x >= 0 && state.tool === 'water') {
    drawCanCursor(ctx, mouse.x, mouse.y, t, mouse.down);
  }
  if (state.paused) drawPaused(ctx);
}
