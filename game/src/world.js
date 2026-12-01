// Sunnypatch — the garden itself: plots, crops, water, seasons, pests,
// the day cycle and the coins. No drawing here, only rules, so the screenshot
// scenes can play the real game forward and land on a real garden.

import {
  CROPS, CROP_BY_ID, DAYS_TOTAL, DAYS_PER_SEASON, ENERGY_MAX, GARDEN,
  START_COINS, TANK_MAX, seasonOf,
} from './config.js';
import { makeRng, pick } from './random.js';

export const TOOLS = ['plant', 'water', 'harvest'];
export const TOOL_NAMES = { plant: 'Plant', water: 'Water', harvest: 'Harvest' };

export function createWorld(seed) {
  const rng = makeRng(seed);
  // The season's weather is fixed when the garden is made, so the calendar
  // on screen always matches the days that come.
  const weather = [];
  for (let day = 1; day <= DAYS_TOTAL; day += 1) {
    const roll = rng();
    weather.push(roll < 0.22 ? 'rain' : roll < 0.45 ? 'cloud' : 'sun');
  }
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i += 1) {
    plots.push({ crop: null, moisture: 0, weed: false });
  }
  return {
    seed,
    rng,
    screen: 'title',
    day: 1,
    coins: START_COINS,
    energy: ENERGY_MAX,
    water: TANK_MAX,
    tool: 'plant',
    selectedSeed: 'lettuce',
    seeds: { lettuce: 8, carrot: 8, tomato: 4, pumpkin: 4 },
    basket: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots,
    weather,
    messages: ['Welcome to Sunnypatch! Plant a seed to begin.'],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, bestDay: 0, earnedByCrop: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 } },
    best: 0,
    muted: false,
    paused: false,
    over: null,
    floating: [],
    particles: [],
    daySummary: '',
  };
}

export function weatherToday(state) {
  return state.weather[state.day - 1];
}

export function inSeason(state, crop) {
  return seasonOf(state.day) === crop.season;
}

export function sellPrice(state, crop) {
  return inSeason(state, crop) ? Math.round(crop.sell * 1.5) : crop.sell;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.crop.growth >= CROP_BY_ID[plot.crop.type].days;
}

export function growthStage(plot) {
  if (plot.crop === null) return -1;
  const crop = CROP_BY_ID[plot.crop.type];
  if (plot.crop.withered) return 5;
  if (isRipe(plot)) return 4;
  const frac = plot.crop.growth / crop.days;
  if (frac <= 0.05) return 0;
  if (frac < 0.45) return 1;
  if (frac < 0.8) return 2;
  return 3;
}

export function addMessage(state, text) {
  state.messages.push(text);
  if (state.messages.length > 5) state.messages.shift();
}

export function addFloating(state, x, y, text, color) {
  state.floating.push({ x, y, text, color: color ?? '#ffffff', ttl: 1.4, age: 0 });
}

export function spendEnergy(state, amount) {
  if (state.energy < amount) return false;
  state.energy -= amount;
  return true;
}

// ---- actions ------------------------------------------------------------

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (state.coins < crop.cost) {
    addMessage(state, `Not enough coins for ${crop.name} (${crop.cost} coins).`);
    return false;
  }
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  addMessage(state, `Bought a ${crop.name} seed for ${crop.cost} coins.`);
  return true;
}

export function plantSeed(state, index, cropId) {
  const plot = state.plots[index];
  const crop = CROP_BY_ID[cropId];
  if (plot === null || plot.crop !== null) return false;
  if (plot.weed) {
    addMessage(state, 'Pull the weed first!');
    return false;
  }
  if (state.seeds[cropId] <= 0) {
    addMessage(state, `No ${crop.name} seeds left — buy more!`);
    return false;
  }
  if (!spendEnergy(state, 1)) {
    addMessage(state, 'Out of energy — end the day to rest.');
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = { type: cropId, growth: 0, dryDays: 0, pest: false, withered: false };
  state.stats.planted += 1;
  return true;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (plot.moisture >= 2) return false;
  if (state.water <= 0) {
    addMessage(state, 'The can is empty — refill at the well!');
    return false;
  }
  if (!spendEnergy(state, 1)) {
    addMessage(state, 'Out of energy — end the day to rest.');
    return false;
  }
  state.water -= 1;
  plot.moisture = 2;
  if (plot.crop !== null) plot.crop.dryDays = 0;
  state.stats.watered += 1;
  return true;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!isRipe(plot)) return false;
  const crop = CROP_BY_ID[plot.crop.type];
  const price = sellPrice(state, crop);
  state.coins += price;
  state.stats.earned += price;
  state.stats.earnedByCrop[plot.crop.type] += price;
  state.stats.harvested += 1;
  state.stats.bestDay = Math.max(state.stats.bestDay, price);
  state.basket[plot.crop.type] += 1;
  state.plots[index] = { crop: null, moisture: plot.moisture, weed: false };
  addMessage(state, `Harvested ${crop.name} for ${price} coins${inSeason(state, crop) ? ' (in season!)' : ''}.`);
  return price;
}

export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (plot.crop !== null && plot.crop.withered) {
    state.plots[index] = { crop: null, moisture: 0, weed: false };
    addMessage(state, 'Cleared a withered plant.');
    return true;
  }
  if (plot.weed) {
    if (!spendEnergy(state, 1)) {
      addMessage(state, 'Out of energy — end the day to rest.');
      return false;
    }
    plot.weed = false;
    addMessage(state, 'Pulled a weed.');
    return true;
  }
  return false;
}

export function shooPest(state, index) {
  const plot = state.plots[index];
  if (plot.crop === null || !plot.crop.pest) return false;
  plot.crop.pest = false;
  addMessage(state, 'Shooed the aphids away!');
  return true;
}

export function refillWater(state) {
  if (state.water >= TANK_MAX) return false;
  state.water = TANK_MAX;
  addMessage(state, 'Refilled the watering can at the well.');
  return true;
}

// One click on a plot does the sensible thing for what is there: a ripe crop
// is always harvested, a pest is always shooed, a weed or withered plant is
// always cleared, and otherwise the selected tool applies.
export function clickPlot(state, index) {
  const plot = state.plots[index];
  if (plot.crop !== null && plot.crop.withered) return clearPlot(state, index) ? 'clear' : null;
  if (plot.crop !== null && plot.crop.pest) return shooPest(state, index) ? 'shoo' : null;
  if (plot.weed) return clearPlot(state, index) ? 'clear' : null;
  if (isRipe(plot)) return harvestPlot(state, index) === false ? null : 'harvest';
  if (state.tool === 'plant') return plantSeed(state, index, state.selectedSeed) ? 'plant' : null;
  if (state.tool === 'water') return waterPlot(state, index) ? 'water' : null;
  return null;
}

// ---- the day cycle ------------------------------------------------------

export function endDay(state) {
  if (state.screen !== 'play') return;
  const weather = weatherToday(state);
  const rained = weather === 'rain';
  let grew = 0;
  let withered = 0;
  for (const plot of state.plots) {
    if (plot.crop === null) continue;
    const crop = CROP_BY_ID[plot.crop.type];
    if (rained) plot.moisture = 2;
    if (plot.crop.pest) {
      // Aphids eat a step of growth overnight if nobody shooed them.
      plot.crop.growth = Math.max(0, plot.crop.growth - 1);
      plot.crop.pest = false;
      addMessage(state, `Aphids nibbled a ${crop.name}.`);
    }
    if (plot.moisture > 0) {
      plot.crop.growth += 1 + (inSeason(state, crop) ? 1 : 0);
      plot.crop.dryDays = 0;
      grew += 1;
    } else {
      plot.crop.dryDays += 1;
      if (plot.crop.dryDays >= 2) {
        plot.crop.withered = true;
        withered += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
  }
  // Overnight, something new may move in: a weed on an empty bed, or aphids
  // on a growing crop. Rare enough to be fair, common enough to matter.
  const empties = state.plots.map((p, i) => (p.crop === null && !p.weed ? i : -1)).filter((i) => i >= 0);
  if (empties.length > 0 && state.rng() < 0.5) {
    state.plots[pick(state.rng, empties)].weed = true;
  }
  const growing = state.plots.map((p, i) => (p.crop !== null && !isRipe(p) && !p.crop.withered ? i : -1)).filter((i) => i >= 0);
  if (growing.length > 0 && state.rng() < 0.45) {
    state.plots[pick(state.rng, growing)].crop.pest = true;
    addMessage(state, 'Aphids appeared on a crop — click them to shoo!');
  }
  state.daySummary = rained
    ? `Day ${state.day}: rain watered every bed. ${grew} crop${grew === 1 ? '' : 's'} grew.`
    : `Day ${state.day}: ${grew} crop${grew === 1 ? '' : 's'} grew${withered ? `, ${withered} withered from thirst` : ''}.`;
  addMessage(state, state.daySummary);
  state.day += 1;
  state.energy = ENERGY_MAX;
  state.water = TANK_MAX;
  if (state.day > DAYS_TOTAL) {
    state.screen = 'over';
    state.over = {
      coins: state.coins,
      harvested: state.stats.harvested,
      planted: state.stats.planted,
      earned: state.stats.earned,
      rating: rateGarden(state.coins),
    };
  }
}

export function rateGarden(coins) {
  if (coins >= 260) return 'Legend of Sunnypatch';
  if (coins >= 180) return 'Master Gardener';
  if (coins >= 110) return 'Green Thumb';
  if (coins >= 55) return 'Keen Sprout';
  return 'Brave Beginner';
}

export function startGame(state) {
  state.screen = 'play';
  addMessage(state, 'Day 1 — plant something, water it, watch it grow.');
}
