// 用 headless Chrome 跑 p5.brush，把每張圖輸出成：
//   場景（一整層樓）：<id>.avif／.webp 開燈、<id>.off.webp 關燈、<id>.t.webp 筆順
//   小圖（招牌、框、唱片…）：<id>.webp，去背，光暈留在透明度裡
//   src/data/art.json：每張圖的尺寸、筆數、內容雜湊
// 用法：node art/render.mjs                全部
//       node art/render.mjs roof cinema   只畫這幾張（可用開頭比對，例如 sign-）
//       node art/render.mjs --draft roof  只存 PNG 到 art/out/ 看畫面，不記筆順
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const root = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(root, '..', 'public', 'art');
const out = path.join(root, 'out');
fs.mkdirSync(pub, { recursive: true });
fs.mkdirSync(out, { recursive: true });
const args = process.argv.slice(2), draft = args.includes('--draft');
const want = args.filter((a) => !a.startsWith('--'));
const PD = Number(process.env.PD) || 2;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'], protocolTimeout: 900000 });
const base = `http://127.0.0.1:${server.address().port}/index.html`;
async function open(q = '', dpr = PD) {
  const pg = await browser.newPage();
  pg.on('console', (m) => { if (['error', 'warning', 'warn'].includes(m.type()) && !/404/.test(m.text())) console.log('[page]', m.text()); });
  pg.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await pg.setViewport({ width: 1400, height: 1000, deviceScaleFactor: dpr }); // p5.brush 認的是裝置倍率
  await pg.goto(base + q);
  await pg.waitForFunction('window.__ready === true', { timeout: 60000 });
  return pg;
}
const first = await open();
const all = await first.evaluate(() => S.list);
const pds = await first.evaluate(() => Object.fromEntries(S.list.map((i) => [i, S.sprites[i].pd])));
await first.close();
const ids = want.length ? all.filter((id) => want.some((w) => id === w || (w.endsWith('-') && id.startsWith(w)))) : all;
const manifestFile = path.join(root, '..', 'src', 'data', 'art.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};

async function job(id) {
  const t0 = Date.now();
  const pg = await open(`?id=${id}&pd=${PD}`, pds[id] || PD);
  const r = await pg.evaluate((i, pd, q) => S.render(i, pd, q), id, PD, draft);
  const spec = await pg.evaluate((i) => ({ crop: S.sprites[i].crop, single: !!(S.sprites[i].night || {}).single, night: !!S.sprites[i].night }), id);
  await pg.close();
  if (!spec.night) { // 雨：跟底色差多少就有多不透明，顏色固定
    const a = Buffer.from(r.rgba, 'base64'), o = Buffer.alloc(a.length); for (let k = 0; k < a.length; k += 4) { o[k] = 190; o[k + 1] = 212; o[k + 2] = 255; o[k + 3] = a[k + 3] ? Math.min(255, Math.max(0, a[k] - 16) * 2.1) : 0; }
    const z = await sharp(o, { raw: { width: r.w, height: r.h, channels: 4 } }).webp({ quality: 70, effort: 5 }).toFile(path.join(pub, id + '.webp')); manifest[id] = { w: r.cw, h: r.ch0, n: r.strokes, v: createHash('sha1').update(fs.readFileSync(path.join(pub, id + '.webp'))).digest('hex').slice(0, 8) }; console.log(`${id} ${r.strokes} 筆  webp ${Math.round(z.size / 1024)}KB`); return;
  }
  const P = { raw: { width: r.w, height: r.h, channels: r.ch } }, q = r.w / r.cw, kb = (x) => Math.round(x.size / 1024) + 'KB', size = [];
  const cut = (im) => (spec.crop ? im.extract({ left: 0, top: Math.round(spec.crop[0] * q), width: r.w, height: Math.round(spec.crop[1] * q) }) : im);
  const im = (k) => cut(sharp(Buffer.from(r[k], 'base64'), P));
  if (draft) { for (const k of ['on', 'off']) if (r[k]) await im(k).flatten({ background: '#141c48' }).png().toFile(path.join(out, `${id}-${k}.png`)); console.log(`${id} 草稿 ${r.w}×${r.h} ${r.strokes} 筆 ${Date.now() - t0}ms`); return; }
  const W = Math.min(r.w, 2880), f = (x) => path.join(pub, id + x);
  if (spec.single) size.push('webp ' + kb(await im('on').resize({ width: W }).webp({ quality: 80, alphaQuality: 85, effort: 5 }).toFile(f('.webp'))));
  else {
    // 場景：開燈（avif＋webp 備援）、關燈（只在畫的那幾秒出現，一倍解析度就夠）、筆順
    size.push('avif ' + kb(await im('on').resize({ width: W }).avif({ quality: 56, effort: 5 }).toFile(f('.avif'))), 'webp ' + kb(await im('on').resize({ width: W }).webp({ quality: 78, effort: 5 }).toFile(f('.webp'))));
    size.push('關燈 ' + kb(await im('off').resize({ width: r.cw }).webp({ quality: 66, effort: 5 }).toFile(f('.off.webp'))));
    size.push('筆順 ' + kb(await cut(sharp(Buffer.from(r.time, 'base64'), { raw: { width: r.w, height: r.h, channels: 1 } })).resize({ width: Math.min(r.cw, 1440), kernel: 'nearest' }).webp({ quality: 50, effort: 5 }).toFile(f('.t.webp'))));
  }
  const v = createHash('sha1').update(fs.readFileSync(f('.webp'))).digest('hex').slice(0, 8);
  manifest[id] = { w: r.cw, h: spec.crop ? spec.crop[1] : r.ch0, n: r.strokes, v }; // v：內容雜湊，網址帶上它，換圖後舊訪客才會重新下載
  console.log(`${id} ${r.w}×${r.h} ${r.strokes} 筆  ${size.join('、')}  ${Date.now() - t0}ms`);
}
const queue = [...ids];
await Promise.all(Array.from({ length: Number(process.env.JOBS) || 4 }, async () => { while (queue.length) await job(queue.shift()); }));
if (!draft) fs.writeFileSync(manifestFile, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + '\n');
await browser.close();
server.close();
