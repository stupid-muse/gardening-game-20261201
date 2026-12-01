// Sunnypatch — screenshot scenes. Each one plays the real rules forward from
// a fresh garden for a fixed number of days, steered by a simple scripted
// gardener (plant a mixed bed, water everything, harvest what ripens), so
// every frame is what a short real game looks like and the same seed always
// gives the same frame. The cover shows beds at several stages of growth,
// the watering can in hand, the seed and harvest inventory and the calendar.

import { ENERGY_MAX, GARDEN, TANK_MAX, plotColRow } from './config.js';
import { buySeed, endDay, harvestPlot, plantSeed, startGame, waterPlot } from './world.js';

function waterAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null && state.plots[i].moisture < 2) waterPlot(state, i);
  }
}

function harvestRipe(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop !== null) harvestPlot(state, i);
  }
}

// Plant a mixed bed: lettuce up front (fast), carrots and tomatoes behind,
// pumpkins at the back for the long game. The mix matches the starting seed
// pouch exactly (8 lettuce, 8 carrot, 4 tomato, 4 pumpkin).
const PLAN = [
  'lettuce', 'lettuce', 'carrot', 'carrot', 'tomato', 'pumpkin',
  'lettuce', 'carrot', 'carrot', 'tomato', 'tomato', 'pumpkin',
  'lettuce', 'lettuce', 'carrot', 'tomato', 'pumpkin', 'pumpkin',
  'lettuce', 'carrot', 'carrot', 'lettuce', 'carrot', 'lettuce',
];

// Keep the pouch stocked to the plan's mix, buying with the harvest coins
// while they last, so the beds never stand empty for want of a seed.
const STOCK = { lettuce: 8, carrot: 8, tomato: 4, pumpkin: 4 };
function stockUp(state) {
  for (const type of Object.keys(STOCK)) {
    while (state.seeds[type] < STOCK[type] && state.coins >= 2) {
      if (!buySeed(state, type)) break;
    }
  }
}

function plantPlan(state) {
  for (let i = 0; i < PLAN.length; i += 1) {
    if (state.plots[i].crop === null && state.seeds[PLAN[i]] > 0) plantSeed(state, i, PLAN[i]);
  }
}

function tendAll(state) {
  // One full round of tending: stock up, harvest what is ripe, fill empty
  // beds, water everything. The scripted gardener is generous with energy
  // and water so the scene shows a tended garden; both are reset to full
  // afterwards.
  state.energy = 1000;
  state.water = 100;
  stockUp(state);
  harvestRipe(state);
  plantPlan(state);
  waterAll(state);
  state.energy = ENERGY_MAX;
  state.water = TANK_MAX;
}

function playDays(state, days) {
  for (let d = 0; d < days; d += 1) {
    tendAll(state);
    endDay(state);
    if (state.screen === 'over') break;
  }
  state.energy = ENERGY_MAX;
  state.water = TANK_MAX;
}

function setMouse(mouse, x, y, down = false) {
  mouse.x = x;
  mouse.y = y;
  mouse.down = down;
}

function plotCenter(index) {
  const { col, row } = plotColRow(index);
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap) + GARDEN.plot / 2,
    y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap) + GARDEN.plot / 2,
  };
}

export const SHOT_NAMES = ['cover', 'plant', 'harvest', 'over'];

export function applyShot(state, mouse, name) {
  startGame(state);
  if (name === 'plant') {
    // Day 1: a fresh bed just planted and watered, can in hand.
    tendAll(state);
    state.tool = 'water';
    const c = plotCenter(7);
    setMouse(mouse, c.x, c.y, true);
    state.particles.push(
      { x: c.x + 10, y: c.y + 10, r: 3, color: '#7ec8f0', ttl: 1.2, age: 0.3 },
      { x: c.x + 18, y: c.y + 22, r: 2.5, color: '#7ec8f0', ttl: 1.2, age: 0.6 },
      { x: c.x + 4, y: c.y + 26, r: 2.5, color: '#7ec8f0', ttl: 1.2, age: 0.9 },
    );
    return;
  }
  if (name === 'cover') {
    // Mid-season, day 6: beds at every stage, some ripe, basket filling up.
    // Water everything but leave the ripe crops standing for the frame.
    playDays(state, 5);
    state.energy = 1000;
    state.water = 100;
    waterAll(state);
    state.energy = ENERGY_MAX;
    state.water = TANK_MAX;
    state.tool = 'water';
    const c = plotCenter(14);
    setMouse(mouse, c.x, c.y, true);
    state.particles.push(
      { x: c.x + 10, y: c.y + 8, r: 3, color: '#7ec8f0', ttl: 1.2, age: 0.2 },
      { x: c.x + 16, y: c.y + 20, r: 2.5, color: '#7ec8f0', ttl: 1.2, age: 0.5 },
    );
    return;
  }
  if (name === 'harvest') {
    // A big harvest morning: many ripe crops, full basket, coins pouring in.
    playDays(state, 8);
    state.tool = 'harvest';
    const c = plotCenter(10);
    setMouse(mouse, c.x, c.y, false);
    state.floating.push(
      { x: c.x, y: c.y - 10, text: '+27 coins', color: '#ffd94d', ttl: 3.0, age: 0 },
    );
    return;
  }
  if (name === 'over') {
    // The whole season played out: the game-over screen with final score.
    playDays(state, 21);
    return;
  }
  // Unknown shot name: leave the garden as day 1.
}
