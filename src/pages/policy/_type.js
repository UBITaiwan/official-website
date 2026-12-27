// 中文斷行的保險，三頁共用。只調整「在哪裡換行」，不改任何文字。
// 1. 數字和單位黏在一起：「35 歲」不會被拆成兩行。
// 2. 每一段最後 6 個字黏在一起：最後一行不會只剩一兩個字或一個句點。
// 標題不在這裡處理：標題用 word-break: keep-all，加上手動放的 <wbr>。
const BLOCK = 'p, li, dt, dd, figcaption, small, td, th, caption';
const UNIT = /(\d) (?=[歲年個元萬億兆倍月日人步間成天])/g;
const TAIL = 6;
const SKIP = 'sup, .nb, no-break, h1, h2, h3, h4, h5, summary, button';

export function tidy(root = document.querySelector('.yp')) {
  const list = [...root.querySelectorAll(BLOCK)];
  if (root.matches(BLOCK)) list.push(root);
  for (const e of list) {
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, (n) => (n.parentElement.closest(BLOCK) === e && !n.parentElement.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP));
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const n of nodes) {
      const t = n.data.replace(UNIT, '$1\u00a0');
      if (t !== n.data) n.data = t;
    }
    if (e.querySelector('.nb, no-break') || e.textContent.trim().length < 16) continue;
    const n = nodes.reverse().find((v) => v.data.trim().length > 1); // 註腳後面的單一句號不算
    if (!n) continue;
    const end = n.data.trimEnd().length;
    if (end <= TAIL) continue;
    const r = document.createRange();
    r.setStart(n, end - TAIL);
    r.setEnd(n, end);
    r.surroundContents(document.createElement('no-break')); // 自訂標籤，不會被各區塊的 span 樣式影響
  }
}
