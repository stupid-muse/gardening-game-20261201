// Sunnypatch — mouse and keyboard. Clicks are hit-tested against the same
// rectangles config.js defines, so a button is clickable exactly where the
// renderer draws it.

import {
  CROPS, GARDEN, buyButtonRect, endDayRect, inRect, muteRect,
  pauseRect, plotIndexAt, restartButtonRect, seedCardRect, startButtonRect,
  tankRect, toolRect, wellRect,
} from './config.js';
import {
  buySeed, clickPlot, endDay, refillWater, startGame,
} from './world.js';

export function attachInput(canvas, state, audio, hooks) {
  const mouse = { x: -100, y: -100, down: false };

  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function plotCenter(index) {
    const col = index % GARDEN.cols;
    const row = Math.floor(index / GARDEN.cols);
    return {
      x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap) + GARDEN.plot / 2,
      y: GARDEN.y + row * (GARDEN.plot + GARDEN.gap) + GARDEN.plot / 2,
    };
  }

  function onPlotAction(index, result) {
    const c = plotCenter(index);
    if (result === 'plant') { audio.plant(); hooks.burst(c.x, c.y, '#8ed081', 8); }
    else if (result === 'water') { audio.water(); hooks.droplets(c.x, c.y); }
    else if (result === 'harvest') { audio.harvest(); audio.coin(); hooks.coins(c.x, c.y); }
    else if (result === 'shoo') { audio.shoo(); hooks.burst(c.x, c.y, '#ffd94d', 6); }
    else if (result === 'clear') { audio.click(); hooks.burst(c.x, c.y, '#b08954', 6); }
    else audio.error();
  }

  canvas.addEventListener('mousemove', (ev) => {
    const p = toGame(ev);
    mouse.x = p.x;
    mouse.y = p.y;
  });

  canvas.addEventListener('mousedown', (ev) => {
    mouse.down = true;
    const p = toGame(ev);
    mouse.x = p.x;
    mouse.y = p.y;
    audio.unlock();
    handleClick(p.x, p.y);
  });

  canvas.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('mouseleave', () => { mouse.x = -100; mouse.y = -100; });

  function handleClick(x, y) {
    if (state.screen === 'title') {
      if (inRect(startButtonRect(), x, y)) {
        audio.click();
        startGame(state);
      }
      return;
    }
    if (state.screen === 'over') {
      if (inRect(restartButtonRect(), x, y)) {
        audio.click();
        hooks.restart();
      }
      return;
    }
    if (state.paused) {
      if (inRect(pauseRect(), x, y)) { state.paused = false; audio.click(); }
      return;
    }
    // Top-right toggles.
    if (inRect(muteRect(), x, y)) {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      audio.click();
      return;
    }
    if (inRect(pauseRect(), x, y)) {
      state.paused = true;
      audio.click();
      return;
    }
    // Seed cards: click selects, the BUY button buys one more packet.
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inRect(buyButtonRect(i), x, y)) {
        if (buySeed(state, CROPS[i].id)) audio.coin(); else audio.error();
        return;
      }
      if (inRect(seedCardRect(i), x, y)) {
        state.selectedSeed = CROPS[i].id;
        state.tool = 'plant';
        audio.click();
        return;
      }
    }
    // Toolbelt.
    for (let i = 0; i < 3; i += 1) {
      if (inRect(toolRect(i), x, y)) {
        state.tool = ['plant', 'water', 'harvest'][i];
        audio.click();
        return;
      }
    }
    if (inRect(tankRect(), x, y)) {
      if (refillWater(state)) audio.water(); else audio.error();
      return;
    }
    // Right panel: end the day, refill at the well.
    if (inRect(endDayRect(), x, y)) {
      audio.dayEnd();
      endDay(state);
      if (state.screen === 'over') audio.gameOver();
      return;
    }
    if (inRect(wellRect(), x, y)) {
      if (refillWater(state)) audio.water(); else audio.error();
      return;
    }
    // The garden itself.
    const index = plotIndexAt(x, y);
    if (index >= 0) {
      const result = clickPlot(state, index);
      onPlotAction(index, result);
    }
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const key = ev.key.toLowerCase();
    audio.unlock();
    if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
      startGame(state);
      return;
    }
    if (state.screen === 'over' && (key === 'enter' || key === 'r')) {
      hooks.restart();
      return;
    }
    if (key === 'm') {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      return;
    }
    if (key === 'p') {
      state.paused = !state.paused;
      return;
    }
    if (state.screen !== 'play' || state.paused) return;
    if (key >= '1' && key <= '4') {
      state.selectedSeed = CROPS[Number(key) - 1].id;
      state.tool = 'plant';
    } else if (key === 'w') state.tool = 'water';
    else if (key === 'h') state.tool = 'harvest';
    else if (key === 'n') { audio.dayEnd(); endDay(state); if (state.screen === 'over') audio.gameOver(); }
    else if (key === 'r') { if (refillWater(state)) audio.water(); }
  });

  return mouse;
}
