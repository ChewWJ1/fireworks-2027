// WebGL2, no libraries. HDR scene, planar reflection, bloom, filmic lens.
function createEngine(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const mobile = Math.min(screen.width, screen.height) < 820 && navigator.maxTouchPoints > 0;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ].forEach(([k, src]) => {
      const s = gl.createShader(k);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + src.slice(0, 60));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(p, i),
        nm = a.name.replace('[0]', '');
      u[nm] = gl.getUniformLocation(p, a.name);
    }
    return { p, u };
  };
  const P = {
    rib: prog(RIBBON_VS, RIBBON_FS),
    pt: prog(POINT_VS, POINT_FS),
    sky: prog(FULL_VS, SKY_FS),
    city: prog(CITY_VS, CITY_FS),
    smoke: prog(SMOKE_VS, SMOKE_FS),
    lamp: prog(LAMP_VS, LAMP_FS),
    down: prog(FULL_VS, DOWN_FS),
    up: prog(FULL_VS, UP_FS),
    post: prog(FULL_VS, POST_FS),
    dragon: prog(DRAGON_VS, POINT_FS),
    beam: prog(BEAM_VS, BEAM_FS),
    dmesh: prog(DMESH_VS, DMESH_FS),
    earth: prog(FULL_VS, EARTH_FS),
    cloud: prog(FULL_VS, CLOUD_FS),
    wish: prog(WISH_VS, WISH_FS),
    drone: prog(DRONES_VS, POINT_FS),
  };

  // tiling noise, used for clouds, water and smoke
  const noise = (() => {
    const N = 256,
      a = new Float32Array(N * N),
      r = rng(7);
    let amp = 1,
      tot = 0;
    for (let per = 4; per <= 128; per *= 2) {
      const g = Float32Array.from({ length: per * per }, r),
        c = N / per;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const fx = x / c,
            fy = y / c,
            ix = fx | 0,
            iy = fy | 0;
          let u = fx - ix,
            v = fy - iy;
          u = u * u * (3 - 2 * u);
          v = v * v * (3 - 2 * v);
          const x1 = (ix + 1) % per,
            y1 = (iy + 1) % per;
          a[y * N + x] +=
            amp *
            ((g[iy * per + ix] * (1 - u) + g[iy * per + x1] * u) * (1 - v) +
              (g[y1 * per + ix] * (1 - u) + g[y1 * per + x1] * u) * v);
        }
      tot += amp;
      amp *= 0.55;
    }
    let lo = 9,
      hi = -9;
    for (const v of a) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, N, 0, gl.RED, gl.FLOAT, a);
    if (hdr) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, hdr ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  })();

  // ---- the city ----
  const V = [];
  const tri = (a, b, c, na, nb, nc, ma, mb, mc) => {
    for (const [p, n, m] of [
      [a, na, ma],
      [b, nb, mb],
      [c, nc, mc],
    ])
      V.push(p[0], p[1], p[2], n[0], n[1], n[2], m[0], m[1], m[2], m[3]);
  };
  const box = (x, z, w, d, y0, y1, mat, sd) => {
    const c = [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ],
      ns = [
        [0, 0, -1],
        [1, 0, 0],
        [0, 0, 1],
        [-1, 0, 0],
      ];
    for (let i = 0; i < 4; i++) {
      const a = c[i],
        b = c[(i + 1) % 4],
        n = ns[i],
        l = 2 * (i % 2 ? d : w),
        A = [x + a[0], y0, z + a[1]],
        B = [x + b[0], y0, z + b[1]],
        C = [x + b[0], y1, z + b[1]],
        D = [x + a[0], y1, z + a[1]];
      tri(A, B, C, n, n, n, [0, y0, mat, sd], [l, y0, mat, sd], [l, y1, mat, sd]);
      tri(A, C, D, n, n, n, [0, y0, mat, sd], [l, y1, mat, sd], [0, y1, mat, sd]);
    }
    const n = [0, 1, 0],
      q = c.map((k) => [x + k[0], y1, z + k[1]]),
      m = [0, 0, mat, sd];
    tri(q[0], q[1], q[2], n, n, n, m, m, m);
    tri(q[0], q[2], q[3], n, n, n, m, m, m);
  };
  const lathe = (x, z, prof, seg, shape, matOf, y0 = 0) => {
    for (let k = 0; k < prof.length - 1; k++) {
      const [ya, ra] = prof[k],
        [yb, rb] = prof[k + 1],
        mat = matOf(ya, yb),
        P2 = (j, y, r) => {
          const th = (j / seg) * Math.PI * 2,
            s = r * shape(th, y);
          return [x + Math.sin(th) * s, y0 + y, z + Math.cos(th) * s];
        };
      const Nn = (j) => {
        const a = P2(j - 0.5, ya, 1),
          b = P2(j + 0.5, ya, 1),
          n = [a[2] - b[2], 0, b[0] - a[0]].map((v) => -v),
          l = Math.hypot(n[0], n[2]) || 1,
          s = (ra - rb) / Math.max(1, yb - ya);
        return [n[0] / l, s, n[2] / l];
      };
      for (let j = 0; j < seg; j++) {
        const A = P2(j, ya, ra),
          B = P2(j + 1, ya, ra),
          C = P2(j + 1, yb, rb),
          D = P2(j, yb, rb),
          n0 = Nn(j),
          n1 = Nn(j + 1),
          u0 = (j / seg) * 6.283 * ra,
          u1 = ((j + 1) / seg) * 6.283 * ra,
          m = (u, y, t) => (mat === 1 ? [t * 0.999, y, 1, 0] : [u, y, mat, 0.3]);
        tri(A, B, C, n0, n1, n1, m(u0, ya, 0), m(u1, ya, 0), m(u1, yb, 1));
        tri(A, C, D, n0, n1, n0, m(u0, ya, 0), m(u1, yb, 1), m(u0, yb, 1));
      }
    }
  };
  const r = rng(118),
    TZ = -700;
  // Petronas Twin Towers: eight-pointed star with round infill, stepping back to the pinnacles
  const star8 = (th) => 0.93 + 0.07 * Math.abs(Math.cos(th * 4)) + 0.035 * Math.cos(th * 16);
  const pet = [
    [0, 26],
    [236, 26],
    [237, 23.5],
    [292, 23.5],
    [293, 20],
    [332, 20],
    [333, 15.5],
    [356, 15.5],
    [357, 10.5],
    [374, 10],
    [375, 6.5],
    [388, 5],
  ];
  for (const s of [-1, 1]) {
    lathe(s * 46, TZ, pet, 64, star8, () => 1);
    lathe(
      s * 46,
      TZ,
      [
        [388, 5],
        [404, 1.6],
        [408, 3.2],
        [412, 1.5],
        [452, 0.35],
      ],
      10,
      () => 1,
      () => 4,
    );
    lathe(
      s * 86,
      TZ + 6,
      [
        [0, 14],
        [168, 14],
        [169, 11],
        [182, 11],
        [183, 4],
        [190, 3],
      ],
      40,
      star8,
      () => 1,
    );
  }
  box(0, TZ, 21, 4, 170, 180, 1, 0);
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) box(s * (2 + i * 1.7), TZ, 1.2, 1.2, 168 - i * 5.2, 173 - i * 5.2, 4, 0);
  // Merdeka 118
  const oct = (th, y) => {
    const a = Math.cos(th * 4 + Math.min(1, y / 420) * Math.PI);
    return 0.9 + 0.12 * a;
  };
  const mk = [];
  for (let i = 0; i <= 14; i++) mk.push([i * 36, 41 - 15 * Math.pow(i / 14, 1.5)]);
  lathe(
    392,
    -1040,
    mk.concat([
      [508, 17],
      [540, 10],
    ]),
    32,
    oct,
    () => 2,
  );
  lathe(
    392,
    -1040,
    [
      [540, 6],
      [600, 3],
      [678, 0.5],
    ],
    8,
    () => 1,
    () => 4,
  );
  // KL Tower on its hill
  lathe(
    -372,
    -930,
    [
      [0, 10],
      [40, 7.5],
      [262, 6.5],
      [270, 15],
      [284, 24],
      [296, 24],
      [300, 18],
      [310, 13],
      [318, 6],
      [336, 3.5],
      [420, 0.6],
    ],
    28,
    () => 1,
    (a) => (a >= 336 ? 4 : 3),
    74,
  );
  // Exchange 106
  box(250, -1120, 27, 27, 0, 400, 0, 0.83);
  box(250, -1120, 23, 23, 400, 445, 4.0, 0);
  // everybody else
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 74; i++) {
      const x = (i - 37) * 40 + (r() - 0.5) * 26 + row * 11,
        z = -640 - row * 95 - r() * 60;
      if (Math.abs(x) < 118 && row < 2) continue;
      const mid = Math.exp((-x * x) / 260000),
        h = (22 + r() * 62 + (r() < 0.2 ? r() * 175 : 0)) * (0.55 + 0.75 * mid) * (row ? 1 + row * 0.1 : 0.62),
        w = 9 + r() * 10,
        d = 9 + r() * 9,
        sd = r(),
        low = x > -60 && x < 330 && z > -960;
      box(x, z, w, d, 0, low ? Math.min(h, 205) : h, 0, sd);
      if (!low && h > 120 && r() < 0.7) box(x, z, w * 0.6, d * 0.6, h, h + 8 + r() * 18, 0, r());
    }
  box(0, -625, 2400, 8, 0, 5, 0, 0.02);
  // UM, on its own shore: Dewan Tunku Canselor (simplified) with a floating sign out on the lake
  {
    const X = -205,
      Z = -505;
    box(X, Z, 122, 58, 0, 5, 5, 0);
    for (let i = 0; i < 4; i++) box(X, Z + 62 + i * 4, 58 - i * 2, 4, 0, 4.4 - i * 1.1, 5, 0);
    box(X, Z, 92, 34, 5, 52, 6, 0);
    for (let i = -7; i <= 7; i++) box(X + i * 13, Z + 39, 1.7, 7, 5, 57, 5, 0);
    for (const s of [-1, 1]) {
      box(X + s * 100, Z, 8, 44, 5, 57, 5, 0);
      for (let k = -2; k <= 2; k++) box(X + s * 109, Z + k * 16, 2, 2, 5, 50, 5, 0);
    }
    box(X, Z + 2, 114, 50, 57, 67, 5, 0);
    box(X, Z, 70, 30, 67, 76, 5, 0);
    box(X, Z + 56, 34, 18, 21, 25, 5, 0);
    for (const s of [-1, 1]) box(X + s * 28, Z + 68, 2, 2, 4, 21, 5, 0);
    for (const s of [-1, 1]) {
      box(s * 304, -436, 13, 1, 5, 17, 7, 0);
      for (const k of [-9, 9]) box(s * 304 + k, -436, 0.7, 0.7, 0, 5, 5, 0);
    }
  }
  // Ipoh, on the other shore: the railway station (simplified), the Birch clock tower, and the limestone hills behind the city
  {
    const X = 205,
      Z = -505,
      one = () => 1,
      w8 = () => 8;
    box(X, Z, 122, 50, 0, 5, 8, 0);
    box(X, Z, 108, 22, 5, 34, 9, 0);
    box(X, Z, 110, 24, 34, 37, 8, 0);
    box(X, Z + 5, 34, 26, 5, 46, 9, 0);
    box(X, Z + 5, 36, 28, 46, 50, 8, 0);
    lathe(
      X,
      Z + 5,
      [
        [0, 15],
        [9, 15],
        [9.1, 17],
        [11, 17],
        [11.1, 15.5],
        [15, 17.2],
        [20, 17.4],
        [25, 15.4],
        [29, 11.6],
        [32, 7],
        [34, 3],
        [36, 1.5],
        [38, 2.2],
        [40, 1],
        [50, 0.25],
      ],
      28,
      one,
      w8,
      50,
    );
    for (const s of [-1, 1]) {
      box(X + s * 38, Z + 18, 6, 6, 5, 52, 8, 0);
      lathe(
        X + s * 38,
        Z + 18,
        [
          [0, 6.5],
          [3, 7.4],
          [7, 6.8],
          [10, 4.2],
          [12, 1.4],
          [19, 0.2],
        ],
        16,
        one,
        w8,
        52,
      );
      box(X + s * 96, Z + 3, 15, 25, 5, 42, 9, 0);
      box(X + s * 96, Z + 3, 16.5, 26.5, 42, 45, 8, 0);
      lathe(
        X + s * 96,
        Z + 6,
        [
          [0, 8],
          [4, 8],
          [4.1, 9.6],
          [8, 10],
          [12, 8.6],
          [15, 5.2],
          [17, 1.7],
          [25, 0.2],
        ],
        18,
        one,
        w8,
        45,
      );
    }
    box(62, -486, 7, 7, 0, 46, 8, 0);
    box(62, -478.8, 3.8, 0.3, 33, 40.6, 4, 0);
    lathe(
      62,
      -486,
      [
        [0, 8.4],
        [2, 8.8],
        [5, 7],
        [9, 3.4],
        [11, 1],
        [17, 0.2],
      ],
      12,
      one,
      w8,
      46,
    );
    for (const [x, z, h, R, q] of [
      [640, -980, 330, 125, 1],
      [800, -1120, 290, 150, 4],
      [500, -1260, 270, 120, 2.2],
      [250, -1330, 300, 110, 5],
      [-560, -1180, 300, 130, 3],
      [-720, -1040, 250, 130, 6],
      [-250, -1340, 290, 105, 7],
    ])
      lathe(
        x,
        z,
        [
          [0, 1.05],
          [0.12, 1],
          [0.25, 0.98],
          [0.38, 0.93],
          [0.5, 0.9],
          [0.6, 0.83],
          [0.7, 0.76],
          [0.79, 0.64],
          [0.87, 0.5],
          [0.94, 0.32],
          [0.98, 0.17],
          [1, 0.03],
        ].map((p) => [p[0] * h, p[1] * R]),
        44,
        (th, y) =>
          1 + 0.15 * Math.sin(th * 3 + q) + 0.08 * Math.sin(th * 7 + q * 2 + y * 0.02) + 0.05 * Math.sin(th * 13 + y * 0.05),
        () => 10,
      );
  }
  const cityVAO = gl.createVertexArray();
  gl.bindVertexArray(cityVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  [
    [0, 3, 0],
    [1, 3, 12],
    [2, 4, 24],
  ].forEach(([l, n, o]) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o);
  });
  const cityN = V.length / 10;
  V.length = 0;

  const pointsVAO = (arr) => {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    [0, 1].forEach((l) => {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16);
    });
    return { v, n: arr.length / 8 };
  };
  const L1 = [];
  for (let i = 0; i < 230; i++) {
    const x = (i - 115) * 13 + (r() - 0.5) * 5,
      warm = r() < 0.82;
    L1.push(x, 7 + r() * 5, -606 - r() * 14, 1.5 + r() * 0.9, ...(warm ? [1, 0.6, 0.25] : [0.7, 0.85, 1]), 0.9 + r() * 1.5);
  }
  for (const s of [-1, 1]) L1.push(s * 46, 454, TZ, 2.4, 1, 0.12, 0.08, 3.2);
  L1.push(392, 680, -1040, 3, 1, 0.12, 0.08, 3.6, -372, 496, -930, 2.6, 1, 0.12, 0.08, 3.2);
  const lamps = pointsVAO(L1),
    L2 = [];
  for (let i = 0; i < 230; i++)
    L2.push((r() - 0.5) * 1100, 2 + r() * 6, -560 + r() * 560, 56 + r() * 24, 1, 0.46 + r() * 0.12, 0.14, r());
  const lanterns = pointsVAO(L2),
    drg = pointsVAO(dragonPoints(mobile ? 0.8 : 1.15)),
    spine = [new Float32Array(SPN * 3), new Float32Array(SPN * 3)];
  const DV = new Float32Array(dragonMesh()),
    dmN = DV.length / 9,
    dmV = gl.createVertexArray();
  gl.bindVertexArray(dmV);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, DV, gl.STATIC_DRAW);
  [0, 1, 2].forEach((l) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, l * 12);
  });
  const dN = mobile ? 1300 : 1700,
    dB = droneShapes(dN).map((a) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
      return b;
    }),
    dV = gl.createVertexArray();
  const S1 = [];
  {
    const c2 = document.createElement('canvas'),
      q = c2.getContext('2d', { willReadFrequently: true });
    c2.width = 900;
    c2.height = 80;
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    q.fillStyle = '#fff';
    for (const [str, cx, C] of [
      ['UM', -304, [0.8, 0.92, 1]],
      ['怡保', 304, [1, 0.66, 0.26]],
    ]) {
      q.clearRect(0, 0, 900, 80);
      q.font = '900 72px "Arial Black","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
      q.fillText(str, 450, 42);
      const d = q.getImageData(0, 0, 900, 80).data;
      for (let y = 0; y < 80; y += 4.4)
        for (let x = 330; x < 570; x += 4.4)
          if (d[((y | 0) * 900 + (x | 0)) * 4 + 3] > 120) S1.push(cx + (x - 450) * 0.15, 16.6 - y * 0.14, -434, 0.5, ...C, 1.2);
    }
  }
  const board = pointsVAO(S1);
  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, earthMap());
  gl.generateMipmap(gl.TEXTURE_2D);
  [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));

  // ---- spark meshes ----
  const strip = (seg) => {
    const a = [];
    for (let i = 0; i <= seg; i++) a.push(i / seg, -1, i / seg, 1);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW);
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return { b, v, n: (seg + 1) * 2 };
  };
  const long = strip(mobile ? 12 : 18),
    short = strip(4),
    none = gl.createVertexArray();
  const makeText = (pts) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    const rv = gl.createVertexArray();
    gl.bindVertexArray(rv);
    gl.bindBuffer(gl.ARRAY_BUFFER, short.b);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    const pv = gl.createVertexArray();
    gl.bindVertexArray(pv);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    return {
      rv,
      pv,
      n: pts.length / 3,
      free() {
        gl.deleteBuffer(b);
        gl.deleteVertexArray(rv);
        gl.deleteVertexArray(pv);
      },
    };
  };

  // ---- targets ----
  let fixed = null,
    W = 0,
    H = 0,
    main,
    refl,
    mips = [],
    scale = 1,
    detail = mobile ? 0.62 : 1;
  const target = (w, h, depth) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    hdr
      ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
      : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let d;
    if (depth) {
      d = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    }
    return {
      t,
      f,
      w,
      h,
      free() {
        gl.deleteTexture(t);
        gl.deleteFramebuffer(f);
        d && gl.deleteRenderbuffer(d);
      },
    };
  };
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.5) * scale,
      w = fixed ? fixed[0] : Math.max(2, Math.round(innerWidth * dpr)),
      h = fixed ? fixed[1] : Math.max(2, Math.round(innerHeight * dpr));
    if (w === W && h === H) return false;
    W = canvas.width = w;
    H = canvas.height = h;
    [main, refl, ...mips].forEach((x) => x && x.free());
    main = target(W, H, true);
    refl = target(W >> 1, H >> 1, true);
    mips = [];
    for (let i = 0, a = W >> 1, b = H >> 1; i < 6 && a > 4 && b > 4; i++, a >>= 1, b >>= 1) mips.push(target(a, b));
    return true;
  }
  const lens = () => {
    const a = W / H;
    return a < 0.75 ? 1.36 : a < 1 ? 1.1 : 0.94;
  }; // vertical fov, radians
  const nrm = (v) => {
      const l = Math.hypot(...v) || 1;
      return v.map((x) => x / l);
    },
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function camera(c, shake) {
    const p = c.slice(0, 3),
      f = nrm([c[3] - p[0] + shake[0], c[4] - p[1] + shake[1], c[5] - p[2]]);
    let x = nrm(cross(f, [0, 1, 0])),
      y = cross(x, f);
    const s = Math.sin(c[6]),
      k = Math.cos(c[6]);
    [x, y] = [x.map((v, i) => v * k + y[i] * s), y.map((v, i) => v * k - x[i] * s)];
    const fov = lens() + c[7] * 0.0175,
      t = Math.tan(fov / 2),
      a = W / H,
      n = 2,
      fr = 5200,
      z = f.map((v) => -v),
      d = (v) => -(v[0] * p[0] + v[1] * p[1] + v[2] * p[2]);
    const Vw = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1],
      Pj = [1 / (t * a), 0, 0, 0, 0, 1 / t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, (2 * fr * n) / (n - fr), 0],
      M = new Float32Array(16);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let q = 0;
        for (let k2 = 0; k2 < 4; k2++) q += Pj[k2 * 4 + j] * Vw[i * 4 + k2];
        M[i * 4 + j] = q;
      }
    return { p, x, y, z, f, t, a, M, V: new Float32Array([...x, ...y, ...z]), F: 0.5 / t };
  }
  const full = () => {
    gl.bindVertexArray(none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tex = (unit, t) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };

  function sparks(pr, e, t, cam, res, mir) {
    const u = pr.u,
      comet = t < e.t,
      a = comet ? t - (e.t - e.rise) : t - e.t;
    gl.uniform3f(u.uO, e.x, comet ? 0 : e.y, e.z);
    gl.uniform3f(u.uD, 0, e.y, 0);
    gl.uniform3fv(u.uC1, comet ? [1, 0.62, 0.3] : e.c1);
    gl.uniform3fv(u.uC2, comet ? [1, 0.5, 0.2] : e.c2);
    gl.uniform1f(u.uT, a);
    gl.uniform1f(u.uR, e.R);
    gl.uniform1f(u.uK, e.k);
    gl.uniform1f(u.uV, e.V);
    gl.uniform1f(u.uL, comet ? e.rise : e.L);
    gl.uniform1f(u.uSeed, e.seed);
    gl.uniform1f(u.uTrail, comet ? 0.42 : e.trail);
    gl.uniform1f(u.uW, comet ? 1.5 : e.W);
    gl.uniform1f(u.uAng, e.ang);
    gl.uniform1f(u.uInt, comet ? 0.8 : e.int);
    gl.uniform1f(u.uTw, e.tw);
    gl.uniform1f(u.uRise, e.rise || 1);
    gl.uniform1i(u.uType, comet ? 8 : e.type);
    if (!e.B) {
      const q = (e.rot || 0) + ([1, 4].includes(e.type) ? 0 : 0),
        s = Math.sin(q),
        c = Math.cos(q),
        tilt = [1, 4].includes(e.type) ? 0.5 + (e.seed % 1) * 0.7 : 0,
        ct = Math.cos(tilt),
        st = Math.sin(tilt),
        rz = [1, 4].includes(e.type) ? (((e.seed * 7) % 1) - 0.5) * 1.2 : 0,
        cz = Math.cos(rz),
        sz = Math.sin(rz);
      e.B = new Float32Array(
        [1, 4].includes(e.type) ? [cz, sz, 0, -sz * ct, cz * ct, st, sz * st, -cz * st, ct] : [c, s, 0, -s, c, 0, 0, 0, 1],
      );
    }
    gl.uniformMatrix3fv(u.uB, false, e.B);
    return { comet, a };
  }
  function drawFire(list, t, cam, w, h, mir) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    const px = Math.max(0.75, h / 1500) * (mir < 0 ? 0.8 : 1);
    for (const pr of [P.rib, P.pt]) {
      gl.useProgram(pr.p);
      const u = pr.u;
      gl.uniformMatrix4fv(u.uVP, false, cam.M);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uF, cam.F);
      gl.uniform1f(u.uMir, mir);
      gl.uniform1f(u.uPx, px);
      for (const e of list) {
        if (e.type === 5 && (t < e.t || (mir < 0 && pr === P.pt && list.length > 60))) continue;
        const { comet, a } = sparks(pr, e, t, cam, h, mir);
        const n = comet
          ? 1
          : e.tgt
            ? e.tgt.n
            : Math.max(e.type === 6 ? 32 : 9, Math.round((e.n * (e.n > 40 ? detail : 1)) / 4) * 4);
        gl.uniform1f(u.uN, n);
        if (pr === P.rib) {
          if (e.tgt && a > 1.4 && a < e.L * 0.6) continue;
          const s = e.tgt && !comet ? short : long;
          gl.bindVertexArray(e.tgt && !comet ? e.tgt.rv : s.v);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, s.n, n);
        } else {
          gl.uniform1f(u.uMode, 0);
          gl.bindVertexArray(e.tgt && !comet ? e.tgt.pv : none);
          if (!comet) gl.drawArrays(gl.POINTS, 0, n);
          const g = comet ? 70 : Math.round(e.gl * (mir < 0 ? 0.5 : 1));
          if (g) {
            gl.bindVertexArray(none);
            gl.uniform1f(u.uMode, g);
            gl.drawArrays(gl.POINTS, 0, g * n);
          }
        }
      }
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  function drawLamps(cam, w, h, mir, t) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.useProgram(P.lamp.p);
    const u = P.lamp.u;
    gl.uniformMatrix4fv(u.uVP, false, cam.M);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform1f(u.uMir, mir);
    gl.uniform1f(u.uF, cam.F);
    gl.uniform1f(u.uPx, Math.max(0.8, h / 1500));
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uOn, lit(t));
    gl.uniform1f(u.uLan, 0);
    gl.bindVertexArray(lamps.v);
    gl.drawArrays(gl.POINTS, 0, lamps.n);
    gl.bindVertexArray(board.v);
    gl.drawArrays(gl.POINTS, 0, board.n);
    if (t > 56) {
      gl.uniform1f(u.uLan, 1);
      gl.bindVertexArray(lanterns.v);
      gl.drawArrays(gl.POINTS, 0, lanterns.n);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  const waveAt = (t) => {
    const s = t >= FU ? FU : t >= HIT + 8 ? HIT + 8 : HIT,
      a = t - s;
    return a < 0 || a > 7 ? [-1e5, 0] : [a * 540, Math.exp(-a * 0.62) * (s > HIT ? 0.7 : 1)];
  };
  const lit = (t) => (t > 9 ? 1e5 : Math.max(0, t - 4.02) * 620);
  const GOLD = [
      [0.95, 0.2, 0.02],
      [1, 0.68, 0.2],
    ],
    JADE = [
      [0.01, 0.3, 0.55],
      [0.26, 1, 0.8],
    ];
  function drawBeasts(cam, w, h, mir, t) {
    // solid, before anything that glows
    if (!(dragonOn(t) > 0) || (t > HIT && t < BACK)) return;
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(P.dmesh.p);
    const u = P.dmesh.u;
    gl.uniformMatrix4fv(u.uVP, false, cam.M);
    gl.uniform3fv(u.uCam, cam.p);
    gl.uniform1f(u.uMir, mir);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uDS, dragonSize(t));
    gl.uniform1f(u.uAmt, dragonOn(t) * 1.01);
    setL(u);
    gl.bindVertexArray(dmV);
    for (const k of [0, 1]) {
      const C = k ? JADE : GOLD;
      gl.uniform3fv(u.uS, spine[k]);
      gl.uniform3fv(u.uC1, C[0]);
      gl.uniform3fv(u.uC2, C[1]);
      gl.drawArrays(gl.TRIANGLES, 0, dmN);
    }
  }
  function drawDragons(cam, w, h, mir, t) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    const px = Math.max(0.75, h / 1500),
      bi = beamOn(t);
    if (bi > 0.01) {
      gl.useProgram(P.beam.p);
      const u = P.beam.u;
      gl.uniformMatrix4fv(u.uVP, false, cam.M);
      gl.uniform3fv(u.uCam, cam.p);
      gl.uniform1f(u.uMir, mir);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uI, bi * 0.34);
      gl.bindVertexArray(none);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 24);
    }
    if (dragonOn(t) > 0) {
      gl.useProgram(P.dragon.p);
      const u = P.dragon.u;
      gl.uniformMatrix4fv(u.uVP, false, cam.M);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uMir, mir);
      gl.uniform1f(u.uF, cam.F);
      gl.uniform1f(u.uPx, px);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uDS, dragonSize(Math.min(t, t < BACK ? HIT : t)));
      gl.uniform1f(u.uAmt, dragonOn(t) * 0.7);
      gl.uniform1f(u.uFire, fireOn(t));
      gl.uniform1f(u.uBoom, t > HIT && t < HIT + 5 ? t - HIT : 0);
      gl.bindVertexArray(drg.v);
      for (const k of [0, 1]) {
        const C = k ? JADE : GOLD;
        gl.uniform3fv(u.uS, spine[k]);
        gl.uniform3fv(u.uC1, C[0]);
        gl.uniform3fv(u.uC2, C[1]);
        gl.drawArrays(gl.POINTS, 0, drg.n);
      }
    }
    const ds = droneState(t);
    if (ds) {
      gl.useProgram(P.drone.p);
      const u = P.drone.u,
        end = t > FILM_END;
      gl.uniformMatrix4fv(u.uVP, false, cam.M);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uMir, mir);
      gl.uniform1f(u.uF, cam.F);
      gl.uniform1f(u.uPx, px);
      gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uSc, (TALL ? Math.min(400, (660 * W) / H) : 440) * (end ? 0.92 : 1));
      gl.uniform3f(u.uO, 0, (TALL ? 330 : 300) + (end ? (TALL ? 30 : 22) : 0), -180);
      gl.uniform1f(u.uMix, ds[2]);
      gl.uniform1f(u.uI, ds[3]);
      gl.uniform1f(u.uBar, ds[4]);
      gl.uniform1f(u.uRot, ds[5]);
      gl.bindVertexArray(dV);
      [0, 1].forEach((l) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, dB[ds[l]]);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0);
      });
      gl.drawArrays(gl.POINTS, 0, dN);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  const sky = gl.createTexture();
  {
    const c2 = document.createElement('canvas'),
      x = c2.getContext('2d');
    c2.width = c2.height = 2048;
    x.font = '900 60px "Arial Black","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#fff';
    for (let i = 0; i < 176; i++)
      x.fillText(i === 175 ? NEAR : STARS[i % STARS.length], (i % 8) * 256 + 128, ((i / 8) | 0) * 93 + 48, 240);
    gl.bindTexture(gl.TEXTURE_2D, sky);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
    gl.generateMipmap(gl.TEXTURE_2D);
    [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  }
  function drawWishes(cam, mir, t) {
    // the galaxy of wishes, streaming past the lens, then all of it into one point
    const go = ss(t, 60.3, 62.4) * (t < FU + 0.06 ? 1 : 0);
    if (go <= 0) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(P.wish.p);
    const u = P.wish.u;
    tex(0, sky);
    gl.uniform1i(u.uTex, 0);
    gl.uniformMatrix4fv(u.uVP, false, cam.M);
    gl.uniform3fv(u.uR, cam.x);
    gl.uniform3fv(u.uU, cam.y);
    gl.uniform3f(u.uA, 0, TALL ? 560 : 420, -760);
    gl.uniform3f(u.uB, cam.p[0], cam.p[1] + 16, cam.p[2]);
    gl.uniform1f(u.uMir, mir);
    gl.uniform1f(u.uT, t - 60);
    gl.uniform1f(u.uGo, go);
    gl.uniform1f(u.uPull, Math.pow(ss(t, 68.9, FU), 2));
    gl.uniform1f(u.uAsp, TALL ? 0.72 : 1.7);
    gl.uniform2f(u.uHy, TALL ? 0.34 : 0.48, TALL ? 1.3 : 0.42);
    {
      const a = cam.t * cam.a,
        b = cam.t;
      gl.uniform4f(
        u.uNear,
        (TALL ? -0.1 : 0.22) * a,
        (TALL ? 0.6 : 0.7) * b,
        (TALL ? -0.34 : 0.36) * a,
        (TALL ? 0.76 : 0.84) * b,
      );
    }
    gl.bindVertexArray(none);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, mobile ? 220 : 280);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  function drawSpace(t, time) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.f);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(P.earth.p);
    const u = P.earth.u,
      z = Math.max(0, t),
      tn = Math.tan(lens() / 2),
      k = t < 0 ? ss(-t, 0, 7) : 0;
    tex(0, map);
    gl.uniform1i(u.uMap, 0);
    tex(1, noise);
    gl.uniform1i(u.uNoise, 1);
    gl.uniform2f(u.uTan, (tn * W) / H, tn);
    gl.uniform1f(u.uAlt, (W < H ? 2.45 : 1.6) * Math.exp((-2.5 * z * z) / (z + 0.75)));
    gl.uniform1f(u.uLon, 101.7 - 24 * k);
    gl.uniform1f(u.uLat, 3.14 + 13 * k);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uPulse, 1 - ss(t, 0.8, 1.8));
    full();
  }
  function drawCloud(t, a) {
    if (a <= 0.001) return;
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.cloud.p);
    const u = P.cloud.u;
    tex(0, noise);
    gl.uniform1i(u.uNoise, 0);
    gl.uniform1f(u.uA, a);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uAsp, W / H);
    full();
    gl.disable(gl.BLEND);
  }
  const LPb = new Float32Array(18),
    LCb = new Float32Array(18),
    setL = (u) => {
      gl.uniform3fv(u.uLP, LPb);
      gl.uniform3fv(u.uLC, LCb);
    };
  let cityT = 0;
  function drawCity(cam, mir, time, glow) {
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(P.city.p);
    const u = P.city.u;
    gl.uniformMatrix4fv(u.uVP, false, cam.M);
    gl.uniform1f(u.uMir, mir);
    gl.uniform3fv(u.uCam, cam.p);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uGlow, glow);
    gl.uniform1f(u.uOn, lit(cityT));
    gl.uniform2fv(u.uWv, waveAt(cityT));
    setL(u);
    gl.bindVertexArray(cityVAO);
    gl.drawArrays(gl.TRIANGLES, 0, cityN);
  }

  function render(events, t, time, o) {
    const list = [],
      li = [];
    let sx = 0,
      sy = 0;
    const c = camAt(t);
    ride(t, c);
    cityT = t;
    for (const e of events) {
      if (t < e.t - (e.type === 5 ? 0 : e.rise) || t > e.t + e.L * 1.22 + (e.gl ? 1.2 : 0.1)) continue;
      list.push(e);
      const a = t - e.t;
      if (a < 0) continue;
      const w = e.int * (e.type === 5 ? 0.28 : e.type === 7 ? 0.55 : e.s * e.s) * (Math.exp(-a * 3) + 0.2 * Math.exp(-a * 0.75));
      li.push([w, e, a]);
      const ds = Math.hypot(e.x - c[0], e.y - c[1], e.z - c[2]);
      const k = e.type === 5 ? 0 : (900 / (ds + 90)) * Math.exp(-a * 5) * Math.sin(a * 46);
      sx += k;
      sy += k * 0.8;
    }
    const dn = dragonOn(t);
    if ((dn > 0 && t < HIT + 0.1) || t > BACK)
      [1, -1].forEach((s, k) => {
        dragonSpine(t, s, spine[k]);
        const p = spine[k];
        li.push([
          (0.13 + 0.25 * fireOn(t)) * dn,
          {
            x: p[0],
            y: p[1],
            z: p[2],
            c1: k ? [0.1, 0.72, 1] : [1, 0.46, 0.08],
            c2: k ? [0.1, 0.72, 1] : [1, 0.46, 0.08],
            type: 0,
            L: 1,
          },
          0,
        ]);
      });
    else if (dn > 0) [1, -1].forEach((s, k) => dragonSpine(HIT, s, spine[k]));
    li.sort((a, b) => b[0] - a[0]);
    LPb.fill(0);
    LCb.fill(0);
    li.slice(0, 6).forEach(([w, e, a], i) => {
      const m = Math.min(1, (a / e.L) * 1.4);
      LPb.set([e.x, e.y + (e.type === 5 ? 60 : 0), e.z], i * 3);
      LCb.set(
        e.c1.map((v, k) => (v * (1 - m) + e.c2[k] * m) * w * 4.6),
        i * 3,
      );
    });
    for (let i = li.length; i < 6; i++) LPb.set([0, 400, -400], i * 3);
    const cam = camera(c, [Math.max(-9, Math.min(9, sx)), Math.max(-9, Math.min(9, sy))]),
      glow = o.glow || 0;
    const skyPass = (pass) => {
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(P.sky.p);
      const u = P.sky.u;
      gl.uniform3fv(u.uCam, cam.p);
      gl.uniformMatrix3fv(u.uView, false, cam.V);
      gl.uniform2f(u.uTan, cam.t * cam.a, cam.t);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uPass, pass);
      gl.uniform1f(u.uGlow, glow);
      gl.uniform2fv(u.uWv, waveAt(t));
      setL(u);
      tex(0, noise);
      gl.uniform1i(u.uNoise, 0);
      tex(1, pass ? refl.t : null);
      gl.uniform1i(u.uRefl, 1);
      full();
    };
    const inSpace = t < 3.1;
    if (inSpace) drawSpace(t, time);
    else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, refl.f);
      gl.viewport(0, 0, refl.w, refl.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      skyPass(0);
      drawCity(cam, -1, time, glow);
      drawBeasts(cam, refl.w, refl.h, -1, t);
      drawLamps(cam, refl.w, refl.h, -1, t);
      drawDragons(cam, refl.w, refl.h, -1, t);
      drawWishes(cam, -1, t);
      drawFire(list, t, cam, refl.w, refl.h, -1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, main.f);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      skyPass(1);
      drawCity(cam, 1, time, glow);
      drawBeasts(cam, W, H, 1, t);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.useProgram(P.smoke.p);
      {
        const u = P.smoke.u;
        gl.uniformMatrix4fv(u.uVP, false, cam.M);
        gl.uniform3fv(u.uRight, cam.x);
        gl.uniform3fv(u.uUp, cam.y);
        setL(u);
        tex(0, noise);
        gl.uniform1i(u.uNoise, 0);
        gl.bindVertexArray(none);
        let k = 0;
        for (const e of list) {
          const a = t - e.t;
          if (a < 0 || e.type === 5 || e.type === 7 || k++ > 15) continue;
          gl.uniform3f(u.uO, e.x, e.y, e.z);
          gl.uniform1f(u.uT, a);
          gl.uniform1f(u.uR, e.R);
          gl.uniform1f(u.uSeed, e.seed);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, mobile ? 4 : 7);
        }
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      drawLamps(cam, W, H, 1, t);
      drawDragons(cam, W, H, 1, t);
      drawWishes(cam, 1, t);
      drawFire(list, t, cam, W, H, 1);
      gl.disable(gl.DEPTH_TEST);
    }
    drawCloud(t, inSpace ? ss(t, 1.5, 2.7) : 1 - ss(t, 3.1, 4.5));
    gl.useProgram(P.down.p);
    mips.forEach((m, i) => {
      const s = i ? mips[i - 1] : main;
      gl.bindFramebuffer(gl.FRAMEBUFFER, m.f);
      gl.viewport(0, 0, m.w, m.h);
      tex(0, s.t);
      gl.uniform1i(P.down.u.uTex, 0);
      gl.uniform2f(P.down.u.uTx, 1 / s.w, 1 / s.h);
      gl.uniform1f(P.down.u.uFirst, i ? 0 : 1);
      full();
    });
    gl.useProgram(P.up.p);
    gl.enable(gl.BLEND);
    gl.blendColor(0.62, 0.62, 0.62, 1);
    gl.blendFunc(gl.CONSTANT_COLOR, gl.CONSTANT_COLOR);
    for (let i = mips.length - 1; i > 0; i--) {
      const s = mips[i],
        d = mips[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, d.f);
      gl.viewport(0, 0, d.w, d.h);
      tex(0, s.t);
      gl.uniform1i(P.up.u.uTex, 0);
      gl.uniform2f(P.up.u.uTx, 1 / s.w, 1 / s.h);
      full();
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.useProgram(P.post.p);
    const u = P.post.u;
    tex(0, main.t);
    gl.uniform1i(u.uTex, 0);
    tex(1, mips[0].t);
    gl.uniform1i(u.uBloom, 1);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uExp, o.exp || 1);
    gl.uniform1f(u.uFade, o.fade == null ? 1 : o.fade);
    gl.uniform1f(u.uKick, o.kick || 0);
    gl.uniform1f(u.uZoom, o.zoom || 0);
    {
      const s = t >= FU ? FU : t >= HIT + 8 ? HIT + 8 : HIT,
        a = t - s,
        M = cam.M,
        y = TALL ? 372 : 250,
        q = [0, 1, 3].map((k) => M[4 + k] * y - M[8 + k] * 30 + M[12 + k]);
      gl.uniform4f(
        u.uShk,
        0.5 + (0.5 * q[0]) / q[2],
        0.5 + (0.5 * q[1]) / q[2],
        a * 1.15,
        a < 0 || a > 2.2 ? 0 : (s === HIT + 8 ? 0.03 : 0.06) * Math.exp(-a * 1.9),
      );
    }
    gl.uniform2f(u.uRes, W, H);
    full();
  }
  return {
    render,
    resize,
    makeText,
    camera,
    mobile,
    get aspect() {
      return W / H;
    },
    get tan() {
      return Math.tan(lens() / 2);
    },
    slower() {
      if (scale > 0.62) {
        scale *= 0.85;
        detail = Math.max(0.45, detail * 0.85);
      }
    },
    size: () => [W, H],
    fix(w, h) {
      fixed = [w, h];
      resize();
    },
    gl,
  };
}
