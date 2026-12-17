// 照筆順重播一張場景，畫完開燈。
//
// 每張場景有三個檔：關燈、開燈，和一張灰階的「筆順圖」（像素越亮＝越晚畫到）。
// 播放就是一個全畫面的小著色器：時間走到哪，就露出關燈版的哪些像素；畫完換成開燈版（CSS 負責閃爍或淡入）。
// 畫完立刻放掉 WebGL，靜止時不佔 GPU。一張約 1 到 3 秒。
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;varying vec2 v;uniform sampler2D img,map;uniform float t;
void main(){vec4 c=texture2D(img,v);float m=texture2D(map,v).r;if(m<.012)m=.5;gl_FragColor=c*smoothstep(m-.004,m+.012,t);}`;

const mobile = matchMedia('(max-width:1039px)');
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
const MAX = 5; // 同時最多幾張在畫，其餘排隊
let live = 0;
const waiting = [];

function program(gl) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader');
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
  return p;
}
function texture(gl, unit, img, filter) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
}

async function play(fig) {
  if (fig.dataset.playing) return;
  fig.dataset.playing = '1';
  live++;
  const img = fig.querySelector('.off img'), lit = fig.querySelector('.on img');
  let canvas = null, gl = null;
  const done = () => {
    if (!fig.dataset.playing) return;
    fig.classList.add('drawn');
    canvas?.remove();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    delete fig.dataset.playing;
    live--;
    waiting.shift()?.();
    fig.dispatchEvent(new CustomEvent('drawn', { bubbles: true }));
  };
  try {
    img.loading = lit.loading = 'eager';
    const mapSrc = (mobile.matches && fig.dataset.drawM) || fig.dataset.draw;
    const [map] = await Promise.all([load(mapSrc), img.decode()]);
    const ready = lit.decode().catch(() => {});
    const box = img.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    canvas = document.createElement('canvas');
    canvas.width = Math.min(img.naturalWidth, Math.round(box.width * dpr)); canvas.height = Math.min(img.naturalHeight, Math.round(box.height * dpr));
    gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl');
    const p = program(gl);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    texture(gl, 0, img, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    texture(gl, 1, map, gl.NEAREST);
    gl.uniform1i(gl.getUniformLocation(p, 'img'), 0); gl.uniform1i(gl.getUniformLocation(p, 'map'), 1);
    const ut = gl.getUniformLocation(p, 't');
    gl.viewport(0, 0, canvas.width, canvas.height);
    // 筆數越多畫越久：400 筆約 1.1 秒，5000 筆約 2.6 秒
    const ms = Math.min(2600, 500 + Math.sqrt(+fig.dataset.n || 30) * 32);
    fig.classList.remove('drawn');
    fig.append(canvas);
    const t0 = performance.now();
    const frame = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      gl.uniform1f(ut, k * 1.02);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      k < 1 ? requestAnimationFrame(frame) : ready.then(done); // 開燈版還沒下載完就先停在關燈
    };
    requestAnimationFrame(frame);
    // 分頁被藏起來時 rAF 會停；保底直接給完成圖
    setTimeout(() => { if (canvas.isConnected && performance.now() - t0 > ms * 2) done(); }, ms * 2 + 2500);
  } catch { done(); }
}
const queue = (fig) => (live < MAX ? play(fig) : waiting.push(() => play(fig)));

/** 雨只在看得到的時候下 */
function initRain() {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('run', e.isIntersecting)));
  document.querySelectorAll('.rain').forEach((r) => io.observe(r));
}

export function initDrawing() {
  window.__drawing = true;
  initRain();
  const figs = [...document.querySelectorAll('.scene[data-draw]')];
  const on = document.documentElement.classList.contains('draws');
  if (!on) { figs.forEach((f) => f.classList.add('drawn')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); queue(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
  figs.forEach((f) => {
    io.observe(f);
    // 點圖再畫一次（疊在上面的連結不算）
    f.addEventListener('click', (e) => !e.target.closest('a') && f.classList.contains('drawn') && queue(f));
  });
}
