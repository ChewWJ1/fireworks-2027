// The show: one table of events that drives the picture, the light, the water and the sound.
// Times are film seconds. 120 BPM: a beat is 0.5 s, a bar is 2 s. Midnight lands on MIDNIGHT.
const MIDNIGHT = 42,
  FILM_END = 82,
  LOOP_A = 90,
  LOOP_B = 98,
  FU = 70;
let TALL = 0; // 1 on a phone held upright: the sky is taller, so the show climbs

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COL = {
  gold: [1.0, 0.56, 0.17],
  amber: [1.0, 0.36, 0.08],
  white: [1.0, 0.92, 0.82],
  silver: [0.78, 0.88, 1.0],
  red: [1.0, 0.09, 0.07],
  rose: [1.0, 0.16, 0.36],
  pink: [1.0, 0.3, 0.62],
  violet: [0.55, 0.2, 1.0],
  blue: [0.12, 0.34, 1.0],
  cyan: [0.12, 0.85, 1.0],
  teal: [0.08, 1.0, 0.62],
  green: [0.22, 1.0, 0.2],
  lime: [0.68, 1.0, 0.14],
};

// type ids match the shader
const TY = { ball: 0, ring: 1, heart: 2, palm: 3, spiral: 4, fan: 5, cross: 6, text: 7, comet: 8 };
const KIND = {
  peony: { type: TY.ball, n: 260, R: 92, k: 2.5, V: 13, L: 2.3, trail: 0.3, W: 0.85 },
  chrys: { type: TY.ball, n: 230, R: 118, k: 1.9, V: 15, L: 3.0, trail: 0.8, W: 0.8 },
  kamuro: { type: TY.ball, n: 250, R: 138, k: 1.55, V: 30, L: 5.4, trail: 1.45, W: 0.75, gl: 16 },
  willow: { type: TY.ball, n: 130, R: 112, k: 1.4, V: 36, L: 5.6, trail: 2.0, W: 0.75, gl: 12 },
  palm: { type: TY.palm, n: 20, R: 128, k: 1.7, V: 24, L: 3.4, trail: 1.2, W: 2.3, gl: 60 },
  ring: { type: TY.ring, n: 84, R: 112, k: 2.4, V: 11, L: 2.3, trail: 0.26, W: 1.1 },
  heart: { type: TY.heart, n: 130, R: 84, k: 2.6, V: 8, L: 2.9, trail: 0.22, W: 1.2 },
  spiral: { type: TY.spiral, n: 210, R: 124, k: 2.0, V: 10, L: 2.8, trail: 0.5, W: 0.9 },
  cross: { type: TY.cross, n: 112, R: 104, k: 2.2, V: 13, L: 2.7, trail: 0.42, W: 1.1 },
  strobe: { type: TY.ball, n: 170, R: 96, k: 2.2, V: 12, L: 3.8, trail: 0.1, W: 1.1, tw: 1 },
  fan: { type: TY.fan, n: 24, R: 150, k: 1.7, V: 34, L: 2.1, trail: 0.62, W: 1.1, ang: 0.62, gl: 10, rise: 0 },
};

function shell(t, x, y, z, kind, c1, c2, o) {
  const k = KIND[kind],
    e = Object.assign(
      { t, x, y, z, kind, c1: COL[c1] || c1, c2: COL[c2 || c1] || c2, rise: 1.25, int: 1, tw: 0, gl: 0, ang: 0, s: 1 },
      k,
      o || {},
    );
  e.R *= e.s;
  e.seed = ((Math.abs(Math.sin(t * 12.9 + x * 0.37 + y * 0.11)) * 97) % 1) * 50 + 1;
  return e;
}

function buildShow() {
  const E = [],
    r = rng(2027),
    pick = (a) => a[(r() * a.length) | 0],
    j = (v) => (r() - 0.5) * 2 * v;
  const add = (...a) => {
    const e = shell(...a);
    E.push(e);
    return e;
  };
  const cols = [
    ['rose', 'gold'],
    ['cyan', 'blue'],
    ['violet', 'pink'],
    ['teal', 'silver'],
    ['gold', 'amber'],
    ['red', 'white'],
    ['lime', 'teal'],
    ['blue', 'pink'],
  ];

  // I. Out of the clouds: one shell, and the city wakes. Then the drones have the sky to themselves.
  add(4, 0, 250, -330, 'kamuro', 'gold', 'amber', { s: 1.05, rise: 2.4, L: 5.2 });
  add(5.2, -230, 215, -360, 'peony', 'blue', 'cyan');
  add(5.7, 230, 225, -360, 'peony', 'pink', 'violet');
  add(6.3, -120, 260, -420, 'ring', 'cyan', 'silver');
  add(6.8, 130, 260, -420, 'chrys', 'gold', 'amber');

  // III. Into the fire. The camera flies through the first big ones.
  for (let i = -3; i <= 3; i++)
    add(16 + Math.abs(i) * 0.06, i * 95, 0, -250, 'fan', i % 2 ? 'gold' : 'white', 'amber', { ang: 0.5, s: 1.1 });
  add(16, 0, 250, -260, 'kamuro', 'gold', 'amber', { s: 1.15 });
  add(18.1, -70, 128, 70, 'chrys', 'cyan', 'blue', { s: 1.15, W: 0.6 });
  add(20.1, -190, 196, -60, 'chrys', 'rose', 'gold', { s: 1.2, W: 0.6 });
  add(22.1, -120, 262, -270, 'kamuro', 'gold', 'amber', { s: 0.95, W: 0.55, int: 0.8 });
  for (let b = 17; b < 24; b += 0.5) {
    const c = pick(cols),
      side = Math.round(b * 2) % 2 ? 1 : -1;
    add(
      b,
      side * (140 + r() * 200),
      170 + r() * 150,
      -380 + j(90),
      pick(['peony', 'chrys', 'cross', 'spiral', 'ring', 'palm', 'peony']),
      c[0],
      c[1],
    );
  }
  // the dragons break the surface of the lake
  for (const [t, x, z] of [
    [21.05, 20, -262],
    [21.25, -128, -560],
  ]) {
    add(t, x, 0, z, 'fan', 'silver', 'cyan', { ang: 1.15, R: 78, k: 1.7, V: 80, L: 1.9, n: 64, trail: 0.22, int: 0.55, gl: 6 });
    add(t + 0.12, x, 0, z, 'fan', 'white', 'silver', {
      ang: 0.45,
      R: 120,
      k: 1.7,
      V: 90,
      L: 1.9,
      n: 40,
      trail: 0.3,
      int: 0.5,
      gl: 6,
    });
  }
  // the towers fire as they climb
  for (let i = 0; i < 16; i++) {
    const y = 60 + i * 20,
      t = 24.2 + i * 0.25,
      c = i < 8 ? 'cyan' : 'pink';
    for (const s of [-1, 1])
      add(t, s * 74, y, -690, 'fan', c, 'white', { ang: 0.3, s: 0.72, rot: -1.05 * s, n: 13, L: 1.7, int: 0.5 });
  }
  for (let b = 24.5; b < 29; b += 0.5) {
    const c = pick(cols);
    add(b, (b % 1 ? 1 : -1) * (330 + r() * 130), 260 + j(60), -620 - r() * 200, pick(['chrys', 'peony', 'cross']), c[0], c[1]);
  }
  add(25.75, 520, 330, -1010, 'chrys', 'cyan', 'blue', { rise: 0, s: 1.2 });
  add(26, 660, 350, -880, 'kamuro', 'gold', 'amber', { rise: 0, s: 1.1 });
  add(26.25, 430, 390, -960, 'peony', 'pink', 'violet', { rise: 0 });
  add(26.6, 330, 420, -1040, 'ring', 'teal', 'silver', { rise: 0 });
  add(28, -46, 440, -700, 'willow', 'gold', 'amber', { rise: 0, s: 0.8, int: 0.8 });
  add(28, 46, 440, -700, 'willow', 'gold', 'amber', { rise: 0, s: 0.8, int: 0.8 });
  add(28.9, -250, 330, -860, 'heart', 'rose', 'pink');
  add(29.4, 250, 330, -860, 'heart', 'rose', 'pink');
  add(29.9, 0, 440, -820, 'heart', 'red', 'rose', { s: 1.5 });
  for (let b = 30.2; b < 32; b += 0.3) {
    const c = pick(cols);
    add(b, (r() < 0.5 ? -1 : 1) * (170 + r() * 160), 190 + r() * 120, -640, pick(['peony', 'cross', 'strobe']), c[0], c[1], {
      s: 0.85,
      int: 0.8,
    });
  }

  // IV. Ten to one, a second each (the writing is added by the page). The barges answer every number.
  for (let i = 0; i < 10; i++) {
    const t = 32 + i,
      x = 46 + i * 30,
      c = ['cyan', 'blue', 'violet', 'pink', 'rose'][i >> 1];
    for (const s of [-1, 1])
      add(t, s * x, 0, -300, 'fan', c, 'white', { ang: 0.22 + i * 0.02, s: 0.62 + i * 0.06, int: 0.5, n: 16 });
    if (i % 2) for (const s of [-1, 1]) add(t + 0.5, s * 330, 190 + i * 12, -660, 'peony', c, 'gold', { int: 0.45, s: 0.8 });
  }
  // midnight
  const M = MIDNIGHT,
    F = M + 8,
    PI = Math.PI;
  for (let i = -5; i <= 5; i++)
    add(M + Math.abs(i) * 0.04, i * 78, 0, -230, 'fan', i % 2 ? 'gold' : 'rose', 'amber', {
      ang: 0.42,
      s: 1.45,
      L: 2.6,
      int: 0.5,
    });
  [
    [-290, 480],
    [290, 480],
    [-130, 560],
    [130, 560],
  ].forEach((p, i) => add(M + 0.05 * i, p[0], p[1], -580, 'kamuro', 'gold', 'amber', { s: 1.4, int: 0.5 }));
  for (let b = 0.5; b < 7.4; b += 0.25) {
    const c = pick(cols),
      side = r() < 0.5 ? -1 : 1;
    add(
      M + b,
      side * (190 + r() * 210),
      b % 1 ? 140 + r() * 90 : 640 + r() * 40,
      -560 + j(60),
      pick(['peony', 'chrys', 'peony', 'cross', 'ring', 'palm', 'spiral', 'strobe']),
      c[0],
      c[1],
      { int: 0.65 },
    );
  }
  for (let b = 2; b < 7.4; b += 0.5) {
    const c = pick(cols);
    add(M + b + 0.12, j(300), 660 + r() * 50, -600, pick(['kamuro', 'chrys', 'willow']), c[0], 'gold', { s: 1.2, int: 0.55 });
  }
  for (let b = 1; b < 7.5; b += 1)
    for (let i = -3; i <= 3; i++)
      add(M + b + (i + 3) * 0.07, i * 105, 0, -280, 'fan', pick(['cyan', 'pink', 'gold', 'white']), 'white', {
        ang: 0.3,
        s: 1.05,
        int: 0.5,
      });
  // fire pours down the towers and off a wire over the lake
  for (let b = 1.5; b < 13.6; b += 0.5)
    for (const s of [-1, 1])
      for (const o of [-1, 1])
        add(M + b + (o + 1) * 0.12, s * 46 + o * 20, b % 1 ? 330 : 236, -674, 'fan', 'gold', 'amber', {
          fix: 1,
          rot: PI + o * 0.22,
          ang: 0.3,
          R: 70,
          k: 1.3,
          V: 58,
          L: 2.5,
          n: 13,
          gl: 8,
          int: 0.42,
        });
  for (let b = 0; b < 5.4; b += 0.75)
    for (let i = -6; i <= 6; i++)
      add(F + b + (i + 6) * 0.03, i * 56, 128, -345, 'fan', 'white', 'gold', {
        fix: 1,
        rot: PI,
        ang: 0.1,
        R: 40,
        k: 1.2,
        V: 46,
        L: 2.1,
        n: 12,
        gl: 7,
        int: 0.5,
      });
  // the last barrage: every barge, every colour, the whole sky
  [
    [-340, 430],
    [-230, 530],
    [-115, 600],
    [0, 640],
    [115, 600],
    [230, 530],
    [340, 430],
  ].forEach((p, i) => add(F + Math.abs(i - 3) * 0.05, p[0], p[1], -640, 'kamuro', 'gold', 'amber', { s: 1.75, int: 0.5 }));
  for (let b = 0.3; b < 5.3; b += 0.125) {
    const c = pick(cols);
    add(
      F + b,
      j(400),
      200 + r() * 420,
      -620 + j(100),
      pick(['peony', 'chrys', 'peony', 'cross', 'ring', 'palm', 'spiral', 'strobe', 'heart']),
      c[0],
      c[1],
      { int: 0.72, s: 1.05 + r() * 0.95 },
    );
  }
  for (let b = 0; b < 5.5; b += 0.75) {
    const c = ['gold', 'cyan', 'pink', 'white', 'violet', 'rose'][Math.round(b / 0.75) % 6];
    for (let i = -5; i <= 5; i++)
      add(F + b + Math.abs(i) * 0.03, i * 80, 0, -240, 'fan', c, 'white', {
        ang: b % 1.5 ? 0.16 : 0.42,
        s: 1.25,
        int: 0.5,
        L: 1.7,
      });
  }
  [
    [-300, 470],
    [-150, 570],
    [0, 640],
    [150, 570],
    [300, 470],
  ].forEach((p, i) => add(F + 5.1 + Math.abs(i - 2) * 0.07, p[0], p[1], -640, 'willow', 'gold', 'amber', { s: 1.9, int: 0.6 }));

  // V. A name, the wishes, and who sent them. Fire keeps to the edges so the words can be read.
  const N = M + 14.8;
  [
    [0, -290, 'willow', 'gold'],
    [1.2, 290, 'willow', 'gold'],
    [2.7, -330, 'heart', 'rose'],
    [3.7, 330, 'heart', 'rose'],
  ].forEach((a) => add(N + a[0], a[1], 160 + j(20), -580, a[2], a[3], a[3] === 'gold' ? 'amber' : 'pink', { int: 0.6, s: 0.9 }));
  for (let i = 0; i < 16; i++)
    add(
      N + 6.2 + i,
      (i % 2 ? 1 : -1) * (375 + j(30)),
      140 + r() * 50,
      -580,
      ['chrys', 'peony', 'ring'][i % 3],
      ['cyan', 'pink', 'violet', 'gold'][i % 4],
      'gold',
      { int: 0.5, s: 0.75 },
    );
  [
    [-280, 410],
    [280, 410],
    [-150, 480],
    [150, 480],
    [0, 540],
  ].forEach((p, i) =>
    add(M + 38 + i * 0.1, p[0], p[1], -600, i === 4 ? 'kamuro' : 'willow', 'gold', 'amber', { s: 1.5, int: 0.55 }),
  );
  for (let i = -4; i <= 4; i++)
    add(M + 38 + Math.abs(i) * 0.05, i * 92, 0, -260, 'fan', i % 2 ? 'gold' : 'rose', 'amber', {
      ang: 0.4,
      s: 1.3,
      L: 2.6,
      int: 0.5,
    });
  // every wish falls into one word
  for (let i = -5; i <= 5; i++)
    add(FU + Math.abs(i) * 0.05, i * 80, 0, -240, 'fan', i % 2 ? 'gold' : 'red', 'amber', {
      ang: 0.42,
      s: 1.4,
      L: 2.4,
      int: 0.5,
    });
  [
    [-300, 300],
    [300, 300],
    [-330, 190],
    [330, 190],
  ].forEach((p, i) =>
    add(FU + 0.1 + i * 0.07, p[0], p[1], -600, i < 4 ? 'chrys' : 'kamuro', i % 2 ? 'gold' : 'rose', 'amber', {
      s: 1.2,
      int: 0.55,
    }),
  );
  // fit the frame: wide shots stretch to fill the sky
  for (const e of E) {
    const wide = e.t < 15.9 || e.t >= 32,
      k = e.fix ? 0 : wide ? 1 : e.t >= 28.5 ? 0.45 : 0;
    if (!k) continue;
    const sy = TALL ? 1.85 : 1.28,
      sx = TALL ? 0.82 : 1.25,
      sr = TALL ? 1.38 : 1.2;
    if (e.y > 60) e.y = 130 + (e.y - 130) * (1 + (sy - 1) * k);
    e.x *= 1 + (sx - 1) * k;
    e.R *= 1 + (sr - 1) * k;
    e.V *= 1 + (sr - 1) * k;
  }
  return E.sort((a, b) => a.t - b.t);
}

// Camera: time, position, look-at, roll, extra field of view
const CAM = [
  [1, 0, 3600, 1500, 0, 0, -300, 0, 0],
  [3, 0, 1750, 1420, 0, 0, -420, 0, 8],
  [4.1, 0, 560, 1080, 0, 90, -560, 0, 9],
  [5.3, -6, 60, 800, 0, 128, -500, 0, 3],
  [7, -8, 9, 640, 0, 140, -500, 0, 0],
  [10, 0, 14, 520, 0, 165, -500, 0, 0],
  [15, 26, 34, 420, 0, 175, -500, 0.02, 0],
  [16.5, 24, 48, 340, -14, 170, -480, -0.05, 6],
  [18.6, -58, 108, 140, -50, 190, -500, -0.2, 12],
  [20.6, -176, 178, -10, 10, 215, -560, 0.22, 14],
  [22.6, -104, 222, -250, 0, 236, -700, 0.14, 12],
  [24.1, -10, 236, -500, 0, 246, -800, 0.02, 14],
  [25.6, 0, 304, -712, 10, 290, -1060, -0.04, 20],
  [26.4, 52, 296, -862, 210, 296, -900, -0.3, 18],
  [27.3, 170, 306, -872, 60, 336, -690, -0.24, 14],
  [28.4, 262, 338, -620, 0, 340, -690, -0.1, 10],
  [29.6, 170, 290, -290, 0, 300, -660, 0.05, 8],
  [30.9, 30, 170, 150, 0, 235, -580, 0.03, 5],
  [32.2, 0, 84, 420, 0, 205, -500, 0, 1],
  [42, 0, 62, 470, 0, 205, -500, 0, 0],
  [48, -14, 54, 490, 0, 205, -500, 0.012, 0],
  [50.6, 60, 34, 520, 0, 215, -500, -0.03, 3],
  [53.4, -70, 92, 556, 0, 232, -500, 0.035, 5],
  [56.6, 0, 54, 492, 0, 205, -500, 0, 0],
  [60.6, 0, 50, 486, 0, 205, -500, 0, 0],
  [64, 10, 28, 452, 0, 232, -500, 0.03, 9],
  [68.4, -10, 28, 440, 0, 232, -500, -0.03, 11],
  [70.3, 0, 46, 494, 0, 205, -500, 0, 0],
  [82, 0, 46, 500, 0, 205, -500, 0, 0],
  [90, 0, 46, 500, 0, 205, -500, 0, 0],
];
function camAt(t) {
  const c = camRaw(t),
    s = (a, b) => {
      const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };
  c[4] += TALL * 135 * (s(3, 5) - s(13, 17) + s(28.5, 32));
  return c;
}
function camRaw(t) {
  if (t >= FILM_END) {
    const a = (t - FILM_END) * 0.12;
    return [Math.sin(a) * 26, 46 + Math.sin(a * 0.7) * 5, 500, Math.sin(a * 0.8) * 14, 205, -500, 0, 0];
  }
  let i = 1;
  while (i < CAM.length - 2 && CAM[i + 1][0] <= t) i++;
  const p0 = CAM[i - 1],
    p1 = CAM[i],
    p2 = CAM[i + 1],
    p3 = CAM[Math.min(i + 2, CAM.length - 1)],
    d = p2[0] - p1[0],
    u = Math.min(1, Math.max(0, (t - p1[0]) / d)),
    u2 = u * u,
    u3 = u2 * u,
    out = [];
  for (let k = 1; k < 9; k++) {
    const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0])) * d,
      m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1)) * d;
    out.push((2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2);
  }
  return out;
}
