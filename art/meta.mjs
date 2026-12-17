// 分享卡與圖示：從頂樓那張場景裁出來。換圖時檔名版號要加一（社群網站會記住舊圖）。
import sharp from 'sharp'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), k = 2880 / 1920;
const cut = (x, y, w, h) => sharp(path.join(pub, 'art', 'top.webp')).extract({ left: Math.round(x * k), top: Math.round(y * k), width: Math.round(w * k), height: Math.round(h * k) });
await cut(404, 36, 1112, 584).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(pub, 'og-image-v6.jpg'));
for (const [n, f] of [[180, 'apple-touch-icon-v4.png'], [180, 'apple-touch-icon.png'], [96, 'favicon-96-v4.png'], [192, 'icon-192-v4.png'], [512, 'icon-512-v4.png']]) await cut(662, 82, 210, 210).resize(n, n).png().toFile(path.join(pub, f));
