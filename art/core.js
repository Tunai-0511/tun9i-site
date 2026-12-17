/* core.js — p5.js + p5.brush 的繪圖底層：數學、座標堆疊、SVG 路徑解析、筆觸、填色、排線。
 * 座標是 CSS px，原點在左上角。V.push/translate/rotate/scale 變換的是「點」不是 p5 狀態，所以筆的粗細不會跟著縮放亂跑。
 */
(function () {
  const V = (window.V = window.V || {});
  V.C = {}; // 色票在 kit.js

  // ------------------------------------------------------------------ math
  V.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  V.lerp = (a, b, t) => a + (b - a) * t;
  V.smooth = (a, b, x) => {
    const t = V.clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  V.prog = (t, t0, d) => V.clamp((t - t0) / d);
  V.E = {
    lin: (t) => t,
    in2: (t) => t * t,
    in3: (t) => t * t * t,
    out2: (t) => 1 - (1 - t) * (1 - t),
    out3: (t) => 1 - Math.pow(1 - t, 3),
    out4: (t) => 1 - Math.pow(1 - t, 4),
    io2: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    io3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outBack: (t, s = 1.70158) => {
      const c = s + 1;
      return 1 + c * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
    },
    inBack: (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
    outElastic: (t) => {
      if (t === 0 || t === 1) return t;
      return Math.pow(2, -10 * t) * Math.sin(((t * 10 - 0.75) * (2 * Math.PI)) / 3) + 1;
    },
    outBounce: (t) => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
  };
  V.hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  V.noise1 = (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return V.hash(i) * (1 - u) + V.hash(i + 1) * u;
  };
  V.noise2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), h = (a, b) => V.hash(a * 57.31 + b * 113.77);
    return V.lerp(V.lerp(h(xi, yi), h(xi + 1, yi), u), V.lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
  V.rng = (seed) => {
    let s = seed | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // ------------------------------------------------------------ matrix stack
  const M = (V.M = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  const stack = [];
  V.mReset = () => {
    Object.assign(M, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
    stack.length = 0;
  };
  V.push = () => stack.push({ ...M });
  V.pop = () => Object.assign(M, stack.pop());
  V.translate = (x, y) => {
    M.e += M.a * x + M.c * y;
    M.f += M.b * x + M.d * y;
  };
  V.rotate = (r) => {
    const co = Math.cos(r), si = Math.sin(r);
    const a = M.a * co + M.c * si, b = M.b * co + M.d * si;
    const c = M.c * co - M.a * si, d = M.d * co - M.b * si;
    M.a = a; M.b = b; M.c = c; M.d = d;
  };
  V.scale = (sx, sy = sx) => {
    M.a *= sx; M.b *= sx; M.c *= sy; M.d *= sy;
  };
  V.tp = (x, y) => [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f];
  V.msc = () => Math.sqrt(Math.abs(M.a * M.d - M.b * M.c)) || 1;
  V.mflip = () => (M.a * M.d - M.b * M.c < 0 ? -1 : 1);

  // ---------------------------------------------------------- global frame state
  V.tick = 0; // "boil" tick — strokes re-seed when it changes (animation on twos)
  V.T = 0; // current film time (seconds)
  V.lineMul = 1; // global line weight tweak
  V.pending = false;

  // ---------------------------------------------------------------- brushes
  V.initBrushes = function () {
    brush.scaleBrushes(5);
    brush.add('ink', { type: 'default', weight: 4, scatter: 0.08, sharpness: 1, grain: 20, opacity: 255, spacing: 0.05, pressure: [1, 1, 1], rotate: 'none', noise: 0.04 });
    // dry-ink: same size, rougher edge
    brush.add('inkDry', { type: 'default', weight: 4, scatter: 0.5, sharpness: 0.75, grain: 12, opacity: 235, spacing: 0.05, pressure: [1, 1, 1], rotate: 'none', noise: 0.18 });
    // blue construction pencil
    brush.add('pcl', { type: 'default', weight: 2.6, scatter: 0.55, sharpness: 0.55, grain: 9, opacity: 150, spacing: 0.08, pressure: [0.7, 1, 0.8], rotate: 'none', noise: 0.35 });
    // soft graphite for shading
    brush.add('lead', { type: 'default', weight: 3, scatter: 0.9, sharpness: 0.45, grain: 7, opacity: 110, spacing: 0.1, pressure: [0.6, 1, 0.6], rotate: 'none', noise: 0.4 });
  };

  V.resetBrush = function () {
    brush.noFill();
    brush.noHatch();
    brush.noWash();
    brush.noField();
    brush.noClip();
  };

  // ------------------------------------------------------------------ paths
  // Parse an SVG path string into sub-paths of dense points.
  V.parsePath = function (d, step = 6) {
    const toks = d.match(/[MmLlHhVvCcSsQqTtZz]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
    let i = 0, cmd = '', cx = 0, cy = 0, sx = 0, sy = 0, lcx = 0, lcy = 0, lqx = 0, lqy = 0;
    const subs = [];
    let cur = null;
    const num = () => parseFloat(toks[i++]);
    const start = (x, y) => {
      cur = { pts: [[x, y]], closed: false };
      subs.push(cur);
    };
    const bez = (p0, p1, p2, p3) => {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
      const n = Math.max(2, Math.ceil(len / step));
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t;
        cur.pts.push([
          u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
          u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
        ]);
      }
    };
    while (i < toks.length) {
      if (/[A-Za-z]/.test(toks[i])) cmd = toks[i++];
      const rel = cmd === cmd.toLowerCase();
      const C = cmd.toUpperCase();
      if (C === 'Z') {
        if (cur) { cur.closed = true; cx = sx; cy = sy; }
        continue;
      }
      if (C === 'M') {
        let x = num(), y = num();
        if (rel) { x += cx; y += cy; }
        cx = sx = x; cy = sy = y; start(x, y);
        cmd = rel ? 'l' : 'L';
      } else if (C === 'L') {
        let x = num(), y = num();
        if (rel) { x += cx; y += cy; }
        if (!cur) start(cx, cy);
        const len = Math.hypot(x - cx, y - cy), n = Math.max(1, Math.ceil(len / step));
        for (let k = 1; k <= n; k++) cur.pts.push([cx + ((x - cx) * k) / n, cy + ((y - cy) * k) / n]);
        cx = x; cy = y;
      } else if (C === 'H') {
        let x = num(); if (rel) x += cx;
        const len = Math.abs(x - cx), n = Math.max(1, Math.ceil(len / step));
        for (let k = 1; k <= n; k++) cur.pts.push([cx + ((x - cx) * k) / n, cy]);
        cx = x;
      } else if (C === 'V') {
        let y = num(); if (rel) y += cy;
        const len = Math.abs(y - cy), n = Math.max(1, Math.ceil(len / step));
        for (let k = 1; k <= n; k++) cur.pts.push([cx, cy + ((y - cy) * k) / n]);
        cy = y;
      } else if (C === 'C') {
        let x1 = num(), y1 = num(), x2 = num(), y2 = num(), x = num(), y = num();
        if (rel) { x1 += cx; y1 += cy; x2 += cx; y2 += cy; x += cx; y += cy; }
        bez([cx, cy], [x1, y1], [x2, y2], [x, y]);
        lcx = x2; lcy = y2; cx = x; cy = y;
      } else if (C === 'S') {
        let x2 = num(), y2 = num(), x = num(), y = num();
        if (rel) { x2 += cx; y2 += cy; x += cx; y += cy; }
        const x1 = /[CS]/i.test(cmd) ? 2 * cx - lcx : cx, y1 = /[CS]/i.test(cmd) ? 2 * cy - lcy : cy;
        bez([cx, cy], [x1, y1], [x2, y2], [x, y]);
        lcx = x2; lcy = y2; cx = x; cy = y;
      } else if (C === 'Q') {
        let x1 = num(), y1 = num(), x = num(), y = num();
        if (rel) { x1 += cx; y1 += cy; x += cx; y += cy; }
        bez([cx, cy], [cx + (2 / 3) * (x1 - cx), cy + (2 / 3) * (y1 - cy)], [x + (2 / 3) * (x1 - x), y + (2 / 3) * (y1 - y)], [x, y]);
        lqx = x1; lqy = y1; cx = x; cy = y;
      } else if (C === 'T') {
        let x = num(), y = num();
        if (rel) { x += cx; y += cy; }
        const x1 = 2 * cx - lqx, y1 = 2 * cy - lqy;
        bez([cx, cy], [cx + (2 / 3) * (x1 - cx), cy + (2 / 3) * (y1 - cy)], [x + (2 / 3) * (x1 - x), y + (2 / 3) * (y1 - y)], [x, y]);
        lqx = x1; lqy = y1; cx = x; cy = y;
      } else {
        i++; // unknown token — skip
      }
    }
    return subs;
  };

  // centripetal-ish Catmull-Rom through points -> dense polyline
  V.smoothPts = function (pts, closed = false, per = 10) {
    const n = pts.length;
    if (n < 3) return pts.slice();
    const out = [];
    const get = (k) => (closed ? pts[(k + n) % n] : pts[Math.max(0, Math.min(n - 1, k))]);
    const segs = closed ? n : n - 1;
    for (let s = 0; s < segs; s++) {
      const p0 = get(s - 1), p1 = get(s), p2 = get(s + 1), p3 = get(s + 2);
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        out.push([
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
        ]);
      }
    }
    out.push(closed ? out[0].slice() : pts[n - 1].slice());
    return out;
  };

  V.arcPts = function (cx, cy, rx, ry, a0, a1, n = 24) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  };
  V.ellipsePts = (cx, cy, rx, ry, n = 32) => V.arcPts(cx, cy, rx, ry, 0, Math.PI * 2, n);

  V.resample = function (pts, step) {
    if (pts.length < 2) return pts.slice();
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1];
    if (L < 1e-6) return [pts[0].slice()];
    const n = Math.max(1, Math.round(L / step));
    const out = [];
    let j = 0;
    for (let k = 0; k <= n; k++) {
      const s = (L * k) / n;
      while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const seg = cum[j + 1] - cum[j] || 1;
      const t = (s - cum[j]) / seg;
      out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]);
    }
    return out;
  };

  // Normalise any path source -> array of {pts, closed} (local coordinates)
  V.subpaths = function (src, o = {}) {
    let subs;
    if (typeof src === 'string') subs = V.parsePath(src, o.parseStep || 5);
    else subs = [{ pts: src, closed: !!o.closed }];
    if (o.smooth) subs = subs.map((s) => ({ pts: V.smoothPts(s.pts, s.closed, o.per || 10), closed: s.closed }));
    return subs;
  };

  // --------------------------------------------------------------- inking
  const taper = (x, len) => (len <= 0 ? 1 : 0.16 + 0.84 * V.smooth(0, len, x));

  /**
   * Draw a stroke with the ink brush. src = SVG path string or array of [x,y] points (local coords).
   * o: w (weight mult), brush, color, reveal (0..1 draw-on progress), from, seed, wob (px), taper [in,out] px,
   *    smooth (Catmull-Rom through pts), closed, step, press (pressure mult), boil (bool)
   */
  V.ink = function (src, o = {}) {
    const op = { w: 1, brush: 'ink', color: '#000000', reveal: 1, from: 0, seed: 0, wob: 1.1, wobLen: 70, taper: [14, 20], step: 8, press: 1, boil: true, per: 10, head: 1 };
    Object.assign(op, o);
    const subs = V.subpaths(src, op);
    const wm = op.w * V.lineMul * Math.pow(V.msc(), 0.6);
    subs.forEach((sp, si) => {
      let pts = sp.pts.map((p) => V.tp(p[0], p[1]));
      if (sp.closed && pts.length > 2) pts.push(pts[0].slice());
      pts = V.resample(pts, op.step);
      if (pts.length < 2) return;
      // arc length
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const L = cum[cum.length - 1];
      if (L < 0.5) return;
      const s0 = op.from * L, s1 = Math.min(1, op.reveal) * L;
      if (s1 - s0 < 1.5) return;
      const seedBase = op.seed * 131 + si * 17 + (op.boil ? V.tick * 29 : 0);
      const out = [];
      const posAt = (s) => {
        let j = 0;
        while (j < cum.length - 2 && cum[j + 1] < s) j++;
        const seg = cum[j + 1] - cum[j] || 1, t = (s - cum[j]) / seg;
        return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t, j];
      };
      const done = op.reveal >= 0.999;
      const emit = (s) => {
        const [x, y, j] = posAt(s);
        const a = pts[j], b = pts[Math.min(pts.length - 1, j + 1)];
        let nx = -(b[1] - a[1]), ny = b[0] - a[0];
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;
        let off = (V.noise1(s / op.wobLen + seedBase * 0.37) - 0.5) * 2 * op.wob;
        if (sp.closed) off *= V.smooth(0, 26, s) * V.smooth(0, 26, L - s);
        const pIn = taper(s - s0 + (op.from > 0 ? 0 : 0), op.taper[0]);
        const pOut = done ? taper(L - s, op.taper[1]) : op.head;
        out.push([x + nx * off, y + ny * off, Math.max(0.05, pIn * pOut * op.press)]);
      };
      emit(s0);
      for (let i = 0; i < pts.length; i++) if (cum[i] > s0 + 2 && cum[i] < s1 - 2) emit(cum[i]);
      emit(s1);
      if (out.length < 2) return;
      randomSeed(seedBase);
      brush.set(op.brush, op.color, wm);
      brush.spline(out, 1);
      V.pending = true;
    });
  };

  // ------------------------------------------------------------- filling
  /** Fill a closed shape. o: color, alpha (0..1), flat (opaque wash) | water (watercolor), bleed, tex, seed */
  V.fill = function (src, o = {}) {
    const op = { color: '#000000', alpha: 1, flat: true, bleed: 0.12, tex: 0.25, border: 0.25, seed: 1, smooth: false, per: 10, step: 7 };
    Object.assign(op, o);
    if (op.alpha <= 0.002) return;
    const subs = V.subpaths(src, Object.assign({}, op, { closed: true }));
    subs.forEach((sp, si) => {
      let pts = sp.pts.map((p) => V.tp(p[0], p[1]));
      if (pts.length < 3) return;
      const ring = pts.concat([pts[0].slice()]);
      const per = ring.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) : 0), 0);
      pts = V.resample(ring, Math.min(op.step, per / 28)); // 小東西取樣要更密，不然方形會變五角形
      pts.pop();
      if (pts.length < 3) return; // degenerate (e.g. scaled to ~0)
      randomSeed(op.seed * 101 + si);
      brush.noStroke();
      brush.noHatch();
      if (op.flat) {
        brush.noFill();
        brush.wash(op.color, Math.round(255 * op.alpha));
      } else {
        brush.noWash();
        brush.fill(op.color, Math.round(255 * op.alpha));
        brush.fillBleed(op.bleed);
        brush.fillTexture(op.tex, op.border);
      }
      brush.beginShape(0);
      pts.forEach((p) => brush.vertex(p[0], p[1]));
      brush.endShape(true);
      brush.noWash();
      brush.noFill();
      V.pending = true;
    });
  };

  V.dot = function (x, y, r, color = '#000000', o = {}) {
    const [X, Y] = V.tp(x, y);
    const R = r * V.msc();
    randomSeed((o.seed || 1) * 7 + V.tick);
    brush.noStroke();
    brush.noFill();
    brush.wash(color, Math.round(255 * (o.alpha == null ? 1 : o.alpha)));
    brush.circle(X, Y, R);
    brush.noWash();
    V.pending = true;
  };

  /** Force previously issued brush strokes to composite now, so native p5 drawing lands on top of them. */
  let fk = 0;
  V.flush = function () {
    if (!V.pending) return;
    fk = (fk + 1) % 10;
    brush.set('ink', '#faf7f' + fk, 0.02);
    brush.line(-300, -300, -299, -300); // 畫在畫布外
    V.pending = false;
  };

  // ----------------------------------------------------------- misc drawing
  V.hatch = function (src, o = {}) {
    const op = { dist: 9, angle: 45, color: '#000000', brush: 'pcl', w: 0.9, rand: 0.08, seed: 3, smooth: false };
    Object.assign(op, o);
    const subs = V.subpaths(src, Object.assign({}, op, { closed: true }));
    subs.forEach((sp, si) => {
      let pts = sp.pts.map((p) => V.tp(p[0], p[1]));
      if (pts.length < 3) return;
      randomSeed(op.seed * 53 + si + (op.boil === false ? 0 : V.tick * 3));
      brush.noStroke();
      brush.noFill();
      if (op.clip) {
        // clip = [x, y, w, h] in local coords: only hatch lines inside this rectangle are drawn (used for wipe-reveals)
        const a = V.tp(op.clip[0], op.clip[1]), b = V.tp(op.clip[0] + op.clip[2], op.clip[1] + op.clip[3]);
        brush.clip([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]);
      }
      brush.hatch(op.dist * V.msc(), (op.angle * Math.PI) / 180, { rand: op.rand });
      brush.hatchStyle(op.brush, op.color, op.w * V.lineMul * Math.pow(V.msc(), 0.6));
      brush.polygon(pts);
      brush.noHatch();
      if (op.clip) brush.noClip();
      V.pending = true;
    });
  };

})();
