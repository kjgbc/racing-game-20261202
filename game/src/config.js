// Sunset Circuit GP — every tuning number and colour in one place.
// A top-down circuit racer: two original tracks, 3 laps, 3 AI rivals,
// lap timer, best lap, speed readout and a finish line that means something.
export const STEP = 1 / 60;
export const LAPS = 3;
export const HALF_WIDTH = 52; // half the drivable asphalt width, in world px
export const CAR_LENGTH = 34;
export const CAR_WIDTH = 18;

export const PLAYER = {
  accel: 460, // px/s^2
  brake: 700,
  maxSpeed: 560, // ~200 km/h on the HUD scale
  offTrackMax: 210,
  reverseMax: 160,
  steerRate: 3.0, // rad/s at full lock, scaled by speed
  grip: 3.2, // lateral velocity damping
};

export const AI = {
  count: 3,
  // target cruise speeds (px/s) per rival; the slowest is beatable, the fastest is a fight
  cruise: [430, 465, 500],
  lookahead: 130,
};

// Two original circuits, as control points the track builder smooths into a loop.
// World coordinates: x right, y down. Both loops run clockwise.
export const TRACKS = [
  {
    id: 'sunset-loop',
    name: 'Sunset Loop',
    tag: 'Flowing lakeside circuit — sweepers, one hairpin, long main straight',
    points: [
      [300, 700], [520, 640], [820, 600], [1150, 580], [1450, 600],
      [1680, 660], [1800, 800], [1760, 980], [1560, 1080], [1300, 1120],
      [1080, 1060], [980, 900], [860, 1020], [640, 1120], [420, 1060],
      [260, 920], [220, 780],
    ],
  },
  {
    id: 'harbor-hairpins',
    name: 'Harbor Hairpins',
    tag: 'Tight street circuit — two hairpins, a chicane and a short straight',
    points: [
      [320, 760], [560, 700], [900, 660], [1240, 640], [1520, 680],
      [1700, 800], [1640, 980], [1420, 1000], [1380, 820], [1180, 780],
      [1000, 900], [820, 1080], [560, 1100], [360, 1000], [300, 880],
    ],
  },
];

export const PALETTE = {
  grassA: '#3d7a34',
  grassB: '#356b2e',
  asphalt: '#3a3d42',
  asphaltEdge: '#e8e8e8',
  curbA: '#d8443c',
  curbB: '#f2f2f2',
  centreLine: '#e8c33c',
  startLine: '#f5f5f5',
  sand: '#c9a86a',
  water: '#2f6f9f',
  tree: '#2c5c26',
  treeTop: '#4a8a3d',
  stand: '#8a6d3b',
  panel: 'rgba(12, 16, 24, 0.82)',
  panelBorder: 'rgba(255, 255, 255, 0.16)',
  text: '#f2f4f6',
  muted: '#aab3bd',
  accent: '#ffb02e',
  player: '#ffcf3d',
  rivals: ['#e5484d', '#4f9cf7', '#9b6dd6'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'sunset-circuit-gp.best';
