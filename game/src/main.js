// Sunnypatch — entry point: the loop, the clock, and the wiring between the
// world, the renderer, the input and the sounds. `?shot=<name>&seed=<n>` in
// the URL jumps straight to a screenshot scene (see shots.js); otherwise the
// game opens on its title screen.

import { VIEW_H, VIEW_W } from './config.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { applyShot } from './shots.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : (Math.floor(Math.random() * 2147483647) + 1);
const shot = params.get('shot');

const audio = createAudio();
let state = createWorld(seed);
try {
  const saved = Number(window.localStorage.getItem('sunnypatch-best'));
  if (Number.isFinite(saved) && saved > 0) state.best = saved;
} catch {
  // No storage, no best score — the game plays the same.
}

const mouse = { x: -100, y: -100, down: false };

function burst(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    state.particles.push({
      x: x + Math.cos(a) * 8,
      y: y + Math.sin(a) * 8,
      vx: Math.cos(a) * 30,
      vy: Math.sin(a) * 30 - 10,
      r: 3,
      color,
      ttl: 0.7,
      age: 0,
    });
  }
}

function droplets(x, y) {
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x: x + (i - 5) * 4,
      y: y + 6,
      vx: (i - 5) * 3,
      vy: 40 + i * 4,
      r: 2.5,
      color: '#7ec8f0',
      ttl: 0.6,
      age: 0,
    });
  }
}

function coinsBurst(x, y) {
  burst(x, y, '#ffd94d', 10);
  state.floating.push({ x, y: y - 8, text: 'Harvest!', color: '#ffd94d', ttl: 1.2, age: 0 });
}

const hooks = {
  burst,
  droplets,
  coins: coinsBurst,
  restart() {
    const best = Math.max(state.best, state.over ? state.over.coins : 0);
    // Keep this same object: the input handler closes over it.
    const fresh = createWorld(seed);
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    state.best = best;
    try {
      window.localStorage.setItem('sunnypatch-best', String(best));
    } catch {
      // Best score is a nicety, not a requirement.
    }
    state.screen = 'play';
  },
};

attachInput(canvas, state, audio, hooks);

if (shot !== null) {
  applyShot(state, mouse, shot);
  // A shot is a still frame: freeze the clock a little after the first paint
  // so the scene is settled when the screenshot is taken.
  window.__shot = shot;
}

// The loop: advance particles and floating text, then draw. The garden only
// changes when the player acts or a day ends, so the loop is mostly the
// sparkle, the bee and the watering drops.
let last = performance.now();
let painted = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  for (const p of state.particles) {
    p.age += dt;
    p.x += (p.vx ?? 0) * dt;
    p.y += (p.vy ?? 0) * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.ttl);
  for (const f of state.floating) f.age += dt;
  state.floating = state.floating.filter((f) => f.age < f.ttl);
  draw(ctx, state, mouse, t);
  if (!painted) {
    painted = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for play-tests and the screenshot driver: the live state, the
// seed, and the current screen, so a test can assert on the real game.
window.__game = {
  get state() { return state; },
  get seed() { return seed; },
  version: 'sunnypatch-1.0.0',
};
