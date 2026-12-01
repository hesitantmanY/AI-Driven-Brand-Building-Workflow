/* 无内容闸口：新项目接上 API 后点生成，不应把空上下文发给模型。
   Run: node tests/ai_no_context_gate.test.js
*/
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const core = fs.readFileSync(path.join(__dirname, '..', 'docs/core-runtime.js'), 'utf8');
const start = core.indexOf('const API = {');
const end = core.indexOf('\n};', start);
const source = core.slice(start, end + 3) + '\nthis.API=API;';

function node(tag, attrs = {}, ...children) {
  const n = {
    tag, attrs, children: children.flat().filter(x => x != null), value: '', style: {},
    appendChild(c) { this.children.push(c); return c; },
    addEventListener(ev, fn) { if (ev === 'click') this.attrs.onclick = fn; },
    click() { this.attrs.onclick?.(); },
    querySelectorAll(sel) {
      const want = sel.replace(/^\./, '');
      const hit = [];
      (function walk(x) {
        for (const c of x.children || []) {
          if (typeof c === 'object') {
            if ((c.attrs.class || '').split(/\s+/).includes(want)) hit.push(c);
            walk(c);
          }
        }
      })(n);
      return hit;
    },
  };
  Object.defineProperty(n, 'textContent', {
    get() { return n.children.map(c => (typeof c === 'object' ? c.textContent : String(c))).join(''); },
    set(v) { n.children = [String(v)]; },
  });
  Object.defineProperty(n, 'innerHTML', { get() { return ''; }, set() { n.children = []; } });
  return n;
}
function find(n, p) {
  if (p(n)) return n;
  for (const c of n.children || []) {
    if (typeof c === 'object') { const r = find(c, p); if (r) return r; }
  }
  return null;
}

function workspace(overrides = {}) {
  return {
    meta: {},
    settings: { manualMode: false, api: { apiKey: 'synthetic', provider: 'deepseek', model: 'm' } },
    work1: {}, work2: {}, work3: {}, work4: {}, work5: {},
    ...overrides,
  };
}

// needsEmpty: AiContext.hasContent 的返回值（模拟「勾选的上下文节是否全空」）
function harness({ needsEmpty = true, manualMode = false, upstream = null, rawCall = false } = {}) {
  const s = {
    console, Map, Set, AbortController, DOMException, Promise, JSON, Math, Array, Object, String, Number, Boolean,
    state: workspace(),
    el: node,
    autosave() {},
    toasts: [],
    showToast(msg) { s.toasts.push(String(msg)); },
    AiContext: { hasContent: () => !needsEmpty },
    Work5: upstream ? { upstreamStatus: () => upstream } : {},
    Runner: {
      current: null,
      start(opts) { if (this.current) return null; return (this.current = { ...opts, aborted: false, done: 0, controller: new AbortController() }); },
      finish() { this.current = null; },
      async checkpoint() {},
      renderUI() {},
    },
    navigations: [],
    calls: 0,
    requests: 0,
    fetch: async () => { s.requests++; return { ok:true, json:async()=>({_text:'{}'}) }; },
  };
  s.window = s;
  s.__gbw = { navigate: q => s.navigations.push(q) };
  vm.createContext(s);
  vm.runInContext(source, s, { filename: 'core-runtime.js#API' });
  s.state.settings.manualMode = manualMode;
  if(!rawCall){
    s.API.call = async () => { s.calls++; return '{}'; };
    s.API.callJson = async () => { s.calls++; return {}; };
  }
  return s;
}

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

const needs = { workId: 'work1', sections: ['sbu', 'personas'] };
const buildPromptWithNeeds = () => [{ role: 'user', content: 'do it' }];

test('上下文全空时不发请求，也不起 Runner 任务', async () => {
  const s = harness({ needsEmpty: true });
  buildPromptWithNeeds.__aiNeeds = () => needs;
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起草', buildPrompt: buildPromptWithNeeds, onResult: () => {} });
  assert.equal(s.calls, 0, 'empty context must not reach the model');
  assert.equal(s.Runner.current, null, 'no task should be started');
});

test('拦截时在容器里给出提示卡与跳转按钮', async () => {
  const s = harness({ needsEmpty: true });
  buildPromptWithNeeds.__aiNeeds = () => needs;
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起草', buildPrompt: buildPromptWithNeeds, onResult: () => {} });
  const notice = find(container, n => (n.attrs.class || '') === 'ai-no-context');
  assert.ok(notice, 'notice card rendered');
  assert.equal(notice.attrs.role, 'status');
  const go = find(notice, n => n.tag === 'button' && (n.attrs.class || '').includes('ai-no-context-go'));
  assert.ok(go, 'jump button rendered');
  assert.match(go.textContent, /去 .* 补齐/);
});

test('跳转按钮走 Router 接缝，冷启动指向 Work 1 第一步', async () => {
  const s = harness({ needsEmpty: true });
  buildPromptWithNeeds.__aiNeeds = () => needs;
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起草', buildPrompt: buildPromptWithNeeds, onResult: () => {} });
  const go = find(container, n => n.tag === 'button' && (n.attrs.class || '').includes('ai-no-context-go'));
  go.click();
  assert.equal(s.navigations.length, 1);
  assert.equal(s.navigations[0].w, '1');
  assert.equal(s.navigations[0].s, 'sbu');
});

test('上游第一个未完成步骤不是 Work 1 时，引导跟着走', async () => {
  const s = harness({
    needsEmpty: true,
    upstream: [
      { n: 1, key: 'I 业务价值体系', done: true, firstStep: 'sbu' },
      { n: 2, key: 'II 目标市场', done: false, firstStep: 'evaluate' },
    ],
  });
  buildPromptWithNeeds.__aiNeeds = () => needs;
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起草', buildPrompt: buildPromptWithNeeds, onResult: () => {} });
  const go = find(container, n => n.tag === 'button' && (n.attrs.class || '').includes('ai-no-context-go'));
  go.click();
  assert.equal(s.navigations.length, 1);
  assert.equal(s.navigations[0].w, '2');
  assert.equal(s.navigations[0].s, 'evaluate');
});

test('有上下文内容时照常生成，不出现提示卡', async () => {
  const s = harness({ needsEmpty: false });
  buildPromptWithNeeds.__aiNeeds = () => needs;
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起草', buildPrompt: buildPromptWithNeeds, onResult: () => {} });
  assert.equal(s.calls, 1);
  assert.equal(find(container, n => (n.attrs.class || '') === 'ai-no-context'), null);
});

test('未声明 needs 的按钮不由闸口负责', async () => {
  const s = harness({ needsEmpty: true });
  const plain = () => [{ role: 'user', content: 'do it' }];
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起名', buildPrompt: plain, onResult: () => {} });
  assert.equal(s.calls, 1);
});

test('buildPrompt 返回的消息携带 __aiNeeds 时 aiButton 同样拦截', async () => {
  const s = harness({ needsEmpty: true });
  const markedBuild = () => {
    const messages = [{ role:'user', content:'do it' }];
    Object.defineProperty(messages, '__aiNeeds', {
      value: () => needs,
      enumerable: false,
    });
    return messages;
  };
  const container = node('div');
  await s.API.aiButton({ button:null, container, label:'起草', buildPrompt:markedBuild, onResult:()=>{} });
  assert.equal(s.calls, 0);
  assert.equal(s.Runner.current, null);
  assert.ok(find(container, n => (n.attrs.class || '') === 'ai-no-context'));
});

test('直接 call/callJson 也会拒绝消息级空上下文', async () => {
  const s = harness({ needsEmpty: true, rawCall: true });
  const marked = () => {
    const messages = [{ role:'user', content:'do it' }];
    Object.defineProperty(messages, '__aiNeeds', {
      value: () => needs,
      enumerable: false,
    });
    return messages;
  };
  await assert.rejects(() => s.API.call(marked()), /上下文为空/);
  await assert.rejects(() => s.API.callJson(marked()), /上下文为空/);
  assert.equal(s.requests, 0);
});

test('手动模式不拦：用户自己带走提示词，知情且可控', async () => {
  const s = harness({ needsEmpty: true, manualMode: true });
  buildPromptWithNeeds.__aiNeeds = () => needs;
  let manual = 0;
  s.API.manualBox = () => { manual++; };
  const container = node('div');
  await s.API.aiButton({ button: null, container, label: '起草', buildPrompt: buildPromptWithNeeds, onResult: () => {} });
  assert.equal(manual, 1, 'manual box still offered');
  assert.equal(find(container, n => (n.attrs.class || '') === 'ai-no-context'), null);
});

test('流水线所有单元的上下文都空时整条不启动', async () => {
  const s = harness({ needsEmpty: true });
  const unit = () => { const f = () => [{ role: 'user', content: 'x' }]; f.__aiNeeds = () => needs; return f; };
  const container = node('div');
  let writes = 0;
  await s.API.aiPipeline({
    button: null, container, label: '流水线',
    units: [{ key: 'a', label: 'A', buildPrompt: unit(), onResult: () => writes++ }],
    store: { get: () => [], set: () => {} },
  });
  assert.equal(s.calls, 0);
  assert.equal(writes, 0);
  assert.ok(find(container, n => (n.attrs.class || '') === 'ai-no-context'), 'notice rendered once');
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('PASS ' + name); }
    catch (e) { failed++; console.log('FAIL ' + name + ' — ' + e.message); }
  }
  console.log(`\n${tests.length - failed} pass / ${failed} fail`);
  process.exit(failed ? 1 : 0);
})();
