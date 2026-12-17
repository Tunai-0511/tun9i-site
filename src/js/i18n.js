// 三語：data-i18n（文字）、data-i18n-aria、data-i18n-alt，加上招牌圖片
import zh from '../data/i18n/zh.json';
import en from '../data/i18n/en.json';
import ja from '../data/i18n/ja.json';

const DICT = { zh, en, ja };
const HTML_LANG = { zh: 'zh-Hant-TW', en: 'en', ja: 'ja' };
const root = document.documentElement;

export const lang = () => root.dataset.lang;
export const t = (key, vars) => {
  const s = DICT[lang()][key] ?? zh[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k]) : s;
};
export const onLang = (fn) => addEventListener('langchange', fn);

const signs = JSON.parse(document.getElementById('signs').textContent);
function hangSigns(l) {
  document.querySelectorAll('[data-sign]').forEach((el) => {
    const put = (node, dir, attr) => {
      const id = `${el.dataset.sign}-${l}-${dir}`, [w, h, v] = signs[id];
      node.width = w; node.height = h;
      node[attr] = `/art/sign-${id}.webp?v=${v}`;
    };
    put(el.querySelector('source'), 'h', 'srcset');
    put(el.querySelector('img'), 'v', 'src');
  });
}

function apply(l) {
  root.dataset.lang = l;
  root.lang = HTML_LANG[l];
  try { localStorage.setItem('tun9i-lang', l); } catch { /* 無痕模式 */ }
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]').content = t('meta.desc');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => { el.alt = t(el.dataset.i18nAlt); });
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.setLang === l));
  const foot = document.getElementById('foot-note');
  foot.textContent = t('foot.note', { n: foot.dataset.strokes });
  // 作業系統博物館在另一個網域，語言用 ?lang= 帶過去
  document.querySelectorAll('a[data-os]').forEach((a) => { a.href = `https://os.tun9i.com/?lang=${l}${a.dataset.os ? '#' + a.dataset.os : ''}`; });
  hangSigns(l);
  dispatchEvent(new CustomEvent('langchange'));
}

export function initI18n() {
  apply(lang());
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.addEventListener('click', () => apply(b.dataset.setLang)));
}
