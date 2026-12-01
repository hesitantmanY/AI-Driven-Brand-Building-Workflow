/* Node test: "上一步" navigation is always available and crosses workshop
   boundaries when the current workshop is on its first step. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0;
let fail = 0;
function ok(name, condition, detail) {
  if (condition) {
    pass++;
    console.log('PASS ' + name);
  } else {
    fail++;
    console.log('FAIL ' + name + (detail ? ' — ' + detail : ''));
  }
}

function makeNode(tag) {
  return {
    tagName: String(tag).toUpperCase(),
    children: [],
    attrs: {},
    listeners: {},
    className: '',
    appendChild(child) { this.children.push(child); return child; },
    addEventListener(type, fn) { this.listeners[type] = fn; },
    setAttribute(key, value) { this.attrs[key] = String(value); },
    querySelector(selector) {
      const wanted = selector.replace(/^\./, '').toUpperCase();
      return this.children.find(child =>
        child.tagName === wanted || String(child.className || '').split(/\s+/).includes(selector.slice(1))
      ) || null;
    },
  };
}

const calls = [];
const sandbox = {
  console,
  Date,
  JSON,
  Math,
  Object,
  Array,
  String,
  Number,
  Boolean,
  document: {
    createElement: makeNode,
    createTextNode: text => ({ nodeType: 3, text: String(text), children: [] }),
  },
  el(tag, attrs = {}, ...children) {
    const node = makeNode(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'class') node.className = value;
      else if (key === 'onclick') node.listeners.click = value;
      else if (value != null) node.setAttribute(key, value);
    }
    for (const child of children.flat()) {
      if (child == null || child === false) continue;
      node.appendChild(child);
    }
    return node;
  },
  Work1: {
    steps: [{ id: 'sbu', label: '1. SBU' }, { id: 'environment', label: '2. 环境分析' }],
    titles: { sbu: '业务基本情况与竞争', environment: '环境分析' },
  },
  Work2: {
    steps: [{ id: 'framework', label: '1. 构建评估体系' }, { id: 'evaluate', label: '2. 评估候选市场' }],
    titles: { framework: '构建评估体系', evaluate: '评估候选市场' },
  },
  Work3: {
    steps: [{ id: 'scenarios', label: '1. 场景细分' }],
    titles: { scenarios: '场景细分' },
  },
  Work4: {
    steps: [{ id: 'route', label: '1. 路径' }, { id: 'promotion', label: '5. 促销' }],
    titles: { route: '路径', promotion: '传播促销 / 客户关系' },
  },
  Work5: {
    steps: [{ id: 'plan', label: '策划书' }],
    titles: {},
  },
  App: {
    goWork(n, step) { calls.push(['work', n, step]); },
    goStep(id) { calls.push(['step', id]); },
  },
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'docs', 'lib', 'ui.js'), 'utf8'),
  sandbox,
  { filename: 'ui.js' },
);
const UI = sandbox.UI;

function click(cta) {
  const button = cta.children.find(child => child.tagName === 'BUTTON');
  button.listeners.click();
}

ok('W1 first step has no previous', UI.stepPrevCta(1, 'sbu') === null);

{
  const cta = UI.stepPrevCta(1, 'environment');
  const button = cta && cta.children[0];
  ok('same-workshop previous exists and is not gated',
    cta?.className === 'metric-prev' && !cta.attrs['data-gated']);
  ok('same-workshop previous label is accessible',
    button?.attrs['aria-label'] === '上一步：业务基本情况与竞争');
  calls.length = 0;
  click(cta);
  ok('same-workshop previous calls App.goStep',
    JSON.stringify(calls) === JSON.stringify([['step', 'sbu']]), JSON.stringify(calls));
}

{
  const cta = UI.stepPrevCta(2, 'framework');
  calls.length = 0;
  click(cta);
  ok('cross-workshop previous switches work with the target step atomically',
    JSON.stringify(calls) === JSON.stringify([['work', 1, 'environment']]),
    JSON.stringify(calls));
}

{
  const cta = UI.stepPrevCta(4, 'promotion');
  calls.length = 0;
  click(cta);
  ok('W4 internal previous points to route',
    JSON.stringify(calls) === JSON.stringify([['step', 'route']]), JSON.stringify(calls));
}

{
  const cta = UI.stepPrevCta(5, 'plan');
  calls.length = 0;
  click(cta);
  ok('W5 previous returns to W4 final step',
    JSON.stringify(calls) === JSON.stringify([['work', 4, 'promotion']]),
    JSON.stringify(calls));
}

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail ? 1 : 0);
