/* 頂樓（滿版 1920×1080；手機 430×620）：雨夜、霓虹招牌、水塔、鐵皮屋、濕地板、貓 */
(function () {
  const { flat, tube, box, rbox, oval } = S, { M, obj, line, emit, light, dabs, jit, polyOf } = N, LN = N.LN;
  const NIGHT = (N.NIGHT = { ambTop: '#3a74e0', ambBot: '#2a5cc8', amb: 0.64, exposure: 0.9, bloom: 0.86 });

  function sky(W, H, clouds) {
    M({ unlit: true, amb: 0 }); const h0 = H / 33;
    emit(1, () => {
      const stops = [[0, '#0b1038'], [0.35, '#141f5e'], [0.62, '#27357f'], [0.82, '#48478f'], [1, '#7a5590']], r = V.rng(4);
      const at = (t) => { let i = 0; while (i < stops.length - 2 && stops[i + 1][0] < t) i++; const [a, c] = stops[i], [b, d] = stops[i + 1], k = V.clamp((t - a) / (b - a)); return '#' + [1, 3, 5].map((q) => Math.round(V.lerp(parseInt(c.slice(q, q + 2), 16), parseInt(d.slice(q, q + 2), 16), k)).toString(16).padStart(2, '0')).join(''); };
      for (let i = 0; i < 34; i++) { const y = i * h0 - 10; flat(`M -20 ${y} C ${W * 0.26} ${y + (r() - 0.5) * 16} ${W * 0.68} ${y + (r() - 0.5) * 16} ${W + 20} ${y} L ${W + 20} ${y + h0 * 2.2} L -20 ${y + h0 * 2.2} Z`, at(i / 33)); }
      for (let i = 0; i < W / 13; i++) { const y = r() * H, x = r() * W; tube([[x, y], [x + 60 + r() * 190, y + (r() - 0.5) * 8]], 4 + r() * 9, jit(at(y / H), r, 16), { alpha: 0.35 }); }
      for (const [cx, cy, s] of clouds) for (let i = 0; i < 80; i++) { const a = r() * 6.28, q = Math.sqrt(r()), x = cx + Math.cos(a) * q * 190 * s, y = cy + Math.sin(a) * q * 34 * s, l = (40 + r() * 90) * s, dn = (y - cy) / (34 * s); tube([[x - l / 2, y], [x, y - 3], [x + l / 2, y + 2]], (9 + r() * 12) * s, dn > 0.25 ? jit('#6a5fa8', r, 22) : jit('#2c3d8c', r, 18), { alpha: 0.2 }); }
      for (let i = 0; i < W / 42; i++) { const x = r() * W, y = r() * H * 0.45; flat(oval(x, y, 0.9 + r(), 0.9 + r()), '#cfd8ff', { alpha: 0.5 + r() * 0.4 }); }
    });
  }
  function city(W, seed, b, hmin, hmax, wmin, wmax, col, fog, fa, lit) {
    const r = V.rng(seed); let x = -20;
    while (x < W + 20) {
      const w = wmin + r() * (wmax - wmin), h = hmin + r() * r() * (hmax - hmin), y = b - h; M({ amb: 1.1, fog: [fog, fa], bevel: 2 });
      flat(`M ${x} ${b + 6} L ${x} ${y} L ${x + w} ${y} L ${x + w} ${b + 6} Z`, jit(col, r, 16)); flat(`M ${x + w * 0.68} ${b + 6} L ${x + w * 0.68} ${y} L ${x + w} ${y} L ${x + w} ${b + 6} Z`, jit('#1d2757', r, 8), { alpha: 0.5 });
      if (r() > 0.45) flat(box(x + w * 0.2, y - 12 - r() * 12, w * 0.3, 26), jit(col, r, 14)); if (r() > 0.55) line([[x + w * 0.7, y], [x + w * 0.7, y - 26 - r() * 30]], { w: 0.3 });
      const cw = lit.cw, ch = lit.ch, tone = r(); for (let j = y + 8; j < b - 4; j += ch) for (let i = x + 5; i < x + w - cw; i += cw) { const k = r(); if (k > lit.p) continue; emit(lit.k * (0.5 + r() * 0.8), () => flat(box(i, j, cw * 0.56, ch * 0.5, 0.4), k < lit.p * 0.62 ? '#ffc56b' : k < lit.p * 0.84 ? '#ffe9b8' : tone > 0.5 ? '#7fd0ff' : '#ff8fa8')); }
      x += w + r() * 5;
    }
  }
  const farSign = (x, y, w, h, col, k = 1.6) => { M({ amb: 0.6, fog: ['#2c3a86', 0.15] }); emit(k, () => { flat(rbox(x, y, w, h, 3), col); for (let i = 0; i < Math.floor(h / w); i++) tube([[x + w * 0.25, y + w * 0.5 + i * w], [x + w * 0.75, y + w * 0.5 + i * w]], w * 0.2, '#fff4ea'); }); };

  const Ls = {
    T: [['M 14 24 L 142 24', 'M 78 26 L 78 190'], 156], u: [['M 23 70 L 23 146 C 23 194 101 194 101 140 L 101 70', 'M 101 140 L 101 190'], 124],
    n: [['M 23 70 L 23 190', 'M 23 122 C 23 68 101 68 101 116 L 101 190'], 124], a: [['M 115 70 L 115 190', 'M 115 131 C 115 60 23 60 23 131 C 23 202 115 202 115 131'], 138], i: [['M 23 74 L 23 190'], 46],
  };
  N.neonName = (x, y, k, deck, bare) => {
    const word = 'Tunai', W1 = [...word].reduce((a, c) => a + Ls[c][1] + 22, -22) * k, n = k > 0.7 ? 8 : 6;
    if (!bare) { M({ amb: 0.9, bevel: 4, gloss: 0.5, z: 8 }); const st = '#4b5a78', top = y + 44 * k, bot = y + 206 * k, q = Math.max(0.6, k); for (let i = 0; i <= n; i++) { const X = x + 4 + ((W1 - 8) * i) / n; tube([[X, top], [X, deck + 14]], 6 * q, st); if (i < n) { const X2 = x + 4 + ((W1 - 8) * (i + 1)) / n; tube([[X, i % 2 ? bot + 8 : deck + 4], [X2, i % 2 ? deck + 4 : bot + 8]], 3.4 * q, '#3d4a68'); tube([[X, i % 2 ? top : bot], [X2, i % 2 ? bot : top]], 2.6 * q, '#323e5c'); } } for (const Y of [top, (top + bot) / 2, bot + 8, (bot + deck) / 2 + 10]) tube([[x - 18 * q, Y], [x + W1 + 18 * q, Y]], 6.5 * q, st); }
    for (const pass of [0, 1]) { let cx = x; for (const ch of word) { const [tubes, w] = Ls[ch]; V.push(); V.translate(cx, y); V.scale(k);
      if (!pass) { M({ amb: 0.9, bevel: 5, gloss: 0.4, z: 16 }); for (const [tw, c] of [[30, '#39405f'], [22, '#2a3050']]) { for (const t of tubes) tube(t, tw, c); if (ch === 'i') tube(oval(23, 26, 16, 16), tw - 4, c); } }
      else { M({ amb: 0.8, z: 30, bevel: 0 }); emit(2.1, () => { for (const t of tubes) { tube(t, 13, '#ff5a2e'); tube(t, 6.4, '#ffdf9a'); } if (ch === 'i') { tube(oval(23, 26, 15, 15), 11, '#ffb02e'); tube(oval(23, 26, 15, 15), 5, '#fff2c4'); } }, true); for (const t of tubes) for (const p of V.resample(polyOf(t), 26)) { const q = V.tp(p[0], p[1]); light(q[0], q[1], { color: '#ff7a3a', i: 0.36, r: 62 * Math.max(0.6, k), z: 46, neon: true }); } }
      V.pop(); cx += (w + 22) * k; } }
    return W1;
  };
  function tank(cx, b, r, h) {
    M({ amb: 1, bevel: 3, z: 10 }); for (const s of [-0.8, -0.28, 0.28, 0.8]) tube([[cx + s * r, b - h * 0.02 - 34], [cx + s * r * 1.06, b]], 4.5, '#3b4668'); tube([[cx - r * 0.8, b - 6], [cx + r * 0.8, b - 30]], 2.6, '#333d5c'); tube([[cx + r * 0.8, b - 6], [cx - r * 0.8, b - 30]], 2.6, '#333d5c');
    M({ amb: 1.1, cyl: [cx, r * 1.02], gloss: 1.5, z: 12 }); const d = `M ${cx - r} ${b - 36} L ${cx - r} ${b - h + r * 0.45} C ${cx - r} ${b - h + 4} ${cx - r * 0.4} ${b - h - 8} ${cx} ${b - h - 8} C ${cx + r * 0.4} ${b - h - 8} ${cx + r} ${b - h + 4} ${cx + r} ${b - h + r * 0.45} L ${cx + r} ${b - 36} C ${cx + r * 0.5} ${b - 29} ${cx - r * 0.5} ${b - 29} ${cx - r} ${b - 36} Z`;
    flat(d, '#a9b6cf'); dabs(d, '#a9b6cf', { ang: 1.57, len: 40, w: 4, var: 22, alpha: 0.35, per: 520 }); line(d); for (let i = 1; i < 6; i++) { const Y = b - 36 - ((h - r * 0.5 - 30) * i) / 6; line([[cx - r, Y], [cx - r * 0.5, Y + 4], [cx + r * 0.5, Y + 4], [cx + r, Y]], { color: '#4a5678', smooth: true }); tube(`M ${cx - r} ${Y + 2} C ${cx - r * 0.5} ${Y + 7} ${cx + r * 0.5} ${Y + 7} ${cx + r} ${Y + 2}`, 1.4, '#c9d4ea', { alpha: 0.5 }); }
    M({ amb: 1, bevel: 3, z: 14 }); obj(box(cx - r * 0.28, b - h - 18, r * 0.56, 12), '#7d8aa8'); tube(`M ${cx + r} ${b - 60} C ${cx + r + 14} ${b - 60} ${cx + r + 14} ${b - 50} ${cx + r + 14} ${b - 40} L ${cx + r + 14} ${b}`, 5, '#6d7a98');
  }
  function shed(x, b, w, h) {
    M({ amb: 1, bevel: 2, z: 4 }); obj(box(x, b - h, w, h), '#5f8f86', { tex: { ang: 1.57, len: 34, w: 5, per: 380, var: 30 } }); for (let i = 7; i < w; i += 8) line([[x + i, b - h + 3], [x + i, b]], { w: 0.2, color: '#1f3a44' });
    M({ amb: 1, bevel: 6, z: 18, gloss: 0.6 }); obj(`M ${x - 14} ${b - h + 10} L ${x + 4} ${b - h - 18} L ${x + w + 10} ${b - h - 18} L ${x + w + 18} ${b - h + 10} Z`, '#4a7f86', { tex: { ang: 1.4, len: 18, w: 4, per: 260 } }); tube([[x - 14, b - h + 11], [x + w + 18, b - h + 11]], 4, '#37586a');
    M({ amb: 0, unlit: true, bevel: 0 }); emit(0.9, () => { flat(box(x + 16, b - h + 30, 52, 38), '#ffd27a'); flat(box(x + 16, b - h + 52, 52, 16), '#f3a552'); flat(box(x + 24, b - h + 46, 8, 18), '#7d4a2a'); flat(box(x + 36, b - h + 50, 18, 14), '#a8582e'); flat(oval(x + 42, b - h + 41, 5, 3.4), '#fff6d8'); }); M({ amb: 1, bevel: 2, z: 10 }); for (const X of [x + 16, x + 42, x + 68]) tube([[X, b - h + 29], [X, b - h + 69]], 2.4, '#2c3f55'); for (const Y of [b - h + 29, b - h + 69]) tube([[x + 14, Y], [x + 70, Y]], 2.8, '#2c3f55'); light(x + 42, b - h + 50, { color: '#ffb35a', i: 1.1, r: 46, z: 44 });
    if (w > 120) { obj(box(x + 86, b - 72, 34, 72), '#3c5570', { tex: { ang: 1.57, per: 200 } }); flat(oval(x + 114, b - 36, 2, 2), '#e8c76a'); emit(3, () => flat(`M ${x + 94} ${b - 82} L ${x + 112} ${b - 82} L ${x + 108} ${b - 76} L ${x + 98} ${b - 76} Z`, '#ffe6a8')); light(x + 103, b - 76, { color: '#ffc06a', i: 2.4, r: 44, z: 30, cone: 0.1 }); }
  }
  function deck(x0, x1, b, f) {
    N.M({ amb: 1.1, floor: b + 6, z: 10, stretch: 4.6 }); const d = `M ${x0 + 14} ${b} L ${x1 - 14} ${b} L ${x1 + 8} ${f} L ${x0 - 8} ${f} Z`; flat(d, '#59648a'); dabs(d, '#59648a', { len: 60, w: 3.5, per: 240, spread: 0.04, var: 26, alpha: 0.4 }); const n = Math.round((x1 - x0) / 47);
    for (let i = 0; i <= n; i++) { const t = i / n; line([[x0 + 14 + (x1 - x0 - 28) * t, b], [x0 - 8 + (x1 - x0 + 16) * t, f]], { w: 0.16, color: '#26305a', taper: [0, 0] }); } for (const y of [0.14, 0.34, 0.61]) line([[x0, b + (f - b) * y], [x1, b + (f - b) * y]], { w: 0.16, color: '#26305a', taper: [0, 0] });
    const r = V.rng(12); for (let i = 0; i < (x1 - x0) / 30; i++) { const x = x0 + r() * (x1 - x0), y = b + 12 + r() * (f - b - 18), s = 3 + r() * 6 * ((y - b) / 40 + 0.4); line(oval(x, y, s, s * 0.32), { w: 0.14, color: '#c8d6ff' }); }
    M({ amb: 1.15, bevel: 5, gloss: 0.5, z: 26 }); obj(box(x0 - 12, f - 2, x1 - x0 + 24, 22, 0.8), '#a9a6ba', { tex: { len: 50, w: 4, per: 260, spread: 0.06 } }); for (let x = x0 + 70; x < x1; x += 104) line([[x, f - 1], [x, f + 19]], { w: 0.2 });
  }
  N.neonCat = (x, y, s) => { M({ amb: 0.9, bevel: 3, z: 8, gloss: 0.4 }); obj(rbox(x - 10, y - 8, 150 * s + 20, 92 * s + 16, 6), '#39405f', { tex: { per: 400 } }); const sw = LIT.sw; LIT.sw = true; N.neon(['M 18 78 C 8 60 14 40 34 34 L 34 16 L 48 27 L 64 27 L 78 16 L 78 34 C 88 38 94 44 96 52', 'M 96 52 C 122 46 138 62 134 80 L 18 80', 'M 134 78 C 150 70 146 48 132 50'], x, y, s, '#18b4ff', '#d8f6ff', { glow: '#22a8ff' }); N.neon(['M 40 46 C 44 50 48 50 52 46', 'M 62 46 C 66 50 70 50 74 46'], x, y, s, '#ff9a4a', '#fff0cc', { w: 5, i: 0.05 }); LIT.sw = sw; };
  N.liftHead = (x) => { M({ amb: 1, bevel: 4, z: 6 }); obj(box(x - 10, 468, 126, 114), '#8f8799', { tex: { per: 420, len: 30 } }); M({ amb: 1.1, bevel: 5, z: 20, gloss: 0.4 }); obj(box(x - 18, 458, 142, 14), '#a9a6ba'); M({ amb: 1, bevel: 3, z: 14 }); obj(box(x + 10, 506, 34, 70), '#4f6484'); emit(3.4, () => flat(oval(x + 27, 498, 8, 4), '#ffeab8')); light(x + 27, 502, { color: '#ffc27a', i: 2.4, r: 46, z: 26, cone: 0.05 }); };
  N.shaft = (x, w, y0, y1) => { M({ amb: 0.8, bevel: 0, z: -8 }); flat(box(x, y0, w, y1 - y0, 0), '#2d4468'); M({ amb: 1.1, bevel: 3, z: 8, gloss: 0.6 }); for (const X of [x + 4, x + w - 4]) tube([[X, y0], [X, y1]], 8, '#6a86a8'); for (const X of [x + 32, x + 72]) tube([[X, y0], [X, y1]], 3.4, '#8aa4c4'); for (let Y = 640 + Math.ceil((y0 - 640) / 118) * 118; Y < y1; Y += 118) tube([[x, Y], [x + w, Y]], 6, '#5f7a9c'); };

  // ------------------------------------------------------------ 桌機
  const X0 = 440, X1 = 1480;
  S.add('top', { w: 1920, h: 1080, wall: '#101845', night: NIGHT }, () => {
    sky(1920, 600, [[330, 120, 1], [1290, 78, 1.15], [1690, 210, 0.9], [760, 226, 0.7]]);
    city(1920, 5, 540, 130, 330, 34, 80, '#4a5aa8', '#4a4f9c', 0.55, { cw: 8, ch: 11, p: 0.2, k: 0.9 }); city(1920, 9, 560, 110, 270, 60, 130, '#36458c', '#333f8a', 0.3, { cw: 13, ch: 18, p: 0.24, k: 1.2 });
    N.alley(340, 450, 520, 1080); N.alley(1470, 1640, 520, 1080);
    farSign(318, 300, 17, 78, '#ff5a6a'); farSign(1182, 372, 14, 60, '#39d0c0', 1.2); farSign(1604, 262, 20, 92, '#ffb04a'); farSign(566, 388, 13, 48, '#5aa8ff', 1.3);
    N.neighbor(-20, 356, 372, -1, 340, 1080); N.neighbor(1626, 1940, 330, 1, 300, 1080); N.vsign(372, 436, 52, '夜食', '#ffe9cf', '#ff8f6a');
    for (const y of [900, 1313]) light(1930, y, { color: '#ff4a3c', i: 2.6, r: 170, z: 90 }); light(-10, 1040, { color: '#2fd0a0', i: 1, r: 120, z: 70 });
    N.liftHead(X1); N.shaft(X1, 104, 580, 1090); deck(X0, X1, 500, 566);
    M({ amb: 1, bevel: 3, z: 2 }); tube([[624, 504], [624, 290]], 4, '#4b5a78'); for (const [f, w] of [[0.98, 34], [0.88, 44], [0.78, 52], [0.68, 38]]) tube([[624 - w / 2, 500 - 210 * f + 3], [624 + w / 2, 500 - 210 * f - 3]], 2.6, '#5d6c90');
    tank(512, 522, 52, 206); tank(598, 512, 40, 158); shed(654, 510, 150, 112); N.neonName(690, 92, 0.98, 500);
    N.stringLights([806, 404], [1440, 372], 34, 15); M({ amb: 1, bevel: 3, z: 12 }); tube([[1440, 512], [1440, 366]], 5, '#4b5a78'); N.pot(1360, 530, 1.25, 71); N.pot(1404, 522, 1, 72); N.pot(1330, 536, 0.9, 73); N.pot(846, 526, 1, 74); light(1380, 494, { color: '#58ffa0', i: 0.5, r: 50, z: 40 });
    N.bricks(X0, 586, 1040, 520, { calm: (x, y) => x > 440 && x < 1004 && y > 690 }); M({ amb: 0.35, bevel: 0 }); flat(box(X0, 587, 1040, 7, 0), '#3a2f52', { alpha: 0.8 });
    N.ivy(1130, 572, 330, 81); N.ivy(452, 574, 90, 83); N.cat(1232, 565, 0.98); N.sconce(650, 640); N.sconce(900, 640); N.litWindow(1052, 676, 216, 128); N.aircon(1330, 660); N.aircon(1330, 768); N.neonCat(1064, 890, 1.15);
    M({ amb: 1.1, bevel: 6, z: 20, gloss: 0.6 }); tube([[1462, 592], [1462, 1090]], 11, '#8d7f95'); for (let Y = 660; Y < 1080; Y += 140) tube([[1454, Y], [1470, Y]], 5, '#5d5570');
  });
  // ------------------------------------------------------------ 手機
  S.add('top-m', { w: 430, h: 560, wall: '#101845', night: NIGHT }, () => {
    sky(430, 460, [[90, 70, 0.5], [360, 150, 0.5]]); city(430, 5, 440, 110, 270, 26, 60, '#4a5aa8', '#4a4f9c', 0.55, { cw: 7, ch: 10, p: 0.2, k: 0.9 }); city(430, 12, 450, 80, 200, 44, 90, '#36458c', '#333f8a', 0.3, { cw: 11, ch: 16, p: 0.24, k: 1.2 }); farSign(12, 250, 12, 60, '#ff5a6a'); farSign(398, 222, 13, 66, '#ffb04a');
    deck(-20, 450, 420, 486); tank(52, 440, 40, 160); shed(104, 432, 112, 96); N.neonName(30, 96, 0.545, 420); N.stringLights([216, 336], [416, 316], 24, 8); M({ amb: 1, bevel: 3, z: 12 }); tube([[416, 434], [416, 310]], 4, '#4b5a78'); N.pot(388, 450, 1.1, 71); N.pot(352, 456, 0.85, 73);
    N.bricks(0, 506, 430, 60); M({ amb: 0.35, bevel: 0 }); flat(box(0, 507, 430, 7, 0), '#3a2f52', { alpha: 0.8 }); N.ivy(250, 492, 180, 81, 5); N.cat(276, 485, 0.86);
  });
})();
