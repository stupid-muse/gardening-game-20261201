// Sunnypatch — the garden rules and nothing else: beds, crops, soil
// moisture, pests, the overnight cycle and the coin purse. No canvas, no
// DOM — the renderer reads this state and the input handler mutates it
// only through the action functions below.

import {
  BEDS, CAN_CAPACITY, CROP_INDEX, CROPS, DAY_ENERGY, OPENING_COINS,
  TOTAL_DAYS, seasonIndexForDay,
} from './config.js';
import { randomChoice, seededRandom } from './random.js';

export const TOOL_LIST = ['plant', 'water', 'harvest'];
export const TOOL_LABEL = { plant: 'Plant', water: 'Water', harvest: 'Harvest' };

const WEATHER_KINDS = ['sun', 'cloud', 'rain'];

export function newGarden(seed) {
  const rng = seededRandom(seed);
  // Roll the whole season's weather up front so the calendar the player
  // reads in the morning is the weather that actually arrives.
  const forecast = [];
  for (let d = 0; d < TOTAL_DAYS; d += 1) {
    const roll = rng();
    forecast.push(roll < 0.22 ? 'rain' : roll < 0.45 ? 'cloud' : 'sun');
  }
  const beds = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows; i += 1) {
    beds.push({ crop: null, moisture: 0, weedy: false });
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
    seedPouch: { lettuce: 8, carrot: 8, tomato: 4, pumpkin: 4 },
    basket: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    beds,
    forecast,
    news: ['Welcome to Sunnypatch! Sow a seed to begin.'],
    tally: {
      sown: 0, watered: 0, picked: 0, earned: 0, bestPick: 0,
      earnedPerCrop: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    },
    bestScore: 0,
    soundOff: false,
    paused: false,
    final: null,
    popups: [],
    motes: [],
    lastNight: '',
  };
}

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

// Growth stage 0..4 for drawing (seed, sprout, leaves, budding, ripe),
// -1 for an empty bed and 9 for a withered one.
export function stageOf(bed) {
  if (bed.crop === null) return -1;
  if (bed.crop.withered) return 9;
  if (bedIsRipe(bed)) return 4;
  const need = CROP_INDEX.get(bed.crop.kind).growDays;
  const share = bed.crop.grown / need;
  if (share <= 0.05) return 0;
  if (share < 0.45) return 1;
  if (share < 0.8) return 2;
  return 3;
}

export function postNews(garden, line) {
  garden.news.push(line);
  while (garden.news.length > 5) garden.news.shift();
}

export function floatText(garden, x, y, text, colour) {
  garden.popups.push({ x, y, text, colour: colour ?? '#ffffff', life: 1.4, age: 0 });
}

function trySpendEnergy(garden, amount) {
  if (garden.energy < amount) {
    postNews(garden, 'Out of energy — end the day and rest.');
    return false;
  }
  garden.energy -= amount;
  return true;
}

// ---- the player's verbs ---------------------------------------------------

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
  if (!trySpendEnergy(garden, 1)) return false;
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
  if (!trySpendEnergy(garden, 1)) return false;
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
  garden.tally.bestPick = Math.max(garden.tally.bestPick, price);
  garden.basket[bed.crop.kind] += 1;
  garden.beds[bedIndex] = { crop: null, moisture: bed.moisture, weedy: false };
  postNews(garden, `Picked ${crop.name} — sold for ${price} coins${cropIsInSeason(garden, crop) ? ' (in season!)' : ''}.`);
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
    if (!trySpendEnergy(garden, 1)) return false;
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

// A click on a bed does the obvious thing for whatever is there: ripe
// crops are picked, aphids brushed, weeds and withered plants cleared,
// and anything else gets the currently held tool.
export function clickBed(garden, bedIndex) {
  const bed = garden.beds[bedIndex];
  if (!bed) return null;
  if (bed.crop !== null && bed.crop.withered) return clearBed(garden, bedIndex) ? 'clear' : null;
  if (bed.crop !== null && bed.crop.aphids) return brushAphids(garden, bedIndex) ? 'shoo' : null;
  if (bed.weedy) return clearBed(garden, bedIndex) ? 'clear' : null;
  if (bedIsRipe(bed)) return pickCrop(garden, bedIndex) === false ? null : 'harvest';
  if (garden.tool === 'plant') return sowSeed(garden, bedIndex, garden.chosenSeed) ? 'plant' : null;
  if (garden.tool === 'water') return waterBed(garden, bedIndex) ? 'water' : null;
  return null;
}

// ---- nightfall --------------------------------------------------------------

export function endDay(garden) {
  if (garden.screen !== 'play') return;
  const rained = todaysWeather(garden) === 'rain';
  let grewCount = 0;
  let lostCount = 0;
  for (const bed of garden.beds) {
    if (bed.crop === null) continue;
    const crop = CROP_INDEX.get(bed.crop.kind);
    if (rained) bed.moisture = 2;
    if (bed.crop.aphids) {
      // Unbrushed aphids chew one step of growth back overnight.
      bed.crop.grown = Math.max(0, bed.crop.grown - 1);
      bed.crop.aphids = false;
      postNews(garden, `Aphids chewed a ${crop.name} overnight.`);
    }
    if (bed.moisture > 0) {
      bed.crop.grown += cropIsInSeason(garden, crop) ? 2 : 1;
      bed.crop.thirstyDays = 0;
      grewCount += 1;
    } else {
      bed.crop.thirstyDays += 1;
      if (bed.crop.thirstyDays >= 2) {
        bed.crop.withered = true;
        lostCount += 1;
      }
    }
    bed.moisture = Math.max(0, bed.moisture - 1);
  }
  // While the gardener sleeps, weeds claim an empty bed and aphids find a
  // growing crop — often enough to matter, rarely enough to be fair.
  const emptyBeds = garden.beds.map((b, i) => (b.crop === null && !b.weedy ? i : -1)).filter((i) => i >= 0);
  if (emptyBeds.length > 0 && garden.rng() < 0.5) {
    garden.beds[randomChoice(garden.rng, emptyBeds)].weedy = true;
  }
  const growingBeds = garden.beds.map((b, i) => (b.crop !== null && !bedIsRipe(b) && !b.crop.withered ? i : -1)).filter((i) => i >= 0);
  if (growingBeds.length > 0 && garden.rng() < 0.45) {
    garden.beds[randomChoice(garden.rng, growingBeds)].crop.aphids = true;
    postNews(garden, 'Aphids on a crop — click them to brush them off!');
  }
  garden.lastNight = rained
    ? `Night ${garden.day}: rain soaked every bed. ${grewCount} crop${grewCount === 1 ? '' : 's'} grew.`
    : `Night ${garden.day}: ${grewCount} crop${grewCount === 1 ? '' : 's'} grew${lostCount ? `, ${lostCount} withered of thirst` : ''}.`;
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

export function gardenerTitle(coins) {
  if (coins >= 260) return 'Legend of Sunnypatch';
  if (coins >= 180) return 'Master Gardener';
  if (coins >= 110) return 'Green Thumb';
  if (coins >= 55) return 'Keen Sprout';
  return 'Brave Beginner';
}

export function beginSeason(garden) {
  garden.screen = 'play';
  postNews(garden, 'Day 1 — sow something, water it, watch it grow.');
}
