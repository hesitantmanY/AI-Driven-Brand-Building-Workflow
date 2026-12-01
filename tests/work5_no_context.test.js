/* W5 润色/摘要的空内容闸口：没有正文时不起任务、不发请求，改为提示 + 引导跳转。
   Run: node tests/work5_no_context.test.js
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

function emptyPlan() {
  return {
    meta: {},
    settings: { manualMode: false, api: { apiKey: 'synthetic' } },
    work1: {}, work2: {}, work3: {}, work4: {},
    work5: {
      ch1_business: '',
      ch2_environment: { political: '', economic: '', social: '', technological: '' },
      ch3_strategy: { segmentation: '', targeting: '', positioning: '' },
      ch4_mix: { product: '', price: '', place: '', promotion: '' },
      ch5_outlook: '',
    },
  };
}

function harness(state) {
  const calls = { notices: [], runnerStarts: [], api: [], toasts: [] };
  const sandbox = {
    console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, String, Number, Boolean,
    document: {
      createElement: () => ({ appendChild() {}, setAttribute() {}, style: {} }),
      head: { appendChild() {} }, getElementById: () => null, querySelector: () => null,
    },
    el() { return { appendChild() { return this; } }; },
    esc: s => String(s ?? ''),
    autosave() {},
    showToast(m) { calls.toasts.push(String(m)); },
    confirm: () => true,
    saveNow: async () => true,
    Archive: { create: async () => ({ id: 'time_x', name: '合成' }) },
    state,
    Work1: {}, Work2: {}, Work3: {}, Work4: {}, Work5: {}, App: {},
    Runner: { start() { calls.runnerStarts.push(1); return null; }, finish() {}, renderUI() {}, async checkpoint() {} },
    API: {
      noContextNotice(host, opts) { calls.notices.push(opts && opts.message || ''); },
      call: async () => { calls.api.push('call'); return ''; },
      callJson: async () => { calls.api.push('callJson'); return {}; },
    },
    UI: { mountMvo() {}, mountMark() {}, mountGuard() { return true; }, demoNote() { return null; } },
    AiContext: { buildPrompt: () => [] },
    renderMatrix() {},
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'lib/interaction.js'), 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'workshop5.js'), 'utf8'), sandbox, { filename: 'workshop5.js' });
  sandbox.Work5.rerender = () => {};
  return { W5: sandbox.Work5, calls };
}

const button = { parentElement: { tag: 'host' } };

(async () => {
  // 1. 空策划 → 没有可润色单元
  {
    const { W5 } = harness(emptyPlan());
    ok('polishTargets() 空策划返回空列表', Array.isArray(W5.polishTargets()) && W5.polishTargets().length === 0);
  }

  // 2. 全文润色：空正文 → 提示卡，不起任务、不发请求
  {
    const { W5, calls } = harness(emptyPlan());
    await W5.aiPolishAll(button);
    ok('全文润色空正文 → 走闸口提示', calls.notices.length === 1, JSON.stringify(calls));
    ok('全文润色空正文 → 不启动 Runner', calls.runnerStarts.length === 0);
    ok('全文润色空正文 → 不发 API 请求', calls.api.length === 0);
    ok('全文润色提示语说明无法生成', /无法润色/.test(calls.notices[0]), calls.notices[0]);
  }

  // 3. 只有空白字符也算没有内容
  {
    const st = emptyPlan();
    st.work5.ch1_business = '   \n  ';
    const { W5, calls } = harness(st);
    await W5.aiPolishAll(button);
    ok('纯空白章节不被当成可润色内容', calls.notices.length === 1 && calls.runnerStarts.length === 0, JSON.stringify(calls));
  }

  // 4. 单章润色：该章为空 → 提示
  {
    const { W5, calls } = harness(emptyPlan());
    await W5.aiPolish('ch1_business', '业务概况', button);
    ok('单章润色空章节 → 走闸口提示', calls.notices.length === 1 && calls.runnerStarts.length === 0);
    ok('单章提示语点名该章', /业务概况/.test(calls.notices[0]), calls.notices[0]);
  }

  // 5. 4P 润色 / 4P 摘要表：4P 为空 → 提示，且摘要表不再先起任务
  {
    const a = harness(emptyPlan());
    await a.W5.aiPolish4P(button);
    ok('4P 润色空正文 → 走闸口提示', a.calls.notices.length === 1 && a.calls.runnerStarts.length === 0, JSON.stringify(a.calls));

    const b = harness(emptyPlan());
    await b.W5.aiSummary4P(button);
    ok('4P 摘要表空正文 → 走闸口提示', b.calls.notices.length === 1, JSON.stringify(b.calls));
    ok('4P 摘要表空正文 → 不启动 Runner', b.calls.runnerStarts.length === 0);
  }

  // 6. 有正文时照常进入润色（闸口不误伤）
  {
    const st = emptyPlan();
    st.work5.ch1_business = '品牌主打深夜现磨豆浆，门店集中在大学城商圈。';
    const { W5, calls } = harness(st);
    ok('polishTargets() 认出非空章节', W5.polishTargets().length === 1);
    const started = await W5.aiPolishAll(button);
    ok('有正文时不再提示', calls.notices.length === 0, JSON.stringify(calls));
    ok('有正文时 Runner 被调用', calls.runnerStarts.length === 1);
  }

  console.log(`\n${pass} pass / ${fail} fail`);
  process.exit(fail === 0 ? 0 : 1);
})();
