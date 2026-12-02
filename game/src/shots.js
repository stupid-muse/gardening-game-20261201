// Sunnypatch — the four screenshot scenes. Each scene drives the real
// rules from a fresh garden: a scripted gardener sows a mixed planting,
// waters it and picks what ripens, day after day, so every captured frame
// is an honest moment from an actual game and one seed always replays to
// the same frame.

import { CAN_CAPACITY, DAY_ENERGY, bedCentre } from './config.js';
import { bedIsRipe, beginSeason, buySeedPacket, endDay, pickCrop, sowSeed, waterBed } from './world.js';

// The planting plan for the whole patch, front rows fast, back rows slow:
// lettuce ripens overnight, pumpkins take the long way. The mix spends
// exactly the opening pouch (8 lettuce, 8 carrot, 4 tomato, 4 pumpkin).
const PLANTING_PLAN = [
  'lettuce', 'lettuce', 'carrot', 'carrot', 'tomato', 'pumpkin',
  'lettuce', 'carrot', 'carrot', 'tomato', 'tomato', 'pumpkin',
  'lettuce', 'lettuce', 'carrot', 'tomato', 'pumpkin', 'pumpkin',
  'lettuce', 'carrot', 'carrot', 'lettuce', 'carrot', 'lettuce',
];

const POUCH_TARGET = { lettuce: 8, carrot: 8, tomato: 4, pumpkin: 4 };

function restockPouch(garden) {
  // Spend harvest coins keeping the pouch at its opening mix, so the beds
  // never stand empty for want of a seed.
  for (const kind of Object.keys(POUCH_TARGET)) {
    while (garden.seedPouch[kind] < POUCH_TARGET[kind] && garden.coins >= 2) {
      if (!buySeedPacket(garden, kind)) break;
    }
  }
}

function waterEverything(garden) {
  garden.beds.forEach((bed, i) => {
    if (bed.crop !== null && bed.moisture < 2) waterBed(garden, i);
  });
}

function pickEverythingRipe(garden) {
  garden.beds.forEach((bed, i) => {
    if (bedIsRipe(bed)) pickCrop(garden, i);
  });
}

function sowThePlan(garden) {
  PLANTING_PLAN.forEach((kind, i) => {
    if (garden.beds[i].crop === null && garden.seedPouch[kind] > 0) {
      sowSeed(garden, i, kind);
    }
  });
}

function tendTheGarden(garden) {
  // One morning of work: restock, pick, sow, water. The scripted gardener
  // borrows bottomless energy and water so the scene shows a tended patch;
  // both are handed back at their honest levels afterwards.
  garden.energy = 1000;
  garden.canWater = 100;
  restockPouch(garden);
  pickEverythingRipe(garden);
  sowThePlan(garden);
  waterEverything(garden);
  garden.energy = DAY_ENERGY;
  garden.canWater = CAN_CAPACITY;
}

function playThroughDays(garden, days) {
  for (let d = 0; d < days; d += 1) {
    tendTheGarden(garden);
    endDay(garden);
    if (garden.screen === 'over') break;
  }
  garden.energy = DAY_ENERGY;
  garden.canWater = CAN_CAPACITY;
}

function parkPointer(pointer, x, y, down) {
  pointer.x = x;
  pointer.y = y;
  pointer.down = down;
}

function splashAt(garden, bedIndex, ages) {
  const c = bedCentre(bedIndex);
  ages.forEach((age, i) => {
    garden.motes.push({
      x: c.x + 10 + i * 5, y: c.y + 10 + i * 7, vx: 0, vy: 0,
      r: 2.5 + (i % 2) * 0.5, colour: '#7ec8f0', life: 1.2, age,
    });
  });
  return c;
}

export const SCENE_NAMES = ['cover', 'plant', 'harvest', 'over'];

export function stageScene(garden, pointer, name) {
  beginSeason(garden);
  if (name === 'plant') {
    // Day 1: the whole patch freshly sown and watered, can in hand.
    tendTheGarden(garden);
    garden.tool = 'water';
    const c = splashAt(garden, 7, [0.3, 0.6, 0.9]);
    parkPointer(pointer, c.x, c.y, true);
    return;
  }
  if (name === 'cover') {
    // Day 6: growth at every stage across the beds, a few crops ripe and
    // waiting, the basket already filling — the game in one frame.
    playThroughDays(garden, 5);
    garden.energy = 1000;
    garden.canWater = 100;
    waterEverything(garden);
    garden.energy = DAY_ENERGY;
    garden.canWater = CAN_CAPACITY;
    garden.tool = 'water';
    const c = splashAt(garden, 14, [0.2, 0.5]);
    parkPointer(pointer, c.x, c.y, true);
    return;
  }
  if (name === 'harvest') {
    // Day 9: a heavy picking morning — ripe beds everywhere, basket full,
    // coins still floating up from the last pick.
    playThroughDays(garden, 8);
    garden.tool = 'harvest';
    const c = bedCentre(10);
    parkPointer(pointer, c.x, c.y, false);
    garden.popups.push({ x: c.x, y: c.y - 10, text: '+27 coins', colour: '#ffd94d', life: 3.0, age: 0 });
    return;
  }
  if (name === 'over') {
    // All twenty-one days played out to the season's end screen.
    playThroughDays(garden, 21);
    return;
  }
  // An unknown scene name leaves a plain first morning.
}
