// 夾娃娃機：夾子移過去、下降、抓一顆扭蛋上來、丟進取物口。八款遊戲輪過一遍才會重複。
import art from '../data/art.json';
import { t, onLang } from './i18n.js';

export function initClaw() {
  const go = document.getElementById('claw-go'), out = document.getElementById('claw-out');
  const arm = document.querySelector('.arm'), held = arm.querySelector('.held'), chute = document.querySelector('.chute');
  const list = [...document.querySelectorAll('.games [data-g]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bag = [], busy = false, got = null;
  const draw = () => { if (!bag.length) bag = list.map((_, i) => i).sort(() => Math.random() - 0.5); return bag.pop(); };
  const say = () => { if (got != null) out.textContent = t('game.got', { n: list[got].querySelector('b').textContent, t: list[got].querySelector('span').textContent }); };
  // 單位是機台寬度的百分比（cqw）：x 水平 0–47 才留在玻璃裡，y 是夾子伸出的長度
  let at = [19, 0];
  const move = async (to, ms, easing) => {
    const css = ([x, y]) => `translate(${x}cqw, ${y}cqw)`;
    const frames = [{ transform: css(at) }, { transform: css(to) }]; at = to;
    arm.style.transform = css(to);
    if (!calm) await arm.animate(frames, { duration: ms, easing }).finished;
  };

  go.addEventListener('click', async () => {
    if (busy) return;
    busy = true; go.setAttribute('aria-disabled', 'true');
    list.forEach((l) => l.classList.remove('got')); chute.replaceChildren();
    out.textContent = t('game.busy');
    const g = draw(), src = `/art/ball-${g}.webp?v=${art['ball-' + g].v}`;
    await move([8 + Math.random() * 38, 0], 700, 'cubic-bezier(.5,0,.3,1)');
    await move([at[0], 33], 620, 'cubic-bezier(.5,0,.8,.6)');
    held.src = src; held.hidden = false; arm.classList.add('grip');
    await new Promise((r) => setTimeout(r, calm ? 0 : 160));
    await move([at[0], 0], 760, 'cubic-bezier(.3,0,.4,1)');
    await move([0, 0], 560, 'cubic-bezier(.5,0,.3,1)');
    arm.classList.remove('grip');
    if (!calm) await held.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(420%)' }], { duration: 420, easing: 'cubic-bezier(.5,0,1,.6)' }).finished;
    held.hidden = true;
    const prize = new Image(56, 56); prize.src = src; prize.alt = ''; chute.append(prize);
    got = g; say(); list[g].classList.add('got');
    move([19, 0], 500, 'ease-out');
    busy = false; go.removeAttribute('aria-disabled');
  });
  onLang(say);
}
