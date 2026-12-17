import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// 圖由 art/render.mjs 畫好放在 public/art/，尺寸、筆數與內容雜湊記在 src/data/art.json。
// 這個外掛負責把它們放進網頁：
//   <x-scene id="f7" m="f7-m">…</x-scene>  一整層樓的場景：關燈、開燈、筆順；m 是手機構圖；中間可以放疊在場景上的東西
//   <x-art id="ball-0"></x-art>             去背小圖
//   <x-sign id="f7" alt="…"></x-sign>       招牌（寬螢幕直式、窄螢幕橫式，換語言時由 i18n.js 換圖）
//   CSS 的 art(slab)                        → url("/art/slab.webp?v=雜湊")
const file = path.resolve('src/data/art.json');
const read = () => JSON.parse(fs.readFileSync(file, 'utf8'));
const url = (A, id, ext) => {
  if (!A[id]) throw new Error(`art.json 裡沒有「${id}」，先跑 npm run art ${id}`);
  return `/art/${id}.${ext}?v=${A[id].v}`;
};
const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1], m[2] ?? true]));

const NARROW = '(max-width:1039px)';

function pictures(A, html) {
  html = html.replace(/<x-scene\s+([^>]*)>([\s\S]*?)<\/x-scene>/g, (_, s, inner) => {
    const o = attrs(s), a = A[o.id], m = o.m && A[o.m]; url(A, o.id, 'webp');
    const size = (x) => `width="${x.w}" height="${x.h}"`, lazy = o.eager ? ' fetchpriority="high"' : ' loading="lazy"';
    const pic = (cls, kinds, alt) => `<picture class="${cls}">${m ? kinds.map(([e, t]) => `<source media="${NARROW}" type="${t}" srcset="${url(A, o.m, e)}" ${size(m)}>`).join('') : ''}${kinds.slice(0, -1).map(([e, t]) => `<source type="${t}" srcset="${url(A, o.id, e)}">`).join('')}<img src="${url(A, o.id, kinds.at(-1)[0])}" ${size(a)} alt="${alt || ''}"${alt && o.key ? ` data-i18n-alt="${o.key}"` : ''}${lazy} decoding="async"></picture>`;
    return `<figure class="scene${o.class ? ' ' + o.class : ''}" data-draw="${url(A, o.id, 't.webp')}"${m ? ` data-draw-m="${url(A, o.m, 't.webp')}"` : ''} data-n="${a.n}">${pic('off', [['off.webp', 'image/webp']])}${pic('on', [['avif', 'image/avif'], ['webp', 'image/webp']], o.alt)}${inner}</figure>`;
  });
  html = html.replace(/<x-art\s+([^>]*)><\/x-art>/g, (_, s) => { const o = attrs(s), a = A[o.id]; return `<img class="art${o.class ? ' ' + o.class : ''}" src="${url(A, o.id, 'webp')}" width="${a.w}" height="${a.h}" alt="" loading="lazy" decoding="async">`; });
  html = html.replace(/<x-sign\s+([^>]*)><\/x-sign>/g, (_, s) => {
    const o = attrs(s), v = `sign-${o.id}-zh-v`, h = `sign-${o.id}-zh-h`;
    return `<h2 class="sign" data-sign="${o.id}"><picture><source media="(max-width:1263px)" srcset="${url(A, h, 'webp')}" width="${A[h].w}" height="${A[h].h}"><img src="${url(A, v, 'webp')}" width="${A[v].w}" height="${A[v].h}" alt="${o.alt}" data-i18n-alt="sign.${o.id}" loading="lazy" decoding="async"></picture></h2>`;
  });
  const signs = Object.fromEntries(Object.entries(A).filter(([k]) => k.startsWith('sign-')).map(([k, a]) => [k.slice(5), [a.w, a.h, a.v]]));
  // 一位訪客看得到的筆數：所有圖＋一種語言的直式招牌（手機構圖不重複算）
  const strokes = Object.entries(A).reduce((n, [k, a]) => n + (/-m$/.test(k) || (k.startsWith('sign-') && !k.endsWith('-zh-v')) ? 0 : a.n), 0);
  return html.replace('<!--signs-->', `<script type="application/json" id="signs">${JSON.stringify(signs)}</script>`).replaceAll('%STROKES%', strokes.toLocaleString('en-US'));
}

const art = () => ({
  name: 'tun9i-art',
  enforce: 'pre',
  configureServer(s) { s.watcher.add(file); s.watcher.on('change', (f) => { if (f === file) s.ws.send({ type: 'full-reload' }); }); },
  transform(code, id) { if (/\.css(\?|$)/.test(id)) { const A = read(); return { code: code.replace(/\bart\(([\w-]+)\)/g, (_, k) => `url("${url(A, k, 'webp')}")`), map: null }; } },
  transformIndexHtml: { order: 'pre', handler: (html) => pictures(read(), html) },
});

export default defineConfig({
  plugins: [art()],
  build: { target: 'es2022', assetsInlineLimit: 2048, cssCodeSplit: false },
  server: { port: 5199, strictPort: true },
});
