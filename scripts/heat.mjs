// 存一份過去一年的 GitHub 公開貢獻，當作 8 樓窗戶的底：第三方服務慢或掛掉時，窗戶不會整排暗著。
// deploy 前會自動跑；抓不到就沿用上一份。
import fs from 'node:fs';
const file = new URL('../src/data/heat.json', import.meta.url);
try {
  const r = await fetch('https://github-contributions-api.jogruber.de/v4/Tunai-0511?y=last', { signal: AbortSignal.timeout(20000) });
  const { contributions: d } = await r.json();
  if (!(d?.length > 300)) throw new Error('資料不完整');
  fs.writeFileSync(file, JSON.stringify({ start: d[0].date, levels: d.map((x) => x.level).join(''), counts: d.map((x) => x.count).join(',') }) + '\n');
  console.log(`heat.json：${d[0].date} 起 ${d.length} 天，共 ${d.reduce((s, x) => s + x.count, 0)} 次`);
} catch (e) {
  console.warn('抓不到貢獻資料，沿用上一份：', e.message);
}
