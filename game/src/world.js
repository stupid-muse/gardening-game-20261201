// Sunnypatch — the rulebook. Everything about how the garden behaves
// lives in this module and nowhere else: what a fresh season looks like,
// what each of the gardener's actions does to a bed, and what the night
// does while nobody is watching. It knows nothing about pixels or keys;
// the painter reads the state built here and the controls change that
// state only by calling the action functions exported at the bottom of
// the state section.

import {
  BEDS, CAN_CAPACITY, CROP_INDEX, CROPS, DAY_ENERGY, OPENING_COINS,
  TOTAL_DAYS, seasonIndexForDay,
} from './config.js';
import { randomChoice, seededRandom } from './random.js';

export const TOOL_LIST = ['plant', 'water', 'harvest'];
export const TOOL_LABEL = { plant: 'Plant', water: 'Water', harvest: 'Harvest' };

// ---------------------------------------------------------------------------
// Building a garden
// ---------------------------------------------------------------------------

function blankBed() {
  return { crop: null, moisture: 0, weedy: false };
}

function blankTally() {
  const perCrop = {};
  for (const crop of CROPS) perCrop[crop.id] = 0;
  return { sown: 0, watered: 0, picked: 0, earned: 0, bestPick: 0, earnedPerCrop: perCrop };
}

function rollForecast(rng) {
  // The whole season's weather is decided before day one, so the
  // calendar on the wall never lies about what is coming.
  const days = [];
  while (days.length < TOTAL_DAYS) {
    const roll = rng();
    days.push(roll < 0.22 ? 'rain' : roll < 0.45 ? 'cloud' : 'sun');
  }
  return days;
}

export function newGarden(seed) {
  const rng = seededRandom(seed);
  const seedPouch = {};
  const basket = {};
  for (const crop of CROPS) {
    seedPouch[crop.id] = crop.id === 'lettuce' || crop.id === 'carrot' ? 8 : 4;
    basket[crop.id] = 0;
  }
  return {
    seed,
    rng,
    screen: 'title',
    day: 1,
    coins: OPENING_COINS,
    energy: DAY_ENERGY,
    canWater: CAN_CAPACITY,
    tool: 'plant',
    chosenSeed: 'lettuce',
    seedPouch,
    basket,
    beds: Array.from({ length: BEDS.cols * BEDS.rows }, blankBed),
    forecast: rollForecast(rng),
    news: ['Welcome to Sunnypatch! Sow a seed to begin.'],
    tally: blankTally(),
    bestScore: 0,
    soundOff: false,
    paused: false,
    final: null,
    popups: [],
    motes: [],
    lastNight: '',
  };
}

// ---------------------------------------------------------------------------
// Reading the garden
// ---------------------------------------------------------------------------

export function todaysWeather(garden) {
  return garden.forecast[garden.day - 1];
}

export function cropIsInSeason(garden, crop) {
  return seasonIndexForDay(garden.day) === crop.lovesSeason;
}

export function priceFor(garden, crop) {
  return cropIsInSeason(garden, crop) ? Math.round(crop.salePrice * 1.5) : crop.salePrice;
}

export function bedIsRipe(bed) {
  return bed.crop !== null && bed.crop.grown >= CROP_INDEX.get(bed.crop.kind).growDays;
}

// What the painter should draw for a bed: -1 empty, 9 withered, otherwise
// a growth stage 0..4 read off how far the crop has come toward ripe.
// Each band is [upper share of the way there, whether the edge counts].
const STAGE_BANDS = [[0.05, true], [0.45, false], [0.8, false]];

export function stageOf(bed) {
  if (bed.crop === null) return -1;
  if (bed.crop.withered) return 9;
  if (bedIsRipe(bed)) return 4;
  const share = bed.crop.grown / CROP_INDEX.get(bed.crop.kind).growDays;
  for (let stage = 0; stage < STAGE_BANDS.length; stage += 1) {
    const [limit, inclusive] = STAGE_BANDS[stage];
    if (inclusive ? share <= limit : share < limit) return stage;
  }
  return 3;
}

// ---------------------------------------------------------------------------
// Notes and floating text
// ---------------------------------------------------------------------------

export function postNews(garden, line) {
  garden.news.push(line);
  while (garden.news.length > 5) garden.news.shift();
}

export function floatText(garden, x, y, text, colour) {
  garden.popups.push({ x, y, text, colour: colour ?? '#ffffff', life: 1.4, age: 0 });
}

// ---------------------------------------------------------------------------
// The gardener's actions
// ---------------------------------------------------------------------------

// Energy is the day's budget for work. Spending is all-or-nothing: an
// action the gardener cannot afford simply does not happen.
function charge(garden, amount) {
  if (garden.energy < amount) {
    postNews(garden, 'Out of energy — end the day and rest.');
    return false;
  }
  garden.energy -= amount;
  return true;
}

export function buySeedPacket(garden, cropId) {
  const crop = CROP_INDEX.get(cropId);
  if (garden.coins < crop.seedCost) {
    postNews(garden, `Not enough coins for ${crop.name} seeds (${crop.seedCost}).`);
    return false;
  }
  garden.coins -= crop.seedCost;
  garden.seedPouch[cropId] += 1;
  postNews(garden, `Bought one ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

export function sowSeed(garden, bedIndex, cropId) {
  const bed = garden.beds[bedIndex];
  if (!bed || bed.crop !== null) return false;
  if (bed.weedy) {
    postNews(garden, 'That bed is weedy — pull the weeds first!');
    return false;
  }
  if (garden.seedPouch[cropId] <= 0) {
    postNews(garden, `No ${CROP_INDEX.get(cropId).name} seeds left — buy a packet!`);
    return false;
  }
  if (!charge(garden, 1)) return false;
  garden.seedPouch[cropId] -= 1;
  bed.crop = { kind: cropId, grown: 0, thirstyDays: 0, aphids: false, withered: false };
  garden.tally.sown += 1;
  return true;
}

export function waterBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed || bed.moisture >= 2) return false;
  if (garden.canWater <= 0) {
    postNews(garden, 'The watering can is empty — refill it at the well!');
    return false;
  }
  if (!charge(garden, 1)) return false;
  garden.canWater -= 1;
  bed.moisture = 2;
  if (bed.crop !== null) bed.crop.thirstyDays = 0;
  garden.tally.watered += 1;
  return true;
}

export function pickCrop(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bedIsRipe(bed)) return false;
  const crop = CROP_INDEX.get(bed.crop.kind);
  const price = priceFor(garden, crop);
  garden.coins += price;
  garden.tally.earned += price;
  garden.tally.earnedPerCrop[bed.crop.kind] += price;
  garden.tally.picked += 1;
  if (price > garden.tally.bestPick) garden.tally.bestPick = price;
  garden.basket[bed.crop.kind] += 1;
  garden.beds[bedIndex] = { crop: null, moisture: bed.moisture, weedy: false };
  const bonus = cropIsInSeason(garden, crop) ? ' (in season!)' : '';
  postNews(garden, `Picked ${crop.name} — sold for ${price} coins${bonus}.`);
  return price;
}

export function clearBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (bed.crop !== null && bed.crop.withered) {
    garden.beds[bedIndex] = { crop: null, moisture: 0, weedy: false };
    postNews(garden, 'Cleared away a withered plant.');
    return true;
  }
  if (bed.weedy) {
    if (!charge(garden, 1)) return false;
    bed.weedy = false;
    postNews(garden, 'Pulled the weeds out.');
    return true;
  }
  return false;
}

export function brushAphids(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (bed.crop === null || !bed.crop.aphids) return false;
  bed.crop.aphids = false;
  postNews(garden, 'Brushed the aphids off!');
  return true;
}

export function refillCan(garden) {
  if (garden.canWater >= CAN_CAPACITY) return false;
  garden.canWater = CAN_CAPACITY;
  postNews(garden, 'Filled the watering can at the well.');
  return true;
}

// A click on a bed means the obvious thing for whatever is sitting in
// it. The situations are tried in the order listed; the first one that
// matches handles the click and names what happened.
const BED_CLICK_RULES = [
  [(bed) => bed.crop !== null && bed.crop.withered, (g, i) => (clearBed(g, i) ? 'clear' : null)],
  [(bed) => bed.crop !== null && bed.crop.aphids, (g, i) => (brushAphids(g, i) ? 'shoo' : null)],
  [(bed) => bed.weedy, (g, i) => (clearBed(g, i) ? 'clear' : null)],
  [(bed) => bedIsRipe(bed), (g, i) => (pickCrop(g, i) === false ? null : 'harvest')],
  [(bed, g) => g.tool === 'plant', (g, i) => (sowSeed(g, i, g.chosenSeed) ? 'plant' : null)],
  [(bed, g) => g.tool === 'water', (g, i) => (waterBed(g, i) ? 'water' : null)],
];

export function clickBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed) return null;
  for (const [matches, act] of BED_CLICK_RULES) {
    if (matches(bed, garden)) return act(garden, bedIndex);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Nightfall
// ---------------------------------------------------------------------------

// One bed's night: rain soaks it first, unbrushed aphids eat a step of
// growth, then the crop drinks and grows — or goes another day thirsty,
// and two thirsty days in a row kill it.
function settleBedOvernight(garden, bed, rained, night) {
  if (bed.crop === null) return;
  const crop = CROP_INDEX.get(bed.crop.kind);
  if (rained) bed.moisture = 2;
  if (bed.crop.aphids) {
    bed.crop.grown = Math.max(0, bed.crop.grown - 1);
    bed.crop.aphids = false;
    postNews(garden, `Aphids chewed a ${crop.name} overnight.`);
  }
  if (bed.moisture > 0) {
    bed.crop.grown += cropIsInSeason(garden, crop) ? 2 : 1;
    bed.crop.thirstyDays = 0;
    night.grew += 1;
  } else {
    bed.crop.thirstyDays += 1;
    if (bed.crop.thirstyDays >= 2) {
      bed.crop.withered = true;
      night.lost += 1;
    }
  }
  bed.moisture = Math.max(0, bed.moisture - 1);
}

// While the gardener sleeps the patch invites trouble on its own: weeds
// take an empty bed about half the nights, and aphids settle on a
// growing crop nearly as often.
function spreadTrouble(garden) {
  const emptyBeds = [];
  const growingBeds = [];
  garden.beds.forEach((bed, i) => {
    if (bed.crop === null && !bed.weedy) emptyBeds.push(i);
    if (bed.crop !== null && !bedIsRipe(bed) && !bed.crop.withered) growingBeds.push(i);
  });
  if (emptyBeds.length > 0 && garden.rng() < 0.5) {
    garden.beds[randomChoice(garden.rng, emptyBeds)].weedy = true;
  }
  if (growingBeds.length > 0 && garden.rng() < 0.45) {
    garden.beds[randomChoice(garden.rng, growingBeds)].crop.aphids = true;
    postNews(garden, 'Aphids on a crop — click them to brush them off!');
  }
}

const TITLE_LADDER = [
  [260, 'Legend of Sunnypatch'],
  [180, 'Master Gardener'],
  [110, 'Green Thumb'],
  [55, 'Keen Sprout'],
];

export function gardenerTitle(coins) {
  for (const [floor, title] of TITLE_LADDER) {
    if (coins >= floor) return title;
  }
  return 'Brave Beginner';
}

export function endDay(garden) {
  if (garden.screen !== 'play') return;
  const rained = todaysWeather(garden) === 'rain';
  const night = { grew: 0, lost: 0 };
  for (const bed of garden.beds) settleBedOvernight(garden, bed, rained, night);
  spreadTrouble(garden);
  const plural = night.grew === 1 ? '' : 's';
  garden.lastNight = rained
    ? `Night ${garden.day}: rain soaked every bed. ${night.grew} crop${plural} grew.`
    : `Night ${garden.day}: ${night.grew} crop${plural} grew${night.lost ? `, ${night.lost} withered of thirst` : ''}.`;
  postNews(garden, garden.lastNight);
  garden.day += 1;
  garden.energy = DAY_ENERGY;
  garden.canWater = CAN_CAPACITY;
  if (garden.day > TOTAL_DAYS) {
    garden.screen = 'over';
    garden.final = {
      coins: garden.coins,
      picked: garden.tally.picked,
      sown: garden.tally.sown,
      earned: garden.tally.earned,
      title: gardenerTitle(garden.coins),
    };
  }
}

export function beginSeason(garden) {
  garden.screen = 'play';
  postNews(garden, 'Day 1 — sow something, water it, watch it grow.');
}
