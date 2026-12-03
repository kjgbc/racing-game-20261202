// Track geometry: a closed loop built from control points with Catmull-Rom
// smoothing, sampled densely so the car, the AI and the renderer can all ask
// "where am I on the track?" in O(log n).
import { HALF_WIDTH } from './config.js';

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(def) {
  const pts = def.points;
  const n = pts.length;
  const samples = [];
  const PER_SEGMENT = 24;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let s = 0; s < PER_SEGMENT; s++) {
      samples.push(catmullRom(p0, p1, p2, p3, s / PER_SEGMENT));
    }
  }
  // Cumulative length along the loop, plus a tangent per sample.
  const cum = [0];
  let total = 0;
  for (let i = 1; i <= samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    cum.push(total);
  }
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const [x, y] of samples) {
    bounds.minX = Math.min(bounds.minX, x);
    bounds.minY = Math.min(bounds.minY, y);
    bounds.maxX = Math.max(bounds.maxX, x);
    bounds.maxY = Math.max(bounds.maxY, y);
  }
  return { def, samples, cum, length: total, bounds, halfWidth: HALF_WIDTH };
}

/** Nearest sample index to (x, y); a linear scan is fine at ~400 samples. */
export function nearestIndex(track, x, y) {
  let best = 0;
  let bestD = Infinity;
  const s = track.samples;
  for (let i = 0; i < s.length; i++) {
    const dx = s[i][0] - x;
    const dy = s[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { index: best, dist: Math.sqrt(bestD) };
}

/** Point `ahead` px along the loop from sample `index`, plus its tangent angle. */
export function pointAhead(track, index, ahead) {
  const n = track.samples.length;
  let target = track.cum[index] + ahead;
  if (target >= track.length) target -= track.length;
  // Binary search the cumulative array.
  let lo = 0;
  let hi = track.cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  const i = Math.max(1, lo);
  const segLen = track.cum[i] - track.cum[i - 1] || 1;
  const t = (target - track.cum[i - 1]) / segLen;
  const a = track.samples[i - 1];
  const b = track.samples[i % n];
  const x = a[0] + (b[0] - a[0]) * t;
  const y = a[1] + (b[1] - a[1]) * t;
  return { x, y, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/** Curvature ahead: how much the tangent turns over the next `ahead` px. */
export function turnAhead(track, index, ahead) {
  const a = pointAhead(track, index, 30);
  const b = pointAhead(track, index, ahead);
  let d = b.angle - a.angle;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
