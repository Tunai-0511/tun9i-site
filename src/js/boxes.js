// 地下室的紙箱：內容寫在 projects.json，GitHub 只補「幾月更新」和還沒寫進去的新公開 repo。
import data from '../data/projects.json';
import { lang, t, onLang } from './i18n.js';

const USER = 'Tunai-0511', KEY = 'tun9i-repos-v4', TTL = 60 * 60 * 1000;

async function fetchRepos() {
  try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && Date.now() - c.t < TTL) return c.repos; } catch { /* 重抓 */ }
  const r = await fetch(`https://api.github.com/users/${USER}/repos?sort=updated&per_page=30`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!r.ok) throw new Error(r.status);
  const repos = (await r.json()).filter((x) => !x.fork && !data.hide.includes(x.name)).map(({ name, description, pushed_at, language }) => ({ name, description, pushed_at, language }));
  try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), repos })); } catch { /* 沒空間就算了 */ }
  return repos;
}

export function initBoxes() {
  const ul = document.getElementById('boxes'), dock = document.createElement('li');
  dock.className = 'more'; dock.append(document.getElementById('dock')); // 推車和「看全部」排在最後一格
  let repos = [];
  const render = () => {
    const l = lang(), known = new Set(data.boxes.map((b) => b.repo));
    const all = [...data.boxes.map((b) => ({ name: b.repo, title: b[`title_${l}`] || b.title, text: b[l] })), ...repos.filter((r) => !known.has(r.name)).slice(0, 3).map((r) => ({ name: r.name, title: r.name, text: r.description || t('box.new') }))];
    ul.replaceChildren(...all.map((b) => {
      const li = document.createElement('li'), a = document.createElement('a'), p = document.createElement('p'), m = document.createElement('p'), r = repos.find((x) => x.name === b.name);
      const h = document.createElement('h3'); h.append(a);
      a.href = `https://github.com/${USER}/${b.name}`; a.textContent = b.title; p.textContent = b.text;
      m.className = 'meta';
      if (r) m.textContent = [r.language, t('box.date', { d: new Date(r.pushed_at).toLocaleDateString(document.documentElement.lang, { year: 'numeric', month: 'long' }) })].filter(Boolean).join({ en: ', ', ja: '、', zh: '，' }[l]);
      li.append(h, p, m);
      return li;
    }), dock);
  };
  render(); onLang(render);
  fetchRepos().then((r) => { repos = r; render(); }).catch(() => { /* 抓不到就沒有更新月份，其餘照常 */ });
}
