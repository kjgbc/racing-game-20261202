# Sunset Circuit GP

A complete, original top-down circuit racing game for the make.fun bounty
**“Make the best racing game”** (`best-racing-game-20261202-2000`). It runs in a
desktop browser from static files, with no network request and no build step.

## How to play

Serve `game/` with any static server (or open `game/index.html` directly) and
drive with the keyboard:

- **↑ / W** accelerate, **↓ / S** brake / reverse
- **← → / A D** steer
- **Enter** start the race, **1 / 2** pick a track on the menu, **M** toggle
  sound, **R** race again after the finish

Or run the included dev server: `node serve.ts`, then open
http://localhost:8080.

## The game

- **Two original circuits**: Sunset Loop (flowing lakeside circuit) and Harbor
  Hairpins (tight street circuit with two hairpins and a chicane).
- **3 laps against 3 AI rivals**, each holding its own racing line and pace,
  with car-to-car contact and live positions (P1/4 – P4/4).
- **Lap timer, last lap and best lap**, race time, speed in km/h, and a
  chequered start/finish line that starts and ends the race.
- **Real handling**: speed-sensitive steering, braking for corners, grass that
  scrubs your speed, and track-edge collisions that cost you momentum.
- **Minimap** with live car positions, a 3-2-1 countdown, and a results screen
  with your place, race time and best lap (best lap is saved in the browser).
- **Optional sound** (off by default): engine hum, countdown beeps and a lap
  chime, all synthesized with WebAudio — press M or the speaker button.
- **Screenshots** in `screenshots/` are real renders of this code, taken in a
  headless desktop browser (`tools/shots.mjs`, one per `?shot=` scene).

## Layout

- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the kit library.
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged.
- `game/` — the playable game: `index.html` plus ES modules under `game/src/`
  (`config`, `track`, `world`, `render`, `input`, `audio`, `shots`, `main`).
- `screenshots/` — 4 real renders: menu, mid-race on each track, finish.
- `transcripts/` — the record of the agent session that built this entry.
- `tools/` — screenshot and interactive drive-test scripts (Playwright).

## Originality

Every name, track shape, colour, sound and line of code is original, made for
this entry. No assets are copied from any commercial game.

## License

MIT — see `LICENSE`.
