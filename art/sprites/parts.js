/* 零件庫：每個函式畫一樣東西，並交代它的材質與光源。場景（scenes.js）只負責擺位置。
 * 畫法：底色 → 短筆觸疊材質 → 很細的線。明暗不用畫，交給 lit.js。 */
(function () {
  const { line: ink, flat, tube, letters, box, rbox, oval } = S;
  const LN = '#0a1030', N = (window.N = { LN });
  let base = {};

  // ------------------------------------------------------------ 筆法
  const polyOf = (N.polyOf = (src) => V.subpaths(src, { parseStep: 6 })[0].pts);
  const jit = (N.jit = (c, r, a) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) + (r() - 0.5) * a))).toString(16).padStart(2, '0')).join(''));
  const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c; } return c; };
  const line = (N.line = (src, o = {}) => ink(src, { w: 0.26, color: LN, wob: 0.5, ...o }));
  const M = (N.M = (o) => { base = o; LIT.mat(o); });
  const emit = (N.emit = LIT.emit), light = (N.light = LIT.light);
  /** 短筆觸疊材質 */
  const dabs = (N.dabs = (src, col, o = {}) => {
    const p = polyOf(src), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), r = V.rng(o.seed || Math.round(a * 3 + c));
    const n = o.n || Math.round(((b - a) * (d - c)) / (o.per || 900)), L = o.len || 26, ang = o.ang || 0;
    for (let i = 0; i < n; i++) {
      const x = a + r() * (b - a), y = c + r() * (d - c), l = L * (0.5 + r()), t = ang + (r() - 0.5) * (o.spread == null ? 0.25 : o.spread), x2 = x + Math.cos(t) * l, y2 = y + Math.sin(t) * l;
      if (!inside(p, x, y) || !inside(p, x2, y2)) continue;
      tube([[x, y], [(x + x2) / 2 + (r() - 0.5) * 2, (y + y2) / 2 + (r() - 0.5) * 2], [x2, y2]], (o.w || 5) * (0.5 + r()), jit(col, r, o.var || 30), { alpha: o.alpha || 0.45 });
    }
  });
  /** 一個東西＝自己的材質編號（邊緣才有厚度）＋底色＋筆觸＋細線 */
  const obj = (N.obj = (src, col, o = {}) => { LIT.mat({ ...base, ...o.mat }); flat(src, col); if (o.tex) dabs(src, col, o.tex === true ? {} : o.tex); if (o.line !== false) line(src, { w: o.w || 0.24 }); });
  /** 牆：大面積底色＋橫向或直向的大筆觸，不要均勻得像填色 */
  N.wall = (x, y, w, h, col, o = {}) => { M({ amb: 1, bevel: 0, z: 0, gloss: o.gloss || 0 }); const d = box(x, y, w, h, 0); flat(d, col); dabs(d, col, { len: 90, w: 22, per: 2600, var: 14, spread: 6, alpha: 0.22, ...o.tex }); };
  /** 會反光的地板。base＝地板後緣的 y */
  N.floor = (x, y, w, h, col, o = {}) => {
    M({ amb: 1, floor: y + (o.lift || 2), z: 14, stretch: o.stretch || 3.4, dry: o.dry || 0 }); const d = box(x, y, w, h, 0); flat(d, col); dabs(d, col, { len: 80, w: 3.4, per: 300, spread: 0.03, var: 18, alpha: 0.35 });
    if (o.tiles) { const cx = o.cx == null ? x + w / 2 : o.cx; for (let i = -30; i <= 30; i++) { const a = cx + i * o.tiles, b = cx + i * o.tiles * (1 + h / 130); if (a < x - 40 || a > x + w + 40) continue; const c = (X, Y) => [Math.max(x, Math.min(x + w, X)), Y]; line([c(a, y), c(b, y + h)], { w: 0.14, color: '#1a2350', taper: [0, 0] }); } for (let k = 1, Y = y + 8; Y < y + h; k++, Y += 8 + k * 6) line([[x, Y], [x + w, Y]], { w: 0.14, color: '#1a2350', taper: [0, 0] }); }
  };
  N.boards = (x, y, w, h, col, pitch = 46) => { N.M({ amb: 1, bevel: 0, z: 6, gloss: 0.15 }); flat(box(x, y, w, h, 0), col); const r = V.rng(Math.round(x + y)); for (let X = x; X < x + w; X += pitch) { const a = Math.min(pitch - 1.5, x + w - X); if (a < 3) break; LIT.mat({ ...base, bevel: 2 }); flat(box(X + 0.8, y + 1, a, h - 2, 0.3), jit(col, r, 14)); dabs(box(X + 2, y, a - 3, h, 0), col, { ang: 1.57, len: 60, w: 3, per: 900, var: 18, spread: 0.04, alpha: 0.3 }); } };

  // ------------------------------------------------------------ 燈
  N.tubeLamp = (x, y, w, o = {}) => { // 日光燈
    M({ amb: 1, bevel: 3, z: 24 }); for (const X of [x + w * 0.2, x + w * 0.8]) line([[X, y - (o.cord || 60)], [X, y]], { w: 0.3 }); obj(`M ${x} ${y} L ${x + w} ${y} L ${x + w - 8} ${y + 11} L ${x + 8} ${y + 11} Z`, '#8c97b5');
    M({ amb: 0, unlit: true, bevel: 0 }); emit(3.4, () => tube([[x + 12, y + 15], [x + w - 12, y + 15]], 6, o.col || '#e2fff0')); for (let i = 0; i < 6; i++) light(x + 14 + ((w - 28) * i) / 5, y + 18, { color: o.glow || '#bfffe0', i: o.i || 0.75, r: o.r || 100, z: 46 });
  };
  N.pendant = (x, y, o = {}) => { // 吊燈
    const s = o.s || 1; M({ amb: 1, bevel: 4, z: 26 }); line([[x, y - (o.cord || 80)], [x, y]], { w: 0.34 }); obj(`M ${x - 22 * s} ${y + 18 * s} C ${x - 18 * s} ${y - 2} ${x + 18 * s} ${y - 2} ${x + 22 * s} ${y + 18 * s} Z`, o.shade || '#4f7f86');
    M({ amb: 0, unlit: true, bevel: 0 }); emit(4, () => flat(oval(x, y + 19 * s, 12 * s, 4.4 * s), '#ffeab8')); light(x, y + 24 * s, { color: o.col || '#ffa54f', i: o.i || 5, r: o.r || 110, z: 40, cone: o.cone == null ? 0.04 : o.cone });
    if (o.beam) LIT.beam(x, y + 20 * s, 26 * s, x, y + o.beam, o.beam * 1.1, o.col || '#ffa54f', o.bi || 0.05);
  };
  N.spot = (x, y, tx, ty, o = {}) => { // 軌道燈，照向 (tx, ty)
    const a = Math.atan2(ty - y, tx - x); M({ amb: 1, bevel: 3, z: 26 }); line([[x, y - 14], [x, y]], { w: 0.5 }); V.push(); V.translate(x, y); V.rotate(a); obj(rbox(-12, -8, 30, 16, 4), '#59648a'); V.pop();
    M({ amb: 0, unlit: true, bevel: 0 }); const ex = x + Math.cos(a) * 19, ey = y + Math.sin(a) * 19; emit(5, () => flat(oval(ex, ey, 5.5, 4), '#fff1cf')); light(ex, ey, { color: o.col || '#ffd9a0', i: o.i || 7, r: o.r || 130, z: 60, cone: 0.72, dir: [Math.cos(a), Math.sin(a)] }); LIT.beam(ex, ey, 10, tx, ty, o.w || 170, o.col || '#ffd9a0', o.b || 0.07);
  };
  N.neon = (paths, x, y, s, col, hot, o = {}) => { // 霓虹線條
    V.push(); V.translate(x, y); V.scale(s); M({ amb: 0.6, z: 22, bevel: 0 });
    emit(o.k || 2.2, () => paths.forEach((d) => { tube(d, o.w || 7, col); tube(d, (o.w || 7) * 0.46, hot); }));
    paths.forEach((d) => V.resample(polyOf(d), 24).forEach((p) => { const q = V.tp(p[0], p[1]); light(q[0], q[1], { color: o.glow || col, i: o.i || 0.34, r: o.r || 50, z: 34 }); })); V.pop();
  };
  N.stringLights = (a, b, sag, n) => {
    const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * sag]; M({ amb: 0.8, z: 30, bevel: 1 }); line(Array.from({ length: 13 }, (_, i) => P(i / 12)), { w: 0.24, color: '#1a2248' });
    for (let i = 1; i < n; i++) { const [x, y] = P(i / n); emit(3.6, () => flat(oval(x, y + 6, 3.4, 4.4), '#ffdf9a')); light(x, y + 6, { color: '#ffb860', i: 0.5, r: 26, z: 26 }); }
  };
  N.lantern = (x, y, s, ch) => { M({ amb: 0.8, bevel: 2, z: 30 }); line([[x, y - 26 * s], [x, y - 18 * s]], { w: 0.5 }); flat(box(x - 9 * s, y - 20 * s, 18 * s, 5 * s), '#2a2340'); M({ amb: 0, unlit: true, bevel: 0 }); emit(1.2, () => { flat(oval(x, y, 17 * s, 19 * s), '#ff5a3c'); flat(oval(x, y, 9 * s, 17 * s), '#ff8a54'); for (let i = -2; i <= 2; i++) tube([[x - 15 * s, y + i * 6 * s], [x + 15 * s, y + i * 6 * s]], 0.9 * s, '#c2321f'); if (ch) letters(ch, x - 11 * s, y - 15 * s, { font: '900 $ "BiauKaiTC", "Kaiti TC"', size: 20 * s, color: '#3a0d10', bg: '#ff8a54' }); }); light(x, y, { color: '#ff5a38', i: 1.5 * s, r: 66, z: 44 }); };

  // ------------------------------------------------------------ 植物、貓、外牆零件
  N.leaves = (cx, cy, n, R, seed, cols = ['#2f8a58', '#4fae6a', '#1f6b4c', '#79c274']) => { const r = V.rng(seed); for (let i = 0; i < n; i++) { const a = -2.9 + r() * 2.6, q = R * (0.35 + r() * 0.75), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q, t = a + (r() - 0.5) * 1.2, l = 7 + r() * 9, px = -Math.sin(t) * l * 0.32, py = Math.cos(t) * l * 0.32; flat(`M ${x} ${y} Q ${x + Math.cos(t) * l * 0.5 + px} ${y + Math.sin(t) * l * 0.5 + py} ${x + Math.cos(t) * l} ${y + Math.sin(t) * l} Q ${x + Math.cos(t) * l * 0.5 - px} ${y + Math.sin(t) * l * 0.5 - py} ${x} ${y} Z`, jit(cols[Math.floor(r() * cols.length)], r, 20)); } };
  N.pot = (x, b, s, seed) => { M({ amb: 1.1, bevel: 3, z: 20 }); N.leaves(x, b - 18 * s, 34, 30 * s, seed); M({ amb: 1, cyl: [x, 16 * s], z: 22 }); obj(`M ${x - 14 * s} ${b - 20 * s} L ${x + 14 * s} ${b - 20 * s} L ${x + 10 * s} ${b} L ${x - 10 * s} ${b} Z`, '#b0604a'); };
  N.ivy = (x, y, w, seed, dense = 9) => { const r = V.rng(seed); M({ amb: 1.1, bevel: 3, z: 34 }); for (let i = 0; i < w / 13; i++) { const X = x + i * 13 + r() * 8, n = 2 + r() * r() * dense; for (let j = 0; j < n; j++) N.leaves(X + (r() - 0.5) * 14, y + j * 10 + 8, 4, 11, Math.round(r() * 1e5)); } };
  N.cat = (x, b, s) => { M({ amb: 0.8, bevel: 9, z: 26 }); const p = (a) => a.map(([u, v]) => `${x + u * s} ${b + v * s}`), q = p([[-15, 0], [-20, -18], [-13, -34], [-8, -40], [-12, -46], [-13, -54], [-11, -64], [-4, -57], [5, -57], [12, -64], [14, -54], [13, -46], [9, -40], [15, -32], [21, -16], [16, 0]]); flat(`M ${q[0]} C ${q[1]} ${q[2]} ${q[3]} C ${q[4]} ${q[5]} ${q[6]} L ${q[7]} L ${q[8]} L ${q[9]} C ${q[10]} ${q[11]} ${q[12]} C ${q[13]} ${q[14]} ${q[15]} Z`, '#39405c'); tube(`M ${p([[14, -4]])} C ${p([[34, -2], [40, 16], [30, 30]])}`, 6 * s, '#39405c'); };
  N.aircon = (x, y) => {
    M({ amb: 1.1, bevel: 4, z: 26, gloss: 0.3 }); tube([[x + 10, y + 64], [x + 10, y + 76], [x + 92, y + 76]], 3.4, '#4b5670'); obj(rbox(x, y, 102, 66, 4), '#b9bccb', { tex: { per: 300, len: 34, w: 5, var: 16 } });
    M({ amb: 0.8, bevel: 6, z: 20 }); flat(oval(x + 38, y + 33, 25, 25), '#4a526c'); M({ amb: 1, bevel: 2, z: 28 }); for (let i = 1; i < 5; i++) line(oval(x + 38, y + 33, i * 6, i * 6), { w: 0.2, color: '#9aa3bb' }); for (let i = 0; i < 8; i++) { const a = i * 0.785; line([[x + 38, y + 33], [x + 38 + Math.cos(a) * 25, y + 33 + Math.sin(a) * 25]], { w: 0.18, color: '#9aa3bb' }); } for (let i = 0; i < 6; i++) line([[x + 74, y + 14 + i * 7], [x + 94, y + 14 + i * 7]], { w: 0.24, color: '#5d657e' });
  };
  /** 磚牆；calm(x,y) 為真的地方磚紋收斂（要放文字） */
  N.bricks = (x0, y0, w, h, o = {}) => { M({ amb: 1, bevel: 0, z: 0, gloss: 0.12 }); flat(box(x0 - (x0 ? 0 : 12), y0 - (y0 ? 0 : 12), w + (x0 ? 0 : 24), h + (y0 ? 0 : 24), 0), '#646a8e'); const r = V.rng(o.seed || 21); for (let j = 0, y = y0; y < y0 + h; j++, y += 13) for (let x = x0 - (j % 2 ? 15 : 0); x < x0 + w; x += 30) { const a = Math.max(x0, x + 0.8), b = Math.min(x0 + w, x + 29.2); if (b - a < 4) continue; const calm = o.calm && o.calm(x, y); flat(box(a, y + 0.8, b - a, 11.4, 0.5), jit(calm ? '#6f7499' : r() > 0.87 ? '#6a6f94' : r() > 0.8 ? '#a9aac4' : '#888db0', r, calm ? 8 : 20)); } };
  N.sconce = (x, y, o = {}) => { M({ amb: 1, bevel: 3, z: 30 }); tube(`M ${x} ${y} C ${x} ${y - 16} ${x + 20} ${y - 18} ${x + 22} ${y - 4}`, 3.4, '#3d4866'); obj(`M ${x + 6} ${y + 8} C ${x + 10} ${y - 6} ${x + 34} ${y - 6} ${x + 38} ${y + 8} Z`, '#4f7f86'); emit(4, () => flat(oval(x + 22, y + 10, 11, 4.5), '#ffeab8')); light(x + 22, y + 14, { color: '#ff9d45', i: o.i || 5, r: o.r || 78, z: 36, cone: 0.04 }); };
  /** 亮著的窗，裡面是房間。kind：room（書架）、mail（信件格） */
  N.litWindow = (x, y, w, h, o = {}) => {
    M({ amb: 0, unlit: true, bevel: 0 }); emit(0.82, () => {
      flat(box(x, y, w, h, 0), '#ffca74'); dabs(box(x, y, w, h, 0), '#ffc468', { len: 40, w: 12, per: 420, var: 40, spread: 3, alpha: 0.35 }); flat(box(x, y + h * 0.66, w, h * 0.34, 0), '#d98646'); const r = V.rng(50 + Math.round(x)), bk = ['#b8432f', '#2f6f8c', '#e8d9a8', '#3f8a5f', '#7a4a78'];
      if (o.kind === 'mail') { for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor((w - 20) / 26); i++) { const X = x + 10 + i * 26, Y = y + 14 + j * 24; flat(box(X, Y, 24, 22, 0.3), '#9a5a2e'); flat(box(X + 2, Y + 2, 20, 18, 0.3), '#6d3c1e'); if (r() > 0.3) for (let q = 0; q < 1 + r() * 3; q++) flat(box(X + 4 + q * 5, Y + 6 + r() * 3, 4, 13, 0.3), jit(['#fff3d6', '#f0b8a0', '#a8d0e0'][Math.floor(r() * 3)], r, 14)); } flat(box(x, y + h - 26, w, 6, 0.4), '#8a4c2a'); flat(box(x + w * 0.62, y + h - 46, 34, 20, 0.6), '#c8532f'); flat(box(x + w * 0.62 + 6, y + h - 42, 22, 5, 0.3), '#fff3d6'); }
      else if (o.kind === 'ramen') { for (let i = 0; i < 7; i++) { flat(box(x + 14 + i * 17, y + 10, 12, 44 + (i % 3) * 5, 0.5), '#fff0d0'); for (let q = 0; q < 4; q++) tube([[x + 17 + i * 17, y + 17 + q * 9], [x + 23 + i * 17, y + 17 + q * 9]], 2.4, '#b8432f'); } for (let i = 0; i < 5; i++) { const X = x + 18 + i * 24; flat(box(X, y + h - 40, 8, 22, 0.4), bk[i]); flat(box(X + 2, y + h - 47, 4, 8, 0.3), bk[i]); } flat(box(x, y + h - 18, w, 7, 0.4), '#8a4c2a'); flat(`M ${x + w * 0.62} ${y + h - 18} L ${x + w * 0.62 + 66} ${y + h - 18} L ${x + w * 0.62 + 60} ${y + h - 50} L ${x + w * 0.62 + 6} ${y + h - 50} Z`, '#6a7488'); for (let i = 0; i < 3; i++) tube(`M ${x + w * 0.66 + i * 18} ${y + h - 54} C ${x + w * 0.64 + i * 18} ${y + h - 66} ${x + w * 0.7 + i * 18} ${y + h - 74} ${x + w * 0.67 + i * 18} ${y + h - 90}`, 5, '#fff4dc', { alpha: 0.5 }); }
      else { for (let s = 0; s < 3; s++) { const Y = y + 20 + s * 27; flat(box(x + 10, Y + 20, 78, 3.4, 0.3), '#8a4c2a'); for (let X = x + 13; X < x + 82; ) { const b = 4 + r() * 6, bh = 11 + r() * 8; flat(box(X, Y + 20 - bh, b, bh, 0.3), bk[Math.floor(r() * 5)]); X += b + 1; } } flat(box(x + w * 0.5, y + h * 0.5, 62, 40, 0.6), '#27415c'); flat(box(x + w * 0.5 + 3, y + h * 0.5 + 3, 56, 33, 0.4), '#8fd6ff'); for (let i = 0; i < 4; i++) tube([[x + w * 0.5 + 8, y + h * 0.5 + 9 + i * 7], [x + w * 0.5 + 24 + (i % 3) * 11, y + h * 0.5 + 9 + i * 7]], 2, '#2f6f9c'); flat(box(x + w * 0.4, y + h * 0.5 + 44, 124, 5, 0.3), '#7a3f22'); }
      tube([[x + w * 0.62, y], [x + w * 0.62, y + 24]], 1.6, '#7d4a2a'); flat(`M ${x + w * 0.62 - 17} ${y + 37} C ${x + w * 0.62 - 12} ${y + 20} ${x + w * 0.62 + 12} ${y + 20} ${x + w * 0.62 + 17} ${y + 37} Z`, '#c8532f');
    });
    emit(2.4, () => flat(oval(x + w * 0.62, y + 39, 8, 4), '#fff4d0'));
    if (!o.bare) emit(0.62, () => { for (const s of [0, 1]) { const X = s ? x + w : x, k = s ? -1 : 1; flat(`M ${X} ${y} L ${X + k * 30} ${y} C ${X + k * 17} ${y + h * 0.5} ${X + k * 12} ${y + h * 0.8} ${X + k * 19} ${y + h} L ${X} ${y + h} Z`, '#e9804e'); for (let i = 1; i < 4; i++) tube([[X + k * i * 7, y + 2], [X + k * i * 4.4, y + h - 2]], 1.6, '#a84a2a', { alpha: 0.6 }); } });
    M({ amb: 1, bevel: 4, z: 8, gloss: 0.5 }); for (const X of [x, x + w * 0.5, x + w]) tube([[X, y - 4], [X, y + h + 4]], X === x + w * 0.5 ? 5 : 7, '#54607e'); for (const Y of [y, y + h]) tube([[x - 4, Y], [x + w + 4, Y]], 7, '#54607e');
    if (!o.bare) { M({ amb: 1.1, bevel: 2, z: 24, gloss: 0.7 }); for (let X = x - 12; X <= x + w + 12; X += 15) tube([[X, y - 14], [X, y + h + 20]], 2.2, '#8fa0bd'); for (const Y of [y - 14, y + h * 0.36, y + h * 0.72, y + h + 20]) tube([[x - 15, Y], [x + w + 15, Y]], 2.8, '#8fa0bd'); obj(box(x - 18, y + h + 18, w + 36, 9), '#8a90ac'); [0.1, 0.34, 0.6, 0.86].forEach((t, i) => N.pot(x + w * t, y + h + 19, 0.82 + (i % 2) * 0.2, 60 + i)); }
    light(x + w * 0.5, y + h * 0.5, { color: '#ffb45e', i: 1.5, r: 92, z: 62 }); light(x + w * 0.5, y + h + 30, { color: '#ffab55', i: 1.3, r: 74, z: 40 });
  };
  /** 直式燈箱 */
  N.vsign = (x, y, w, text, bg, glow, fg = '#c2183a', font = '900 $ "Yuanti TC"') => { const h = text.length * (w - 8) + 22; M({ amb: 1, bevel: 5, z: 40 }); obj(rbox(x - 4, y - 4, w + 8, h + 8, 5), '#39405f'); M({ amb: 0, unlit: true, bevel: 0 }); emit(0.95, () => { flat(rbox(x, y, w, h, 4), bg); letters(text, x + w / 2, y + 12, { font, size: w - 14, color: fg, bg, vertical: true, ls: 6 }); }); for (let i = 0; i < text.length; i++) light(x + w / 2, y + 22 + i * (w - 8), { color: glow, i: 0.95, r: 64, z: 50 }); };
  /** 隔壁棟：每 118 一列窗，7 列一個循環，所以可以上下接續 */
  N.neighbor = (x0, x1, top, side, y0, y1) => {
    const col = side < 0 ? '#5f6da0' : '#6a5f8c'; M({ amb: 1, bevel: 0, z: -10 }); const a = Math.max(top, y0); flat(box(x0, a, x1 - x0, y1 - a, 0), col); dabs(box(x0, a, x1 - x0, y1 - a, 0), col, { len: 70, w: 12, per: 1500, ang: 1.5, var: 22, alpha: 0.3 });
    if (top > y0) { M({ amb: 1, bevel: 5, z: 6, gloss: 0.4 }); obj(box(x0 - 6, top - 10, x1 - x0 + 12, 18), '#75809f'); }
    for (let X = x0 + 40, i = 0; X < x1 - 60; X += 96, i++) for (let j = Math.max(0, Math.floor((y0 - top - 44) / 118)), Y = top + 44 + j * 118; Y < y1; Y += 118, j++) {
      const on = (i * 3 + j * 5 + (side > 0 ? 2 : 0)) % 7, hot = on === 1 || on === 4; M({ amb: 0.8, z: -14, bevel: 0, unlit: hot });
      if (hot) { emit(on === 1 ? 0.72 : 0.5, () => { flat(box(X, Y, 54, 66, 0.5), on === 1 ? '#ffc063' : '#7fc4e8'); flat(box(X, Y + 40, 54, 26, 0.5), on === 1 ? '#d8813f' : '#4a86b8'); flat(box(X, Y, 14, 66, 0.5), on === 1 ? '#e07a48' : '#5a9ac8'); }); light(X + 27, Y + 34, { color: on === 1 ? '#ffb05a' : '#7fc8ff', i: 0.7, r: 44, z: 40 }); }
      else { flat(box(X, Y, 54, 66, 0.5), '#26305a'); tube([[X + 8, Y + 50], [X + 34, Y + 10]], 5, '#4a5a90', { alpha: 0.4 }); }
      M({ amb: 1, bevel: 3, z: 4 }); for (const q of [X, X + 27, X + 54]) tube([[q, Y - 2], [q, Y + 68]], 3.6, '#5a6688'); for (const b of [Y, Y + 66]) tube([[X - 3, b], [X + 57, b]], 4.4, '#5a6688');
    }
    M({ amb: 1.1, bevel: 6, z: 24, gloss: 0.7 }); const px = side < 0 ? x1 - 26 : x0 + 130; tube([[px, Math.max(top + 10, y0 - 20)], [px, y1 + 20]], 13, side < 0 ? '#6d7da8' : '#a86a62'); tube([[px + 20, Math.max(top + 60, y0 - 20)], [px + 20, y1 + 20]], 8, side < 0 ? '#5d6c96' : '#94564f'); for (let k = Math.max(0, Math.ceil((y0 - top - 90) / 118)), Y = top + 90 + k * 118; Y < y1; Y += 118) tube([[px - 9, Y], [px + 28, Y]], 5, '#48547a');
  };
  N.alley = (a, b, y0, y1, ph = 0) => { M({ amb: 1, bevel: 0, fog: ['#27347e', 0.42] }); flat(box(a, y0, b - a, y1 - y0, 0), '#34448a'); for (let j = Math.ceil((y0 - 600) / 34), y = 600 + j * 34; y < y1; y += 34, j++) for (let x = a + 8, i = 0; x < b - 16; x += 24, i++) { const k = V.hash(((((j + ph) % 24) + 24) % 24) * 7.3 + i * 3.1 + a); if (k < 0.2) emit(0.9, () => flat(box(x, y, 11, 15, 0.4), k < 0.14 ? '#ffc56b' : '#8fd0ff'), false); } };
})();
