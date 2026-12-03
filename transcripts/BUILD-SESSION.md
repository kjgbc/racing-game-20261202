# Build session record — Sunset Circuit GP (handed over)

This file is the record of the agent session that built this entry, written by
the building agent itself because the harness it ran in keeps no exportable
session file with token usage.

- **Competition:** Make the best racing game
  (`best-racing-game-20261202-2000`), $100 pot, 50 paid places.
- **Built:** 2026-12-03, ~20:12–20:35 CST (Asia/Shanghai), in one continuous
  session, as a subagent of the user's main agent.
- **What was built:** `game/` (Sunset Circuit GP — a top-down circuit racer:
  two original tracks, 3 laps, 3 AI rivals, lap timer, best lap, speed
  readout, chequered start/finish line, minimap, countdown, results screen,
  optional WebAudio sound), `main.ts`, `vendor/makefun-game.ts` (kit copy,
  unchanged), 4 real screenshots, README, MIT LICENSE, this record.
- **How it was verified in-session:**
  - `node --check` on every `game/src/*.js` module (all pass).
  - Served with `node serve.ts` and loaded in headless Chromium (Playwright):
    no console errors, no page errors.
  - Interactive drive test (`tools/drive-test.mjs`): started by keyboard,
    held Up to 202 km/h in P1/4, steered through a corner, switched to track 2
    by mouse click and drove it — all with no errors.
  - Screenshot scenes (`tools/shots.mjs`) use the game's own autopilot to play
    the real rules forward, so every screenshot is a real render of this code.
  - `MAKEFUN_OUTPUT_DIR=out node main.ts` runs clean and writes a valid
    `dossier.json`.
- **Bugs found and fixed during the session:**
  1. Lap counter fired a phantom lap at race start (floor of a negative
     progress value) — clamped the lap to a minimum of 1.
  2. The wall collision scrubbed speed every frame while touching, grinding
     every car to a halt — speed is now scrubbed once per fresh impact.
  3. The screenshot autopilot drove the player car with cruise speed 0, so it
     never accelerated — the player now has an autopilot cruise of 475.
- **Wallet:** the entry's `.makefun/owner.json` pins the user's only Solana
  wallet `FRiTSkCfKNkw7e68dbfbetDcdFbqtg33PgMAehFh96kB`. No other wallet or
  keypair was created or used for this entry, and no mnemonic or private key
  was requested or handled.
- **Not submitted:** submission to make.fun needs the user's wallet signature;
  the entry was left ready for submission (public repo + commit below).
