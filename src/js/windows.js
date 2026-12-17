// 8 樓外牆的窗戶＝過去一年的 GitHub 公開貢獻，一扇窗一天。窗戶是 p5.brush 畫好的 5 級亮度 × 4 種款式。
// GitHub 官方 REST API 沒有貢獻資料（GraphQL 要 token，不能放前端），所以走公開的轉接服務；
// 先用部署時存的快照（src/data/heat.json）把燈點亮，線上資料到了再換。
import art from '../data/art.json';
import snap from '../data/heat.json';
import { t, lang, onLang } from './i18n.js';

const API = 'https://github-contributions-api.jogruber.de/v4/Tunai-0511?y=last';
const KEY = 'tun9i-gh-heat', TTL = 6 * 60 * 60 * 1000;
const CW = 40, CH = 46; // 一格在圖上的大小

const snapshot = () => {
  const t0 = Date.parse(snap.start + 'T00:00Z');
  return snap.counts.split(',').map((c, i) => ({ date: new Date(t0 + i * 864e5).toISOString().slice(0, 10), count: +c, level: +snap.levels[i] }));
};

async function fetchDays() {
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && Date.now() - c.t < TTL) return c.d.contributions; } catch { /* 重抓 */ }
  const r = await fetch(API);
  if (!r.ok) throw new Error(r.status);
  const d = await r.json();
  if (!d?.contributions?.length) throw new Error('empty');
  try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d })); } catch { /* 沒空間就算了 */ }
  return d.contributions;
}

export function initWindows() {
  const cv = document.getElementById('wins'), ctx = cv.getContext('2d'), text = document.getElementById('wins-text'), tip = document.getElementById('wins-tip');
  const sheet = new Image(); sheet.src = `/art/wins.webp?v=${art.wins.v}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let days = snapshot(), weeks = 53, grid = [], cell = 0, lit = 0, seen = false;

  function layout() {
    const w = cv.parentElement.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
    weeks = w < 620 ? 26 : 53;
    cell = w / weeks;
    cv.style.height = `${cell * (CH / CW) * 7}px`;
    cv.width = Math.round(w * dpr); cv.height = Math.round(cell * (CH / CW) * 7 * dpr);
    const pad = new Date(days[0].date + 'T00:00').getDay(), all = [...Array(pad).fill(null), ...days];
    grid = all.slice(Math.max(0, Math.ceil(all.length / 7) - weeks) * 7);
    const n = grid.reduce((s, d) => s + (d ? d.count : 0), 0);
    text.textContent = t('win.text', { w: weeks, n: n.toLocaleString(lang()) });
    paint();
  }
  function paint() {
    if (!sheet.complete || !sheet.naturalWidth) return;
    const k = cv.width / (weeks * CW), s = sheet.naturalWidth / (5 * CW);
    const glow = [];
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (let x = 0; x < weeks; x++) for (let y = 0; y < 7; y++) {
      const d = grid[x * 7 + y];
      if (!d) continue;
      // 燈從左到右一戶一戶亮起來，同一排有快有慢
      const on = d && d.level && lit * (weeks + 8) > x + ((x * 7 + y * 13) % 8) ? d.level : 0, v = (x * 5 + y * 3 + ((x * y) % 3)) % 4;
      ctx.drawImage(sheet, on * CW * s, v * CH * s, CW * s, CH * s, x * CW * k, y * CH * k, CW * k, CH * k);
      if (on) glow.push([(x + 0.5) * CW * k, (y + 0.42) * CH * k, (22 + on * 13) * k, on]);
    }
    // 亮的窗往四周暈開
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, r, on] of glow) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgb(255 150 50 / ${0.1 + on * 0.07})`); g.addColorStop(1, 'rgb(255 120 30 / 0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.globalCompositeOperation = 'source-over';
  }
  function light() {
    if (!seen || lit) return;
    if (calm) { lit = 1; paint(); return; }
    const t0 = performance.now();
    const step = (n) => { lit = Math.min(1, Math.max(0.001, (n - t0) / 1500)); paint(); if (lit < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  sheet.onload = layout;
  layout();
  new ResizeObserver(layout).observe(cv.parentElement);
  onLang(layout);
  new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { io.disconnect(); seen = true; light(); } }, { threshold: 0.3 }).observe(cv);
  fetchDays().then((d) => { days = d; layout(); light(); }).catch(() => { /* 抓不到就留著快照 */ });

  cv.addEventListener('pointermove', (e) => {
    const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / cell), y = Math.floor((e.clientY - b.top) / (cell * (CH / CW))), d = grid[x * 7 + y];
    tip.hidden = !d;
    if (!d) return;
    tip.textContent = t('win.day', { d: new Date(d.date + 'T00:00').toLocaleDateString(document.documentElement.lang, { month: 'long', day: 'numeric' }), n: d.count });
    tip.style.translate = `${Math.min(b.width - 150, Math.max(0, (x + 0.5) * cell - 60))}px ${cv.offsetTop + y * cell * (CH / CW) - 44}px`;
  });
  cv.addEventListener('pointerleave', () => { tip.hidden = true; });
}
