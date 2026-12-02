// Sunnypatch — the boot file: it owns the canvas, the clock and the
// wiring between the garden rules, the painter, the controls and the
// sound kit. A `?shot=<scene>&seed=<n>` address stages a screenshot scene
// (see shots.js); anything else opens on the title screen.

import { CANVAS_H, CANVAS_W } from './config.js';
import { createSoundKit } from './audio.js';
import { wireControls } from './input.js';
import { paint } from './render.js';
import { stageScene } from './shots.js';
import { newGarden } from './world.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const brush = canvas.getContext('2d');

const query = new URLSearchParams(window.location.search);
const seedParam = Number(query.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0
  ? seedParam
  : Math.floor(Math.random() * 2147483647) + 1;
const scene = query.get('shot');

const sound = createSoundKit();
let garden = newGarden(seed);
try {
  const saved = Number(window.localStorage.getItem('sunnypatch-best'));
  if (Number.isFinite(saved) && saved > 0) garden.bestScore = saved;
} catch {
  // Storage denied: the game plays the same, it just forgets the best.
}

const pointer = { x: -100, y: -100, down: false };

function sparkle(x, y, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    garden.motes.push({
      x: x + Math.cos(angle) * 8,
      y: y + Math.sin(angle) * 8,
      vx: Math.cos(angle) * 30,
      vy: Math.sin(angle) * 30 - 10,
      r: 3, colour, life: 0.7, age: 0,
    });
  }
}

function splash(x, y) {
  for (let i = 0; i < 10; i += 1) {
    garden.motes.push({
      x: x + (i - 5) * 4,
      y: y + 6,
      vx: (i - 5) * 3,
      vy: 40 + i * 4,
      r: 2.5, colour: '#7ec8f0', life: 0.6, age: 0,
    });
  }
}

function coinBurst(x, y) {
  sparkle(x, y, '#ffd94d', 10);
  garden.popups.push({ x, y: y - 8, text: 'Harvest!', colour: '#ffd94d', life: 1.2, age: 0 });
}

const hooks = {
  sparkle,
  splash,
  coinBurst,
  restart() {
    // Swap the garden's contents in place: the controls hold a reference
    // to this very object, so a fresh object would orphan them.
    const best = Math.max(garden.bestScore, garden.final ? garden.final.coins : 0);
    const fresh = newGarden(seed);
    for (const key of Object.keys(fresh)) garden[key] = fresh[key];
    garden.bestScore = best;
    try {
      window.localStorage.setItem('sunnypatch-best', String(best));
    } catch {
      // Keeping the best score is a courtesy, not a rule.
    }
    garden.screen = 'play';
  },
};

wireControls(canvas, garden, sound, hooks);

if (scene !== null) {
  stageScene(garden, pointer, scene);
  window.__shot = scene;
}

// The frame loop only animates: motes drift, popups float up, ripe crops
// bob. The garden itself changes when the player acts or a day ends.
let previous = performance.now();
let paintedOnce = false;
function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  for (const mote of garden.motes) {
    mote.age += dt;
    mote.x += (mote.vx ?? 0) * dt;
    mote.y += (mote.vy ?? 0) * dt;
  }
  garden.motes = garden.motes.filter((m) => m.age < m.life);
  for (const pop of garden.popups) pop.age += dt;
  garden.popups = garden.popups.filter((p) => p.age < p.life);
  paint(brush, garden, pointer, now / 1000);
  if (!paintedOnce) {
    paintedOnce = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the screenshot driver and play-tests: the live
// garden, so a test can check the real game rather than a copy of it.
window.__game = {
  get state() { return garden; },
  get seed() { return seed; },
  version: 'sunnypatch-2.0.0',
};
