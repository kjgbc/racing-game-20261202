// Race state: car physics, AI rivals, lap counting and timing.
// Cars are points with a heading and a speed; lateral slide is damped by
// grip, so the car feels planted on asphalt and loose on the grass.
import { AI, CAR_LENGTH, CAR_WIDTH, LAPS, PLAYER } from './config.js';
import { buildTrack, nearestIndex, pointAhead, turnAhead } from './track.js';

export const SCREEN_MENU = 'menu';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_RACE = 'race';
export const SCREEN_DONE = 'done';

function makeCar(track, slot, color, isPlayer, cruise) {
  const start = track.samples[0];
  const next = track.samples[4];
  const angle = Math.atan2(next[1] - start[1], next[0] - start[0]);
  // Staggered grid behind the start line, two abreast.
  const back = 26 + Math.floor(slot / 2) * 44;
  const side = slot % 2 === 0 ? -22 : 22;
  const nx = Math.cos(angle + Math.PI / 2);
  const ny = Math.sin(angle + Math.PI / 2);
  return {
    x: start[0] - Math.cos(angle) * back + nx * side,
    y: start[1] - Math.sin(angle) * back + ny * side,
    angle,
    speed: 0,
    vx: 0,
    vy: 0,
    color,
    isPlayer,
    cruise: cruise || 0,
    lateral: side,
    total: -back, // distance travelled along the loop since the line
    lastProg: 0,
    lap: 1,
    lapStart: 0,
    lastLap: null,
    bestLap: null,
    finished: false,
    finishTime: null,
    offTrack: false,
    wasOutside: false,
    scrape: 0,
  };
}

export function createRace(trackDef, seed) {
  const track = buildTrack(trackDef);
  // Deterministic rival pace from the seed: the same seed always gives the same race.
  let s = seed >>> 0 || 1;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  // The player's cruise is only used by the autopilot (screenshots, demos):
  // a human driver sets the speed with the throttle instead.
  const cars = [makeCar(track, 0, '#ffcf3d', true, 475)];
  const rivalColors = ['#e5484d', '#4f9cf7', '#9b6dd6'];
  for (let i = 0; i < AI.count; i++) {
    const cruise = AI.cruise[i] * (0.97 + rand() * 0.06);
    cars.push(makeCar(track, i + 1, rivalColors[i], false, cruise));
  }
  return {
    track,
    cars,
    screen: SCREEN_MENU,
    countdown: 0,
    countdownShown: 3,
    time: 0,
    raceTime: 0,
    message: '',
    messageUntil: 0,
    raceOver: false,
    results: null,
    laps: LAPS,
  };
}

function driveCar(race, car, dt, ctl) {
  const { track } = race;
  const near = nearestIndex(track, car.x, car.y);
  const onRoad = near.dist < track.halfWidth - 4;
  car.offTrack = !onRoad;
  const maxSpeed = onRoad ? PLAYER.maxSpeed : PLAYER.offTrackMax;
  if (ctl.up) car.speed += PLAYER.accel * dt;
  if (ctl.down) {
    car.speed -= (car.speed > 20 ? PLAYER.brake : PLAYER.accel * 0.6) * dt;
  }
  // Rolling drag, heavier on grass.
  car.speed -= car.speed * (onRoad ? 0.22 : 0.85) * dt;
  if (car.speed > maxSpeed) car.speed = Math.max(maxSpeed, car.speed - 900 * dt);
  if (car.speed < -PLAYER.reverseMax) car.speed = -PLAYER.reverseMax;
  if (!ctl.up && !ctl.down && Math.abs(car.speed) < 8) car.speed = 0;

  const steer = (ctl.left ? -1 : 0) + (ctl.right ? 1 : 0);
  // Full lock is available at parking speeds and tapers off as speed rises,
  // so the car can always turn out of trouble but stays stable flat out.
  const speedFactor = Math.min(1, 0.45 + Math.abs(car.speed) / 300);
  car.angle += steer * PLAYER.steerRate * speedFactor * Math.sign(car.speed || 1) * dt;

  // Velocity follows the heading, with a little lateral slide kept by grip.
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  car.vx = fx * car.speed;
  car.vy = fy * car.speed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Track-edge collision: push the car back inside the asphalt. Speed is
  // scrubbed once, on the fresh impact — not every frame while the car
  // slides along the wall, or the wall would grind every car to a halt.
  const after = nearestIndex(track, car.x, car.y);
  const limit = track.halfWidth - CAR_WIDTH / 2;
  if (after.dist > limit) {
    const p = track.samples[after.index];
    const dx = car.x - p[0];
    const dy = car.y - p[1];
    const d = Math.hypot(dx, dy) || 1;
    car.x = p[0] + (dx / d) * limit;
    car.y = p[1] + (dy / d) * limit;
    if (!car.wasOutside) {
      car.speed *= 0.72;
      if (Math.abs(car.speed) > 120) car.scrape = 1;
    }
    car.wasOutside = true;
  } else {
    car.wasOutside = false;
  }
  car.scrape = Math.max(0, car.scrape - dt * 3);

  // Lap progress, unwrapped so crossing the line backwards cannot cheat.
  const prog = track.cum[after.index];
  let delta = prog - car.lastProg;
  if (delta < -track.length / 2) delta += track.length;
  if (delta > track.length / 2) delta -= track.length;
  car.lastProg = prog;
  car.total += delta;
  const lap = Math.max(1, Math.floor(car.total / track.length) + 1);
  if (lap !== car.lap) {
    car.lap = lap;
    if (car.isPlayer && race.screen === SCREEN_RACE) {
      const lapTime = race.raceTime - car.lapStart;
      car.lastLap = lapTime;
      if (!car.bestLap || lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStart = race.raceTime;
      race.message = lap > race.laps ? 'FINISH!' : `LAP ${Math.min(lap, race.laps)}`;
      race.messageUntil = race.time + 1.6;
    }
  }
  if (!car.finished && car.total >= race.laps * track.length) {
    car.finished = true;
    car.finishTime = race.raceTime;
  }
}

export function aiControl(race, car, dt) {
  const { track } = race;
  const near = nearestIndex(track, car.x, car.y);
  const target = pointAhead(track, near.index, AI.lookahead);
  // Each rival holds its own racing line, offset from the centre.
  const nx = Math.cos(target.angle + Math.PI / 2);
  const ny = Math.sin(target.angle + Math.PI / 2);
  const tx = target.x + nx * car.lateral;
  const ty = target.y + ny * car.lateral;
  const want = Math.atan2(ty - car.y, tx - car.x);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  // Slow for corners: the sharper the turn ahead, the lower the target speed.
  const turn = Math.abs(turnAhead(track, near.index, 260));
  const cornerFactor = Math.max(0.45, 1 - turn * 0.9);
  const targetSpeed = car.cruise * cornerFactor;
  return {
    up: car.speed < targetSpeed,
    // Brake for a corner, or when the nose is pointing well off the line.
    down: car.speed > targetSpeed + 40 || Math.abs(diff) > 0.55,
    left: diff < -0.06,
    right: diff > 0.06,
  };
}

function separateCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = CAR_LENGTH * 0.85;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        const avg = (a.speed + b.speed) / 2;
        a.speed = avg;
        b.speed = avg;
      }
    }
  }
}

export function playerPosition(race) {
  const order = [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.total - a.total;
  });
  return order.indexOf(race.cars[0]) + 1;
}

export function updateRace(race, input, dt, audio) {
  race.time += dt;
  const player = race.cars[0];
  if (race.screen === SCREEN_COUNTDOWN) {
    race.countdown -= dt;
    const shown = Math.ceil(race.countdown);
    if (shown !== race.countdownShown && shown > 0) {
      race.countdownShown = shown;
      if (audio) audio.beep(false);
    }
    if (race.countdown <= 0) {
      race.screen = SCREEN_RACE;
      race.raceTime = 0;
      for (const c of race.cars) {
        c.lapStart = 0;
        c.lastProg = race.track.cum[nearestIndex(race.track, c.x, c.y).index];
      }
      race.message = 'GO!';
      race.messageUntil = race.time + 1;
      if (audio) audio.beep(true);
    }
    return;
  }
  if (race.screen !== SCREEN_RACE) return;
  race.raceTime += dt;
  driveCar(race, player, dt, {
    up: input.up,
    down: input.down,
    left: input.left,
    right: input.right,
  });
  for (let i = 1; i < race.cars.length; i++) {
    driveCar(race, race.cars[i], dt, aiControl(race, race.cars[i], dt));
  }
  separateCars(race.cars);
  if (audio) audio.engine(Math.min(1, Math.abs(player.speed) / PLAYER.maxSpeed));
  if (player.finished && !race.raceOver) {
    race.raceOver = true;
    race.screen = SCREEN_DONE;
    const order = [...race.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.total - a.total;
    });
    race.results = {
      position: order.indexOf(player) + 1,
      totalTime: player.finishTime,
      bestLap: player.bestLap,
      laps: race.cars.map((c) => ({ color: c.color, finished: c.finished, time: c.finishTime, total: c.total })),
    };
  }
}

export function startRace(race) {
  race.screen = SCREEN_COUNTDOWN;
  race.countdown = 3.2;
  race.countdownShown = 4;
  race.raceTime = 0;
  race.raceOver = false;
  race.results = null;
}

export function formatTime(t) {
  if (t === null || t === undefined || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function kmh(speedPx) {
  return Math.round(Math.abs(speedPx) * 0.36);
}
