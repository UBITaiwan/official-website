// 小人的骨架（SVG 字串）。關節分組的名稱對應 _walker.js：
// a 手臂、e 前臂、l 大腿、k 小腿；f 前側、b 後側。腳底在 y = 177。
export function figure(light = false) {
  const body = light ? '#DCEDF8' : '#163A54';
  const back = light ? '#8FC3E4' : '#2B5D82';
  return `<svg class="fig" viewBox="0 0 100 180" fill="none" stroke-linecap="round" stroke-linejoin="round"><g class="j-all">`
    + `<g class="j-ab" stroke="${back}" stroke-width="9"><path d="M50 60V86"/><g class="j-eb"><path d="M50 86V108"/></g></g>`
    + `<g class="j-lb" stroke="${back}" stroke-width="12"><path d="M50 106V138"/><g class="j-kb"><path d="M50 138V171H58"/></g></g>`
    + `<g class="j-lf" stroke="${body}" stroke-width="12"><path d="M50 106V138"/><g class="j-kf"><path d="M50 138V171H58"/></g></g>`
    + `<rect class="tor" x="34" y="48" width="32" height="64" rx="15" fill="#F2B44C"/>`
    + `<g class="j-af" stroke="${body}" stroke-width="9"><path d="M50 60V86"/><g class="j-ef"><path d="M50 86V108"/></g></g>`
    + `<circle cx="50" cy="28" r="17" fill="${body}"/></g></svg>`;
}
