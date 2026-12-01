/* Node test: 标签输入提交后必须让步区闸门（MVO / 下一步 CTA）立即重新评估。

   事故（2026-11-29 用户报「1.3 添加新画像后无法进入 1.4」）：
   MVO「每个画像有痛点与价值观」是 live 判据：新加的画像 values=[] 时
   「下一步：价值体系」隐藏。用户在画像卡里补痛点、再回车加一个价值观
   标签——state 已满足全部 checks，但「下一步」仍不出现。原因是
   UI.tagsInput 回车只 push 数组 + 回调 onChange（autosave），从不派发
   DOM 事件；而 mvoCard / CTA 的活体同步只监听步区 sec 的 input/change。
   最后一个动作是加标签时，闸门已过而按钮不显形——再随便敲一个字才出现。
   Vue 画像卡（/app/）已显式派发冒泡 change，本测试锁死 runtime tagsInput
   与它同约定：提交/删除/撤销标签都要派发冒泡 change。

   Run: node tests/tags_input_gate_sync.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); }
}

/* Minimal DOM: parentNode + bubbling dispatchEvent so a wrap-level change
   event can reach the delegated listeners mvoCard installed on sec. */
function makeNode(tag){
  const node = {
    tagName: String(tag).toUpperCase(),
    nodeType: 1,
    children: [],
    attrs: {},
    style: {},
    className: '',
    dataset: {},
    parentNode: null,
    _listeners: {},
    value: '',
    checked: false,
    appendChild(child){ if(child && typeof child === 'object') child.parentNode = this; this.children.push(child); return child; },
    addEventListener(type, fn){ (this._listeners[type] || (this._listeners[type] = [])).push(fn); },
    dispatchEvent(event){
      const ev = { target: this, type: event.type, bubbles: !!event.bubbles };
      const fire = n => (n._listeners[ev.type] || []).slice().forEach(fn => fn({ ...ev, currentTarget: n }));
      fire(this);
      if(ev.bubbles){
        let parent = this.parentNode;
        while(parent){ fire(parent); parent = parent.parentNode; }
      }
      return true;
    },
    setAttribute(key, value){ this.attrs[key] = String(value); if(key === 'value') this.value = String(value); },
    removeAttribute(key){ delete this.attrs[key]; },
    querySelector(selector){ return findNode(this, matchesSelector(selector)); },
    querySelectorAll(selector){ return findNodes(this, matchesSelector(selector)); },
  };
  let textValue = null;
  Object.defineProperty(node, 'textContent', {
    get(){ return textValue === null ? textOf(node) : textValue; },
    set(value){ textValue = String(value); },
  });
  Object.defineProperty(node, 'innerHTML', {
    get(){ return ''; },
    set(_value){ this.children = []; },
  });
  Object.defineProperty(node, 'isConnected', {
    get(){
      let n = this;
      while(n.parentNode) n = n.parentNode;
      return n.__isSec === true;
    },
  });
  node.classList = {
    add(...names){ names.forEach(name => { const set = new Set(node.className.split(/\s+/).filter(Boolean)); set.add(name); node.className = [...set].join(' '); }); },
    remove(...names){ names.forEach(name => { const set = new Set(node.className.split(/\s+/).filter(Boolean)); set.delete(name); node.className = [...set].join(' '); }); },
    contains(name){ return node.className.split(/\s+/).includes(name); },
    toggle(name, force){
      const wanted = force === undefined ? !node.classList.contains(name) : !!force;
      if(wanted) node.classList.add(name); else node.classList.remove(name);
      return wanted;
    },
  };
  return node;
}
function matchesSelector(selector){
  if(selector === '.metric-next[data-gated]'){
    return n => n.nodeType === 1 && n.className.split(/\s+/).includes('metric-next')
      && Object.prototype.hasOwnProperty.call(n.attrs, 'data-gated');
  }
  if(selector.startsWith('.')){
    const cls = selector.slice(1);
    return n => n.nodeType === 1 && n.className.split(/\s+/).includes(cls);
  }
  return n => n.nodeType === 1 && n.tagName === selector.toUpperCase();
}
function findNode(root, pred){
  if(pred(root)) return root;
  for(const child of root.children || []){
    const hit = findNode(child, pred);
    if(hit) return hit;
  }
  return null;
}
function findNodes(root, pred, out = []){
  if(pred(root)) out.push(root);
  for(const child of root.children || []) findNodes(child, pred, out);
  return out;
}
function textOf(node){
  if(node.nodeType === 3) return String(node.text);
  return (node.children || []).map(textOf).join('');
}

class EventStub {
  constructor(type, opts = {}){ this.type = String(type); this.bubbles = !!opts.bubbles; this.cancelable = !!opts.cancelable; }
}

const documentStub = {
  createElement: makeNode,
  createTextNode: text => ({ nodeType: 3, text: String(text), children: [] }),
  getElementById: () => null,
  querySelector: () => null,
};
function el(tag, attrs = {}, ...children){
  const node = makeNode(tag);
  for(const [key, value] of Object.entries(attrs || {})){
    if(key === 'class') node.className = String(value);
    else if(key === 'html') node.innerHTML = String(value);
    else if(key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if(key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if(typeof value === 'boolean'){ if(value) node.setAttribute(key, ''); else node.removeAttribute(key); }
    else if(value == null) continue;
    else node.setAttribute(key, value);
  }
  for(const child of children.flat()){
    if(child == null || child === false) continue;
    node.appendChild(typeof child === 'string' || typeof child === 'number' ? documentStub.createTextNode(child) : child);
  }
  return node;
}

/* The gate mirrors Work1.mvo.personas: three checks, the middle one requires
   EVERY persona to carry painPoints (>5 chars) and at least one values tag. */
const workState = {
  personas: [
    { id: 'p1', painPoints: ' nightly heat wakes me up ', values: ['健康'] },
    { id: 'p2', painPoints: ' baby room temperature swings ', values: ['安心'] },
    { id: 'p3', painPoints: ' 新加的画像痛点已写但价值观还没有 ', values: [] },
  ],
  scenarios: [{ id: 'sc1' }],
};
const Work1Stub = {
  NEXT_STEPS: { personas: 'metrics' },
  titles: { metrics: '价值体系（CBBE 指标评分）' },
  mvo: {
    personas: () => ({
      checks: [
        { label: '至少 3 个客户画像', test: () => workState.personas.length >= 3 },
        { label: '每个画像有痛点与价值观', test: () => workState.personas.every(p => (p.painPoints || '').trim().length > 5 && (p.values || []).length > 0) },
        { label: '至少 1 个使用场景的价值矩阵', test: () => workState.scenarios.length >= 1 },
      ],
      note: '',
    }),
  },
};

const sandbox = {
  console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, String, Number, Boolean, Event: EventStub,
  document: documentStub,
  el,
  esc: s => String(s == null ? '' : s),
  uid: prefix => String(prefix || 'id') + '_stub',
  clamp: (value, lo, hi) => Math.max(lo, Math.min(hi, value)),
  autosave(){},
  showToast(){},
  confirm: () => true,
  backendOnline: false,
  state: { meta: { demoCase: false }, work1: { personas: workState.personas, scenarios: workState.scenarios } },
  Work1: Work1Stub, Work2: {}, Work3: {}, Work4: {}, Work5: {}, App: {},
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'lib', 'interaction.js'), 'utf8'), sandbox, { filename: 'lib/interaction.js' });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'lib', 'ui.js'), 'utf8'), sandbox, { filename: 'lib/ui.js' });
const UI = sandbox.UI;

/* Step section: the CTA + the MVO card whose live sync is delegated to sec's
   input/change listeners (this is exactly how W1 renders the step). */
const sec = el('section');
sec.__isSec = true;
const cta = UI.stepNextCta(1, 'personas');
sec.appendChild(cta);
UI.mvoCard(Work1Stub.mvo.personas(), sec);

ok('CTA is hidden while the newly added persona has no values tag',
  cta.classList.contains('metric-next--hidden') === true,
  { hidden: cta.classList.contains('metric-next--hidden') });
ok('gate itself is the only blocker (state fails the middle check)',
  cta._gate() === false && workState.personas.length === 3,
  { gate: cta._gate() });

/* The user's final action: type a value and press Enter in the tag input. */
const tags = UI.tagsInput(() => workState.personas[2].values, '输入后回车添加', next => { workState.personas[2].values = next; });
sec.appendChild(tags.el);
const tagInput = findNode(tags.el, n => n.tagName === 'INPUT');
tagInput.value = '品质';
(tagInput._listeners.keydown || []).slice().forEach(fn => fn({ key: 'Enter', preventDefault(){} }));

ok('Enter commits the value tag into the persona', workState.personas[2].values.length === 1 && workState.personas[2].values[0] === '品质',
  workState.personas[2].values);
ok('gate passes after the tag commit', cta._gate() === true);
ok('Enter commit must re-open the CTA immediately (tagsInput dispatches a bubbling change)',
  cta.classList.contains('metric-next--hidden') === false,
  { hidden: cta.classList.contains('metric-next--hidden') });

/* Removing the only values tag must close the CTA again without extra input. */
tags.set([]);
ok('clearing tags re-closes the CTA through the same change event',
  workState.personas[2].values.length === 0 && cta.classList.contains('metric-next--hidden') === true,
  { values: workState.personas[2].values, hidden: cta.classList.contains('metric-next--hidden') });

/* Chinese IME: the Enter that commits the composition is isComposing=true and
   must not be treated as a tag commit — the typed text stays for a blur commit. */
tagInput.value = '品质';
(tagInput._listeners.keydown || []).slice().forEach(fn => fn({ key: 'Enter', isComposing: true, preventDefault(){} }));
ok('IME Enter is not a tag commit', workState.personas[2].values.length === 0 && tagInput.value === '品质',
  { values: workState.personas[2].values, value: tagInput.value });
(tagInput._listeners.blur || []).slice().forEach(fn => fn({}));
ok('blur commits the composed text and re-opens the CTA',
  workState.personas[2].values.length === 1 && cta.classList.contains('metric-next--hidden') === false,
  { values: workState.personas[2].values, hidden: cta.classList.contains('metric-next--hidden') });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);