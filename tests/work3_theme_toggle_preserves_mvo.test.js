/* Regression: changing the Work 1 theme-source checkbox must not erase an
   already generated LDA/simulated topic set or flip its MVO item to pending.
   Run: node tests/work3_theme_toggle_preserves_mvo.test.js
*/
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function makeNode(tag){
  const node = {
    tagName: String(tag).toUpperCase(),
    nodeType: 1,
    children: [],
    attrs: {},
    style: {},
    className: '',
    parentNode: null,
    _listeners: {},
    _text: null,
    appendChild(child){ this.children.push(child); child.parentNode = this; return child; },
    addEventListener(type, fn){ (this._listeners[type] = this._listeners[type] || []).push(fn); },
    setAttribute(key, value){
      this.attrs[key] = String(value);
      if(key === 'checked') this.checked = true;
    },
    removeAttribute(key){
      delete this.attrs[key];
      if(key === 'checked') this.checked = false;
    },
    querySelector(){ return null; },
    focus(){},
    select(){}
  };
  Object.defineProperty(node, 'textContent', {
    get(){ return this._text != null ? this._text : collectText(this); },
    set(value){ this._text = String(value); }
  });
  Object.defineProperty(node, 'innerHTML', {
    get(){ return ''; },
    set(value){ this.children = []; if(String(value).trim()) this._text = ''; }
  });
  return node;
}

function collectText(node){
  if(node.nodeType === 3) return String(node.text);
  return (node.children || []).map(collectText).join('');
}

function walk(node, out = []){
  if(!node || typeof node !== 'object') return out;
  out.push(node);
  for(const child of (node.children || [])) walk(child, out);
  return out;
}

const document = {
  createElement: makeNode,
  createTextNode: text => ({ nodeType:3, text:String(text), children:[] }),
  getElementById: () => null,
  querySelector: () => null
};

let uidCounter = 0;
const sandbox = {
  console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, String, Number, Boolean, Promise, AbortController,
  document,
  el(tag, attrs = {}, ...children){
    const node = document.createElement(tag);
    for(const [key, value] of Object.entries(attrs || {})){
      if(key === 'class') node.className = value;
      else if(key === 'html') node.innerHTML = value;
      else if(key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
      else if(key === 'style'){
        if(typeof value === 'object') Object.assign(node.style, value);
        else node.style.cssText = value;
      } else if(typeof value === 'boolean'){
        if(value) node.setAttribute(key, ''); else node.removeAttribute(key);
      } else if(value != null) node.setAttribute(key, value);
    }
    for(const child of children.flat()){
      if(child == null || child === false) continue;
      node.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(child) : child);
    }
    return node;
  },
  esc: value => String(value ?? ''),
  uid: prefix => `${prefix || 'id'}_${++uidCounter}`,
  mean: values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0,
  median: values => {
    if(!values.length) return 0;
    const sorted = values.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  },
  sd: () => 0,
  clamp: (value, lo, hi) => Math.max(lo, Math.min(hi, value)),
  autosave(){},
  showToast(){},
  confirm(){ return true; },
  renderBarChart(){},
  backendOnline: false,
  state: null,
  Work1: {},
  Work2: {},
  Work3: {},
  App: { updateSummary(){} },
  Runner: { current:null, start(){ return this.current = { aborted:false, controller:new AbortController() }; }, finish(){ this.current = null; } },
  UI: {
    field(label, input){
      const root = sandbox.el('div', {class:'field'});
      input.fieldLabel = String(label);
      root.appendChild(sandbox.el('span', {}, String(label)));
      root.appendChild(input);
      return root;
    },
    tagsInput(values){
      const root = sandbox.el('div');
      const input = sandbox.el('input');
      root.appendChild(input);
      root.querySelector = selector => selector === 'input' ? input : null;
      return { el:root, get:()=>values };
    }
  },
  AiContext: {
    mountSettings(container, cfg){
      return { current:()=>({ sections:(cfg.needs || []).slice(), fewShot:cfg.fewShotKey || null }), reset(){} };
    }
  },
  API: {
    config: () => ({ apiKey:'' }),
    callJson: async () => ({}),
    manualBox: () => ({})
  },
  Backend: { lda: async () => ({}) }
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'lib', 'interaction.js'), 'utf8'), sandbox, { filename:'lib/interaction.js' });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop3.js'), 'utf8'), sandbox, { filename:'workshop3.js' });

const Work3 = sandbox.Work3;
Work3.rerender = () => {};

const state = {
  settings: { manualMode:false },
  work1: {
    sbu: { name:'诊断 SBU' },
    analysis: {
      openThemes: [{ question:'为什么购买？', texts:['已有答案'], themes:[{ label:'已有主题' }] }]
    },
    personas: [],
    values: {}
  },
  work2: {},
  work3: Work3.defaultData()
};
state.work3.mining.topics = [{
  id: 0,
  label: '恒温体验',
  share: 100,
  keywords: [{ word:'温控器', weight:0.2 }],
  representative_docs: ['原文 A']
}];
state.work3.mining.stats = {
  raw_count: 1,
  valid_count: 1,
  total_words: 3,
  vocab_size: 2,
  coherence: 0.4
};
state.work3.mining.wordFreqTop = [{ word:'温控器', count:1 }];
state.work3.mining.corpusComposition = { real:1, simulated:0, total:1 };
state.work3.mining.ldaEngine = 'pos-v1';
state.work3.mining.ldaStale = false;
state.work3.mining.painMap = Array.from({ length: 5 }, (_, index) => ({
  id: `pain-${index}`,
  pain: `痛点 ${index + 1}`,
  evidence: `证据 ${index + 1}`,
  frequency: '中',
  linkedNeeds: [],
  linkedTopicId: 0,
  type: '痛点',
  scenarioId: ''
}));
sandbox.state = state;

const plate = sandbox.el('div', { class:'plate' });
Work3.render.mining({ querySelector: () => plate });

const themeLabel = walk(plate).find(node =>
  node.tagName === 'LABEL' && collectText(node).includes('包含 Work 1 主题文本')
);
assert(themeLabel, 'render.mining should render the Work 1 theme-source checkbox');
const themeInput = walk(themeLabel).find(node => node.tagName === 'INPUT');
assert(themeInput, 'Work 1 theme-source label should contain a checkbox input');

if(process.env.PROBE_NO_LDA_INVALIDATION === '1'){
  Work3.invalidateLda = () => {};
}

themeInput.checked = false;
for(const listener of themeInput._listeners.change || []){
  listener({ target:themeInput, currentTarget:themeInput, preventDefault(){} });
}

assert.strictEqual(state.work3.mining.includeWork1Themes, false);
assert.strictEqual(
  state.work3.mining.topics.length,
  1,
  'unchecking the Work 1 theme-source option must preserve the existing topics'
);
assert.strictEqual(
  Work3.mvo.mining().checks[0].test(),
  true,
  'the existing-topic MVO check must remain complete after the source toggle'
);

console.log('PASS Work 1 theme-source toggle preserves existing topics and MVO completion');
