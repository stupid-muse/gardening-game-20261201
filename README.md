[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/stupid-muse/gardening-game-20261201/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/stupid-muse/gardening-game-20261201/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Sunnypatch — a gardening game

A complete, original 2D gardening game that plays offline in a desktop
browser from its own static files. You are Pip, the gardener of one small
sunny patch: plant seeds, keep the soil wet, shoo the aphids, and harvest
when the crops are ripe — across three seasons, Spring, Summer and Autumn,
21 days in all.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with
`node serve.ts` and visit http://localhost:8080). No network, no build step.

- **Mouse** — click a bed to plant, water, or harvest; the watering can
  follows your hand. Click a seed packet to pick it, its BUY button to buy
  another, the well to refill the can, and End Day to sleep.
- **1–4** — pick a seed. **W** — watering can. **H** — harvest.
  **N** — end the day. **R** — refill the can. **M** — mute. **P** — pause.

## Gardening, with choices in it

- **Four crops on different schedules**: Sunny Lettuce (1 day), Crunchy
  Carrot (2 days), Ruby Tomato (3 days) and Golden Pumpkin (4 days).
- **Seasons reward planning**: each crop loves one season — in season it
  grows an extra step a day and sells for half as much again. Plant with
  the calendar, not against it.
- **Water and soil carry between days**: a watered bed stays wet into the
  next day; a bed left dry two days running withers its crop.
- **Rain waters everything**; the well refills the can for free.
- **Aphids and weeds move in overnight**: shoo the aphids before they eat
  a step of growth, pull the weeds before they block a bed.
- **Energy is the day's budget**: planting, watering and weeding each cost
  energy; when it runs out, end the day and rest.
- **Score** is the coins your harvests earn. After day 21 the season ends
  and the game shows your final score, your harvest basket, and your
  gardener's rating — from Brave Beginner to Legend of Sunnypatch.

Sounds are synthesized in the browser (no audio files); the music is a soft
pentatonic music-box loop. Best score is kept in local storage.

## Layout

- `game/` — the game: `index.html` plus `src/` (one module per job:
  `config.js` layout, crops and seasons; `random.js` seeded RNG;
  `world.js` the garden rules; `input.js` mouse and keyboard;
  `render.js` all drawing; `audio.js` synthesized sounds; `shots.js`
  the screenshot scenes; `main.js` the loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game's own code, taken in
  headless Chromium from the scenes in `shots.json`.
- `serve.ts` — a tiny static server for local play-testing.
