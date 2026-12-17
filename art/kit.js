/* kit.js — 記錄與輸出。
 *
 * 每張圖＝ S.add(id, {w, h, wall, night}, draw)。畫的時候每下一筆就讀回畫布、比對哪些像素變了，記下：
 *   1. 是第幾筆、在這一筆的哪個位置 → 輸出成灰階的筆順圖，網頁照著重播
 *   2. 是什麼材質、會不會發光        → 交給 lit.js 算光
 */
(function () {
  const S = (window.S = { sprites: {}, list: [] });

  S.add = (id, o, draw) => {
    S.sprites[id] = Object.assign({ id, w: 400, h: 300, wall: '#ffffff', draw }, o);
    S.list.push(id);
  };

  // ------------------------------------------------------------ 筆順記錄
  let R = null;
  const gl = () => drawingContext;

  function grab(b) {
    const { pd, H } = R;
    const x0 = Math.max(0, Math.floor(b[0] * pd)), y0 = Math.max(0, Math.floor(b[1] * pd));
    const x1 = Math.min(R.W, Math.ceil(b[2] * pd)), y1 = Math.min(H, Math.ceil(b[3] * pd));
    const w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return null;
    const buf = new Uint8Array(w * h * 4);
    gl().readPixels(x0, H - y1, w, h, gl().RGBA, gl().UNSIGNED_BYTE, buf);
    return { x0, y0, w, h, buf };
  }

  /** 把剛畫的一筆合成到畫布，記下它改了哪些像素。at(x, y) → 0..1：這個點在這一筆的哪個位置 */
  S.commit = function (kind, box, len, at) {
    if (!R) return;
    V.flush();
    const g = grab(box);
    if (!g) return;
    const id = R.events.length;
    let hit = 0;
    const { px, ev, par, W, pd } = R;
    for (let j = 0; j < g.h; j++) {
      const Y = g.y0 + j, src = (g.h - 1 - j) * g.w * 4;
      for (let i = 0; i < g.w; i++) {
        const s = src + i * 4, k = Y * W + g.x0 + i, d = k * 3;
        const r = g.buf[s], gg = g.buf[s + 1], b = g.buf[s + 2];
        const df = Math.abs(r - px[d]) + Math.abs(gg - px[d + 1]) + Math.abs(b - px[d + 2]);
        if (df < (R.mid ? 1 : 3)) continue;
        px[d] = r; px[d + 1] = gg; px[d + 2] = b;
        if (R.mid) { R.mid[k] = LIT.cur; R.emi[k] = LIT.em; R.grp[k] = LIT.grp; }
        const was = ev[k] >= 0 ? R.events[ev[k]].kind : null;
        // 疊在顏色上的排線跟著底色一起出現，不然底色會先露出一條一條的洞
        if (kind === 'tone' && was === 'tone') continue;
        ev[k] = id;
        par[k] = at ? V.clamp(at((g.x0 + i) / pd, Y / pd)) : 0;
        hit++;
      }
    }
    if (hit) R.events.push({ kind, len });
    else R.events.push({ kind, len: 0 });
  };

  const bbox = (pts, m = 14) => {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const p of pts) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }
    return [a - m, b - m, c + m, d + m];
  };
  const lenOf = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  /** 最近點在折線上的弧長比例 */
  const along = (pts) => {
    const q = pts.length > 60 ? V.resample(pts, lenOf(pts) / 60) : pts, n = q.length;
    return (x, y) => {
      let best = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const dx = q[i][0] - x, dy = q[i][1] - y, d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; } }
      return n > 1 ? bi / (n - 1) : 0;
    };
  };
  /** 上色：沿著角度掃過去，邊緣帶一點手抖 */
  const sweep = (b, ang = 0.5) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const k = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map((p) => p[0] * c + p[1] * s);
    const lo = Math.min(...k), hi = Math.max(...k);
    return (x, y) => {
      const u = x * -s + y * c;
      return (x * c + y * s - lo + (V.noise1(u / 9) - 0.5) * 26) / (hi - lo + 1);
    };
  };

  let seed = 1;
  const nextSeed = () => (seed = (seed * 16807) % 2147483647) % 9973;

  // ------------------------------------------------------------ 基本筆法
  const each = (src, o, fn) => V.subpaths(src, o).forEach((sp) => {
    const pts = sp.pts.map((p) => V.tp(p[0], p[1]));
    if (sp.closed && pts.length) pts.push(pts[0].slice());
    fn(pts, sp);
  });

  /** 線稿。src＝SVG 路徑或點陣列 */
  S.line = function (src, o = {}) {
    each(src, o, (pts) => {
      const loc = { w: 0.55, color: '#0a1030', brush: 'ink', wob: 0.9, taper: [6, 8], step: 6, seed: nextSeed(), ...o, smooth: false, closed: false };
      V.push(); Object.assign(V.M, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      V.ink(pts, loc);
      V.pop();
      S.commit(o.kind || 'line', bbox(pts, 10 + loc.w * 5), lenOf(pts), o.kind === 'tone' ? sweep(bbox(pts), o.ang) : along(pts));
    });
  };
  /** 平塗（不透明） */
  S.flat = function (src, color, o = {}) {
    each(src, { ...o, closed: true }, (pts) => {
      V.fill(src, { color, flat: true, alpha: 1, seed: nextSeed(), ...o });
      S.commit('tone', bbox(pts), lenOf(pts) * 1.2, sweep(bbox(pts), o.ang));
    });
  };
  /** 不透明的亮線（燈管、粉筆、標線）。p5.brush 的筆刷會跟底色混色，亮色疊在深色上會變濁，所以用平塗畫出線的形狀 */
  S.tube = function (src, width, color, o = {}) {
    each(src, o, (raw) => {
      const pts = V.resample(raw, 5), n = pts.length, r = (width * V.msc()) / 2, sd = nextSeed(), A = [], B = [];
      if (n < 2) return;
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, k = r * (0.86 + 0.28 * V.noise1(i * 0.35 + sd));
        A.push([pts[i][0] + nx * k, pts[i][1] + ny * k]); B.push([pts[i][0] - nx * k, pts[i][1] - ny * k]);
      }
      const ang = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]), an2 = Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]);
      const cap = (p, a, s) => [1, 2, 3].map((q) => { const t = a + s * (Math.PI / 2 - (q * Math.PI) / 4); return [p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r]; });
      const poly = [...A, ...cap(pts[n - 1], an2, 1), ...B.reverse(), ...cap(pts[0], ang + Math.PI, 1)];
      V.push(); Object.assign(V.M, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      V.fill(poly, { color, flat: true, alpha: o.alpha == null ? 1 : o.alpha, seed: sd, step: 3 });
      V.pop();
      S.commit(o.kind || 'tone', bbox(poly, 4), lenOf(pts), along(pts));
    });
  };

  // ------------------------------------------------------------ 形狀
  /** 手繪矩形路徑：四角微微不齊 */
  S.box = (x, y, w, h, j = 1.2) => {
    const r = V.rng(Math.round(x * 13 + y * 7 + w * 3 + h)), k = () => (r() - 0.5) * 2 * j;
    return `M ${x + k()} ${y + k()} L ${x + w + k()} ${y + k()} L ${x + w + k()} ${y + h + k()} L ${x + k()} ${y + h + k()} Z`;
  };
  S.rbox = (x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2); const c = r * 0.45;
    return `M ${x + r} ${y} L ${x + w - r} ${y} C ${x + w - c} ${y} ${x + w} ${y + c} ${x + w} ${y + r} L ${x + w} ${y + h - r} C ${x + w} ${y + h - c} ${x + w - c} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} C ${x + c} ${y + h} ${x} ${y + h - c} ${x} ${y + h - r} L ${x} ${y + r} C ${x} ${y + c} ${x + c} ${y} ${x + r} ${y} Z`;
  };
  S.oval = (cx, cy, rx, ry) => {
    const k = 0.5523;
    return `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * k} ${cx - rx * k} ${cy - ry} ${cx} ${cy - ry} C ${cx + rx * k} ${cy - ry} ${cx + rx} ${cy - ry * k} ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * k} ${cx + rx * k} ${cy + ry} ${cx} ${cy + ry} C ${cx - rx * k} ${cy + ry} ${cx - rx} ${cy + ry * k} ${cx - rx} ${cy} Z`;
  };

  // ------------------------------------------------------------ 字：描出字形的輪廓，用油漆平塗
  /** 字串 → 輪廓（外圈與挖空），座標以文字框左上角為原點 */
  function outline(text, font, size, ls) {
    const K = 2, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const f = font.replace('$', size * K + 'px'); x.font = f;
    const chars = [...text], W = Math.ceil(chars.reduce((w, ch) => w + x.measureText(ch).width + ls * K, 0) + 12), H = Math.ceil(size * K * 1.4);
    c.width = W; c.height = H; x.font = f; x.textBaseline = 'middle';
    let cx = 4; for (const ch of chars) { x.fillText(ch, cx, H / 2); cx += x.measureText(ch).width + ls * K; }
    const d = x.getImageData(0, 0, W, H).data, v = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : d[(j * W + i) * 4 + 3]);
    // marching squares：每條邊一個編號，線段首尾相接成圈
    const next = new Map(), pos = new Map(), T = 128;
    const eh = (i, j) => { const k = 'h' + i + ',' + j; if (!pos.has(k)) { const a = v(i, j), b = v(i + 1, j); pos.set(k, [i + (T - a) / (b - a), j]); } return k; };
    const ev = (i, j) => { const k = 'v' + i + ',' + j; if (!pos.has(k)) { const a = v(i, j), b = v(i, j + 1); pos.set(k, [i, j + (T - a) / (b - a)]); } return k; };
    for (let j = -1; j < H; j++) for (let i = -1; i < W; i++) {
      const q = (v(i, j) >= T ? 1 : 0) | (v(i + 1, j) >= T ? 2 : 0) | (v(i + 1, j + 1) >= T ? 4 : 0) | (v(i, j + 1) >= T ? 8 : 0);
      if (!q || q === 15) continue;
      const t = () => eh(i, j), r = () => ev(i + 1, j), bt = () => eh(i, j + 1), l = () => ev(i, j);
      const add = (a, b) => next.set(a, b);
      switch (q) {
        case 1: add(l(), t()); break; case 2: add(t(), r()); break; case 3: add(l(), r()); break; case 4: add(r(), bt()); break;
        case 5: add(l(), t()); add(r(), bt()); break; case 6: add(t(), bt()); break; case 7: add(l(), bt()); break; case 8: add(bt(), l()); break;
        case 9: add(bt(), t()); break; case 10: add(t(), r()); add(bt(), l()); break; case 11: add(bt(), r()); break; case 12: add(r(), l()); break;
        case 13: add(r(), t()); break; case 14: add(t(), l()); break;
      }
    }
    const loops = [];
    while (next.size) {
      const s0 = next.keys().next().value; let k = s0; const pts = [];
      while (next.has(k)) { const p = pos.get(k); pts.push([p[0] / K, p[1] / K]); const n = next.get(k); next.delete(k); k = n; if (k === s0) break; }
      let A = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; A += a[0] * b[1] - b[0] * a[1]; }
      if (Math.abs(A) > 3) loops.push({ pts: V.resample(pts, 2.2), A });
    }
    return { W: W / K, H: H / K, loops };
  }
  S.measure = (text, font, size, ls = 0) => { const o = outline(text, font, size, ls); return [o.W, o.H]; };
  /** 寫字。(x, y)＝文字框左上角；bg＝字裡挖空處的底色；vertical 逐字往下排 */
  S.letters = function (text, x, y, o = {}) {
    const op = { font: '900 $ "Yuanti TC"', size: 40, color: '#0a1030', bg: '#ffffff', ls: 0, vertical: false, wob: 0.5, ...o };
    const paint = (str, X, Y) => {
      const g = outline(str, op.font, op.size, op.ls), sg = Math.sign(g.loops.reduce((m, l) => (Math.abs(l.A) > Math.abs(m) ? l.A : m), 0));
      for (const hole of [false, true]) for (const l of g.loops) {
        if ((Math.sign(l.A) !== sg) !== hole) continue;
        const sd = nextSeed();
        const pts = l.pts.map(([a, b], i) => [X + a + (V.noise1(i * 0.22 + sd) - 0.5) * op.wob * 2, Y + b + (V.noise1(i * 0.22 + sd + 50) - 0.5) * op.wob * 2]);
        const q = pts.map((p) => V.tp(p[0], p[1]));
        V.fill(pts, { color: hole ? op.bg : op.color, flat: true, alpha: 1, seed: sd, step: 2 });
        S.commit('line', bbox(q, 3), lenOf(q), sweep(bbox(q, 3), 0.2));
      }
      return [g.W, g.H];
    };
    if (!op.vertical) return paint(text, x, y);
    let Y = y; for (const ch of text) {
      const [w] = S.measure(ch, op.font, op.size);
      // 直排時長音符號要轉成直的
      if (ch === 'ー') { V.push(); V.translate(x, Y + op.size / 2); V.rotate(Math.PI / 2); paint(ch, -w / 2, -op.size * 0.7); V.pop(); } else paint(ch, x - w / 2 + 1, Y - op.size * 0.2);
      Y += op.size + op.ls;
    }
    return [op.size, Y - y];
  };

  // ------------------------------------------------------------ 輸出
  S.initBrushes = function () {
    V.initBrushes();
  };

  window.setup = function () {
    // p5.brush 會鎖定建立當下的畫布尺寸，所以一張圖開一個頁面：index.html?id=roof&pd=2
    const q = new URLSearchParams(location.search), s = S.sprites[q.get('id')];
    if (s && s.fit) s.h = Math.round(s.fit()); // 招牌的長度看字數
    if (s && s.fitW) s.w = Math.round(s.fitW());
    pixelDensity((s && s.pd) || Number(q.get('pd')) || 1);
    createCanvas(s ? s.w : 64, s ? s.h : 64, WEBGL);
    noLoop();
    S.initBrushes();
    window.__ready = true;
  };
  window.draw = function () {};

  /** 畫一張圖，回傳 { w, h, rgba, time }（base64）。pd＝像素倍率 */
  S.render = async function (id, pd = 2, quick = false) {
    const s = S.sprites[id];
    if (!s) throw new Error('沒有這張圖：' + id);
    pd = s.pd || pd;
    resetMatrix();
    translate(-width / 2, -height / 2);
    V.mReset(); V.resetBrush(); V.tick = 0; seed = 1 + [...id].reduce((a, c) => a + c.charCodeAt(0) * 31, 0);
    background(s.wall);
    // p5.brush 會吃掉整頁的第一個填色：先在畫面外畫一個
    brush.noStroke(); brush.wash('#000000', 255); brush.circle(-400, -400, 5); brush.noWash(); V.pending = true; V.flush();
    background(s.wall);
    const W = Math.round(s.w * pd), H = Math.round(s.h * pd), N = W * H;
    R = { W, H, pd, events: [], px: new Uint8Array(N * 3), ev: new Int32Array(N).fill(-1), par: new Float32Array(N) };
    if (s.night) { LIT.reset(!!s.night.sw); R.mid = new Uint16Array(N); R.emi = new Float32Array(N); R.grp = new Uint8Array(N); }
    const g0 = grab([0, 0, s.w, s.h]);
    for (let k = 0; k < N; k++) { R.px[k * 3] = g0.buf[k * 4]; R.px[k * 3 + 1] = g0.buf[k * 4 + 1]; R.px[k * 3 + 2] = g0.buf[k * 4 + 2]; }
    if (quick && !s.night) { const c = S.commit; S.commit = () => V.flush(); s.draw(); V.flush(); S.commit = c; S.commit('tone', [0, 0, s.w, s.h], 1, () => 0); }
    else s.draw();

    // 時間表：線稿佔前 62%，上色從 28% 開始；同時有好幾隻手在畫，所以每一筆的時間彼此重疊
    // 夜景筆數多、沒有線稿：照下筆順序從遠景一路畫到近景
    const span = s.night ? { all: [0, 1] } : { line: [0, 0.62], tone: [0.28, 1] };
    for (const kind of Object.keys(span)) {
      const es = R.events.filter((e) => (kind === 'all' || e.kind === kind) && e.len > 0);
      const tot = es.reduce((a, e) => a + Math.pow(e.len, 0.7), 0) || 1, [a, b] = span[kind];
      let c = 0;
      for (const e of es) {
        e.d = Math.min(0.5, Math.max(0.1, (Math.pow(e.len, 0.7) / tot) * 5)) * (b - a);
        e.t = a + (c / tot) * (b - a - e.d);
        c += Math.pow(e.len, 0.7);
      }
    }
    const rgba = new Uint8Array(N * 4), time = new Uint8Array(N);
    const key = s.key && [1, 3, 5].map((i) => parseInt(s.key.slice(i, i + 2), 16)); // 挖空色：例如銀幕，劇照從後面透出來
    for (let k = 0; k < N; k++) {
      const e = R.ev[k];
      rgba[k * 4] = R.px[k * 3]; rgba[k * 4 + 1] = R.px[k * 3 + 1]; rgba[k * 4 + 2] = R.px[k * 3 + 2];
      if (e >= 0) { const E = R.events[e]; rgba[k * 4 + 3] = 255; time[k] = 1 + Math.round(253 * V.clamp(E.t + E.d * R.par[k])); }
      if (key && Math.abs(rgba[k * 4] - key[0]) + Math.abs(rgba[k * 4 + 1] - key[1]) + Math.abs(rgba[k * 4 + 2] - key[2]) < 5) rgba[k * 4 + 3] = time[k] = 0;
    }
    const n = R.events.length, lit = s.night ? [true, false].map((on) => (on || !s.night.single ? LIT.compose(R, s.night, on) : null)) : null;
    if (lit && key) lit.forEach((L, i) => { if (!L) return; const q = new Uint8Array(N * 4); for (let k = 0; k < N; k++) { q[k * 4] = L[k * 3]; q[k * 4 + 1] = L[k * 3 + 1]; q[k * 4 + 2] = L[k * 3 + 2]; q[k * 4 + 3] = rgba[k * 4 + 3] ? 255 : 0; } lit[i] = q; });
    R = null;
    const b64 = (u) => { let o = ''; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(o); };
    return { w: W, h: H, cw: s.w, ch0: s.h, strokes: n, rgba: lit ? '' : b64(rgba), time: b64(time), on: lit && b64(lit[0]), off: lit && lit[1] && b64(lit[1]), ch: lit && lit[0].length / N };
  };
})();
