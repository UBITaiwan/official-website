// 青年基本收入政策頁（/policy/）的互動。檔名以底線開頭，Astro 不會把它當成頁面。
//
// 整頁共用一個狀態：讀者的年齡（age）。首屏的小人、長圖最後一步、
// 低薪圖上的「你在這裡」、帶走的那張卡，都跟著它變。
// 年齡、月薪和選擇只在讀者的裝置上計算，沒有送出、也沒有儲存。
//
// _walker.js 小人的走路姿勢；_chart.js 釘住的長圖。
import S from '../../data/policy-series.json';
import { walker } from './_walker.js';
import { longChart } from './_chart.js';
import { tidy } from './_type.js';

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOW = 2026; // 年齡換算出生年用。每年要更新，長圖資料也要跟著補到前一年
const LAST = 53;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);
const C = { gold: '#F2B44C', blue: '#62A9D4', soft: '#8FC3E4', text: '#B8DAF0', night: '#163A54', line: '#4a6c86' };

$('.yp').classList.add('js');

let age = 27;
const inGap = (a) => a >= 18 && a <= 35; // 含 35 歲那一年，共 18 步

/* ── 釘住的長圖 ─────────────────────────────────────── */
const line = $('#line');
line.style.height = '440vh';
const chart = longChart({ root: line, svg: $('#long'), tip: $('#tip'), source: $('#srcL'), waffle: $('#waf'), calm });

// 最後一步：從讀者 18 歲（或出生）那年看到 2025 年
function mine() {
  const birth = age < 20;
  const y = birth ? NOW - age : NOW - age + 18;
  const who = birth ? '你出生' : '你 18 歲';
  let h;
  let p;
  let since = null;
  if (birth && y >= 2025) {
    h = '這段平線，已經二十多年了';
    p = '2003 到 2025 年，扣掉物價後，台灣的平均薪水幾乎沒有動。';
  } else {
    const wage = S.wage[45] / S.wage[Math.max(0, y - 1980)];
    const stock = y >= 2003 ? S.stock[22] / S.stock[y - 2003] : 0;
    h = birth ? '從你出生到現在，薪水幾乎沒動' : age <= 35 ? '你成年後，都活在這段平線上' : '你成年之後，這條線慢慢變平';
    p = `你 ${age} 歲。從${who}那年（${y}）到 2025 年，扣掉物價後，台灣的平均薪水變成 <b class="kw">${wage.toFixed(2)} 倍</b>${stock ? `，股市變成 <b>${stock.toFixed(1)} 倍</b>` : ''}。`;
    if (inGap(age)) p += '今天 18 到 35 歲的人，成年後的每一年都在這段平線上。';
    since = { from: y, who, wage, stock };
  }
  $('#myH').textContent = h;
  $('#myP').innerHTML = p;
  tidy($('#myP'));
  chart.since(since); // 圖上的倍數和這段文字用同一個起點
}

/* ── 首屏：一步是一歲 ────────────────────────────────── */
// x 是走到幾歲（小數），goal 是要走去的年齡。鏡頭跟著人，地板往後退。
const scene = $('#floor');
const world = $('#world');
const manBox = $('#man');
const poseMan = walker($('.fig', manBox));
const rope = $('#rope path');
const THINK = [
  [5, '腳下的地板，政府開始鋪了。'],
  [14, '跌倒的時候，開始有人接住。'],
  [17, '再走幾步，地板就沒了。'],
  [21, '滿 18 歲，地板到這裡為止。'],
  [24, '第一份工作，會不會先被 AI 拿走？'],
  [27, '房租付得起嗎？'],
  [30, '想轉職，撐得住嗎？'],
  [33, '生了孩子之後，還有沒有餘裕？'],
  [35, '萬一跌倒，誰接住我？'],
  [99, '走過那一段的時候，誰接住了你？'],
];
let x = 27;
let goal = 27;
let cap = 9; // 最快一秒走幾步
let move = 0;
let shown = -1;
let settled = -1;
let grab = null;
let hold = 0;
let seen = true;
let box = { w: 0, tile: 76, left: 0 };

function say(a) { // 走到新的一歲：換文字
  shown = a;
  const g = inGap(a);
  $('#age').value = a;
  $('#ageT').textContent = `你 ${a}${a === LAST ? ' 歲以上' : ' 歲'}`;
  const q = THINK.find(([n]) => a <= n)[1];
  const think = $('#think');
  if (think.textContent !== q) {
    think.textContent = q;
    if (!calm) think.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
  }
  $('#ageP').innerHTML = a < 18
    ? '朝野都提出了 0 到 18 歲的定期現金。行政院規劃每月 5,000 元的成長津貼，已編入預算，預計 2027 年上路。<strong>滿 18 歲之後呢？</strong>'
    : g
      ? `到 35 歲為止，你還有 <strong>${36 - a}\u00a0步</strong>要走，腳下只有一條鋼索。<br>我們的提案：每月 <strong>15,515 元</strong>，直接匯給你，把地板鋪上。<br>民間提案，推動中，現在還領不到。`
      : '人人都有地板，是我們的長期目標。<strong>先從最沒有依靠的 18 到 35 歲開始。</strong>';
  tidy($('#ageP'));
  $('#ageGo').style.visibility = g ? 'visible' : 'hidden';
  $('.tor', manBox).setAttribute('fill', g ? C.gold : '#62A9D4');
}
function arrive(a) { // 停下來：更新下面各段
  settled = a;
  age = a;
  mine();
  keep();
  const k = a < 15 ? -1 : a < 25 ? 0 : a < 30 ? 1 : a < 35 ? 2 : -1;
  $$('#payBars>div').forEach((d, i) => d.classList.toggle('you', i === k));
}
function place(t) {
  const { w, tile } = box;
  const onRope = smooth(clamp((x - 17.35) / 0.5));
  const dip = onRope * 12;
  world.style.transform = `translate3d(${(-(x + 0.5) * tile).toFixed(1)}px,0,0)`;
  const edge = w / 2 + (17.5 - x) * tile + 8;
  const cx = Math.max(w / 2, edge);
  rope.setAttribute('d', `M${edge.toFixed(1)} 6L${cx.toFixed(1)} ${(6 + dip).toFixed(1)}L${w + 20} 6`);
  const size = 0.5 + 0.5 * smooth(clamp(x / 18));
  manBox.style.transform = `translate3d(0,${dip.toFixed(1)}px,0) scale(${size.toFixed(3)})`;
  $('#dusk').style.opacity = onRope;
  poseMan({ phase: x, move, rope: onRope, t: calm ? 0.4 : t });
}
let raf = 0;
let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const from = x;
  if (grab) x += (clamp(grab.x, 0, LAST) - x) * (1 - Math.exp(-dt / 0.05));
  else {
    const d = goal - x;
    const v = clamp(Math.abs(d) * 2.6, 0.9, cap) * dt;
    x = Math.abs(d) <= v ? goal : x + Math.sign(d) * v;
  }
  const speed = Math.abs(x - from) / Math.max(dt, 0.001);
  move += (clamp(speed / 2) - move) * (1 - Math.exp(-dt / 0.09));
  if (move < 0.01) move = 0;
  if (x !== from) manBox.classList.toggle('back', x < from);
  place(now / 1000);
  const a = Math.round(x);
  if (a !== shown) say(a);
  const still = !grab && x === goal && !move;
  if (still && a !== settled && !intro.length) arrive(a);
  // 站在鋼索上會一直微微搖晃；站在地板上、或畫面捲走了，就停
  raf = !still || (seen && x > 17.4 && !calm) ? requestAnimationFrame(frame) : 0;
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
function walkTo(a, speed = 9) {
  goal = clamp(Math.round(a), 0, LAST);
  cap = speed;
  if (calm) { x = goal; move = 0; place(0); say(goal); arrive(goal); return; }
  wake();
}
let intro = [];
function touch() { // 讀者一動手，開場動畫就停
  intro.forEach(clearTimeout);
  intro = [];
  $('#hint').classList.add('gone');
}

// 拖動：地板跟著手指走
scene.addEventListener('pointerdown', (e) => { touch(); grab = { x, x0: x, px: e.clientX }; goal = Math.round(x); scene.setPointerCapture(e.pointerId); wake(); });
scene.addEventListener('pointermove', (e) => { if (grab) { grab.x = grab.x0 - (e.clientX - grab.px) / box.tile; wake(); } });
for (const n of ['pointerup', 'pointercancel']) scene.addEventListener(n, (e) => {
  if (!grab) return;
  const click = n === 'pointerup' && Math.abs(e.clientX - grab.px) < 6;
  const to = click ? x + (e.clientX - box.left - box.w / 2) / box.tile : grab.x; // 點哪一格，就走到哪一格
  grab = null;
  walkTo(to);
});
// 按住按鈕：一直走；點一下：走一步
for (const [id, dir] of [['#minus', -1], ['#plus', 1]]) {
  const b = $(id);
  const stop = () => { if (hold === 2) walkTo(x + dir * 0.4); clearTimeout(b.timer); };
  b.addEventListener('pointerdown', () => { touch(); hold = 1; b.timer = setTimeout(() => { hold = 2; walkTo(dir > 0 ? LAST : 0, 3.2); }, 320); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, stop);
  b.addEventListener('click', () => { if (hold !== 2) { touch(); walkTo(goal + dir); } hold = 0; });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
$('#age').addEventListener('input', (e) => { touch(); walkTo(+e.target.value); });

/* ── 地板場景：第一幕結尾、第二幕、願景、卡片 ─────────────── */
// 每個場景的小人一起搖晃；鋪上地板之後，慢慢站穩
const strips = $$('.strip').map((el) => ({
  el, seen: false, carry: el.classList.contains('strip--load'), rope: el.classList.contains('paved') ? 0 : 1,
  men: $$('.strip__man', el).map((m, i) => ({ el: m, pose: walker($('.fig', m)), off: i * 1.9 })),
}));
// 撐石塊的那群人：都往右走，石塊落定後一起走幾步。left 是還剩幾步，到定位時是 0
const STEP = 44.5 / 180; // 一步的長度 ÷ 小人的高度，腳才不會滑
const steps = () => (innerWidth < 768 ? 1 : 2);
function march(s, left) {
  s.left = left;
  s.el.style.setProperty('--go', `${(-left * STEP * s.men[0].el.offsetHeight).toFixed(1)}px`);
  s.men.forEach((m, i) => m.pose({ phase: 0.3 + i * 0.62 - left, carry: 1 + ((i * 3) % 4) }));
}
function poseStrip(s, t, phase = 0, moving = 0) {
  for (const m of s.men) m.pose({ phase, move: moving, rope: s.rope, t: t + m.off });
}
// 腳下是地板（0）還是鋼索（1）
const footing = (s) => (s.el.classList.contains('paved') || (s.el.id === 'keepS' && age < 18) ? 0 : 1);
let ambient = 0;
let ambientLast = 0;
function sway(now) {
  const dt = Math.min(0.05, (now - ambientLast) / 1000);
  ambientLast = now;
  let busy = false;
  for (const s of strips) {
    if (!s.seen || s.el.id === 'roadS') continue;
    if (s.carry) {
      if (s.left > 0) {
        s.wait -= dt;
        if (s.wait < 0) march(s, Math.max(0, s.left - dt * 0.55));
        busy = true;
      }
      continue;
    }
    const to = footing(s);
    if (s.rope !== to) s.rope = Math.abs(to - s.rope) < 0.01 ? to : s.rope + (to - s.rope) * (1 - Math.exp(-dt / 0.22));
    poseStrip(s, now / 1000);
    if (s.rope > 0) busy = true;
  }
  ambient = busy ? requestAnimationFrame(sway) : 0;
}
function stir() {
  if (calm) { for (const s of strips) if (!s.carry) { s.rope = footing(s); poseStrip(s, 0.4); } return; }
  if (!ambient) { ambientLast = performance.now(); ambient = requestAnimationFrame(sway); }
}
strips.forEach((s) => { if (s.carry) { s.wait = 1.3; march(s, calm || !('IntersectionObserver' in window) ? 0 : steps()); } else poseStrip(s, 0.4); });
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => {
    for (const e of es) {
      if (e.target === scene) { seen = e.isIntersecting; if (seen && x > 17.4 && !calm) wake(); continue; }
      const s = strips.find((k) => k.el === e.target);
      s.seen = e.isIntersecting;
      if (s.seen && s.carry) s.el.classList.add('hit');
      if (s.seen) stir();
    }
  });
  io.observe(scene);
  strips.forEach((s) => io.observe(s.el));
  // 第二幕：捲到的時候，地板一塊一塊落下來，只播一次
  const pave = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { $('#fillS').classList.add('paved'); stir(); pave.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' });
  pave.observe($('#fillS'));
} else $('#fillS').classList.add('paved');

/* ── 帶走的那張卡：選一個答案，把地板鋪上 ─────────────────── */
let wish = '';
const card = $('#keepS');
const keepMan = strips.find((s) => s.el === card).men[0];
function keep() {
  const g = inGap(age);
  const spot = g ? 5 + age - 18 + 0.5 : age < 18 ? 2.5 : 25.5;
  const f = g ? (age - 17.5) / 18 : 0;
  keepMan.el.style.left = `${(spot / 28) * 100}%`;
  keepMan.el.style.setProperty('--dip', (4 * f * (1 - f)).toFixed(2));
  $('#keepT').innerHTML = !wish
    ? (g ? `我 ${age} 歲，<br>腳下只有一條鋼索。` : age < 18 ? `我 ${age} 歲，再走 ${18 - age} 步，<br>地板就沒了。` : '18 到 35 歲的人，<br>腳下只有一條鋼索。')
    : (g ? `我 ${age} 歲。<br>每個月多 15,515 元，<br>我會先<em>${wish}</em>。` : age < 18 ? `我 ${age} 歲。<br>滿 18 歲以後，<br>我想先<em>${wish}</em>。` : `每個月多 15,515 元，<br>年輕人可以先<br><em>${wish}</em>。`);
  card.classList.toggle('paved', !!wish);
  $('#undo').hidden = !wish;
  $$('#wish button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === wish));
  stir();
}
$('#wish').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { wish = b.dataset.w; keep(); } });
$('#undo').addEventListener('click', () => { wish = ''; keep(); $('#wish button').focus(); });
$('#copy').addEventListener('click', (e) => {
  const b = e.currentTarget;
  const t = `${$('#keepT').innerText.replace(/\n/g, '')}${wish ? '你呢？' : ''}UBI Taiwan 正在推動青年基本收入：18 到 35 歲，每人每月 15,515 元。`;
  navigator.clipboard.writeText(t).then(() => { b.textContent = '複製好了'; }, () => { b.textContent = '請直接截圖'; });
  setTimeout(() => { b.textContent = '複製這句話'; }, 2200);
});

/* ── 三張小圖 ──────────────────────────────────────── */
const person = (px, y, h, c) => `<g transform="translate(${px},${y - h}) scale(${h / 111})"><path d="M19 72 17 109M29 72 31 109" stroke="${c}" stroke-width="9" stroke-linecap="round"/><rect x="9" y="32" width="30" height="46" rx="11" fill="${c}"/><circle cx="24" cy="16" r="12" fill="${c}"/></g>`;
const label = (lx, y, s, { a = 'start', f = 14, w = 400, c = C.text } = {}) => `<text x="${lx}" y="${y}" font-size="${f}" font-weight="${w}" fill="${c}" text-anchor="${a}">${s}</text>`;
const frameOf = (e, H) => { const w = e.clientWidth; e.setAttribute('viewBox', `0 0 ${w} ${H}`); e.style.height = `${H}px`; return w; };

// 階梯：10 個人裡 8 個金色。大學以上新鮮人第一份工作是白領的比例，「超過八成」的推估值
function stairs() {
  const e = $('#stairs');
  if (!e.clientWidth) return;
  const m = e.clientWidth < 620;
  const H = m ? 300 : 290;
  const w = frameOf(e, H);
  const b = H - 34;
  const x0 = m ? w * 0.42 : w * 0.56;
  const n = m ? 3 : 4;
  const sw = (w - x0) / n;
  const sh = m ? 64 : 58;
  let o = `<path d="M0 ${b}H${x0}" stroke="${C.soft}" stroke-width="3"/><path d="M${x0} ${b}V${b - sh}H${x0 + sw}V${b}Z" fill="none" stroke="${C.gold}" stroke-width="2.5" stroke-dasharray="7 6"/>`;
  for (let i = 1; i < n; i++) o += `<rect x="${x0 + sw * i}" y="${b - sh * (i + 1)}" width="${sw + 0.5}" height="${sh * (i + 1)}" fill="${C.blue}"/>`;
  const ph = m ? 66 : 92;
  const per = m ? 5 : 10;
  const gap = (x0 - 16) / per;
  for (let i = 0; i < 10; i++) {
    const row = m ? Math.floor(i / 5) : 0;
    const blue = m ? i === 5 || i === 6 : i < 2;
    o += person((i % per) * gap - 4, b - 3 - row * (ph + 14), ph, blue ? C.blue : C.gold);
  }
  o += label(x0, b + 24, m ? '入門白領工作' : '入門白領工作，AI 最先接手的一階', { f: m ? 15 : 17, w: 700, c: C.gold });
  e.innerHTML = o;
}

// 出生人數（萬人），縱軸從 0 開始。2026 年只有 1–11 月，所以不連線、畫空心
const BIRTHS = S.births.slice(24).map((v) => v / 10000); // 2015 到 2025
function births() {
  const e = $('#birth');
  if (!e.clientWidth) return;
  const m = e.clientWidth < 620;
  const H = m ? 280 : 330;
  const w = frameOf(e, H);
  const l = 8;
  const r = m ? 34 : 60;
  const N = BIRTHS.length - 1; // 最後一個整年（2025）
  const X = (i) => l + (i / (N + 1)) * (w - l - r);
  const Y = (v) => 46 + (1 - v / 22) * (H - 86);
  const big = { f: m ? 19 : 24, w: 700, c: '#fff' };
  let o = `<path d="M0 ${Y(0)}H${w - r}" stroke="${C.line}"/><path d="M0 ${Y(10)}H${w - r}" stroke="${C.soft}" stroke-dasharray="4 5"/>${label(0, Y(10) + 22, '10 萬人')}`;
  o += `<path d="${BIRTHS.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('')}" fill="none" stroke="${C.gold}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
  BIRTHS.forEach((v, i) => {
    o += `<circle cx="${X(i)}" cy="${Y(v)}" r="${i % N ? 4 : 8}" fill="${C.gold}"/>`;
    if (!m || i % 5 === 0) o += label(i === 0 ? 0 : m && i === N ? X(i) + 8 : X(i), H - 12, 2015 + i, { a: i === 0 ? 'start' : m && i === N ? 'end' : 'middle' });
  });
  o += `<circle cx="${X(N + 1)}" cy="${Y(8.54)}" r="7" fill="${C.night}" stroke="${C.gold}" stroke-width="3"/>${label(m ? X(N + 1) - 8 : X(N + 1), H - 12, '2026', { a: m ? 'start' : 'middle' })}`;
  o += label(0, Y(21.36) - 18, '21.36 萬', big) + label(w, Y(10.78) - 20, '10.78 萬', { ...big, a: 'end' }) + label(w, Y(8.54) + 40, '8.54 萬', { ...big, a: 'end' });
  e.innerHTML = o;
}

// 每年出生人數，1991 到 2025。金色是現在 26 到 35 歲的人，藍色是 18 年後的 26 到 35 歲
function cohort() {
  const e = $('#cohort');
  if (!e.clientWidth) return;
  const m = e.clientWidth < 620;
  const H = m ? 300 : 340;
  const w = frameOf(e, H);
  const step = w / S.births.length;
  const X = (i) => i * step;
  const Y = (v) => H - 34 - (v / 340000) * (H - 34 - 74);
  const mean = (a, b) => S.births.slice(a, b).reduce((s, v) => s + v, 0) / (b - a);
  const now = mean(0, 10);
  const next = mean(18, 28);
  const mid = (X(18) + X(28)) / 2 + (w < 300 ? 12 : 0);
  let o = S.births.map((v, i) => `<rect x="${X(i)}" y="${Y(v)}" width="${step - (m ? 2 : 4)}" height="${H - 34 - Y(v)}" fill="${i < 10 ? C.gold : i >= 18 && i < 28 ? C.blue : C.line}"/>`).join('');
  o += `<path d="M${X(10)} ${Y(now)}H${X(28)}" stroke="${C.gold}" stroke-width="2" stroke-dasharray="4 5"/>`;
  o += `<path d="M${X(20)} ${Y(now) + 6}V${Y(next) - 14}m-6 -8l6 8 6 -8" fill="none" stroke="${C.gold}" stroke-width="2.5"/>`;
  o += label(X(20) + 12, (Y(now) + Y(next)) / 2 + 2, '少了 36%', { f: m ? 16 : 20, w: 700, c: C.gold });
  const t1 = { f: m ? 14 : 18, w: 700 };
  const t2 = { f: m ? 13 : 16, c: '#fff' };
  o += label(0, 20, '現在 26 到 35 歲', { ...t1, c: C.gold }) + label(0, m ? 40 : 44, m ? '每年約 31 萬人' : '平均每年 31.3 萬人出生', t2);
  o += label(mid, 20, '18 年後的 26 到 35 歲', { ...t1, c: '#fff', a: 'middle' }) + label(mid, m ? 40 : 44, m ? '每年約 20 萬人' : '平均每年 19.9 萬人出生', { ...t2, a: 'middle' });
  o += label(w - (m ? 2 : 4), Y(S.births[30]) - 10, '10.8 萬', { f: m ? 14 : 18, w: 700, c: '#fff', a: 'end' });
  [[0, 'start'], [9, 'middle'], [18, 'middle'], [27, 'middle'], [34, 'end']].forEach(([i, a]) => { o += label(a === 'start' ? 0 : a === 'end' ? w : X(i) + step / 2, H - 10, 1991 + i, { a }); });
  e.innerHTML = o;
}

// 少子化預算與總生育率：上下兩格、共用年份。刻意不做雙軸。
// 下面那格的虛線框是 2.1（人口不減少的水準），金色是實際生幾個，空的部分就是還差多少
function budget() {
  const e = $('#tfr');
  if (!e.clientWidth) return;
  const m = e.clientWidth < 620;
  const H = m ? 470 : 500;
  const w = frameOf(e, H);
  const gx = m ? 8 : 16;
  const cw = (w - gx * 7) / 8;
  const cx = (i) => i * (cw + gx) + cw / 2;
  const big = { f: m ? 18 : 22, w: 700, c: '#fff' };
  const b1 = m ? 190 : 200; // 上格的底
  const b2 = H - 32; // 下格的底
  const bh = (v) => (v / 1254) * (b1 - 74);
  const th = (v) => (v / 2.1) * (m ? 150 : 158);
  const head = { f: m ? 16 : 18, w: 700, c: '#fff' };
  let o = label(0, 22, '政府的預算：增為 4.9 倍', head) + label(0, b2 - th(2.1) - 36, m ? '平均一位女性生幾個孩子：越來越少' : '平均每位女性一生生幾個孩子：越來越少', head);
  o += label(w, b2 - th(2.1) - 10, '虛線：要生 2.1 個，人口才不會減少', { a: 'end' });
  S.budget.forEach((v, i) => {
    const bx = i * (cw + gx);
    const t = S.tfr[i];
    o += `<rect x="${bx}" y="${b1 - bh(v)}" width="${cw}" height="${bh(v)}" fill="${C.blue}"/>`;
    o += `<rect x="${bx + 1}" y="${b2 - th(2.1)}" width="${cw - 2}" height="${th(2.1)}" fill="none" stroke="${C.soft}" stroke-dasharray="4 5"/><rect x="${bx}" y="${b2 - th(t)}" width="${cw}" height="${th(t)}" fill="${C.gold}"/>`;
    if (i % 7 === 0) {
      o += label(i ? w : 0, b1 - bh(m && !i ? S.budget[1] : v) - 10, `${fmt(v)} 億`, { ...big, a: i ? 'end' : 'start' });
      o += label(m ? (i ? w : 0) : cx(i), b2 - th(m && i ? S.tfr[6] : t) - 10, t, { ...big, a: m ? (i ? 'end' : 'start') : 'middle' });
    }
    if (!m || i % 7 === 0 || i === 3) o += label(cx(i), H - 8, 2018 + i, { a: 'middle' });
  });
  e.innerHTML = o;
}

/* ── 捲動：長圖、目前章節與段落、每一章的進度、願景裡走路的人 ──────── */
// 各段的位置先量好存起來，捲動時不再問瀏覽器版面，才不會卡
const marks = $$('[data-name]');
const tabs = $$('#chap a');
const chapters = tabs.map((a) => $(a.getAttribute('href')));
const chapterNames = tabs.map((a) => a.firstElementChild.textContent);
const roadS = strips.find((s) => s.el.id === 'roadS');
let pos = null;
function measure() {
  const y = scrollY;
  const top = (e) => e.getBoundingClientRect().top + y;
  const r = scene.getBoundingClientRect();
  box = { w: r.width, left: r.left, tile: parseFloat(getComputedStyle(scene).getPropertyValue('--w')) };
  pos = {
    marks: marks.map(top), tabs: chapters.map(top), end: $('.yp').getBoundingClientRect().bottom + y,
    line: top(line), lineH: line.offsetHeight, road: top(roadS.el), vh: innerHeight, narrow: innerWidth <= 860,
  };
}
let stepX = -1;
function onScroll() {
  const y = scrollY;
  const { vh } = pos;
  chart.scrollTo((y + 48 - pos.line) / (pos.lineH - vh + 48), y > pos.line - vh * 0.75);

  let cur = -1;
  pos.marks.forEach((t, i) => { if (t < y + vh * 0.38) cur = i; });
  // 目錄按鈕寫出目前讀到的段落；手機放不下，只寫「目錄」
  const sub = cur < 0 ? '' : marks[cur].dataset.name.split('．').pop();
  const name = pos.narrow || !sub || chapterNames.includes(sub) ? '目錄' : `目錄：${sub}`;
  if ($('#now').textContent !== name) $('#now').textContent = name;

  // 每一章讀了多少；--p 是導覽列底線的長度
  const at = y + vh * 0.4;
  tabs.forEach((a, i) => {
    const p = clamp((at - pos.tabs[i]) / ((pos.tabs[i + 1] ?? pos.end - vh * 0.6) - pos.tabs[i]));
    const on = p > 0 && (p < 1 || i === tabs.length - 1);
    const px = p.toFixed(2);
    if (a.dataset.p !== px) { a.dataset.p = px; a.style.setProperty('--p', px); }
    if (a.hasAttribute('data-on') !== on) { a.toggleAttribute('data-on', on); a.setAttribute('aria-current', on); }
  });

  // 願景：地板鋪好了，人跟著捲動一路走過去
  const w = clamp((y + vh * 0.92 - pos.road) / (vh * 0.75)) * 24 + 1.5;
  if (w !== stepX && !calm) {
    stepX = w;
    roadS.men[0].el.style.left = `${(w / 28) * 100}%`;
    poseStrip(roadS, 0, w, w > 1.5 && w < 25.5 ? 1 : 0);
  }
}
let queued = 0;
addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; onScroll(); }); }, { passive: true });

/* 目錄 */
const tocBtn = $('#tocBtn');
const toc = $('#toc');
const openToc = (o) => { toc.hidden = !o; tocBtn.setAttribute('aria-expanded', o); };
tocBtn.addEventListener('click', () => openToc(toc.hidden));
toc.addEventListener('click', (e) => { if (e.target.closest('a')) openToc(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !toc.hidden) { openToc(false); tocBtn.focus(); } });
document.addEventListener('pointerdown', (e) => { if (!toc.hidden && !e.target.closest('#rule')) openToc(false); });

/* ── 算算你的那一份 ─────────────────────────────────── */
// 級距是概算。實際會設計成隨所得平滑遞增，級距表改了這裡也要一起改
const YEAR = 15515 * 12;
const RATES = [0, 0.2, 0.4, 0.6];
function calc() {
  const pay = +$('#pay_').value;
  const y = pay * 12;
  const k = y <= 5e5 ? 0 : y <= 7e5 ? 1 : y < 1e6 ? 2 : 3;
  const rate = RATES[k];
  $('#payO').textContent = pay >= 150000 ? '15 萬元以上' : `${fmt(pay)} 元`;
  $('#sB').textContent = `${fmt(YEAR * rate)} 元${k === 3 ? '起' : ''}`;
  $('#sK').textContent = `${fmt(YEAR * (1 - rate))} 元${k === 3 ? '以下' : ''}`;
  $('#sT').textContent = k === 0
    ? (pay ? '一毛都不用還。六成的青年和你一樣，全額保留。' : '薪水停了，這筆錢照樣每個月進來。不用申請，也不用先證明什麼。')
    : k === 3 ? '你一樣先領到，隔年報稅時繳回六成到全部，不影響當年度繼續領。'
      : `先領到全額，隔年報稅時繳回 ${rate * 10} 成，其餘留在你手上。這是分級概算，實際會設計成平滑遞增，跨過門檻不會突然多繳一大筆。`;
  const keepM = (1 - rate) * 12;
  $$('#yr i').forEach((e, i) => e.style.setProperty('--b', clamp(i + 1 - keepM) * 100));
  tidy($('#sT'));
  $$('#tax tr').forEach((e, i) => e.classList.toggle('me', i === k));
}
$('#pay_').addEventListener('input', calc);
$('#pre').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('#pay_').value = b.dataset.p; calc(); } });

/* ── 開始 ────────────────────────────────────────── */
function layout() {
  chart.resize();
  stairs();
  births();
  cohort();
  budget();
  measure();
  place(performance.now() / 1000);
  onScroll();
}
tidy();
calc();
say(27);
arrive(27);
layout();
let wide = 0;
new ResizeObserver(() => { // 寬度變了才重畫；展開段落只改高度，重新量位置就好
  if (wide === innerWidth + innerHeight * 1e5) { measure(); return; }
  wide = innerWidth + innerHeight * 1e5;
  layout();
}).observe($('.yp'));
document.fonts?.ready.then(layout);

// 開場：從 11 歲走到 18 歲，停在地板的斷面，再走上鋼索，停在 27 歲
if (!calm && scrollY < 40) {
  x = 11;
  goal = 11;
  say(11);
  place(0);
  intro = [
    setTimeout(() => walkTo(17, 3.6), 500),
    setTimeout(() => { intro = []; walkTo(27, 2.6); }, 4000),
  ];
} else wake();
