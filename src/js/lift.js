// 電梯：車廂停在視窗中間，大樓從旁邊滑過去。顯示目前樓層，按鈕帶你去那一層。
export function initLift() {
  const car = document.querySelector('.car'), now = car.querySelector('.car-now'), out = document.getElementById('car-floor');
  const links = [...car.querySelectorAll('ol a')];
  const stops = links.map((a) => ({ a, el: document.querySelector(a.getAttribute('href')), name: a.querySelector('b').textContent }));
  let cur = null, lastY = scrollY, tick = false, still = 0;

  const update = () => {
    tick = false;
    const mid = innerHeight * 0.45;
    let s = stops[0];
    for (const k of stops) if (k.el.getBoundingClientRect().top <= mid) s = k;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) s = stops.at(-1);
    if (scrollY !== lastY) car.dataset.dir = scrollY > lastY ? 'down' : 'up';
    lastY = scrollY;
    clearTimeout(still); still = setTimeout(() => delete car.dataset.dir, 220);
    if (s === cur) return;
    cur = s;
    out.textContent = s.name;
    links.forEach((a) => (a === s.a ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  const ask = () => { if (!tick) { tick = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();

  // 窄螢幕：按一下展開樓層表
  const open = (v) => { car.classList.toggle('open', v); now.setAttribute('aria-expanded', v); };
  now.addEventListener('click', () => open(!car.classList.contains('open')));
  links.forEach((a) => a.addEventListener('click', () => open(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && car.classList.contains('open')) { open(false); now.focus(); } });
  addEventListener('pointerdown', (e) => { if (!car.contains(e.target)) open(false); });
}
