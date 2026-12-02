[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/stupid-muse/gardening-game-20261201/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/stupid-muse/gardening-game-20261201/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Sunnypatch — a gardening game

An original 2D gardening game that runs offline in a desktop browser from
its own static files — no build step, no network. You are Pip, keeper of
one small sunny patch: sow seeds, keep the soil wet, brush off the aphids,
and pick each crop the moment it ripens, across Spring, Summer and Autumn —
21 days, three seasons, one watering can.

## Playing

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and visit
http://localhost:8080.

- **Mouse** — click a bed to sow, water or pick; the watering can rides in
  your hand while the water tool is out. Click a seed packet to choose it,
  its BUY button to buy another packet, the well (or the can gauge) to
  refill, and End Day to sleep.
- **Keys** — 1–4 choose a seed, W water, H harvest, N end the day,
  R refill the can, M mute, P pause.

## The gardening in it

- **Four crops, four clocks**: Sunny Lettuce ripens in a day, Crunchy
  Carrot in two, Ruby Tomato in three, Golden Pumpkin in four — so there
  is always a choice between a quick coin and a patient one.
- **Seasons pay planners**: every crop loves one season. In season it
  grows a bonus step each night and sells for half as much again. The
  calendar on the right shows all 21 days with their weather, so you can
  plant *for* the season, not just in it.
- **Water and soil remember**: a watered bed stays moist into the next
  day; a crop left dry two nights running withers where it stands.
- **Weather matters**: rain waters every bed for free; the well refills
  the can whenever you walk over.
- **Overnight guests**: weeds claim empty beds and aphids settle on
  growing crops — brush the aphids before they chew a step of growth
  back, pull the weeds before you can sow.
- **Energy is the day's purse**: sowing, watering and weeding each cost
  one; when it runs out, the day is done.
- **Score** is the coins in your purse when day 21 ends. The game-over
  screen shows your harvest basket and your gardener's title, from Brave
  Beginner up to Legend of Sunnypatch.

All sound is synthesized live with WebAudio (a soft music-box loop and
little effect recipes) — the game ships no audio files. Your best score
is kept in local storage.

## What's in the repository

- `game/` — the game itself: `index.html` and `src/`, one module per job —
  `config.js` (layout, crops, seasons), `random.js` (seeded RNG),
  `world.js` (the garden rules), `input.js` (mouse and keyboard),
  `render.js` (all the drawing), `audio.js` (synthesized sound),
  `shots.js` (the screenshot scenes), `main.js` (boot and frame loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the kit library.
- `vendor/makefun-game.ts` — the kit's dossier library, byte-identical.
- `screenshots/` — four real renders of this game's own code, captured in
  headless Chromium from the scenes named in `shots.json`.
- `serve.ts` — a small static server for local play-testing.
