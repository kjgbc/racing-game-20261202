// Canvas rendering: grass and scenery, the asphalt loop with curbs and a
// chequered start line, the cars, skid marks, the minimap and the countdown.
import { CAR_LENGTH, CAR_WIDTH, FONT, PALETTE } from './config.js';
import { nearestIndex } from './track.js';
import { SCREEN_COUNTDOWN, SCREEN_RACE, formatTime, kmh, playerPosition } from './world.js';

function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Scenery placed once per track: trees clear of the asphalt, a lake, a sandy
// runoff patch and grandstands beside the main straight.
export function buildScenery(track, seed) {
  const rand = seeded(seed);
  const trees = [];
  const { bounds } = track;
  let guard = 0;
  while (trees.length < 90 && guard++ < 3000) {
    const x = bounds.minX - 60 + rand() * (bounds.maxX - bounds.minX + 120);
    const y = bounds.minY - 60 + rand() * (bounds.maxY - bounds.minY + 120);
    if (nearestIndex(track, x, y).dist > track.halfWidth + 55) {
      trees.push({ x, y, r: 12 + rand() * 14 });
    }
  }
  return {
    trees,
    lake: { x: bounds.minX + (bounds.maxX - bounds.minX) * 0.5, y: bounds.minY - 130, rx: 260, ry: 70 },
    sand: { x: bounds.maxX - 180, y: bounds.maxY - 120, rx: 150, ry: 60 },
  };
}

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(-CAR_LENGTH / 2 + 2, -CAR_WIDTH / 2 + 3, CAR_LENGTH, CAR_WIDTH, 6);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#141414';
  for (const [wx, wy] of [[-11, -9], [11, -9], [-11, 9], [11, 9]]) {
    ctx.fillRect(wx - 4, wy - 3, 9, 6);
  }
  // Body.
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.roundRect(-CAR_LENGTH / 2, -CAR_WIDTH / 2, CAR_LENGTH, CAR_WIDTH, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.roundRect(-CAR_LENGTH / 2 + 2, -CAR_WIDTH / 2 + 2, CAR_LENGTH - 4, 6, 3);
  ctx.fill();
  // Cockpit and nose stripe.
  ctx.fillStyle = '#18202c';
  ctx.beginPath();
  ctx.roundRect(-4, -6, 10, 12, 3);
  ctx.fill();
  ctx.fillStyle = car.isPlayer ? '#ffffff' : 'rgba(255,255,255,0.65)';
  ctx.fillRect(CAR_LENGTH / 2 - 6, -2, 4, 4);
  // Headlights.
  ctx.fillStyle = '#fff8c0';
  ctx.fillRect(CAR_LENGTH / 2 - 2, -CAR_WIDTH / 2 + 2, 2, 4);
  ctx.fillRect(CAR_LENGTH / 2 - 2, CAR_WIDTH / 2 - 6, 2, 4);
  if (car.scrape > 0.3) {
    ctx.strokeStyle = `rgba(255,220,120,${car.scrape})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-CAR_LENGTH / 2, -CAR_WIDTH / 2 - 4);
    ctx.lineTo(-CAR_LENGTH / 2 - 14, -CAR_WIDTH / 2 - 10);
    ctx.moveTo(-CAR_LENGTH / 2, CAR_WIDTH / 2 + 4);
    ctx.lineTo(-CAR_LENGTH / 2 - 14, CAR_WIDTH / 2 + 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrack(ctx, track, scenery) {
  const pts = track.samples;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };
  // Grass.
  ctx.fillStyle = PALETTE.grassA;
  ctx.fillRect(track.bounds.minX - 260, track.bounds.minY - 260, track.bounds.maxX - track.bounds.minX + 520, track.bounds.maxY - track.bounds.minY + 520);
  // Mown stripes.
  ctx.fillStyle = PALETTE.grassB;
  const bw = 180;
  for (let x = track.bounds.minX - 260; x < track.bounds.maxX + 260; x += bw * 2) {
    ctx.fillRect(x, track.bounds.minY - 260, bw, track.bounds.maxY - track.bounds.minY + 520);
  }
  // Lake and sand.
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(scenery.lake.x, scenery.lake.y, scenery.lake.rx, scenery.lake.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(scenery.sand.x, scenery.sand.y, scenery.sand.rx, scenery.sand.ry, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Trees.
  for (const t of scenery.trees) {
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.treeTop;
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Asphalt.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path();
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = track.halfWidth * 2;
  ctx.stroke();
  // Red/white curbs on both edges.
  for (const side of [-1, 1]) {
    ctx.save();
    path();
    ctx.strokeStyle = side < 0 ? PALETTE.curbA : PALETTE.curbB;
    ctx.lineWidth = 7;
    ctx.setLineDash([26, 26]);
    ctx.lineDashOffset = side < 0 ? 0 : 26;
    ctx.stroke();
    ctx.restore();
  }
  // Edge lines.
  path();
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Centre dashes.
  ctx.save();
  path();
  ctx.strokeStyle = PALETTE.centreLine;
  ctx.lineWidth = 4;
  ctx.setLineDash([30, 46]);
  ctx.stroke();
  ctx.restore();
  // Chequered start/finish line across the asphalt at sample 0.
  const p0 = pts[0];
  const p1 = pts[4];
  const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
  ctx.save();
  ctx.translate(p0[0], p0[1]);
  ctx.rotate(ang);
  const rows = 8;
  const cell = (track.halfWidth * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111111' : '#f5f5f5';
      ctx.fillRect(c * 8 - 8, -track.halfWidth + r * cell, 8, cell);
    }
  }
  ctx.restore();
  // Grandstands beside the main straight.
  ctx.save();
  ctx.translate(p0[0], p0[1]);
  ctx.rotate(ang);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(40, -track.halfWidth - 66, 220, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 10; i++) ctx.fillRect(50 + i * 21, -track.halfWidth - 58, 10, 18);
  ctx.restore();
}

function drawMinimap(ctx, race, x, y, w, h) {
  const { track } = race;
  const bw = track.bounds.maxX - track.bounds.minX;
  const bh = track.bounds.maxY - track.bounds.minY;
  const scale = Math.min(w / bw, h / bh);
  const ox = x + (w - bw * scale) / 2;
  const oy = y + (h - bh * scale) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 20, 0.78)';
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 10);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i <= track.samples.length; i++) {
    const p = track.samples[i % track.samples.length];
    const px = ox + (p[0] - track.bounds.minX) * scale;
    const py = oy + (p[1] - track.bounds.minY) * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = '#cfd6dd';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const car of race.cars) {
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(ox + (car.x - track.bounds.minX) * scale, oy + (car.y - track.bounds.minY) * scale, car.isPlayer ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawRace(ctx, race, scenery, view) {
  const player = race.cars[0];
  const zoom = view.zoom;
  ctx.save();
  ctx.clearRect(0, 0, view.w, view.h);
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-player.x, -player.y);
  drawTrack(ctx, race.track, scenery);
  for (const car of race.cars) drawCar(ctx, car);
  ctx.restore();

  // Minimap, bottom right.
  drawMinimap(ctx, race, view.w - 250, view.h - 170, 220, 140);

  // Off-track warning.
  if (race.screen === SCREEN_RACE && player.offTrack) {
    ctx.save();
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,176,46,0.95)';
    ctx.fillText('OFF TRACK — SLOWING DOWN', view.w / 2, view.h - 24);
    ctx.restore();
  }
  // Centre message (GO! / LAP n).
  if (race.time < race.messageUntil && race.message) {
    ctx.save();
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText(race.message, view.w / 2, view.h * 0.32);
    ctx.restore();
  }
  // Countdown.
  if (race.screen === SCREEN_COUNTDOWN) {
    const n = Math.ceil(race.countdown);
    ctx.save();
    ctx.font = `800 150px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = n <= 1 ? '#7ee787' : '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 24;
    ctx.fillText(n > 0 ? String(n) : 'GO!', view.w / 2, view.h / 2 + 50);
    ctx.restore();
  }
}

export function hudState(race) {
  const p = race.cars[0];
  return {
    lap: Math.min(Math.max(p.lap, 1), race.laps),
    laps: race.laps,
    position: playerPosition(race),
    speed: kmh(p.speed),
    time: formatTime(race.raceTime),
    lastLap: formatTime(p.lastLap),
    bestLap: formatTime(p.bestLap),
    offTrack: p.offTrack,
  };
}
