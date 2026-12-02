// Sunnypatch — hands on the garden: mouse clicks and key presses, tested
// against the very rectangles config.js hands the renderer, so a control
// responds exactly where it is drawn and nowhere else.

import {
  CROPS, againButtonRect, bedAtPoint, bedCentre, canGaugeRect,
  endDayButtonRect, pauseButtonRect, pointIn, seedBuyRect, seedCardRect,
  soundButtonRect, startButtonRect, toolButtonRect, wellButtonRect,
} from './config.js';
import { TOOL_LIST, beginSeason, buySeedPacket, clickBed, endDay, refillCan } from './world.js';

export function wireControls(canvas, garden, sound, hooks) {
  const pointer = { x: -100, y: -100, down: false };

  function eventPoint(ev) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - box.left) / box.width) * canvas.width,
      y: ((ev.clientY - box.top) / box.height) * canvas.height,
    };
  }

  function reactToBed(index, outcome) {
    const c = bedCentre(index);
    if (outcome === 'plant') { sound.sow(); hooks.sparkle(c.x, c.y, '#8ed081', 8); }
    else if (outcome === 'water') { sound.pour(); hooks.splash(c.x, c.y); }
    else if (outcome === 'harvest') { sound.gather(); sound.coins(); hooks.coinBurst(c.x, c.y); }
    else if (outcome === 'shoo') { sound.brush(); hooks.sparkle(c.x, c.y, '#ffd94d', 6); }
    else if (outcome === 'clear') { sound.tap(); hooks.sparkle(c.x, c.y, '#b08954', 6); }
    else sound.nope();
  }

  function finishDay() {
    sound.sleep();
    endDay(garden);
    if (garden.screen === 'over') sound.fanfare();
  }

  function pressAt(x, y) {
    if (garden.screen === 'title') {
      if (pointIn(startButtonRect(), x, y)) {
        sound.tap();
        beginSeason(garden);
      }
      return;
    }
    if (garden.screen === 'over') {
      if (pointIn(againButtonRect(), x, y)) {
        sound.tap();
        hooks.restart();
      }
      return;
    }
    if (garden.paused) {
      if (pointIn(pauseButtonRect(), x, y)) {
        garden.paused = false;
        sound.tap();
      }
      return;
    }
    if (pointIn(soundButtonRect(), x, y)) {
      garden.soundOff = !garden.soundOff;
      sound.setSilenced(garden.soundOff);
      sound.tap();
      return;
    }
    if (pointIn(pauseButtonRect(), x, y)) {
      garden.paused = true;
      sound.tap();
      return;
    }
    for (let i = 0; i < CROPS.length; i += 1) {
      if (pointIn(seedBuyRect(i), x, y)) {
        if (buySeedPacket(garden, CROPS[i].id)) sound.coins(); else sound.nope();
        return;
      }
      if (pointIn(seedCardRect(i), x, y)) {
        garden.chosenSeed = CROPS[i].id;
        garden.tool = 'plant';
        sound.tap();
        return;
      }
    }
    for (let i = 0; i < TOOL_LIST.length; i += 1) {
      if (pointIn(toolButtonRect(i), x, y)) {
        garden.tool = TOOL_LIST[i];
        sound.tap();
        return;
      }
    }
    if (pointIn(canGaugeRect(), x, y) || pointIn(wellButtonRect(), x, y)) {
      if (refillCan(garden)) sound.pour(); else sound.nope();
      return;
    }
    if (pointIn(endDayButtonRect(), x, y)) {
      finishDay();
      return;
    }
    const index = bedAtPoint(x, y);
    if (index >= 0) reactToBed(index, clickBed(garden, index));
  }

  canvas.addEventListener('mousemove', (ev) => {
    const p = eventPoint(ev);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  canvas.addEventListener('mousedown', (ev) => {
    pointer.down = true;
    const p = eventPoint(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    sound.wake();
    pressAt(p.x, p.y);
  });
  canvas.addEventListener('mouseup', () => { pointer.down = false; });
  canvas.addEventListener('mouseleave', () => {
    pointer.x = -100;
    pointer.y = -100;
    pointer.down = false;
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const key = ev.key.toLowerCase();
    sound.wake();
    if (garden.screen === 'title' && (key === 'enter' || key === ' ')) {
      beginSeason(garden);
      return;
    }
    if (garden.screen === 'over' && (key === 'enter' || key === 'r')) {
      hooks.restart();
      return;
    }
    if (key === 'm') {
      garden.soundOff = !garden.soundOff;
      sound.setSilenced(garden.soundOff);
      return;
    }
    if (key === 'p') {
      garden.paused = !garden.paused;
      return;
    }
    if (garden.screen !== 'play' || garden.paused) return;
    if (key >= '1' && key <= '4') {
      garden.chosenSeed = CROPS[Number(key) - 1].id;
      garden.tool = 'plant';
    } else if (key === 'w') garden.tool = 'water';
    else if (key === 'h') garden.tool = 'harvest';
    else if (key === 'n') finishDay();
    else if (key === 'r') { if (refillCan(garden)) sound.pour(); }
  });

  return pointer;
}
