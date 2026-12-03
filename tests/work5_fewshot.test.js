/* W5 的 JSON 生成点必须带自己的 few-shot（SWOT / 4C / 4P 摘要表）。
   形状与各自 schema 对齐，不能借 work4.*（那是 W4 的输入结构）。
   Run: node tests/work5_fewshot.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', 'docs');
const AiContext = require(path.join(root, 'lib', 'ai_context.js'));

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

const cfgs = [];
const apiCalls = [];
const sandbox = {
  console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, String, Number, Boolean,
  document: {
    createElement: () => ({ appendChild() {}, setAttribute() {}, style: {} }),
    head: { appendChild() {} }, getElementById: () => null, querySelector: () => null,
  },
  el() { return { appendChild() { return this; } }; },
  esc: s => String(s ?? ''),
  autosave() {},
  showToast() {},
  confirm: () => true,
  saveNow: async () => true,
  Archive: { create: async () => ({ id: 'time_x', name: '合成' }) },
  state: {
    meta: {},
    settings: { manualMode: false, api: { apiKey: 'synthetic' } },
    work1: { sbu: { name: '合成品牌', summary: '一句话概述' } },
    work2: { decision: { tier1: { name: '合成市场', rationale: '合成理由' } } },
    work3: { mining: { painMap: [] } },
    work4: {},
    work5: {
      ch1_business: '业务正文',
      ch2_environment: { political: 'P', economic: 'E', social: 'S', technological: 'T' },
      ch4_mix: { product: '产品正文', price: '价格正文', place: '渠道正文', promotion: '推广正文' },
    },
  },
  Work1: {}, Work2: {}, Work3: {}, Work4: {}, Work5: {}, App: {},
  Runner: { start() { return null; }, finish() {}, renderUI() {}, async checkpoint() {} },
  API: {
    callJson: async (messages) => { apiCalls.push(messages); return {}; },
    call: async (messages) => { apiCalls.push(messages); return ''; },
  },
  AiContext: {
    ...AiContext,
    buildPrompt(cfg) { cfgs.push(cfg); return AiContext.buildPrompt(cfg); },
  },
  UI: { mountMvo() {}, mountMark() {}, mountGuard() { return true; }, demoNote() { return null; } },
  renderMatrix() {},
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'lib/interaction.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'workshop5.js'), 'utf8'), sandbox, { filename: 'workshop5.js' });
const W5 = sandbox.Work5;
W5.rerender = () => {};
W5._run = (button, label, fn) => fn({});

(async () => {
  /* _msgs 透传 few-shot 键：真 AiContext 会把示例拼成第二条 system 消息 */
  {
    const withFs = W5._msgs('SYS', 'USER', ['ch4_mix'], 'work5.4pTable');
    ok('_msgs 传键 → 多出一条 few-shot system 消息', withFs.length === 3 && withFs[1].role === 'system', String(withFs.length));
    ok('few-shot 消息带「勿照抄」并含表格形状', /勿照抄/.test(withFs[1].content) && withFs[1].content.includes('"core"'), withFs[1].content.slice(0, 80));

    const noFs = W5._msgs('SYS', 'USER', ['ch4_mix']);
    ok('_msgs 不传键 → 没有 few-shot 消息', noFs.length === 2, String(noFs.length));
  }

  /* 三个生成点各自带对应键 */
  cfgs.length = 0;
  await W5._genSwot({});
  ok('_genSwot 使用 work5.swot', cfgs.at(-1) && cfgs.at(-1).fewShot === 'work5.swot', JSON.stringify(cfgs.at(-1) && cfgs.at(-1).fewShot));

  cfgs.length = 0;
  await W5._gen4C({});
  ok('_gen4C 使用 work5.4c', cfgs.at(-1) && cfgs.at(-1).fewShot === 'work5.4c', JSON.stringify(cfgs.at(-1) && cfgs.at(-1).fewShot));

  cfgs.length = 0;
  apiCalls.length = 0;
  await W5.aiSummary4P({ parentElement: null });
  ok('aiSummary4P 使用 work5.4pTable', cfgs.at(-1) && cfgs.at(-1).fewShot === 'work5.4pTable', JSON.stringify(cfgs.at(-1) && cfgs.at(-1).fewShot));
  ok('aiSummary4P 真的发出了请求（不是只断言提示词）', apiCalls.length === 1);

  /* 纯文本润色不该被塞 JSON 示例 */
  cfgs.length = 0;
  apiCalls.length = 0;
  await W5.aiPolish('ch1_business', '业务概况', null);
  ok('纯文本润色不带 JSON few-shot',
    apiCalls.length === 1 && apiCalls[0].length === 2 && cfgs.every(c => !c.fewShot),
    JSON.stringify({ calls: apiCalls.length, cfgs }));

  console.log(`\n${pass} pass / ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();