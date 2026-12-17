/* lit.js — 夜景打光。
 * 先用 p5.brush 把東西的「固有色」畫好，畫的時候順手標記每個像素是什麼材質；畫完再算光：
 *   顏色 = 固有色 ×（環境光 + 每盞燈）+ 自己發光的部分 → 濕地面倒影 → 光暈 → 色調映射
 * 沒有任何 3D 模型，立體感來自材質標記：圓柱知道自己是圓的、邊緣知道自己有厚度、地面知道自己朝上。
 */
(function () {
  const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  const rgb = (h) => [1, 3, 5].map((i) => lin[parseInt(h.slice(i, i + 2), 16)]);
  const T = (window.LIT = { mats: [], cur: 0, em: 0, grp: 0, lights: [], beams: [], sw: false });

  /** 接下來畫的東西是什麼材質。cyl:[中心x, 半徑]＝直立圓柱；bevel＝邊緣厚度；floor＝朝上的濕地面；z＝離鏡頭多近；amb＝吃多少環境光；fog:[顏色, 比例] */
  T.mat = (o = {}) => { T.mats.push({ z: 0, bevel: 3, amb: 1, gloss: 0, ...o, fogc: o.fog && rgb(o.fog[0]), foga: o.fog ? o.fog[1] : 0 }); T.cur = T.mats.length - 1; };
  /** fn 裡畫的東西自己會發光。k＝亮度；neon＝要通電才亮的那一組 */
  T.emit = (k, fn, neon = T.sw) => { const a = T.em, g = T.grp; T.em = k; T.grp = neon ? 1 : 0; fn(); T.em = a; T.grp = g; };
  T.light = (x, y, o) => T.lights.push({ x, y, z: 60, r: 90, i: 1, neon: T.sw, dir: [0, 1], ...o, c: rgb(o.color) });
  /** 空氣裡看得見的光束：從 (x0,y0) 寬 w0 到 (x1,y1) 寬 w1 */
  T.beam = (x0, y0, w0, x1, y1, w1, color, i, neon = T.sw) => T.beams.push({ x0, y0, w0, x1, y1, w1, c: rgb(color), i, neon });
  // sw：這個場景的燈預設都歸開關管（走到那一層才亮）
  T.reset = (sw = false) => { T.mats = []; T.lights = []; T.beams = []; T.sw = sw; T.em = 0; T.grp = 0; T.mat({ amb: 1 }); };

  function blur(src, w, h, r) { // 三次方框模糊 ≈ 高斯
    const tmp = new Float32Array(src.length); let a = src, b = tmp;
    for (let n = 0; n < 3; n++) {
      for (let c = 0; c < 3; c++) for (let y = 0; y < h; y++) { let s = 0; const at = (x) => a[(y * w + Math.min(w - 1, Math.max(0, x))) * 3 + c]; for (let x = -r; x <= r; x++) s += at(x); for (let x = 0; x < w; x++) { b[(y * w + x) * 3 + c] = s / (2 * r + 1); s += at(x + r + 1) - at(x - r); } }
      [a, b] = [b, a];
      for (let c = 0; c < 3; c++) for (let x = 0; x < w; x++) { let s = 0; const at = (y) => a[(Math.min(h - 1, Math.max(0, y)) * w + x) * 3 + c]; for (let y = -r; y <= r; y++) s += at(y); for (let y = 0; y < h; y++) { b[(y * w + x) * 3 + c] = s / (2 * r + 1); s += at(y + r + 1) - at(y - r); } }
      [a, b] = [b, a];
    }
    return a;
  }

  /** R：kit.js 的記錄（px 固有色、mid 材質、emi 發光、grp 哪一組）。opt：ambTop/ambBot 環境光、exposure、neon 是否通電 */
  T.compose = function (R, opt, on) {
    const { W, H, pd, px, mid, emi, grp, ev } = R, cut = opt.alpha, N = W * H, hdr = new Float32Array(N * 3), M = T.mats;
    const lights = T.lights.filter((l) => on || !l.neon).map((l) => ({ ...l, x: l.x * pd, y: l.y * pd, z: l.z * pd, rr: 1 / (l.r * pd * l.r * pd) }));
    // 到材質邊界的距離（邊緣厚度用）
    const D = new Float32Array(N).fill(99);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if ((x + 1 < W && mid[k + 1] !== mid[k]) || (y + 1 < H && mid[k + W] !== mid[k]) || (x && mid[k - 1] !== mid[k]) || (y && mid[k - W] !== mid[k])) D[k] = 0; }
    for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; D[k] = Math.min(D[k], D[k - 1] + 1, D[k - W] + 1, D[k - W - 1] + 1.4, D[k - W + 1] + 1.4); }
    for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const k = y * W + x; D[k] = Math.min(D[k], D[k + 1] + 1, D[k + W] + 1, D[k + W + 1] + 1.4, D[k + W - 1] + 1.4); }
    // 把距離場抹勻，邊緣是柔的轉折，不是刀切的浮雕
    const D2 = new Float32Array(N), br2 = Math.max(1, Math.round(pd * 0.9)); for (let n = 0; n < 2; n++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let i = -br2; i <= br2; i++) { const X = x + i; if (X >= 0 && X < W) { s += Math.min(60, D[y * W + X]); c++; } } D2[y * W + x] = s / c; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let i = -br2; i <= br2; i++) { const Y = y + i; if (Y >= 0 && Y < H) { s += D2[Y * W + x]; c++; } } D[y * W + x] = s / c; } }
    const aT = rgb(opt.ambTop), aB = rgb(opt.ambBot), ai = opt.amb || 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (cut && ev[k] < 0) continue; // 去背的小圖：沒畫到的地方只留光暈
      const m = M[mid[k]], o = k * 3, r = lin[px[o]], g = lin[px[o + 1]], b = lin[px[o + 2]];
      const ek = grp[k] && !on ? 0 : emi[k];
      let nx = 0, ny = 0, nz = 1;
      if (m.floor) { ny = -0.94; nz = 0.34; }
      else if (m.cyl) { nx = Math.max(-0.98, Math.min(0.98, (x / pd - m.cyl[0]) / m.cyl[1])); nz = Math.sqrt(1 - nx * nx); }
      else if (m.bevel && D[k] < m.bevel * pd) { const i = x > 0 && x < W - 1 && y > 0 && y < H - 1, s = 1 - D[k] / (m.bevel * pd); if (i) { const e = 0.62 * s * s * (3 - 2 * s); nx = (D[k - 1] - D[k + 1]) * e; ny = (D[k - W] - D[k + W]) * e; } const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l; nz = 1 / l; }
      const t = y / H, up = 0.75 - ny * 0.35; // 天光從上面來
      let R0 = (aT[0] + (aB[0] - aT[0]) * t) * ai * m.amb * up, G0 = (aT[1] + (aB[1] - aT[1]) * t) * ai * m.amb * up, B0 = (aT[2] + (aB[2] - aT[2]) * t) * ai * m.amb * up;
      if (!m.unlit) for (const l of lights) {
        const dx = l.x - x, dy = l.y - y, dz = l.z - m.z * pd, d2 = dx * dx + dy * dy + dz * dz, q = d2 * l.rr; if (q > 60) continue;
        const inv = 1 / Math.sqrt(d2 + 1), nl = (nx * dx + ny * dy + nz * dz) * inv, w = Math.max(0, (nl + 0.25) / 1.25);
        let f = (l.i * w) / (1 + q);
        if (l.cone) { const c = Math.max(0, -(dx * l.dir[0] + dy * l.dir[1]) * inv); f *= Math.max(0, (c - l.cone) / (1 - l.cone)); } // 往下照的燈
        if (m.gloss) { const hx = dx * inv, hy = dy * inv, hz = dz * inv + 1, hl = Math.hypot(hx, hy, hz), nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl); f += (l.i * m.gloss * Math.pow(nh, 24)) / (1 + q); }
        R0 += l.c[0] * f; G0 += l.c[1] * f; B0 += l.c[2] * f;
      }
      R0 = r * R0 + r * ek; G0 = g * G0 + g * ek; B0 = b * B0 + b * ek;
      if (m.foga) { R0 += (m.fogc[0] - R0) * m.foga; G0 += (m.fogc[1] - G0) * m.foga; B0 += (m.fogc[2] - B0) * m.foga; if (ek) { R0 += r * ek * 0.6; G0 += g * ek * 0.6; B0 += b * ek * 0.6; } }
      hdr[o] = R0; hdr[o + 1] = G0; hdr[o + 2] = B0;
    }
    // 濕地面：上下顛倒取樣，越遠越糊，積水的地方更亮
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, m = M[mid[k]]; if (!m.floor || emi[k] > 0.5) continue;
      const base = m.floor * pd, dy = Math.max(1, y - base), X = x / pd, Y = y / pd;
      const pud = V.smooth(0.42, 0.62, V.noise2(X / 74, Y / 13) * 0.65 + V.noise2(X / 21, Y / 5 + 9) * 0.35), F = 0.16 + 0.62 * pud, wob = (V.noise2(X / 9, Y / 2.1) - 0.5) * (14 - 9 * pud) * pd;
      let r = 0, g = 0, b = 0, n = 0;
      for (let s = 0; s < 14; s++) {
        const yy = Math.round(base - dy * (m.stretch || 3.4) * (0.55 + s * 0.07) - s * (1 - pud) * 5 * pd), xx = Math.round(x + wob * (0.5 + s * 0.08) + (V.hash(k * 0.37 + s) - 0.5) * (9 - 6 * pud) * pd);
        if (yy < 0 || xx < 0 || xx >= W) continue; const q = (yy * W + xx) * 3; r += hdr[q]; g += hdr[q + 1]; b += hdr[q + 2]; n++;
      }
      if (n) { const o = k * 3; hdr[o] = hdr[o] * (1 - F * 0.5) + (r / n) * F; hdr[o + 1] = hdr[o + 1] * (1 - F * 0.5) + (g / n) * F; hdr[o + 2] = hdr[o + 2] * (1 - F * 0.5) + (b / n) * F; }
    }
    for (const b of T.beams) if (on || !b.neon) {
      const ax = b.x1 - b.x0, ay = b.y1 - b.y0, L = Math.hypot(ax, ay), ux = ax / L, uy = ay / L;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const qx = x / pd - b.x0, qy = y / pd - b.y0, t = (qx * ux + qy * uy) / L; if (t < 0 || t > 1) continue;
        const d = Math.abs(qx * uy - qy * ux) / ((b.w0 + (b.w1 - b.w0) * t) / 2); if (d > 1.5) continue;
        const f = b.i * Math.exp(-d * d * 2.4) * (1 - t * 0.75) * Math.min(1, t * 14) * Math.min(1, (1 - t) * 5), o = (y * W + x) * 3;
        hdr[o] += b.c[0] * f; hdr[o + 1] += b.c[1] * f; hdr[o + 2] += b.c[2] * f;
      }
    }
    // 光暈：只取亮的部分，三種大小
    const q = 4, w = Math.ceil(W / q), h = Math.ceil(H / q), br = new Float32Array(w * h * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 3, p = (((y / q) | 0) * w + ((x / q) | 0)) * 3, mx = Math.max(hdr[o], hdr[o + 1], hdr[o + 2]), k = Math.max(0, mx - 0.55) / (mx + 1e-4) / (q * q); br[p] += Math.min(6, hdr[o]) * k; br[p + 1] += Math.min(6, hdr[o + 1]) * k; br[p + 2] += Math.min(6, hdr[o + 2]) * k; }
    const s = pd / q, bl = [[4, 0.55], [17, 0.42], [62, 0.5]].map(([r, a]) => [blur(br.slice(), w, h, Math.max(1, Math.round(r * s))), a * (opt.bloom || 1)]);
    const ch = cut ? 4 : 3, out = new Uint8Array(N * ch), ex = opt.exposure || 1;
    const aces = (x) => { x *= ex; return Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14))); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3, fx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / q - 0.5)), fy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / q - 0.5)), ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, a = (iy * w + ix) * 3;
      const gr = (V.hash(o * 0.731) - 0.5) * 2.4;
      for (let c = 0; c < 3; c++) {
        let L = hdr[o + c];
        for (const [B, k] of bl) L += k * ((B[a + c] * (1 - u) + B[a + 3 + c] * u) * (1 - v) + (B[a + w * 3 + c] * (1 - u) + B[a + w * 3 + 3 + c] * u) * v);
        const t = aces(L); out[(y * W + x) * ch + c] = Math.max(0, Math.min(255, 255 * (t <= 0.0031308 ? t * 12.92 : 1.055 * Math.pow(t, 1 / 2.4) - 0.055) + (cut ? 0 : gr)));
      }
      if (cut) { // 光暈的部分：亮度當不透明度，疊在暗的背景上就像加光
        const k = y * W + x, q = k * 4; if (ev[k] >= 0) out[q + 3] = 255; else { const mx = Math.max(out[q], out[q + 1], out[q + 2]); const ed = V.smooth(0, 26 * pd, Math.min(x, y, W - 1 - x, H - 1 - y)); out[q + 3] = mx < 6 ? 0 : mx * ed; if (mx) for (let c = 0; c < 3; c++) out[q + c] = Math.min(255, (out[q + c] * 255) / mx); }
      }
    }
    return out;
  };
})();
