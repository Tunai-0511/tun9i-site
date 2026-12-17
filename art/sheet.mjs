// 把 art/out/ 的草稿排成一張總覽：node art/sheet.mjs out.png 寬度 id id id…
import sharp from 'sharp'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
const [file, W, ...ids] = process.argv.slice(2); let x = 0, y = 0, rowH = 0; const items = [];
for (const id of ids) {
  const buf = await sharp(path.join(dir, id + '.png')).resize({ width: undefined, height: undefined }).toBuffer(); const m = await sharp(buf).metadata();
  const k = Math.min(1, +W / m.width), w = Math.round(m.width * k), h = Math.round(m.height * k);
  if (x + w > +W) { x = 0; y += rowH + 12; rowH = 0; }
  items.push({ input: await sharp(buf).resize(w, h).toBuffer(), left: x, top: y }); x += w + 12; rowH = Math.max(rowH, h);
}
await sharp({ create: { width: +W, height: y + rowH, channels: 3, background: '#888' } }).composite(items).png().toFile(file);
