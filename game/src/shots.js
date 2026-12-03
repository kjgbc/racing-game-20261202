// Screenshot scenes: each one plays the real rules forward from a fresh
// race for a fixed number of steps, steered by the same autopilot the AI
// rivals use, so the frame is what a real game looks like and the same seed
// always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_RACE, aiControl, updateRace } from './world.js';

function step(race) {
  updateRace(race, aiControl(race, race.cars[0], STEP), STEP, null);
}

export function runShot(race, scene) {
  if (scene === 'start') return; // title screen, nothing to simulate
  // Skip the countdown: the shot is of racing, not of waiting.
  race.screen = SCREEN_RACE;
  race.raceTime = 0;
  if (scene === 'play') {
    for (let t = 0; t < 20 && race.screen === SCREEN_RACE; t += STEP) step(race);
    return;
  }
  if (scene === 'end') {
    // Drive until the player finishes (or 5 minutes of simulated racing).
    for (let t = 0; t < 300 && race.screen === SCREEN_RACE; t += STEP) step(race);
  }
}
