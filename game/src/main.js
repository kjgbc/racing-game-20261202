// Sunset Circuit GP — boot, game loop, screens and HUD wiring.
// No network requests: every file the page loads lives under game/.
import { BEST_KEY, FONT, STEP, TRACKS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildScenery, drawRace, hudState } from './render.js';
import { SCREEN_DONE, SCREEN_MENU, SCREEN_RACE, createRace, formatTime, startRace, updateRace } from './world.js';
import { runShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
let trackIndex = Math.min(TRACKS.length - 1, Math.max(0, Number(params.get('track') || 0)));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const audio = createAudio();
const statusEl = document.getElementById('status');
const hud = document.getElementById('hud');
const menu = document.getElementById('menu');
const results = document.getElementById('results');
const soundBtn = document.getElementById('sound-btn');

let race = null;
let scenery = null;
let view = { w: 0, h: 0, zoom: 0.55 };

function newRace() {
  race = createRace(TRACKS[trackIndex], seed + trackIndex * 101);
  scenery = buildScenery(race.track, seed + trackIndex * 101);
  return race;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.zoom = Math.max(0.42, Math.min(view.w / 1500, view.h / 950));
}
window.addEventListener('resize', resize);
resize();

function show(el, on) {
  el.classList.toggle('hidden', !on);
}

function refreshMenu() {
  document.getElementById('menu-title').textContent = 'SUNSET CIRCUIT GP';
  document.getElementById('menu-sub').textContent = 'Top-down circuit racing — 3 laps, 3 rivals, one sunset.';
  const list = document.getElementById('track-list');
  list.innerHTML = '';
  TRACKS.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'track' + (i === trackIndex ? ' selected' : '');
    b.innerHTML = `<b>${i + 1}. ${t.name}</b><span>${t.tag}</span>`;
    b.addEventListener('click', () => {
      trackIndex = i;
      newRace();
      refreshMenu();
    });
    list.appendChild(b);
  });
  const best = localStorage.getItem(BEST_KEY);
  document.getElementById('menu-best').textContent = best
    ? `Your best lap on this machine: ${best}`
    : 'No best lap yet on this machine — set one.';
}

function refreshResults() {
  const r = race.results;
  const place = ['1st', '2nd', '3rd', '4th'][r.position - 1] || `${r.position}th`;
  document.getElementById('res-place').textContent = `${place} place`;
  document.getElementById('res-place').style.color = r.position === 1 ? '#ffcf3d' : '#f2f4f6';
  document.getElementById('res-time').textContent = `Race time ${formatTime(r.totalTime)}`;
  document.getElementById('res-best').textContent = `Best lap ${formatTime(r.bestLap)}`;
  document.getElementById('res-note').textContent =
    r.position === 1
      ? 'You won the Sunset Circuit GP. The crowd goes wild (quietly, it is a sunset).'
      : 'Beat the field next time — the fastest rival is only just ahead of you.';
  const best = localStorage.getItem(BEST_KEY);
  if (r.bestLap && (!best || r.bestLap < parseFloat(best.split('|')[0] || '1e9'))) {
    localStorage.setItem(BEST_KEY, `${r.bestLap}|${formatTime(r.bestLap)}`);
  }
  const stored = localStorage.getItem(BEST_KEY);
  document.getElementById('res-stored').textContent = stored
    ? `Best lap stored on this machine: ${stored.split('|')[1]}`
    : '';
}

function updateHud() {
  const h = hudState(race);
  document.getElementById('hud-lap').textContent = `LAP ${h.lap}/${h.laps}`;
  document.getElementById('hud-pos').textContent = `P${h.position}/4`;
  document.getElementById('hud-time').textContent = h.time;
  document.getElementById('hud-speed').textContent = String(h.speed);
  document.getElementById('hud-last').textContent = `LAST ${h.lastLap}`;
  document.getElementById('hud-best').textContent = `BEST ${h.bestLap}`;
  statusEl.textContent = `Lap ${h.lap} of ${h.laps}, position ${h.position} of 4, ${h.speed} kilometres per hour.`;
}

document.getElementById('start-btn').addEventListener('click', () => {
  startRace(race);
  show(menu, false);
  show(hud, true);
});
document.getElementById('again-btn').addEventListener('click', () => {
  newRace();
  show(results, false);
  show(menu, true);
  refreshMenu();
});
document.getElementById('menu-btn').addEventListener('click', () => {
  newRace();
  show(results, false);
  show(menu, true);
  refreshMenu();
});
soundBtn.addEventListener('click', () => {
  const on = audio.toggle();
  soundBtn.textContent = on ? '🔊 Sound on' : '🔇 Sound off';
  soundBtn.setAttribute('aria-pressed', String(on));
});

newRace();
refreshMenu();

if (shot) {
  // Screenshot mode: no menu interaction, the scene is rendered once.
  runShot(race, shot);
  show(menu, shot === 'start');
  show(hud, shot !== 'start');
  show(results, shot === 'end' && race.screen === SCREEN_DONE);
  if (shot === 'end' && race.screen === SCREEN_DONE) refreshResults();
  if (shot !== 'start') updateHud();
  drawRace(ctx, race, scenery, view);
} else {
  let acc = 0;
  let last = performance.now();
  let resultsShown = false;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (race.screen === SCREEN_MENU) {
      if (input.wasPressed('Enter') || input.wasPressed(' ')) {
        input.consume('Enter');
        input.consume(' ');
        startRace(race);
        show(menu, false);
        show(hud, true);
      }
      if (input.wasPressed('1') || input.wasPressed('2')) {
        trackIndex = Number(input.wasPressed('1') ? 0 : 1);
        input.consume('1');
        input.consume('2');
        newRace();
        refreshMenu();
      }
    } else {
      acc += dt;
      while (acc >= STEP) {
        updateRace(race, input, STEP, audio);
        acc -= STEP;
      }
      if (race.screen === SCREEN_RACE) updateHud();
      if (race.screen === SCREEN_DONE && !resultsShown) {
        resultsShown = true;
        refreshResults();
        show(results, true);
        show(hud, false);
      }
      if (race.screen !== SCREEN_DONE) resultsShown = false;
      if (input.wasPressed('r') && race.screen === SCREEN_DONE) {
        input.consume('r');
        newRace();
        show(results, false);
        show(menu, true);
        refreshMenu();
      }
    }
    if (input.wasPressed('m')) {
      input.consume('m');
      const on = audio.toggle();
      soundBtn.textContent = on ? '🔊 Sound on' : '🔇 Sound off';
    }
    input.endFrame();
    drawRace(ctx, race, scenery, view);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
