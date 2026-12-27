// 釘住的長圖：45 年的薪水。
//
// 為什麼這樣寫：
// 舊版是「捲過門檻才播一段 0.9 秒的動畫」，手指在動、畫面沒動，然後突然跳一下，感覺像卡頓。
// 現在整張圖是位置 q（0 到 5）的函數：捲動時手指動多少，線就長多少，再加一點緩衝讓滑鼠滾輪也滑順。
// 停止捲動時，q 會自己走到這一步的完成畫面（settle），所以不論停在哪裡都不會看到半成品；
// 同一步裡往回捲也不倒退，換到上一步才往回走。
// 每一步只有一個主角：主角加粗、用亮色、線頭有光圈和跑動的數字；其他線退到背景。
// 座標軸與標籤只在尺寸改變時建立一次，捲動時只改屬性，不重建節點。
import S from '../../data/policy-series.json';
import { tidy } from './_type.js';

const GOLD = '#F2B44C';
const WHITE = '#fff';
const SOFT = '#8FC3E4';
const LINE = '#4a6c86';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);
// 關鍵影格：[[q, 值], …]，中間平滑補間
function key(q, k) {
  if (q <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (q <= k[i][0]) return lerp(k[i - 1][1], k[i][1], smooth((q - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
}

// 每條線：起始年、線長出來的時段、不透明度、粗細。step 2 的主角是實質人均 GDP，step 3 是股價；薪資永遠是金色
// 第 4 步（q 在 3 到 4 之間）整張折線圖由 .is-grid 關掉，換成百格圖。這裡不要再寫跟著捲動的淡出：
// 讀者停在兩步之間時，折線只會淡出一半，跟百格圖疊在一起。3.5 前後的變化都發生在看不到的時候。
const SERIES = [
  { id: 'nominal', name: '名目人均 GDP', from: 1980, color: SOFT, grow: [[1.15, 0], [1.7, 1]], show: [[1.1, 0], [1.2, 0.6], [1.95, 0.6], [2.15, 0]], width: [[0, 2.5]] },
  { id: 'real', name: '實質人均 GDP', from: 1980, color: '#fff', grow: [[1.15, 0], [1.7, 1]], show: [[1.1, 0], [1.2, 1], [2, 1], [2.3, 0.35], [3.45, 0.35], [3.55, 0.16]], width: [[2, 5], [2.3, 2.5]] },
  { id: 'house', name: '房價指數', from: 2003, color: SOFT, grow: [[2.35, 0], [2.8, 1]], show: [[2.3, 0], [2.4, 0.75], [3.45, 0.75], [3.55, 0.16]], width: [[0, 2.5]] },
  { id: 'stock', name: '股價指數', from: 2003, color: '#fff', grow: [[2.35, 0], [2.8, 1]], show: [[2.3, 0], [2.4, 1], [3.45, 1], [3.55, 0.6]], width: [[3.45, 5], [3.55, 2.5]] },
  { id: 'wage', name: '實質薪資', from: 1980, color: GOLD, grow: [[0, 0.12], [0.75, 1]], show: [[0, 1]], width: [[0, 6], [2.3, 6], [2.5, 7]] },
];
const TICKS = [1980, 1990, 2000, 2003, 2010, 2015, 2020, 2025];
const SOURCES = [
  '資料：勞動部、行政院主計總處。1980 年 = 1',
  '資料：行政院主計總處、勞動部。1980 年 = 1',
  '資料：行政院主計總處、勞動部、臺灣證券交易所。2003 年 = 1，股價以該年第一個交易日為 1',
  '資料：臺灣證券交易所、勞動部。台股以市值權重換算，截至 2026 年 8 月',
  '資料：勞動部、臺灣證券交易所。薪水為全體受僱員工的平均，扣除物價，不含獎金與加班費；股市以各年最後交易日計',
];

export function longChart({ root, svg, tip, source, waffle, calm }) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a = {}, p = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
  // 只有值真的變了才寫進畫面，沒動的線和標籤就不會重畫
  const memo = new WeakMap();
  const set = (e, a) => {
    let m = memo.get(e);
    if (!m) memo.set(e, m = {});
    for (const k in a) {
      const v = typeof a[k] === 'number' ? Math.round(a[k] * 100) / 100 : a[k];
      if (m[k] !== v) { m[k] = v; if (k === 'text') e.textContent = v; else e.setAttribute(k, v); }
    }
  };

  // ── 節點只建立一次 ──
  const band = el('rect', { fill: '#fff' });
  const area = el('path', { fill: GOLD });
  const base = el('path', { stroke: LINE });
  const one = el('path', { stroke: SOFT, 'stroke-dasharray': '3 6' });
  const oneT = el('text', { x: 0 });
  oneT.textContent = '起點 = 1';
  const ticks = TICKS.map((y) => { const t = el('text'); t.textContent = y; return t; });
  const lines = SERIES.map((s) => {
    const g = el('g');
    return {
      ...s, g,
      // 淡色的完整線形：線還沒畫完時先看得到全貌，畫面不會空一大塊
      ghost: el('path', { fill: 'none', stroke: s.color, 'stroke-width': 2.5, 'stroke-opacity': 0.3, 'stroke-linejoin': 'round' }, g),
      path: el('path', { fill: 'none', stroke: s.color, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g),
      dot: el('circle', { fill: s.color }, g),
      val: el('text', { class: 'v', fill: s.color }, g),
      label: el('text', {}, g),
    };
  });
  for (const l of lines) l.label.textContent = l.name;
  // 光圈是 HTML 元素，由顯示卡合成；放在 SVG 裡會讓整張圖每一格都重畫
  for (const l of lines) {
    l.halo = document.createElement('span');
    l.halo.className = 'halo';
    l.halo.innerHTML = `<i style="background:${l.color}"></i>`;
    svg.parentElement.append(l.halo);
  }
  const gap = el('path', { fill: 'none', stroke: GOLD, 'stroke-width': 2 });
  const gapT = el('text', { class: 'gap' });
  gapT.textContent = '差 3.2 倍'; // 8.3 ÷ 2.6
  const bandT = el('text', { class: 'gap' });
  const from5 = [WHITE, GOLD].map((fill) => el('circle', { r: 5, fill, opacity: 0 })); // 第五步：起點那年的兩個點
  const cursor = el('path', { stroke: '#fff', opacity: 0 });

  let W = 0;
  let H = 0;
  let q = 0; // 畫面現在的位置
  let goal = 0; // 捲動要它去的位置
  let step = -1;
  let since = null; // { from 起點年, who 你 18 歲／你出生, wage, stock 從那年到 2025 年的倍數 }；null 表示從 2003 年看起
  let view = null;

  function draw() {
    if (!W || !H) return;
    const m = W < 620;
    const right = W - (m ? 92 : 148);
    const z = key(q, [[1.95, 0], [2.4, 1]]);
    const top = key(q, [[0.96, 3.1], [1.25, 15.4], [1.95, 15.4], [2.4, 7]]);
    const from = lerp(1980, 2003, z);
    const X = (y) => 2 + ((y - from) / (2025 - from)) * (right - 2);
    const Y = (v) => 34 + (1 - v / top) * (H - 66);
    const at = (l, y) => { // 某一年的倍數；1980 起的線在拉近時改以 2003 年為 1
      const a = S[l.id];
      const p = clamp(y - l.from, 0, a.length - 1);
      const i = Math.min(a.length - 2, Math.floor(p));
      const v = lerp(a[i], a[i + 1], p - i);
      return l.from === 1980 ? v / lerp(1, a[23], z) : v;
    };
    view = { X, from, at, right };
    set(base, { d: `M2 ${Y(0)}H${right}` });
    set(one, { d: `M2 ${Y(1)}H${right}`, opacity: 0.8 });
    set(oneT, { y: Y(1) + 20, opacity: top > 9 ? 0 : 1 });
    TICKS.forEach((y, i) => {
      const near = [2003, 2015].includes(y) ? clamp(z * 3 - 2) : [1980, 1990, 2000].includes(y) ? clamp(1 - z * 3) : 1;
      const hide = y < from - 0.01 || (m && (y === 2015 || y === 1990 || (y === 2020 && z < 0.5)));
      set(ticks[i], { x: X(y), y: H - 8, 'text-anchor': X(y) < 24 ? 'start' : 'middle', opacity: hide ? 0 : near });
    });

    for (const l of lines) {
      const o = key(q, l.show);
      set(l.g, { opacity: o });
      if (o < 0.5) l.halo.hidden = true;
      if (o < 0.01) continue;
      const start = Math.max(l.from, from);
      const head = lerp(l.from, 2025, key(q, l.grow));
      if (head <= start) { set(l.g, { opacity: 0 }); l.halo.hidden = true; continue; }
      let d = `M${X(start).toFixed(1)} ${Y(at(l, start)).toFixed(1)}`;
      for (let y = Math.floor(start) + 1; y < head; y++) d += `L${X(y).toFixed(1)} ${Y(at(l, y)).toFixed(1)}`;
      let rest = '';
      if (head < 2025) for (let y = Math.floor(head) + 1; y <= 2025; y++) rest += `L${X(y).toFixed(1)} ${Y(at(l, y)).toFixed(1)}`;
      set(l.ghost, { d: rest && `${d}${rest}` });
      const v = at(l, head);
      const hx = X(head);
      const hy = Y(v);
      const w = key(q, l.width);
      set(l.path, { d: `${d}L${hx.toFixed(1)} ${hy.toFixed(1)}`, 'stroke-width': w });
      set(l.dot, { cx: hx, cy: hy, r: w > 4 ? 8 : 5 });
      const lead = w > 4; // 主角
      l.halo.hidden = !lead || o < 0.5;
      l.halo.style.transform = `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px)`;
      // 配角的數字等線長完才出現，免得兩個標籤疊在一起
      let say = lead || head > 2024.6 ? 1 : 0;
      let num = v.toFixed(l.id === 'wage' && z > 0.6 ? 2 : 1);
      let name = l.name;
      if (q > 3.5) { // 第五步：只留薪水和股市，倍數改從讀者的起點年算，跟上面那段文字一致
        const x = since ? since[l.id] : l.id === 'wage' || l.id === 'stock' ? v : 0;
        if (!x) say = 0;
        else num = x.toFixed(l.id === 'wage' ? 2 : 1);
        if (since) name = `${m ? '' : `${since.who}後的`}${l.id === 'wage' ? '薪水' : '股市'}`;
      }
      set(l.val, { text: `${num} 倍`, class: lead ? 'v lead' : 'v', x: hx + 16, y: hy - (lead ? 2 : 1), opacity: say });
      set(l.label, { text: name, x: hx + 16, y: hy + 18, opacity: say });
    }

    // 第二步：把經濟與薪水之間的差距塗出來
    const gapO = key(q, [[1.62, 0], [1.8, 1], [1.95, 1], [2.08, 0]]);
    const [real, wage] = [lines[1], lines[4]];
    if (gapO > 0.01) {
      let a = '';
      for (let y = 1980; y <= 2025; y++) a += `${y > 1980 ? 'L' : 'M'}${X(y).toFixed(1)} ${Y(at(real, y)).toFixed(1)}`;
      for (let y = 2025; y >= 1980; y--) a += `L${X(y).toFixed(1)} ${Y(at(wage, y)).toFixed(1)}`;
      set(area, { d: `${a}Z` });
      const x = X(2025);
      set(gap, { d: `M${x} ${Y(8.3) + 12}V${Y(2.6) - 12}M${x - 6} ${Y(8.3) + 20}l6 -8 6 8M${x - 6} ${Y(2.6) - 20}l6 8 6 -8` });
      set(gapT, { x: x + 16, y: Y(5.1) });
    }
    set(area, { opacity: gapO * 0.2 });
    set(gap, { opacity: gapO });
    set(gapT, { opacity: gapO });

    // 第五步：從你 18 歲那年開始的區間
    const bandO = since ? key(q, [[4.1, 0], [4.35, 1]]) : 0;
    const y0 = since ? Math.max(2003, since.from) : 2003;
    const bx = X(Math.max(from, y0));
    const by = Y(top * 0.93);
    set(band, { x: bx, width: Math.max(0, lerp(bx, X(2025), key(q, [[4.1, 0], [4.7, 1]])) - bx), y: by, height: Y(0) - by, opacity: bandO * 0.14 });
    const roomy = bx < right - 150; // 右邊太窄就寫在區間的左側，不壓到股市的線
    set(bandT, { text: since ? `${since.who}以後` : '', x: roomy ? bx + 10 : bx - 10, 'text-anchor': roomy ? 'start' : 'end', y: by + 24, opacity: bandO });
    [lines[3], lines[4]].forEach((l, i) => set(from5[i], { cx: bx, cy: Y(at(l, y0)), opacity: since && since.from >= 2003 ? bandO : 0 }));
  }

  function announce(raw) {
    const i = Math.min(4, Math.floor(raw + 0.06));
    if (i === step) return false;
    step = i;
    root.querySelectorAll('.cap').forEach((c, k) => c.classList.toggle('on', k === i));
    root.querySelectorAll('.dots i').forEach((c, k) => c.classList.toggle('on', k === i));
    source.textContent = SOURCES[i];
    tidy(source);
    waffle.classList.toggle('on', i === 3);
    svg.parentElement.classList.toggle('is-grid', i === 3); // 折線圖與百格圖由同一個開關切換，永遠只看得到一張
    leave();
    return true;
  }

  // 緩衝：每一格把距離縮短一部分，滑鼠滾輪一格一格跳的時候也是連續的
  let pace = 85; // 毫秒，越大越慢
  let idle = 0;
  let raf = 0;
  let last = 0;
  function tick(now) {
    const dt = Math.min(50, now - last);
    last = now;
    q += (goal - q) * (1 - Math.exp(-dt / pace));
    if (Math.abs(goal - q) < 0.0008) q = goal;
    draw();
    raf = q === goal ? 0 : requestAnimationFrame(tick);
  }
  function go() { if (!raf && q !== goal) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function settle() { pace = 220; goal = Math.max(goal, step + 0.92); go(); }
  // near：圖已經進到畫面裡。第一步不跟捲動，一看得到就自己畫完，讀者第一眼才不會以為網頁壞了
  function scrollTo(p, near) {
    const raw = clamp(p) * 5;
    const turned = announce(raw);
    if (calm) { // 減少動態：直接停在每一步的完成畫面
      const rest = step + (step === 3 ? 0.6 : 0.92);
      if (q !== rest) { q = rest; draw(); }
      return;
    }
    goal = turned ? raw : Math.max(goal, raw);
    pace = Math.abs(goal - q) > 0.6 ? 150 : 85;
    clearTimeout(idle);
    if (raw > 0 && raw < 5) idle = setTimeout(settle, 140);
    if (step === 0 && near) { goal = Math.max(goal, 0.92); pace = 300; }
    go();
  }

  function leave() { tip.style.opacity = 0; cursor.setAttribute('opacity', 0); }
  svg.addEventListener('pointermove', (e) => {
    if (step === 3 || !view || raf) return;
    const px = e.clientX - svg.getBoundingClientRect().left;
    const y = Math.round(view.from + ((px - 2) / (view.right - 2)) * (2025 - view.from));
    if (y < view.from || y > 2025) return leave();
    const rows = lines.filter((l) => key(q, l.show) > 0.1 && y >= l.from && y <= lerp(l.from, 2025, key(q, l.grow))).map((l) => `${l.name} ${view.at(l, y).toFixed(2)} 倍`);
    if (!rows.length) return leave();
    tip.innerHTML = `<b>${y} 年</b><br>${rows.reverse().join('<br>')}`;
    tip.style.left = `${Math.min(view.X(y) + 14, W - tip.offsetWidth)}px`;
    tip.style.opacity = 1;
    set(cursor, { d: `M${view.X(y)} 10V${H - 28}`, opacity: 0.6 });
  });
  svg.addEventListener('pointerleave', leave);

  function resize() {
    if (svg.clientWidth === W && svg.clientHeight === H) return;
    W = svg.clientWidth;
    H = svg.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    draw();
  }
  new ResizeObserver(resize).observe(svg); // 圖的大小一變就重新量，光圈才會跟著線頭
  return { scrollTo, resize, since(v) { since = v; draw(); } };
}
