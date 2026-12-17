/* 場景：每層樓一張（桌機 1040 寬、手機 430 寬），頂樓與街道是滿版 1920 寬。
 * sw:true 的場景有兩個版本：關燈（只剩環境光）和開燈，網頁走到那一層才開燈。
 * 圖貼齊樓層底部；上緣由網頁漸淡到牆面色，所以文字變長時樓層可以往上長。 */
(function () {
  const { flat, tube, box, rbox, oval, letters } = S, { M, obj, line, emit, light, dabs } = N;
  const room = (id, w, h, o, draw) => S.add(id, { w, h, wall: '#141c48', key: o.key, night: { ambTop: '#4468d0', ambBot: '#3456bc', amb: 0.62, exposure: 1, bloom: 0.9, sw: true, ...o } }, draw);

  // ------------------------------------------------------------ 7F 放映室
  /** 走道邊的小燈，把牆腳和椅背照暖 */
  const aisle = (x0, x1, y, p) => { for (let x = x0; x < x1; x += p) { M({ amb: 1, bevel: 3, z: 16 }); flat(rbox(x - 11, y - 8, 22, 12, 3), '#4a4468'); emit(2.6, () => flat(box(x - 7, y - 3, 14, 4, 0.3), '#ffd08a')); light(x, y + 4, { color: '#ff9c4a', i: 1.9, r: 62, z: 30 }); } };
  room('f7', 1040, 780, { key: '#0d181d', amb: 0.6 }, () => {
    N.wall(0, 0, 1040, 780, '#5a5688', { tex: { per: 1500, var: 24, alpha: 0.3 } }); N.boards(676, 0, 364, 600, '#54507e', 26); M({ amb: 1, bevel: 4, z: 10 }); obj(box(-4, 584, 1048, 13), '#8a5a50');
    N.screen(26, 26, 0.889); light(346, 220, { color: '#c4d8ff', i: 3, r: 230, z: 150 }); light(346, 560, { color: '#b8ccff', i: 0.8, r: 180, z: 120 });
    aisle(60, 1040, 612, 148); N.exit(946, 548); N.seats(1040, 640);
  });
  room('f7-m', 430, 470, { key: '#0d181d', amb: 0.6 }, () => { N.wall(0, 0, 430, 470, '#5a5688'); N.screen(11, 14, 0.566); light(215, 120, { color: '#c4d8ff', i: 3, r: 160, z: 120 }); light(215, 330, { color: '#b8ccff', i: 1.4, r: 120, z: 90 }); M({ amb: 1, bevel: 4, z: 10 }); obj(box(-4, 316, 438, 9), '#8a5a50'); aisle(50, 430, 336, 110); N.seats(430, 356, 0.72); });

  // ------------------------------------------------------------ 6F 博物館
  const OS = ['haiku', 'reactos', 'serenity', 'linux'];
  room('f6', 1040, 620, { amb: 0.46 }, () => {
    N.wall(0, 0, 1040, 560, '#7478a4', { tex: { per: 1300, var: 22, alpha: 0.3 } }); M({ amb: 1, bevel: 4, z: 10 }); obj(box(-4, 538, 1048, 14), '#a08a84'); M({ amb: 1, bevel: 3, z: 20 }); tube([[0, 148], [1040, 148]], 5, '#39436a');
    OS.forEach((k, i) => N.spot(86 + i * 250 + (i > 1 ? 40 : 60), 166, 152 + i * 246, 400, { w: 230, i: 11, r: 190, col: '#ffbe7a' }));
    OS.forEach((k, i) => light(152 + i * 246, 300, { color: '#ffb46a', i: 0.45, r: 110, z: 90 }));
    N.floor(0, 552, 1040, 70, '#7a7288', { tiles: 88, stretch: 3 });
    OS.forEach((k, i) => { V.push(); V.translate(37 + i * 246, 226); N.os[k](); V.pop(); });
  });
  room('f6-m', 430, 760, { amb: 0.46 }, () => {
    N.wall(0, 0, 430, 760, '#7478a4', { tex: { per: 1300, var: 22, alpha: 0.3 } });
    for (const j of [0, 1]) { const y = j * 366; N.floor(0, y + 342, 430, 40, '#7a7288', { tiles: 60, stretch: 4 }); [0, 1].forEach((i) => { N.spot(100 + i * 230, y + 26, 110 + i * 210, y + 200, { w: 190, i: 11, r: 170, col: '#ffbe7a' }); light(110 + i * 210, y + 110, { color: '#ffb46a', i: 0.4, r: 100, z: 90 }); V.push(); V.translate(4 + i * 208, y + 18); V.scale(0.95); N.os[OS[j * 2 + i]](); V.pop(); }); }
  });

  // ------------------------------------------------------------ 5F 補習班
  room('f5', 1040, 860, { amb: 0.66 }, () => {
    N.wall(0, 0, 1040, 784, '#a8a88e', { tex: { per: 1300, var: 22, alpha: 0.3 } }); M({ amb: 1, bevel: 0, z: 2 }); flat(box(0, 550, 1040, 232, 0), '#5f9080'); dabs(box(0, 550, 1040, 232, 0), '#5f9080', { w: 14, len: 70 }); M({ amb: 1, bevel: 3, z: 8 }); tube([[0, 550], [1040, 550]], 5, '#8aa89c');
    N.tubeLamp(150, 40, 300, { cord: 60, glow: '#f0ffe0', i: 0.36, r: 210 }); N.tubeLamp(640, 40, 260, { cord: 60, glow: '#f0ffe0', i: 0.4, r: 210 });
    for (const x of [140, 400, 660, 920]) light(x, 580, { color: '#ffcf8a', i: 0.6, r: 120, z: 90 });
    N.floor(0, 780, 1040, 80, '#98a09a', { tiles: 74, stretch: 2.6 });
    N.clock(676, 600, 30); N.fan(930, 546, 0.72);
    [22, 280, 538, 796].forEach((x, i) => N.deskRow(x, 632, 1.06, 41 + i * 7));
  });
  room('f5-m', 430, 330, { amb: 0.66 }, () => { N.wall(0, 0, 430, 270, '#b4b296'); M({ amb: 1, bevel: 0 }); flat(box(0, 90, 430, 190, 0), '#5f9080'); M({ amb: 1, bevel: 3, z: 8 }); tube([[0, 90], [430, 90]], 5, '#8aa89c'); for (let i = 0; i < 5; i++) light(40 + i * 90, -20, { color: '#fff0c0', i: 0.42, r: 160, z: 90 }); N.floor(0, 262, 430, 68, '#98a09a', { tiles: 60 }); N.deskRow(14, 112, 0.94, 41); N.deskRow(226, 112, 0.94, 55); });

  // ------------------------------------------------------------ 3F 工作室
  const ledStrip = (x0, x1, y, col, i = 0.9) => { M({ amb: 0, unlit: true, bevel: 0 }); emit(1.6, () => tube([[x0, y], [x1, y]], 4, col)); for (let x = x0 + 20; x < x1; x += 60) light(x, y + 4, { color: col, i, r: 78, z: 24 }); };
  const poster = (x, y, w, h, bg, fn) => { M({ amb: 1, bevel: 2, z: 8 }); flat(box(x, y, w, h, 0.8), bg); fn(x, y, w, h); for (const [a, b] of [[-5, -5], [w - 11, -5]]) flat(box(x + a, y + b, 16, 9, 0.8), '#c8c4d8', { alpha: 0.7 }); };
  const waves = (x, y, w, h) => { for (let i = 0; i < 5; i++) tube(Array.from({ length: 20 }, (_, k) => [x + 8 + (k * (w - 16)) / 19, y + h * 0.5 + Math.sin(k * 0.55 + i * 0.6) * (6 + i * 6) * Math.sin((k / 19) * Math.PI)]), 2, ['#ff8a5a', '#ffd870', '#5ad0c0', '#6a9aff', '#ff7ab0'][i]); };
  const hole = (x, y, w, h) => { flat(oval(x + w / 2, y + h / 2, w * 0.2, w * 0.2), '#10142e'); tube(oval(x + w / 2, y + h / 2, w * 0.25, w * 0.25), 4, '#ffb85a'); tube(`M ${x + 6} ${y + h / 2 + 6} C ${x + w * 0.3} ${y + h / 2 - 6} ${x + w * 0.7} ${y + h / 2 + 12} ${x + w - 6} ${y + h / 2 - 4}`, 4, '#ffd9a0'); };
  room('f3', 1040, 900, { amb: 0.58 }, () => {
    N.wall(0, 0, 1040, 600, '#666a98', { tex: { per: 1300, var: 22, alpha: 0.3 } });
    N.cityWindow(510, 62, 330, 190, { panes: 3 }); N.ivy(500, 40, 60, 5, 12); N.ivy(812, 40, 50, 6, 14);
    poster(884, 66, 62, 88, '#d8d0c0', waves); poster(958, 82, 54, 72, '#8a5a78', hole);
    N.neon(['M 8 30 L 26 14 M 8 30 L 26 46', 'M 8 30 L 26 46', 'M 58 8 L 40 52', 'M 72 14 L 90 30', 'M 90 30 L 72 46'], 872, 210, 1.15, '#ff3f9a', '#ffe0f0', { i: 0.5, r: 60 });
    N.boards(0, 596, 1040, 306, '#6a5878', 52); M({ amb: 1, bevel: 5, z: 12, gloss: 0.4 }); obj(box(-4, 588, 1048, 13), '#8a7090');
    N.desk(392, 208, 0.9); N.pendant(452, 150, { cord: 160, i: 5, r: 130, shade: '#b8604a', beam: 260, bi: 0.035 });
    light(700, 470, { color: '#5aa8ff', i: 0.9, r: 120, z: 60 }); light(230, 380, { color: '#ffa860', i: 0.8, r: 190, z: 110 });
  });
  room('f3-m', 430, 460, { amb: 0.58 }, () => { N.wall(0, 0, 430, 440, '#666a98'); N.cityWindow(96, 40, 236, 130, { panes: 3, seed: 4 }); N.neon(['M 8 30 L 26 14', 'M 8 30 L 26 46', 'M 58 8 L 40 52', 'M 72 14 L 90 30', 'M 90 30 L 72 46'], 342, 60, 0.74, '#ff3f9a', '#ffe0f0', { i: 0.5, r: 46 }); N.boards(0, 400, 430, 60, '#6a5878', 40); N.desk(12, 146, 0.59); N.pendant(50, 96, { cord: 120, s: 0.8, i: 4.6, r: 110, shade: '#b8604a' }); });

  // ------------------------------------------------------------ 2F 遊戲唱片行
  room('f2', 1040, 780, { amb: 0.56 }, () => {
    N.wall(0, 0, 1040, 712, '#6a5f98', { tex: { per: 1300, var: 24, alpha: 0.3 } });
    ledStrip(16, 1024, 18, '#ff4fb0', 1.1); ledStrip(16, 1024, 700, '#3fd0ff', 0.5);
    M({ amb: 1, bevel: 4, z: 10 }); obj(box(-4, 692, 1048, 14), '#5a5690');
    N.floor(0, 708, 1040, 72, '#6a6090', { tiles: 78, stretch: 3.2 });
    N.claw(36, 152, 1); for (const x of [470, 640, 810, 960]) { light(x, 410, { color: '#ffb870', i: 1.5, r: 92, z: 50 }); }
    M({ amb: 1, bevel: 3, z: 20 }); tube([[392, 392], [1006, 392]], 5, '#4a4a78'); for (const x of [440, 570, 700, 830, 960]) { flat(rbox(x - 9, 392, 18, 12, 3), '#5a5a88'); emit(3, () => flat(oval(x, 406, 6, 2.6), '#ffe8c0')); light(x, 408, { color: '#ffb060', i: 2.6, r: 66, z: 26, cone: 0.1 }); }
  });
  room('f2-m', 430, 620, { amb: 0.56 }, () => { N.wall(0, 0, 430, 560, '#6a5f98'); for (let x = 20; x < 430; x += 60) light(x, -20, { color: '#ff4fb0', i: 1, r: 100, z: 40 }); N.floor(0, 552, 430, 68, '#6a6090', { tiles: 60, stretch: 3.2 }); N.claw(76, 24, 0.95); });

  // ------------------------------------------------------------ 1F 街道（滿版）
  const X0 = 440, X1 = 1480;
  const street = (o) => {
    const { G, H } = o; // G＝人行道後緣
    N.mailbox(o.mail[0], G - 226, '#2a8a62', '#0f4530', '平信'); N.mailbox(o.mail[0] + 128, G - 226, '#c8403c', '#a12a20', '限時');
    N.pendant(o.mail[0] + 122, G - 372, { cord: 40, i: 6, r: 130, shade: '#b8604a', beam: 330, bi: 0.05 });
  };
  const wet = (x, y, w, h) => { N.floor(x, y, w, h, '#4a5274', { tiles: 0, stretch: 3.1, lift: 0 }); const r = V.rng(7); for (let i = 0; i < w / 26; i++) { const X = x + r() * w, Y = y + 14 + r() * (h - 24), s = 5 + r() * 12; line(oval(X, Y, s, s * 0.26), { w: 0.16, color: '#c8d6ff' }); } };
  room('f1', 1920, 800, { amb: 0.6, sw: false }, () => {
    const G = 640, H = 800;
    N.alley(330, 470, 0, 700, 3); N.alley(1470, 1660, 0, 700, 9);
    N.neighbor(-20, 356, -455, -1, 0, 330); N.neighbor(1626, 1940, -497, 1, 0, 330);
    // 左邊：麵攤
    N.wall(-20, 330, 376, 330, '#5a5078'); N.awning(-10, 336, 366, 40, '#b8404a', '#d8d4cc'); N.litWindow(60, 420, 240, 130, { bare: true, kind: 'ramen' }); M({ amb: 1, bevel: 4, z: 30 }); obj(box(40, 552, 290, 14), '#8a5a3a'); N.boards(40, 566, 290, 74, '#7a4c3c', 30); N.lantern(36, 424, 1.1, '麵'); N.lantern(322, 424, 1.1, '麵');
    // 右邊：拉下鐵門的店、紅燈
    N.wall(1626, 330, 314, 330, '#6a4f78'); N.shutter(1660, 420, 230, 222); N.vsign(1640, 350, 46, '藥局', '#e8fff2', '#5affb0', '#1c8a5c'); light(1900, 420, { color: '#ff4a5c', i: 2.6, r: 150, z: 90 }); light(1780, 720, { color: '#ff4a6a', i: 1, r: 120, z: 60 });
    // 本棟一樓
    N.bricks(X0, 0, X1 - X0, G, { seed: 31, calm: (x, y) => y > 30 && y < 230 }); M({ amb: 1, bevel: 6, z: 20 }); for (const x of [X0, 944, X1 - 34]) obj(box(x, 0, 34, G), '#7a80a4', { tex: { ang: 1.57, per: 700, len: 50 } });
    N.litWindow(500, 268, 214, 112, { bare: true, kind: 'mail' }); N.awning(484, 236, 246, 26, '#2f7f6a', '#d8d4cc');
    N.shutter(1000, 268, 320, G - 268, { paper: [104, 80] }); N.pendant(1160, 250, { cord: 14, i: 5, r: 120, shade: '#4f7f86' });
    N.vending(1338, 424, 0.97);
    M({ amb: 1, bevel: 0, z: 6 }); N.floor(-10, G, 1940, 46, '#7a80a0', { tiles: 88, stretch: 4, lift: 0 }); M({ amb: 1, bevel: 4, z: 30 }); flat(box(-10, G + 44, 1940, 9, 0.4), '#8a90ae');
    wet(-10, G + 53, 1940, H - G - 53);
    street({ G: G + 12, H, mail: [512] });
    N.scooter(1010, G - 168, 0.98); N.pot(470, G + 14, 1.3, 95); N.pot(926, G + 16, 1.5, 96); N.ivy(X0 + 4, 4, 70, 97, 14);
    LIT.sw = true; N.neon(['M 10 22 L 34 22 L 34 8 L 62 30 L 34 52 L 34 38 L 10 38 Z'], 742, 296, 1.1, '#2fe0c0', '#e0fff8', { i: 0.4, r: 50 }); LIT.sw = false;
  });
  room('f1-m', 430, 560, { amb: 0.6, sw: false }, () => { const G = 420; N.bricks(0, 0, 430, G, { seed: 31 }); N.litWindow(60, 60, 176, 96, { bare: true, kind: 'mail' }); N.awning(46, 32, 206, 24, '#2f7f6a', '#d8d4cc'); N.vending(296, 214, 0.94); N.floor(0, G, 430, 40, '#7a80a0', { tiles: 60, stretch: 4, lift: 0 }); M({ amb: 1, bevel: 4, z: 30 }); flat(box(0, G + 38, 430, 8, 0.4), '#8a90ae'); wet(0, G + 46, 430, 94); street({ G: G + 10, mail: [26] }); });
  room('f1b-m', 430, 400, { amb: 0.6, sw: false }, () => { const G = 290; N.bricks(0, 0, 430, G, { seed: 33 }); N.shutter(30, 20, 290, G - 20, { paper: [88, 66] }); N.pendant(180, 6, { cord: 14, i: 4.4, r: 110, shade: '#4f7f86' }); N.floor(0, G, 430, 40, '#7a80a0', { tiles: 60, stretch: 4, lift: 0 }); M({ amb: 1, bevel: 4, z: 30 }); flat(box(0, G + 38, 430, 8, 0.4), '#8a90ae'); wet(0, G + 46, 430, 66); N.scooter(130, G - 160, 0.92); light(400, 120, { color: '#ff5a6a', i: 1.8, r: 100, z: 60 }); });

  // ------------------------------------------------------------ B1 倉庫
  room('b1', 1040, 760, { amb: 0.5 }, () => {
    N.wall(0, 0, 1040, 700, '#7a84a0', { tex: { per: 900, var: 26, alpha: 0.35 } }); M({ amb: 1, bevel: 0 }); const r = V.rng(14); for (let i = 0; i < 18; i++) { const x = r() * 1040, y = 90 + r() * 300; tube([[x, y], [x + 3, y + 70 + r() * 200]], 8 + r() * 14, '#2c3866', { alpha: 0.16 }); }
    N.pipes(1040, 6); N.pendant(868, 176, { cord: 110, s: 1.2, i: 8.5, r: 230, shade: '#5a6890', col: '#ffac55', beam: 420, bi: 0.06 }); N.pendant(300, 130, { cord: 70, s: 1, i: 6, r: 200, shade: '#5a6890', col: '#ffac55' });
    M({ amb: 1, bevel: 4, z: 10 }); obj(box(-4, 684, 1048, 14), '#6a7496'); N.floor(0, 698, 1040, 62, '#6a7290', { tiles: 0, stretch: 3 });
  });
  room('b1-m', 430, 260, { amb: 0.5 }, () => { N.wall(0, 0, 430, 260, '#7a84a0'); N.pipes(430, 6); N.pendant(330, 130, { cord: 60, i: 7, r: 170, shade: '#5a6890', col: '#ffac55', beam: 200, bi: 0.05 }); });
})();
