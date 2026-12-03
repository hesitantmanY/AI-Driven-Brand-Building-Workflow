/* W4 脚手架不得进入 W5 正文：剥离在读取（structureP）与加载（migrate）两处都要生效。
   覆盖 2026-12-01 修掉的缺口：place 的种子结构在 W5 normalizeBullets 之后是「· 」，
   旧正则只认 runtime 的「- 」，导致已归一化的档案清不掉。
   Run: node tests/work5_scaffold_purge.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', 'docs');
let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

function harness({ work4Summary = null } = {}) {
  const s = {
    console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, String, Number, Boolean,
    document: {
      createElement: () => ({ appendChild() {}, setAttribute() {}, style: {} }),
      head: { appendChild() {} }, getElementById: () => null, querySelector: () => null,
    },
    el() { return { appendChild() { return this; } }; },
    esc: x => String(x ?? ''),
    autosave() {}, showToast() {}, confirm: () => true, saveNow: async () => true,
    Archive: { create: async () => ({ id: 'x', name: 'y' }) },
    state: { meta: {}, settings: { api: {} }, work1: {}, work2: {}, work3: {}, work5: { ch4_mix: {} } },
    Work1: {}, Work2: {}, Work3: {},
    Work4: work4Summary ? { summaryText: work4Summary } : {},
    Work5: {}, App: {},
    Runner: { start() { return null; }, finish() {}, renderUI() {}, async checkpoint() {} },
    API: { callJson: async () => null, call: async () => '' },
    UI: { mountMvo() {}, mountMark() {}, mountGuard() { return true; }, demoNote() { return null; } },
    AiContext: { buildPrompt: () => [] },
    renderMatrix() {},
  };
  s.window = s;
  vm.createContext(s);
  for (const f of ['lib/interaction.js', 'workshop5.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), s, { filename: f });
  }
  return { W5: s.Work5, state: s.state };
}

const PRICE = 'PPP 校准：【自动从 Work 2 · 目标市场 预填】\n请结合该市场可支配收入（PPP/IMF 数据）、与母国市场的价差建议 1-2 句话谈。可点步首「AI 起草」生成。';
const PLACE_DOT = '渠道结构：\n· 线上: 自营 20%、第三方平台 80%\n· 线下: 直营 30%、经销商 50%、KA 20%';
const PLACE_DASH = '渠道结构：\n- 线上: 自营 20%、第三方平台 80%\n- 线下: 直营 30%、经销商 50%、KA 20%';
const COMPETITORS = '竞品价格信息：【自动从 Work 1 竞品表预填，可编辑覆盖】\n· 甲：99 元（高端）';

{
  const { W5 } = harness();
  ok('价格引导整对清除（含后续「请结合…」句）', W5._stripImportedScaffolds(PRICE, 'price') === '');
  ok('place 种子（实心点 ·，W5 归一化后的形态）被清除', W5._stripImportedScaffolds(PLACE_DOT, 'place') === '');
  ok('place 种子（runtime 破折号 -）仍被清除', W5._stripImportedScaffolds(PLACE_DASH, 'place') === '');
  ok('竞品预填块（实心点）被清除', W5._stripImportedScaffolds(COMPETITORS, 'price') === '');

  const real = '策略：高端定价\n\n· 线上: 自营 40%、第三方平台 60%';
  ok('用户改过的渠道结构原样保留', W5._stripImportedScaffolds(real, 'place') === real);
  const mixed = '毛利率目标 42%\n\n' + PRICE;
  ok('真实正文 + 脚手架：只去脚手架，正文留下',
    W5._stripImportedScaffolds(mixed, 'price').trim() === '毛利率目标 42%');
}

{
  const { W5, state } = harness();
  const mix = state.work5.ch4_mix;
  mix.route = '市场范围：国内市场';
  mix.price = PRICE;
  mix.place = '  ' + PLACE_DOT;
  const first = W5.migrateClearImportedScaffolds(state.work5);
  ok('迁移：route/price/place 三处脚手架被清空',
    first === true && mix.route === '' && mix.price === '' && mix.place === '',
    JSON.stringify({ route: mix.route, price: mix.price.slice(0, 12), place: mix.place.slice(0, 12) }));
  const second = W5.migrateClearImportedScaffolds(state.work5);
  ok('迁移幂等：第二次零变更', second === false);
}

{
  const { W5, state } = harness({
    work4Summary: key => key === 'price' ? PRICE : key === 'place' ? PLACE_DOT : '',
  });
  state.work5.ch4_mix = {};
  const out = W5.compose4P();
  ok('compose4P 不再把 W4 脚手架写进策划书',
    !out.price && !out.place, JSON.stringify(out));
}

{
  const { W5, state } = harness();
  state.work5.ch4_mix = { price: PRICE, place: PLACE_DOT, product: '真实产品正文' };
  ok('structureP(price) 读路径也剥离', W5.structureP('price') === '');
  ok('structureP(place) 读路径也剥离', W5.structureP('place') === '');
  ok('structureP 对真实字段不误伤', W5.structureP('product') === '真实产品正文');
}


console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);