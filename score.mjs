// The score, synthesised from nothing: same clock and same events as the picture.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const { buildShow, camAt, MIDNIGHT, rng } = new Function(
  fs.readFileSync('src/show.js', 'utf8') + '; return { buildShow, camAt, MIDNIGHT, rng };',
)();
const SR = 44100,
  LEN = 98.6,
  N = (SR * LEN) | 0,
  bus = () => [new Float32Array(N), new Float32Array(N)];
const dry = bus(),
  duck = bus(),
  wet = bus(),
  fx = bus(),
  r = rng(36),
  TAU = Math.PI * 2,
  hz = (m) => 440 * 2 ** ((m - 69) / 12);
const put = (b, i, l, rr) => {
  if (i >= 0 && i < N) {
    b[0][i] += l;
    b[1][i] += rr;
  }
};
function voice(t, dur, pan, g, send, out, f) {
  const s = (t * SR) | 0,
    n = (dur * SR) | 0,
    L = Math.cos(((pan + 1) * Math.PI) / 4) * g,
    R = Math.sin(((pan + 1) * Math.PI) / 4) * g;
  for (let i = 0; i < n; i++) {
    const v = f(i / SR, i);
    put(out, s + i, v * L, v * R);
    if (send) put(wet, s + i, v * L * send, v * R * send);
  }
}
// felt piano
function piano(t, m, v, pan = 0, send = 0.5) {
  const f = hz(m),
    d = Math.min(5, 3.2 * 2 ** ((60 - m) / 22)),
    P = [1, 0.52, 0.3, 0.16, 0.09, 0.05].map((a, k) => [
      f * (k + 1) * Math.sqrt(1 + 0.0004 * (k + 1) ** 2),
      a * v ** (k * 0.28),
      (1 + k * 0.75) / d,
    ]);
  let lp = 0;
  voice(t, d * 1.7, pan, v * 0.3, send, dry, (x) => {
    let s = 0;
    for (const [q, a, k] of P) s += Math.sin(TAU * q * x) * a * Math.exp(-x * k * 2.4);
    lp += (r() * 2 - 1 - lp) * 0.08;
    return (s + lp * 0.5 * Math.exp(-x * 60)) * Math.min(1, x * 260) * Math.min(1, (d * 1.7 - x) * 8);
  });
}
function bell(t, m, v, pan = 0) {
  const f = hz(m);
  voice(
    t,
    3,
    pan,
    v * 0.16,
    0.9,
    dry,
    (x) =>
      (Math.sin(TAU * f * x + 1.6 * Math.exp(-x * 5) * Math.sin(TAU * f * 3.5 * x)) * Math.exp(-x * 2.2) +
        0.4 * Math.sin(TAU * f * 2.01 * x) * Math.exp(-x * 4)) *
      Math.min(1, x * 500) *
      Math.min(1, (3 - x) * 6),
  );
}
const blep = (p, d) => (p < d ? ((p /= d), p + p - p * p - 1) : p > 1 - d ? ((p = (p - 1) / d), p * p + p + p + 1) : 0);
// wide saw chord with a moving low-pass
function saws(t, dur, notes, g, c0, c1, out, att = 0.02, rel = 0.25, send = 0.3) {
  const n = ((dur + rel) * SR) | 0,
    s = (t * SR) | 0,
    V = [];
  for (const m of notes)
    for (let k = 0; k < 7; k++) {
      const d = (k - 3) / 3;
      V.push({ p: r(), i: hz(m + d * 0.13) / SR, l: 0.5 - d * 0.42 * (k % 2 ? 1 : -1), r: 0.5 + d * 0.42 * (k % 2 ? 1 : -1) });
    }
  let a = 0,
    b = 0,
    c = 0,
    d = 0;
  const q = g / Math.sqrt(V.length);
  for (let i = 0; i < n; i++) {
    let L = 0,
      R = 0;
    for (const v of V) {
      v.p += v.i;
      if (v.p >= 1) v.p -= 1;
      const w = 2 * v.p - 1 - blep(v.p, v.i);
      L += w * v.l;
      R += w * v.r;
    }
    const x = i / SR,
      u = Math.min(1, x / dur),
      cut = 1 - Math.exp((-TAU * (c0 + (c1 - c0) * u)) / SR),
      e = Math.min(1, x / att) * (x > dur ? Math.max(0, 1 - (x - dur) / rel) : 1) * q;
    a += (L - a) * cut;
    b += (a - b) * cut;
    c += (R - c) * cut;
    d += (c - d) * cut;
    put(out, s + i, b * e, d * e);
    if (send) put(wet, s + i, b * e * send, d * e * send);
  }
}
function bass(t, dur, m, g) {
  const f = hz(m);
  let p = 0,
    l = 0;
  voice(t, dur, 0, g, 0, duck, (x) => {
    p += f / SR;
    if (p >= 1) p -= 1;
    const w = 2 * p - 1 - blep(p, f / SR);
    l += (w - l) * 0.045;
    return (Math.sin(TAU * f * x) * 0.75 + l * 0.7) * Math.min(1, x * 120) * Math.min(1, (dur - x) * 30);
  });
}
const kicks = [];
function kick(t, g) {
  kicks.push([t, g]);
  let ph = 0;
  voice(t, 0.42, 0, g, 0.03, dry, (x) => {
    ph += (46 + 130 * Math.exp(-x * 34)) / SR;
    return (Math.sin(TAU * ph) * Math.exp(-x * 7.5) + (r() - 0.5) * 0.5 * Math.exp(-x * 300)) * Math.min(1, (0.42 - x) * 30);
  });
}
function clap(t, g) {
  let h = 0,
    l = 0;
  voice(t, 0.32, 0, g, 0.7, dry, (x) => {
    const w = r() * 2 - 1;
    l += (w - l) * 0.42;
    h += (l - h) * 0.09;
    const e = x < 0.024 ? 0.7 * Math.exp(-(x % 0.011) * 170) : Math.exp(-(x - 0.024) * 17);
    return (l - h) * e;
  });
}
function hat(t, g, o = 45, pan = 0.2) {
  let h = 0;
  voice(t, 0.16, pan, g, 0.1, dry, (x) => {
    const w = r() * 2 - 1;
    h += (w - h) * 0.62;
    return (w - h) * Math.exp(-x * o);
  });
}
function tom(t, m, g, pan) {
  let ph = 0;
  const f = hz(m);
  voice(t, 0.9, pan, g, 0.6, dry, (x) => {
    ph += (f * (1 + 0.7 * Math.exp(-x * 22))) / SR;
    return Math.sin(TAU * ph) * Math.exp(-x * 5) + (r() - 0.5) * 0.25 * Math.exp(-x * 60);
  });
}
function riser(t, d, g) {
  let a = 0,
    b = 0,
    ph = 0;
  voice(t, d, 0, g, 0.4, dry, (x) => {
    const u = x / d,
      k = 0.02 + 0.5 * u * u;
    const w = r() * 2 - 1;
    a += (w - a) * k;
    b += (a - b) * k * 0.5;
    ph += (180 + 900 * u * u) / SR;
    return ((a - b) * 1.2 + Math.sin(TAU * ph) * 0.12) * u * u * (0.75 + 0.25 * Math.sin(TAU * (2 + 14 * u) * x));
  });
}
function impact(t, g) {
  let l = 0,
    ph = 0;
  voice(t, 3.6, 0, g, 0.5, dry, (x) => {
    l += (r() * 2 - 1 - l) * (0.015 + 0.4 * Math.exp(-x * 7));
    ph += (30 + 60 * Math.exp(-x * 5)) / SR;
    return l * 1.7 * Math.exp(-x * 1.9) + Math.sin(TAU * ph) * Math.exp(-x * 1.5) * 0.9;
  });
}

// ---- pipa: a plucked string (Karplus-Strong) through a small wooden body ----
function pluck(t, m, v, pan = 0, dur = 1.1, out = dry, send = 0.32) {
  const f = hz(m),
    P = SR / f - 0.5,
    n = P | 0,
    fr = P - n,
    b = new Float32Array(n + 2),
    L = Math.cos(((pan + 1) * Math.PI) / 4),
    R = Math.sin(((pan + 1) * Math.PI) / 4);
  let lp = 0;
  const br = 0.35 + 0.5 * v;
  for (let i = 0; i < b.length; i++) {
    lp += (r() * 2 - 1 - lp) * br;
    b[i] = lp;
  }
  const q = Math.max(1, (n * 0.13) | 0);
  for (let i = b.length - 1; i >= q; i--) b[i] -= b[i - q] * 0.85;
  const g = 0.001 ** (1 / (f * Math.max(0.55, 2.3 * 2 ** ((57 - m) / 20)))),
    s = (t * SR) | 0,
    N2 = (dur * SR) | 0;
  let w = 0,
    pr = 0,
    x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0,
    h = 0;
  const w0 = (TAU * 620) / SR,
    c1 = 2 * 0.985 * Math.cos(w0),
    c2 = -0.985 * 0.985;
  for (let i = 0; i < N2; i++) {
    const a = b[w],
      c = b[(w + 1) % b.length],
      y = a + (c - a) * fr,
      z = (y * 0.74 + pr * 0.26) * g;
    pr = y;
    b[(w + n + 1) % b.length] = z;
    w = (w + 1) % b.length;
    const res = c1 * y1 + c2 * y2 + (y - x2) * 0.02;
    x2 = x1;
    x1 = y;
    y2 = y1;
    y1 = res;
    const k = i < 130 ? (r() - 0.5) * 0.8 * (1 - i / 130) : 0;
    h += (k - h) * 0.4;
    const o = (y * 0.85 + res * 1.1 + (k - h)) * v * 0.42 * Math.min(1, (N2 - i) / 900);
    put(out, s + i, o * L, o * R);
    put(wet, s + i, o * L * send, o * R * send);
  }
}
const strum = (t, notes, v, up2 = false, sp = 0.011, pan = 0) =>
  (up2 ? [...notes].reverse() : notes).forEach((m, i) => pluck(t + i * sp, m, v * (0.8 + 0.06 * i), pan + (i - 1.5) * 0.1, 1.5));
// lunzhi: five fingers rolling on one note
function lun(t, d, m, v, rate = 17, pan = 0, oct = 0) {
  const n = Math.max(1, Math.round(d * rate));
  for (let i = 0; i < n; i++) {
    const u = i / n,
      a = v * (0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12))) * (i % 5 ? 0.84 + r() * 0.12 : 1);
    pluck(t + (i * d) / n + (r() - 0.5) * 0.003, m, a, pan + (r() - 0.5) * 0.12, 0.34, dry, 0.4);
    if (oct && i % 2 === 0) pluck(t + (i * d) / n, m - 12, a * oct, -pan, 0.4);
  }
}
// war drums, gong and cymbals
function drum(t, v, pan = 0, tune = 1) {
  for (let k = 0; k < 3; k++) {
    let ph = [0, 0, 0],
      l = 0;
    const f = (62 + k * 5) * tune;
    voice(t + r() * 0.009, 1.1, pan + (k - 1) * 0.35, v * 0.42, 0.55, dry, (x) => {
      const bend = 1 + 0.45 * Math.exp(-x * 30);
      let s = 0;
      [1, 1.59, 2.3].forEach((q, j) => {
        ph[j] += (f * q * bend) / SR;
        s += Math.sin(TAU * ph[j]) * [1, 0.5, 0.25][j] * Math.exp(-x * (5.5 + j * 6));
      });
      l += (r() * 2 - 1 - l) * 0.22;
      return (s + l * 1.6 * Math.exp(-x * 42)) * Math.min(1, x * 700) * Math.min(1, (1.1 - x) * 10);
    });
  }
}
const rim = (t, v, pan) =>
  voice(
    t,
    0.09,
    pan,
    v,
    0.4,
    dry,
    (x) => (Math.sin(TAU * 1720 * x) + Math.sin(TAU * 2610 * x) * 0.6 + (r() - 0.5)) * Math.exp(-x * 75),
  );
function gong(t, v) {
  const Q = [98, 151, 203, 262, 341, 437, 552, 689, 871, 1103].map((f, i) => [f, 1 / (1 + i * 0.35), r() * 6]);
  voice(t, 6, 0, v * 0.22, 0.6, dry, (x) => {
    let s = 0;
    Q.forEach(([f, a, p], i) => {
      s +=
        Math.sin(TAU * f * (1 - 0.012 * Math.exp(-x * 3)) * x + p) *
        a *
        Math.exp(-x * (0.55 + i * 0.16)) *
        Math.min(1, x * (60 / (1 + i * 1.8)));
    });
    return s * Math.min(1, (6 - x) * 2);
  });
}
function cym(t, v) {
  let h = 0;
  voice(t, 2.4, 0.1, v, 0.4, dry, (x) => {
    const w = r() * 2 - 1;
    h += (w - h) * 0.5;
    return (w - h) * Math.exp(-x * 2.6) * (0.8 + 0.2 * Math.sin(TAU * 31 * x));
  });
}

const C = {
    Bm: [47, 59, 62, 66, 71],
    G: [43, 59, 62, 67, 71],
    D: [50, 57, 62, 66, 69],
    A: [45, 57, 61, 64, 69],
    Op: [50, 57, 62, 64, 69],
  },
  OPEN = [45, 50, 52, 57],
  PEN = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];
const bars = [
  ...Array(4).fill(['Bm', 'G', 'D', 'A']).flat(),
  'Op',
  'Op',
  'Bm',
  'G',
  'A',
  'D',
  'A',
  'Bm',
  'G',
  'D',
  'A',
  'Bm',
  'G',
  'D',
  'A',
  'Bm',
  'G',
  'D',
  'A',
  'Bm',
  'G',
  'D',
  'A',
  'G',
  'A',
  ...Array(2).fill(['D', 'A', 'Bm', 'G']).flat(),
];
const RUN = [
    [0, 0, 2, 0, 3, 0, 2, 0, 4, 0, 3, 2, 3, 2, 1, 0],
    [4, 0, 3, 0, 2, 0, 3, 0, 4, 5, 4, 3, 2, 3, 2, 1],
  ],
  WAR = [1, 0, 0, 0.45, 0.8, 0, 0.45, 0.45, 1, 0, 0.45, 0, 0.8, 0.45, 0.6, 0.7];
bars.forEach((c, b) => {
  const t = b * 2,
    ch = C[c],
    top = t >= 42 && t < 62,
    full = (t >= 16 && t < 32) || (t >= 62 && t < 70) || top,
    cd = t >= 32 && t < 42,
    soft = t >= 70;
  if (!full)
    saws(
      t,
      2,
      ch.slice(1),
      t < 4 ? 0.05 : t < 8 ? 0.1 : t >= 82 ? 0.11 : cd ? 0.13 + (t - 32) * 0.02 : 0.14,
      cd ? 400 + (t - 32) * 190 : 420,
      cd ? 700 + (t - 32) * 330 : 760,
      dry,
      0.5,
      0.7,
      0.7,
    );
  if (soft) {
    [ch[1], ch[3], ch[4], ch[2] + 12, ch[4], ch[3], ch[2] + 12, ch[4]].forEach((m, i) =>
      piano(t + i * 0.25 + (r() - 0.5) * 0.008, m, (i ? 0.28 : 0.44) + r() * 0.05, (i / 7 - 0.5) * 0.7),
    );
    piano(t, ch[0] - (ch[0] > 48 ? 12 : 0), 0.5, -0.2);
    bass(t, 1.95, ch[0] - 12, 0.15);
  }
  if (t >= 8 && t < 16) {
    bass(t, 1.9, ch[0] - 12, 0.18);
    RUN[b % 2].forEach((k, i) => {
      const j = PEN.findIndex((x) => x >= ch[1]);
      pluck(t + i * 0.125, PEN[j + k], (i % 4 ? 0.34 : 0.52) + (t - 8) * 0.02, i % 2 ? 0.35 : -0.35, 0.5);
    });
    [0, 0.75, 1.25].forEach((u, i) => drum(t + u, (i ? 0.3 : 0.5) + (t - 8) * 0.03, 0));
    for (let i = 0; i < 8; i++) rim(t + i * 0.25 + 0.125, 0.05, i % 2 ? 0.5 : -0.5);
  }
  if (full) {
    for (let i = 0; i < 4; i++) {
      const u = t + i * 0.5;
      kick(u, top ? 0.62 : 0.55);
      if (i % 2) clap(u, 0.26);
      hat(u + 0.25, 0.12);
    }
    WAR.forEach((v, i) => {
      if (v) drum(t + i * 0.125, v * (top ? 0.62 : 0.54), i % 2 ? 0.3 : -0.2, v > 0.7 ? 1 : 1.35);
      if (i % 2) rim(t + i * 0.125, 0.07, 0.5);
    });
    for (let i = 0; i < 8; i++) bass(t + i * 0.25, 0.235, ch[0] - 12 + (i === 7 ? 12 : 0), 0.3);
    saws(
      t,
      1.95,
      [...ch.slice(1), ...(top ? [ch[2] + 12, ch[3] + 12] : [])],
      top ? 0.5 : 0.34,
      top ? 3600 : 1300 + (t - 16) * 110,
      top ? 5400 : 1700 + (t - 16) * 150,
      duck,
      0.01,
      0.12,
      0.28,
    );
    const j = PEN.findIndex((x) => x >= ch[1]);
    RUN[b % 2].forEach((k, i) => pluck(t + i * 0.125, PEN[j + k + (top ? 2 : 0)], i % 4 ? 0.52 : 0.8, i % 2 ? 0.5 : -0.5, 0.45));
    strum(t, OPEN, 0.75);
    strum(t + 0.75, OPEN, 0.5, true);
    strum(t + 1.5, OPEN, 0.6);
  }
});
// [beat, length, midi], all on the five notes
const M1 = [
  [0, 1.5, 78],
  [1.5, 0.5, 76],
  [2, 2, 74],
  [4, 1.5, 74],
  [5.5, 0.5, 76],
  [6, 2, 71],
  [8, 1.5, 69],
  [9.5, 0.5, 74],
  [10, 1, 78],
  [11, 1, 81],
  [12, 4, 76],
];
const M2 = [
  [0, 1.5, 78],
  [1.5, 0.5, 76],
  [2, 1, 74],
  [3, 1, 81],
  [4, 1.5, 76],
  [5.5, 0.5, 74],
  [6, 2, 76],
  [8, 1, 78],
  [9, 0.5, 76],
  [9.5, 0.5, 74],
  [10, 2, 83],
  [12, 1, 81],
  [13, 1, 83],
  [14, 1, 78],
  [15, 1, 74],
];
const roll = (t, M, v, oct = 0.5) =>
  M.forEach(([b, l, m]) =>
    l <= 0.5
      ? (pluck(t + b * 0.5, m, v * 1.1, 0.05, 0.6), pluck(t + b * 0.5 + 0.125, m, v * 0.8, 0.05, 0.5))
      : lun(t + b * 0.5, l * 0.5, m, v, 17, 0.05, oct),
  );
const lead = (t, M, g) =>
    M.forEach(([b, l, m]) => saws(t + b * 0.5, l * 0.5 * 0.94, [m, m - 12], g, 2600, 2000, dry, 0.02, 0.14, 0.55)),
  keys = (t, M, v) => M.forEach(([b, , m]) => piano(t + b * 0.5, m, v, 0.1, 0.7));
// "Ambush" opens on open strings, struck faster and faster, until the first shell breaks
{
  let t = 0.15,
    d = 0.92,
    k = 0;
  while (t < 3.92) {
    const u = t / 4;
    strum(t, OPEN, 0.34 + 0.5 * u, k++ % 2 === 1, 0.016 - 0.009 * u);
    if (u > 0.3) drum(t, 0.1 + 0.4 * u * u, 0, 1.1);
    t += d;
    d = Math.max(0.07, d * 0.8);
  }
}
drum(4, 0.9);
gong(4, 0.55);
strum(4, [...OPEN, 62, 69], 0.8);
roll(
  4.5,
  [
    [0, 3, 78],
    [3, 0.5, 76],
    [3.5, 0.5, 74],
    [4, 2.5, 76],
  ],
  0.5,
  0,
);
roll(8, M1, 0.55, 0.25);
roll(16, M1, 0.85);
roll(24, M1, 0.92);
lead(16, M1, 0.08);
lead(24, M1, 0.11);
roll(42, M2, 1);
roll(50, M2, 1, 0.8);
roll(
  58,
  M2.filter((n) => n[0] < 8),
  0.95,
);
lead(42, M2, 0.16);
lead(50, M2, 0.24);
lead(
  58,
  M2.filter((n) => n[0] < 8),
  0.15,
);
roll(62, M1, 0.9);
lead(62, M1, 0.15);
keys(62, M1, 0.3);
keys(70, M1, 0.5);
M1.forEach(([b, l, m]) =>
  l >= 2 ? lun(70 + b * 0.5, l * 0.5, m - 12, 0.26, 14, 0.25) : pluck(70 + b * 0.5, m - 12, 0.42, 0.25, 1.4),
);
keys(
  78,
  [
    [0, 1, 74],
    [1, 1, 76],
    [2, 2, 78],
    [4, 2, 81],
    [6, 2, 76],
  ],
  0.62,
);
lun(78, 2, 69, 0.34, 16, 0.2);
for (const t of [82, 90]) {
  const E1 = [
    [0, 3, 78],
    [4, 2, 76],
    [6, 2, 74],
    [8, 3, 74],
    [12, 2, 71],
    [14, 2, 74],
  ];
  keys(t, E1, 0.46);
  E1.forEach(([b, , m]) => pluck(t + b * 0.5 + 0.01, m - 12, 0.32, 0.25, 1.6));
}
// ten to one: a struck chord on every number, the roll between them tightening all the way
for (let i = 0; i < 10; i++) {
  const t = 32 + i,
    u = i / 9,
    m = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83][i];
  strum(t, [...OPEN, m - 12, m], 0.7 + 0.3 * u, false, 0.009);
  drum(t, 0.75 + 0.35 * u);
  drum(t + 0.5, 0.28 + 0.35 * u, 0, 1.25);
  if (i > 3) {
    drum(t + 0.25, 0.2 + 0.25 * u, -0.3, 1.4);
    drum(t + 0.75, 0.25 + 0.3 * u, 0.3, 1.4);
  }
  lun(t + 0.09, 0.9, m, 0.4 + 0.5 * u, 7 + i * 1.7, 0, u * 0.6);
  bell(t, m + 12, 0.5, 0);
  if (i > 4) kick(t, 0.5);
  if (i > 6) impact(t, 0.16);
}
for (let i = 0; i < 24; i++) drum(40 + i / 12, 0.1 + 0.42 * (i / 23) ** 1.6, i % 2 ? 0.4 : -0.4, 1.5);
riser(37, 4.95, 0.55);
riser(13.4, 2.6, 0.45);
riser(29.5, 2.5, 0.28);
// the dragons: wind, a low growl, and the rush of the last two seconds
const wind = (t, d, g, lo, hi) => {
  let a = 0,
    b = 0;
  voice(t, d, 0, g, 0.5, dry, (x) => {
    const u = x / d,
      e = Math.sin(Math.PI * u) ** 2,
      k = lo + (hi - lo) * e,
      w = r() * 2 - 1;
    a += (w - a) * k;
    b += (a - b) * k * 0.3;
    return (a - b) * e;
  });
};
const growl = (t, d, g, f0, f1) => {
  let p = 0,
    l = 0,
    q = 0;
  voice(t, d, 0, g, 0.7, dry, (x) => {
    const u = x / d;
    p += ((f0 + (f1 - f0) * u) * (1 + 0.05 * Math.sin(TAU * 27 * x) + 0.03 * (r() - 0.5))) / SR;
    if (p >= 1) p -= 1;
    const s = (2 * p - 1) * (0.7 + 0.3 * Math.sin(TAU * 31 * x));
    l += (s - l) * (0.05 + 0.1 * Math.sin(Math.PI * u));
    q += (l - q) * 0.2;
    return q * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7;
  });
};
wind(0.2, 3.9, 1.5, 0.01, 0.55);
{
  let a = 0;
  voice(3.9, 2.6, 0, 0.34, 0.7, dry, (x) => {
    a += (90 + 520 * (x / 2.6) ** 0.6) / SR;
    return (
      (Math.sin(TAU * a) * 0.5 + Math.sin(TAU * a * 1.5) * 0.3 + Math.sin(TAU * a * 2.01) * 0.25) *
      Math.sin((Math.PI * x) / 2.6) ** 2 *
      0.6
    );
  });
}
for (let i = 0; i < 18; i++)
  bell(4.1 + i * 0.11, [62, 66, 69, 74, 78, 81][i % 6] + 12 * ((i / 6) | 0) - 12, 0.34, i % 2 ? 0.6 : -0.6); // the city switching on
for (const [t, n] of [
  [6.4, 14],
  [9.9, 9],
  [12.4, 9],
])
  for (let i = 0; i < n; i++) bell(t + i * 0.085, [74, 81, 76, 83, 78, 86][i % 6], 0.2, ((i % 5) - 2) / 2.5);
for (let i = 0; i < 26; i++) rim(13.1 + 2 * (i / 26) ** 0.8, 0.07 + (0.07 * i) / 26, 0.3); // drones, and a loading bar
wind(20.7, 1.5, 1.6, 0.05, 0.75);
drum(21.1, 1.2, 0.1, 0.8);
impact(21.1, 0.4);
growl(21.2, 2.4, 0.75, 52, 92);
wind(24.3, 2, 1.3, 0.02, 0.55);
growl(27.6, 1.6, 0.35, 70, 60);
growl(39.4, 2.6, 0.8, 52, 118);
wind(39.6, 2.6, 0.9, 0.03, 0.6);
gong(40, 0.8);
impact(16, 0.6);
cym(16, 0.24);
drum(16, 1);
impact(MIDNIGHT, 1);
gong(MIDNIGHT, 1.2);
cym(MIDNIGHT, 0.42);
drum(MIDNIGHT, 1.3);
strum(MIDNIGHT, [...OPEN, 62, 69, 74], 1);
impact(24, 0.3);
cym(24, 0.16);
cym(46, 0.24);
impact(46, 0.4);
gong(62, 0.4);
impact(80, 0.5);
cym(80, 0.16);
impact(70, 1);
gong(70, 1.1);
cym(70, 0.42);
drum(70, 1.3);
strum(70, [...OPEN, 62, 69, 74], 1);
riser(67.4, 2.6, 0.5);
for (let i = 0; i < 8; i++) {
  drum(62 + i, 0.6 + 0.05 * i);
  strum(62 + i, [50, 57, 62, 69, [74, 76, 78, 81, 83, 81, 86, 88][i]], 0.5);
  bell(62 + i, [74, 76, 78, 81, 83, 81, 86, 88][i], 0.42, i % 2 ? 0.4 : -0.4);
}
for (let i = 0; i < 40; i++) bell(60.6 + i * 0.23, [74, 78, 81, 83, 86, 90][(i * 5) % 6], 0.09, Math.sin(i * 1.7) * 0.9);
for (let i = 0; i < 8; i++) drum(69 + i / 8, 0.15 + 0.4 * (i / 7) ** 1.5, i % 2 ? 0.4 : -0.4, 1.4);
impact(50, 0.95);
cym(50, 0.42);
gong(50, 1);
drum(50, 1.3);
strum(50, [...OPEN, 62, 69, 78], 1);
for (let i = 0; i < 16; i++) drum(48 + i / 8, 0.12 + 0.4 * (i / 15) ** 1.5, i % 2 ? 0.4 : -0.4, 1.4);
riser(47.4, 2.6, 0.5);

// every shell in the sky is heard where it is seen
const booms = [0, 1, 2, 3, 4].map((k) => {
  const n = (2.2 * SR) | 0,
    a = new Float32Array(n);
  let l = 0,
    m = 0,
    p = 0;
  for (let i = 0; i < n; i++) {
    const x = i / SR;
    l += (r() * 2 - 1 - l) * (0.012 + (0.3 + k * 0.05) * Math.exp(-x * (22 + k * 3)));
    m += (l - m) * 0.35;
    p += (38 + k * 5 + 60 * Math.exp(-x * 13)) / SR;
    a[i] = (m * 3 * Math.exp(-x * 3.4) + Math.sin(TAU * p) * 0.65 * Math.exp(-x * 6)) * Math.min(1, x * 500);
  }
  return a;
});
const spit = [0, 1, 2].map(() => {
  const n = (2.6 * SR) | 0,
    a = new Float32Array(n);
  for (let k = 0; k < 420; k++) {
    const p = (r() ** 0.75 * 2.4 * SR) | 0,
      g = r() ** 2 * (1 - p / n),
      f = 2200 + r() * 4200;
    for (let i = 0; i < 160 && p + i < n; i++) a[p + i] += Math.sin((TAU * f * i) / SR + r() * 0.8) * g * Math.exp(-i / 26);
  }
  return a;
});
const E = buildShow();
E.forEach((e, k) => {
  const c = camAt(e.t),
    d = Math.hypot(e.x - c[0], e.y - c[1], e.z - c[2]),
    pan = Math.max(-0.85, Math.min(0.85, ((e.x - c[0]) / (d + 60)) * 1.5)),
    near = 330 / (d + 130),
    fan = e.kind === 'fan',
    g = (fan ? 0.13 : 0.34 * e.s) * near,
    dl = Math.min(0.55, d / 1500);
  const L = Math.cos(((pan + 1) * Math.PI) / 4),
    R = Math.sin(((pan + 1) * Math.PI) / 4),
    play = (a, t, g, s) => {
      const o = (t * SR) | 0;
      for (let i = 0; i < a.length; i++) {
        put(fx, o + i, a[i] * g * L, a[i] * g * R);
        put(wet, o + i, a[i] * g * L * s, a[i] * g * R * s);
      }
    };
  play(booms[k % 5], e.t + dl, g, 0.5);
  if (e.rise) play(booms[(k + 2) % 5], e.t - e.rise + dl, g * 0.22, 0.3);
  if (e.gl) play(spit[k % 3], e.t + dl + (fan ? 0.15 : 0.9), (fan ? 0.05 : 0.26) * near, 0.4);
});
[
  [42, 1.1],
  [43, 0.6],
  [45.6, 0.7],
  [56.7, 0.7],
  [72.9, 0.5],
  [75.45, 0.5],
  [78, 0.5],
  [80.6, 0.7],
].forEach(([t, g], k) => {
  const a = spit[k % 3],
    o = ((t + 0.1) * SR) | 0;
  for (let i = 0; i < a.length; i++) {
    put(fx, o + i, a[i] * g * 0.22, a[(i + 700) % a.length] * g * 0.22);
    put(wet, o + i, a[i] * g * 0.1, a[i] * g * 0.1);
  }
  for (let i = 0; i < 9; i++) bell(t + i * 0.055, 74 + [0, 4, 7, 12, 16, 19, 24, 28, 31][i], 0.42 * g, i / 4 - 1);
});

// hall: eight-line feedback delay network
const DL = [1423, 1777, 2137, 2503, 2917, 3307, 3691, 4093].map((n) => ({ b: new Float32Array(n), n, i: 0, l: 0 }));
let hp1 = 0,
  hp2 = 0;
const out = bus();
let env = 1;
const du = new Float32Array(N).fill(1);
for (const [t, g] of kicks) {
  const s = (t * SR) | 0;
  for (let i = 0; i < SR * 0.36 && s + i < N; i++)
    du[s + i] = Math.min(du[s + i], 1 - 0.72 * Math.min(1, g * 1.3) * Math.exp((-i / SR) * 9));
}
for (let i = 0; i < N; i++) {
  let s = 0;
  const o = DL.map((d) => {
    const v = d.b[d.i];
    d.l += (v - d.l) * 0.42;
    s += d.l;
    return d.l;
  });
  s *= 0.25;
  const a = wet[0][i],
    b = wet[1][i];
  hp1 += (a - hp1) * 0.012;
  hp2 += (b - hp2) * 0.012;
  DL.forEach((d, k) => {
    d.b[d.i] = (o[k] - s) * 0.885 + (k & 1 ? b - hp2 : a - hp1) * 0.5;
    if (++d.i >= d.n) d.i = 0;
  });
  const wl = (o[0] - o[2] + o[4] - o[6]) * 0.42,
    wr = (o[1] - o[3] + o[5] - o[7]) * 0.42;
  out[0][i] = dry[0][i] + duck[0][i] * du[i] + wl + fx[0][i];
  out[1][i] = dry[1][i] + duck[1][i] * du[i] + wr + fx[1][i];
}
// look-ahead limiter, then a soft knee
const LA = 220;
let g = 1,
  pk = 0;
const pcm = Buffer.alloc(N * 4),
  drive = 1.15;
let clipN = 0;
const sec = [];
for (let i = 0; i < N; i++) {
  const j = Math.min(N - 1, i + LA),
    p = Math.max(Math.abs(out[0][j]), Math.abs(out[1][j])) * drive,
    want = p > 0.92 ? 0.92 / p : 1;
  g = want < g ? g + (want - g) * 0.03 : g + (1 - g) * 0.00007;
  const f = Math.min(1, i / 2000) * Math.min(1, (N - i) / 400);
  for (let c = 0; c < 2; c++) {
    let v = out[c][i] * drive * g;
    if (Math.abs(v) > 0.85) {
      const q = Math.abs(v) - 0.85;
      v = Math.sign(v) * (0.85 + 0.13 * Math.tanh(q / 0.13));
      clipN++;
    }
    pk = Math.max(pk, Math.abs(v));
    const k = (i / SR / 4) | 0;
    sec[k] = (sec[k] || 0) + v * v;
    pcm.writeInt16LE((v * f * 32000) | 0, i * 4 + c * 2);
  }
}
console.log(
  'peak',
  pk.toFixed(2),
  'soft-clipped %',
  ((100 * clipN) / N / 2).toFixed(2),
  'rms/4s',
  sec.map((x) => Math.sqrt(x / SR / 8).toFixed(2)).join(' '),
);
fs.mkdirSync('out', { recursive: true });
const h = Buffer.alloc(44);
h.write('RIFF');
h.writeUInt32LE(36 + pcm.length, 4);
h.write('WAVEfmt ', 8);
h.writeUInt32LE(16, 16);
h.writeUInt16LE(1, 20);
h.writeUInt16LE(2, 22);
h.writeUInt32LE(SR, 24);
h.writeUInt32LE(SR * 4, 28);
h.writeUInt16LE(4, 32);
h.writeUInt16LE(16, 34);
h.write('data', 36);
h.writeUInt32LE(pcm.length, 40);
fs.writeFileSync('out/score.wav', Buffer.concat([h, pcm]));
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-i',
  'out/score.wav',
  '-c:a',
  'aac',
  '-b:a',
  '112k',
  '-movflags',
  '+faststart',
  'out/score.m4a',
]);
console.log('m4a KB', fs.statSync('out/score.m4a').size >> 10);
