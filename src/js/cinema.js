// 放映室：點片名換片。銀幕先暗一下再亮起來。
import { t, onLang } from './i18n.js';

const SRC = { eh: '/stills/eh-1200.webp', 67: '/stills/m67-1200.webp', bl: '/stills/bl-1200.webp' };

export function initCinema() {
  const reel = document.getElementById('reel'), items = [...document.querySelectorAll('[data-film]')];
  let cur = 'eh';
  const label = () => { reel.alt = t('film.alt', { t: t(`film.${cur}.t`) }); };
  items.forEach((li) => li.querySelector('button').addEventListener('click', async () => {
    if (li.dataset.film === cur) return;
    cur = li.dataset.film;
    items.forEach((o) => o.querySelector('button').setAttribute('aria-pressed', o === li));
    reel.parentElement.classList.add('dark');
    const next = new Image(); next.src = SRC[cur];
    const want = cur;
    await Promise.all([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, 180))]);
    if (want !== cur) return;
    reel.src = SRC[cur]; label();
    reel.parentElement.classList.remove('dark');
  }));
  label(); onLang(label);
}
