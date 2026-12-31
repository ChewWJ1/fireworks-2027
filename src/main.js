const MAKER = 'ChewWJ'; // 作者
const NEW_YEAR = new Date(2027, 0, 1).getTime(); // 收件人手机上的当地零点
const $ = (id) => document.getElementById(id);
const clip = (s, n) =>
  Array.from(
    String(s || '')
      .replace(/[\u0000-\u001f<>]/g, '')
      .trim(),
  )
    .slice(0, n)
    .join('');
function readCard() {
  return { to: clip(new URLSearchParams(location.hash.slice(1)).get('to'), 10) };
}
let card = readCard();

const E = (() => {
  try {
    return createEngine($('c'));
  } catch (e) {
    console.error(e);
    return null;
  }
})();
if (!E) {
  document.body.classList.add('nogl');
}

// ---- writing with sparks ----
function lines(s) {
  const parts = s.split(/[\s,，。.!！、]+/).filter(Boolean),
    cjk = /[\u3000-\u9fff]/.test(s),
    max = cjk ? (E.aspect < 1 ? 4 : 10) : E.aspect < 1 ? 9 : 16,
    out = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && Array.from(last).length + Array.from(p).length + 1 <= max) out[out.length - 1] = last + ' ' + p;
    else {
      const a = Array.from(p);
      if (cjk && a.length > max) {
        const n = Math.ceil(a.length / Math.ceil(a.length / max));
        for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n).join(''));
      } else out.push(p);
    }
  }
  return out.slice(0, 4);
}
function sparkText(t, str, L, c1, c2, o = {}) {
  const ls = Array.isArray(str) ? str : lines(str),
    S = 120,
    cv = document.createElement('canvas'),
    x = cv.getContext('2d', { willReadFrequently: true }),
    font = `900 ${S}px "Arial Black","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
  x.font = font;
  const ws = ls.map((l) => x.measureText(l).width),
    fit = ws.map((v, i) => (o.fit ? Math.min(1, (S * o.fit) / v) : o.scale ? o.scale[i] : 1)),
    tot = fit.reduce((a, b) => a + b, 0),
    w = Math.ceil(Math.max(...ws.map((v, i) => v * fit[i]))) + 20 + (o.icon ? S * 1.95 : 0),
    lh = S * 1.22;
  cv.width = w;
  cv.height = Math.ceil(lh * tot) + 10;
  let yy = 0;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#fff';
  ls.forEach((l, i) => {
    x.font = font.replace(S + 'px', S * fit[i] + 'px');
    x.fillText(l, w / 2, yy + lh * fit[i] * 0.52);
    yy += lh * fit[i];
  });
  if (o.icon) o.icon(x, w, cv.height);
  const d = x.getImageData(0, 0, cv.width, cv.height).data;
  let area = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 120) area++;
  const N = Math.min(E.mobile ? 4000 : 5200, Math.max(900, area / 6)) * (o.n || 1),
    step = Math.sqrt(area / N),
    r = rng((t * 100) | 0),
    P = [];
  const D = 520,
    cam = camAt(t + L * 0.4),
    f = [cam[3] - cam[0], cam[4] - cam[1], cam[5] - cam[2]],
    fl = Math.hypot(...f),
    F = f.map((v) => v / fl),
    R = [-F[2], 0, F[0]],
    rl = Math.hypot(R[0], R[2]);
  R[0] /= rl;
  R[2] /= rl;
  const U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
  const vis = 2 * D * E.tan,
    sc = Math.min((vis * E.aspect * (o.w || 0.84)) / w, (vis * (o.h || 0.3)) / cv.height);
  for (let y = 0; y < cv.height; y += step)
    for (let X = ((Math.round(y / step) % 2) * step) / 2; X < w; X += step) {
      const jx = X + (r() - 0.5) * step * 0.5,
        jy = y + (r() - 0.5) * step * 0.5,
        k = ((jy | 0) * w + (jx | 0)) * 4 + 3;
      if (d[k] > 120) P.push((jx - w / 2) * sc, (cv.height / 2 - jy) * sc, (r() - 0.5) * 5);
    }
  const up = (o.up || 0) * vis,
    e = {
      t,
      x: cam[0] + F[0] * D + U[0] * up,
      y: cam[1] + F[1] * D + U[1] * up,
      z: cam[2] + F[2] * D + U[2] * up,
      type: 7,
      c1,
      c2,
      rise: o.rise == null ? 1.2 : o.rise,
      int: o.int || 1,
      s: 1,
      R: 100,
      k: o.k || 3.4,
      V: 0,
      L,
      trail: 0.22,
      W: Math.max(0.35, step * sc * 0.4),
      tw: 0,
      gl: 0,
      ang: 0,
      seed: (t % 7) + 1,
      B: new Float32Array([...R, ...U, -F[0], -F[1], -F[2]]),
    };
  e.tgt = E.makeText(new Float32Array(P));
  return e;
}
let base = [],
  texts = [],
  own = [],
  live = [],
  events = [],
  shape = 0;
function mix3(a, b, u) {
  return a.map((v, i) => v + (b[i] - v) * u);
}
// a small emblem either side of every number
const ICON = { 10: 'star', 9: 'heart', 8: 'coin', 7: 'dipper', 6: 'paw', 5: 'wave', 4: 'bloom', 3: 'sun', 1: 'boat' };
function emblem(kind) {
  return (x, w, h) =>
    [-1, 1].forEach((s) => {
      const R = 40,
        c = (a, b, r) => {
          x.beginPath();
          x.arc(a, b, r, 0, 7);
          x.fill();
        };
      x.save();
      x.translate(w / 2 + s * (w / 2 - 56), h * 0.52);
      if (s > 0 && kind !== 'boat') x.scale(-1, 1);
      x.lineWidth = 11;
      x.lineCap = x.lineJoin = 'round';
      x.strokeStyle = x.fillStyle = '#fff';
      x.beginPath();
      if (kind === 'star') {
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI / 2,
            r = i % 2 ? R * 0.45 : R * 1.1;
          x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        x.fill();
      }
      if (kind === 'heart') {
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * 6.283,
            q = Math.sin(a);
          x.lineTo(16 * q * q * q * 2.6, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 2.6);
        }
        x.fill();
      }
      if (kind === 'coin') {
        x.arc(0, 0, R, 0, 7);
        x.stroke();
        x.strokeRect(-13, -13, 26, 26);
      }
      if (kind === 'dipper') {
        const p = [
          [-50, -30],
          [-28, -22],
          [-8, -8],
          [12, 4],
          [18, 32],
          [46, 30],
          [48, 2],
        ];
        x.lineWidth = 3;
        p.forEach((q) => x.lineTo(q[0], q[1]));
        x.lineTo(12, 4);
        x.stroke();
        p.forEach((q) => c(q[0], q[1], 9));
      }
      if (kind === 'paw') {
        x.ellipse(0, 16, 25, 21, 0, 0, 7);
        x.fill();
        [
          [-31, -8],
          [-12, -28],
          [12, -28],
          [31, -8],
        ].forEach((q) => c(q[0], q[1], 11));
      }
      if (kind === 'wave') {
        for (let k = -1; k < 2; k++) {
          x.beginPath();
          for (let i = -48; i <= 48; i += 6) x.lineTo(i, k * 25 + Math.sin(i / 11 + k) * 8);
          x.stroke();
        }
      }
      if (kind === 'bloom') {
        for (let i = 0; i < 5; i++) {
          const a = i * 1.2566 - 1.57;
          c(Math.cos(a) * 25, Math.sin(a) * 25, 18);
        }
        x.globalCompositeOperation = 'destination-out';
        c(0, 0, 10);
      }
      if (kind === 'sun') {
        c(0, 0, 20);
        for (let i = 0; i < 10; i++) {
          const a = i * 0.6283;
          x.beginPath();
          x.moveTo(Math.cos(a) * 31, Math.sin(a) * 31);
          x.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
          x.stroke();
        }
      }
      if (kind === 'boat') {
        x.moveTo(-46, 22);
        x.lineTo(46, 22);
        x.lineTo(28, 44);
        x.lineTo(-28, 44);
        x.fill();
        x.beginPath();
        x.moveTo(4, -48);
        x.quadraticCurveTo(48, -10, 36, 12);
        x.lineTo(4, 12);
        x.fill();
        x.beginPath();
        x.moveTo(-5, -34);
        x.lineTo(-5, 12);
        x.lineTo(-36, 12);
        x.fill();
      }
      x.restore();
    });
}
function write() {
  // everything whose layout depends on the screen
  shape = E.aspect;
  TALL = shape < 0.85 ? 1 : 0;
  base = buildShow();
  texts.forEach((e) => e.tgt.free());
  const G = COL,
    wide = shape >= 1,
    gold = [
      [1, 0.42, 0.09],
      [1, 0.7, 0.3],
    ];
  texts = [];
  COUNT.forEach(([n, say], i) => {
    const u = i / 9,
      c = u < 0.5 ? mix3(G.cyan, G.violet, u * 2) : mix3(G.violet, G.rose, u * 2 - 1);
    texts.push(
      sparkText(32 + i, String(n), 1.04, c, G.white, {
        k: 13,
        rise: 0,
        h: wide ? 0.24 : 0.3,
        w: 0.94,
        n: 1,
        up: wide ? 0.32 : 0.255,
        icon: ICON[n] && emblem(ICON[n]),
      }),
      sparkText(32.04 + i, wide ? [say] : lines(say), 1.12, ...gold, {
        k: 14,
        rise: 0,
        w: 0.82,
        h: say.length > 4 && !wide ? 0.19 : 0.13,
        up: wide ? 0.13 : 0.06,
      }),
    );
  });
  texts.push(
    sparkText(MIDNIGHT, '2027', 8.2, [1, 0.34, 0.05], [1, 0.55, 0.15], {
      k: 5.5,
      rise: 0,
      w: 0.9,
      h: 0.3,
      int: 1.2,
      up: wide ? 0.27 : 0.2,
    }),
    sparkText(MIDNIGHT + 1, ['HAPPY NEW YEAR'], 2.8, G.cyan, G.white, {
      k: 7,
      rise: 0.8,
      w: 0.88,
      h: 0.1,
      up: wide ? 0.115 : 0.055,
    }),
    sparkText(MIDNIGHT + 3.6, ['新年快乐'], 4.4, G.rose, [1, 0.5, 0.3], {
      k: 7,
      rise: 0.8,
      w: 0.72,
      h: 0.13,
      up: wide ? 0.11 : 0.055,
    }),
  );
  sign();
}
function sign() {
  // the name, the wishes, the maker
  own.forEach((e) => e.tgt.free());
  const gold = [
    [1, 0.42, 0.09],
    [1, 0.7, 0.3],
  ];
  own = [
    sparkText(56.7, card.to || '祝你', 4.7, [1, 0.12, 0.28], [1, 0.36, 0.22], { w: 0.78, h: 0.24, up: shape >= 1 ? 0.2 : 0.12 }),
    ...HERO.map((w, i) =>
      sparkText(61.98 + i, w, 1.2, i % 2 ? [1, 0.16, 0.3] : [1, 0.42, 0.09], i % 2 ? [1, 0.45, 0.35] : [1, 0.74, 0.34], {
        k: 13,
        rise: 0,
        w: 0.84,
        h: 0.19,
        up: shape >= 1 ? 0.24 : 0.17,
        int: 1.9,
      }),
    ),
    sparkText(FU, ['福'], 2.9, [1, 0.07, 0.05], [1, 0.36, 0.07], {
      k: 9,
      rise: 0,
      w: 0.86,
      h: shape >= 1 ? 0.46 : 0.44,
      up: shape >= 1 ? 0.2 : 0.17,
      int: 1.05,
    }),
    ...WISHES.slice(2).map((w, i) =>
      sparkText(
        72.9 + i * 2.55,
        w,
        2.75,
        ...[
          [COL.cyan, COL.white],
          [
            [0.35, 0.5, 1],
            [1, 0.7, 0.3],
          ],
          gold,
        ][i],
        { w: 0.84, h: shape >= 1 ? 0.3 : 0.34, up: shape >= 1 ? 0.25 : 0.16, fit: 4.6, k: 8 },
      ),
    ),
    sparkText(80.6, ['Made by', MAKER, 'with Claude'], 7.5, COL.cyan, COL.white, {
      w: 0.74,
      h: 0.27,
      up: 0.15,
      int: 1.2,
      scale: [0.5, 1, 0.5],
    }),
  ];
  events = base.concat(texts, own).sort((a, b) => a.t - b.t);
}

// ---- sound ----
let ac,
  track,
  src,
  muted = false,
  gain,
  startAt = 0,
  boomBuf,
  crackBuf;
const decode = (async () => {
  const el = $('score');
  if (!el) return;
  const b = atob(el.textContent.trim()),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  track = await new Promise((ok, no) => {
    const p = new OC(2, 44100, 44100).decodeAudioData(u.buffer, ok, no);
    p && p.catch && p.catch(no);
  });
})().catch((e) => console.warn('no score', e));
function initAudio() {
  if (ac) {
    ac.resume();
    return;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  ac = new C();
  ac.resume();
  gain = ac.createGain();
  gain.connect(ac.destination);
  const mk = (d, f) => {
    const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate),
      a = b.getChannelData(0);
    f(a, ac.sampleRate);
    return b;
  };
  boomBuf = mk(1.6, (a, s) => {
    let l = 0,
      l2 = 0;
    for (let i = 0; i < a.length; i++) {
      const t = i / s,
        n = Math.random() * 2 - 1,
        k = 0.02 + 0.22 * Math.exp(-t * 26);
      l += (n - l) * k;
      l2 += (l - l2) * 0.3;
      a[i] =
        (l2 * 2.6 * Math.exp(-t * 4.2) + Math.sin(6.283 * (62 * t - 14 * t * t)) * 0.55 * Math.exp(-t * 7)) *
        Math.min(1, t * 400);
    }
  });
  crackBuf = mk(1.8, (a, s) => {
    for (let k = 0; k < 260; k++) {
      const p = (Math.pow(Math.random(), 0.7) * 1.7 * s) | 0,
        g = Math.random() * 0.3 * (1 - p / a.length);
      for (let i = 0; i < 90 && p + i < a.length; i++) a[p + i] += (Math.random() * 2 - 1) * g * Math.exp(-i / 14);
    }
  });
}
function hit(b, v, pan, d = 0, rate = 1) {
  if (!ac || muted) return;
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = b;
  s.playbackRate.value = rate;
  g.gain.value = v;
  if (ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    s.connect(g).connect(p).connect(gain);
  } else s.connect(g).connect(gain);
  s.start(ac.currentTime + d);
}
function playTrack(from) {
  if (src) {
    try {
      src.stop();
    } catch (e) {}
    src = null;
  }
  if (!ac || !track) return;
  src = ac.createBufferSource();
  src.buffer = track;
  src.loop = true;
  src.loopStart = LOOP_A;
  src.loopEnd = LOOP_B;
  src.connect(gain);
  src.start(ac.currentTime + 0.03, from);
}

// ---- time ----
let mode = 'idle',
  t0 = performance.now(),
  T = -6,
  frozen = null,
  nextShell = 0,
  capI = -1;
const born = performance.now();
let CAPS = [];
const now = () => performance.now();
function begin(at = 0) {
  mode = 'run';
  live = [];
  document.body.className = 'run';
  const from = T;
  if (at === 0 && from < 0 && from > -7) {
    mode = 'lead';
    t0 = now();
    leadFrom = from;
    setTimeout(() => {
      if (mode === 'lead') {
        mode = 'run';
        t0 = now();
        playTrack(0);
      }
    }, 1100);
  } else {
    t0 = now() - at * 1000;
    playTrack(at);
  }
}
let leadFrom = 0,
  armed = false,
  tired = false;
function clock() {
  const n = now();
  if (frozen != null) return frozen;
  if (mode === 'idle') return -6 + 5 * (1 - Math.exp(-(n - born) / 22000));
  if (mode === 'lead') {
    const u = Math.min(1, (n - t0) / 1100);
    return leadFrom * (1 - u * u * (3 - 2 * u));
  }
  return (n - t0) / 1000;
}
function options(t) {
  const k = (a) => (t < a ? 0 : Math.exp(-(t - a) * 2.6));
  return {
    glow: t < MIDNIGHT ? (t > 24 && t < 32 ? 0.5 : 0) : 0.55 + 0.6 * k(MIDNIGHT),
    kick: Math.max(k(16) * 0.8, k(20.1) * 0.4, k(MIDNIGHT) * 1.2, k(MIDNIGHT + 8) * 0.8, k(FU) * 1.1),
    exp:
      (t > 3 && t < 5 ? 0.5 + 0.5 * ss(t, 4, 4.6) : 1) * 1.02 +
      0.25 * k(MIDNIGHT) +
      0.15 * k(MIDNIGHT + 8) +
      0.25 * k(FU) +
      0.2 * k(16),
    fade: 1,
    zoom:
      (t < 3.1 ? 0.13 * ss(t, 0.2, 1.7) : 0.13 * (1 - ss(t, 3.1, 4.6))) +
      0.1 * ss(t, 24.7, 25.3) * (1 - ss(t, 25.7, 26.3)) +
      0.13 * ss(t, 41.2, 41.95) * (1 - ss(t, 42.05, 42.6)) +
      0.1 * ss(t, 69, 69.95) * (1 - ss(t, 70.05, 70.6)),
  };
}
let slow = 0,
  seen = 0,
  last = 0,
  filming = false;
function frame() {
  requestAnimationFrame(frame);
  if (!E || document.hidden || filming) return;
  const n = now(),
    dt = n - last;
  last = n;
  if (tired) {
    tired = false;
    E.slower();
  }
  if (E.resize() && Math.abs(E.aspect / shape - 1) > 0.1) write();
  T = clock();
  if (armed && Date.now() >= NEW_YEAR - MIDNIGHT * 1000) {
    armed = false;
    begin((Date.now() - (NEW_YEAR - MIDNIGHT * 1000)) / 1000 + 0.001);
  }
  if (mode === 'run' && T > FILM_END - 0.6 && !document.body.classList.contains('end')) {
    document.body.classList.add('end');
    nextShell = T + 1.5;
  }
  if (mode === 'run' && T > FILM_END && T > nextShell) {
    const r = Math.random;
    fire((r() - 0.5) * 460, 190 + r() * 170, -380 + r() * 120, 0.5);
    nextShell = T + 1.1 + r() * 1.9;
    live = live.filter((e) => e.t + e.L + 3 > T);
  }
  E.render(live.length ? events.concat(live) : events, T, (n - born) / 1000, options(T));
  const c = CAPS.findIndex((k) => T >= k[0] && T < k[1]);
  if (mode !== 'idle' && c !== capI) {
    capI = c;
    if (c >= 0) $('cap').textContent = CAPS[c][2];
    $('cap').classList.toggle('on', c >= 0);
  }
  if (dt > 0 && dt < 400) {
    seen++;
    slow = slow * 0.96 + dt * 0.04;
    if (seen > 90 && slow > 42 && frozen == null) {
      seen = 0;
      slow = 16;
      tired = true;
    }
  }
}
const LIVE = [
  ['kamuro', 'gold', 'amber'],
  ['chrys', 'rose', 'gold'],
  ['chrys', 'cyan', 'blue'],
  ['peony', 'violet', 'pink'],
  ['heart', 'red', 'rose'],
  ['cross', 'teal', 'silver'],
  ['spiral', 'pink', 'violet'],
  ['ring', 'cyan', 'silver'],
  ['palm', 'gold', 'amber'],
  ['strobe', 'white', 'silver'],
];
let li = 0;
function fire(x, y, z, vol) {
  const k = LIVE[li++ % LIVE.length],
    e = shell(T + 0.85, x, Math.max(90, Math.min(430, y)), z, k[0], k[1], k[2], { rise: 0.85, s: 0.9 + Math.random() * 0.3 });
  live.push(e);
  if (ac) {
    const d = 0.85 + 0.25;
    hit(boomBuf, 0.5 * vol + 0.1, Math.max(-0.8, Math.min(0.8, x / 400)), d, 0.85 + Math.random() * 0.3);
    if (['kamuro', 'strobe', 'palm'].includes(k[0])) hit(crackBuf, 0.35 * vol, x / 500, d + 0.5);
  }
}
function tap(ev) {
  if (mode !== 'run' || T < FILM_END - 0.5) return;
  const c = E.camera(camAt(T), [0, 0]),
    nx = (ev.clientX / innerWidth) * 2 - 1,
    ny = 1 - (ev.clientY / innerHeight) * 2,
    d = [0, 1, 2].map((i) => c.x[i] * nx * c.t * c.a + c.y[i] * ny * c.t - c.z[i]),
    k = (-330 - c.p[2]) / d[2];
  fire(c.p[0] + d[0] * k, c.p[1] + d[1] * k, -330, 1);
  if (Math.random() < 0.7) {
    const e = sparkText(T + 1, STARS[(Math.random() * STARS.length) | 0], 2.8, [1, 0.3, 0.16], [1, 0.72, 0.3], {
      w: 0.56,
      h: 0.13,
      k: 8,
      rise: 1,
    });
    e.x = c.p[0] + d[0] * 520;
    e.y = Math.max(150, c.p[1] + d[1] * 520 + 34);
    e.z = c.p[2] + d[2] * 520;
    live.push(e);
  }
}

// ---- page ----
function fill() {
  card = readCard();
  $('who').textContent = card.to ? '给 ' + card.to : '给屏幕前的你';
  CAPS = [
    [0.3, 2, '地球上有 80 多亿人。'],
    [4.8, 6.7, card.to ? '这一场，只给' + card.to + '。' : '这一场，是给你的。'],
    [10.9, 12.4, '2026，辛苦了。'],
    [14.4, 15.9, '走，带你飞进去。'],
    [30.3, 31.8, '准备好了吗？'],
    [59.4, 61.6, '把所有的好话，都给你。'],
  ];
  $('made').textContent = 'Made by ' + MAKER + ' with Claude';
  document.title = (card.to ? card.to + '，' : '') + '新年快乐 2027';
}
function type() {
  const el = $('term'),
    L = ['$ git commit -m "再见，2026"', '$ git push origin 2027'];
  let i = 0,
    j = 0;
  el.textContent = '';
  const s = () => {
    if (i >= L.length) {
      document.body.classList.add('ready');
      return;
    }
    if (j <= L[i].length) {
      el.textContent = L.slice(0, i).concat(L[i].slice(0, j++)).join('\n');
      setTimeout(s, 34);
    } else {
      i++;
      j = 0;
      setTimeout(s, 260);
    }
  };
  s();
}
function tick() {
  const left = NEW_YEAR - Date.now(),
    on = left > MIDNIGHT * 1000 && left < 864e5;
  $('wait').hidden = !on;
  if (on) {
    const s = Math.ceil(left / 1000),
      f = (v) => String(v).padStart(2, '0');
    $('left').textContent = f((s / 3600) | 0) + ':' + f(((s / 60) | 0) % 60) + ':' + f(s % 60);
  }
}
const link = () => {
  const n = clip($('fTo').value, 10);
  return location.href.split('#')[0] + (n ? '#to=' + encodeURIComponent(n) : '');
};
if (E) {
  E.resize();
  fill();
  write();
  for (const t of [13, 24, 41.6, 43, 65, 71]) E.render(events, t, t, options(t));
  type();
  tick();
  setInterval(tick, 500);
  requestAnimationFrame(frame);
  $('go').onclick = async () => {
    initAudio();
    $('go').disabled = true;
    await Promise.race([decode, new Promise((r) => setTimeout(r, 2500))]);
    $('go').disabled = false;
    armed = false;
    begin(0);
  };
  $('wait').onclick = () => {
    initAudio();
    armed = !armed;
    $('wait').classList.toggle('on', armed);
    $('waitTxt').textContent = armed ? '到零点会自动放，别关掉这一页' : '等到零点再放';
    if (armed && navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
  };
  $('again').onclick = () => {
    live = [];
    begin(0.001);
  };
  $('mute').onclick = () => {
    muted = !muted;
    if (gain) gain.gain.value = muted ? 0 : 1;
    $('mute').textContent = muted ? '开声音' : '静音';
  };
  const dlg = $('make'),
    open = () => {
      $('fTo').value = '';
      $('ok').textContent = '';
      dlg.showModal();
    };
  $('share').onclick = open;
  $('close').onclick = () => dlg.close();
  if (/^#make$/.test(location.hash)) open();
  $('copy').onclick = async () => {
    const u = link();
    try {
      await navigator.clipboard.writeText(u);
      $('ok').textContent = '复制好了，去贴给' + (clip($('fTo').value, 10) || '他') + '吧';
    } catch (e) {
      $('ok').textContent = u;
    }
  };
  $('see').onclick = () => {
    const h = link().split('#')[1] || '';
    dlg.close();
    if (location.hash.slice(1) === h) begin(0.001);
    else location.hash = h;
  };
  addEventListener('hashchange', () => {
    if (location.hash === '#make') return open();
    fill();
    sign();
    begin(0.001);
  });
  $('c').addEventListener('pointerdown', tap);
}
window.NY = {
  // film the show frame by frame: await NY.film(from, to, fps, url)
  async film(a, b, fps, url, fi = 1, fo = 1) {
    filming = true;
    E.fix(1080, 1920);
    write();
    frozen = a;
    const k = document.createElement('canvas');
    k.width = 1080;
    k.height = 1920;
    const x = k.getContext('2d'),
      n = Math.round((b - a) * fps);
    for (let i = 0; i < n; i++) {
      const t = a + i / fps;
      E.render(events, t, 40 + t, options(t));
      x.drawImage(E.gl.canvas, 0, 0);
      const c = CAPS.find((q) => t > q[0] && t < q[1]);
      if (c) {
        x.globalAlpha = Math.min(1, (t - c[0]) * 2.5, (c[1] - t) * 2.5);
        x.font = '500 62px "Noto Serif SC","Songti SC",STSong,serif';
        x.textAlign = 'center';
        x.fillStyle = '#f6ecdd';
        x.shadowColor = '#000';
        x.shadowBlur = 30;
        x.fillText(c[2], 540, 1540);
        x.shadowBlur = 0;
        x.globalAlpha = 1;
      }
      const f = Math.min(1, fi ? (t - a) * 4 + 0.15 : 1, fo ? (b - t) * 2.5 : 1);
      if (f < 1) {
        x.fillStyle = 'rgba(0,0,0,' + (1 - f) + ')';
        x.fillRect(0, 0, 1080, 1920);
      }
      const blob = await new Promise((r) => k.toBlob(r, 'image/jpeg', 0.95));
      await fetch(url + '/f', { method: 'POST', mode: 'no-cors', body: blob });
      NY.done = i + 1;
    }
    await fetch(url + '/end', { method: 'POST', mode: 'no-cors' });
    NY.done = 'end';
  },
  get state() {
    return { mode, T, track: track && track.duration, ac: ac && ac.state, slow, size: E.size(), live: live.length };
  },
  at(t) {
    frozen = t;
  },
  go() {
    frozen = null;
  },
  fix(w, h) {
    filming = true;
    E.fix(w, h);
    write();
  },
  sheet(ts, w, h, cols, label = true) {
    const k = document.createElement('canvas');
    k.width = w * cols;
    k.height = h * Math.ceil(ts.length / cols);
    const x = k.getContext('2d');
    ts.forEach((t, i) => {
      E.render(events, t, 40 + t, options(t));
      x.drawImage(E.gl.canvas, (i % cols) * w, ((i / cols) | 0) * h);
      x.fillStyle = '#fff';
      x.font = '16px monospace';
      if (label) x.fillText(t, (i % cols) * w + 6, ((i / cols) | 0) * h + 18);
    });
    return k;
  },
  shot(ts, w, cols) {
    const [W, H] = E.size(),
      h = Math.round((w * H) / W),
      k = document.createElement('canvas');
    k.width = w * cols;
    k.height = h * Math.ceil(ts.length / cols);
    const x = k.getContext('2d');
    ts.forEach((t, i) => {
      E.render(events, t, 40 + t, options(t));
      x.drawImage(E.gl.canvas, (i % cols) * w, ((i / cols) | 0) * h, w, h);
      x.fillStyle = '#fff';
      x.font = '12px monospace';
      x.fillText(t, (i % cols) * w + 4, ((i / cols) | 0) * h + 13);
    });
    k.id = 'sheet';
    k.style.cssText = 'position:fixed;left:0;top:0;z-index:99;max-width:100vw;max-height:100vh';
    $('sheet') && $('sheet').remove();
    document.body.append(k);
    return E.gl.getError();
  },
};
