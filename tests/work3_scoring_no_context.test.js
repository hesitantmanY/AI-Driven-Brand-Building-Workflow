/* W3 double-dimension scoring dependency metadata and preflight.
   Run: node tests/work3_scoring_no_context.test.js */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

const sandbox = {
  console, setTimeout, clearTimeout, Date, JSON, Math, Object, Array, String, Number, Boolean,
  document: { body: { dataset: {} }, querySelector: () => null },
  el: function(tag, attrs, ...children){
    return { tag, attrs:attrs||{}, children, appendChild(){ return this; }, addEventListener(){ return this; }, querySelector(){ return null; } };
  },
  uid: (p='id') => p + '_id',
  mean: () => 0,
  median: () => 0,
  clamp: (v,lo,hi) => Math.max(lo, Math.min(hi, v)),
  autosave(){},
  showToast(){},
  state: null,
  Work1:{}, Work2:{}, Work3:{}, UI:{}, App:{}, Runner:{}, API:{},
};
sandbox.window = sandbox;
sandbox.AiContext = {
  tagMessages(messages, needs){
    Object.defineProperty(messages, '__aiNeeds', {
      value: () => ({ workId:needs.workId, sections:needs.sections.slice() }),
      enumerable:false,
    });
    return messages;
  },
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop2.js'), 'utf8'), sandbox, { filename:'workshop2.js' });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop3.js'), 'utf8'), sandbox, { filename:'workshop3.js' });
const W3 = sandbox.Work3;

function state(){
  return {
    meta:{},
    settings:{ manualMode:false, api:{ apiKey:'synthetic' } },
    work1:{ sbu:{ name:'测试品牌', category:'消费品' }, personas:[], analysis:{ openThemes:[] }, environment:{ competitors:[] } },
    work2:{},
    work3:W3.defaultData(),
  };
}

(async()=>{
  sandbox.state = state();
  let blocked = null, starts = 0, calls = 0;
  sandbox.API = {
    config(){ return { apiKey:'synthetic' }; },
    _blockIfNoContext(_container, needs){ blocked=needs; return true; },
    async callJson(){ calls++; return {}; },
  };
  sandbox.Runner = {
    start(){ starts++; return null; },
    finish(){},
    renderUI(){},
    async checkpoint(){},
    tick(){},
    current:null,
  };
  const result = await W3.runDoubleScoring(null, null, null);
  ok('评分：空上下文在 Runner/API 前拦截', result === false && starts === 0 && calls === 0);
  ok('评分：needs 精确为 sbu/personas/painMap/scenarios',
    blocked && blocked.workId === 'work3'
    && blocked.sections.join(',') === 'sbu,personas,painMap,scenarios',
    JSON.stringify(blocked));

  sandbox.state = state();
  const candidate = { id:'c1', name:'卖点 A', description:'方案 A', evidence:'证据 A' };
  sandbox.state.work3.candidates = [candidate];
  let tagged = null;
  sandbox.API = {
    config(){ return { apiKey:'synthetic' }; },
    async callJson(messages){
      tagged = messages.__aiNeeds ? messages.__aiNeeds() : null;
      const result = {};
      W3.defaultData().dimensions.implementability.forEach(d=>{ result[d.key]=6; });
      return result;
    },
  };
  sandbox.Runner = {
    signal(){ return undefined; },
    tick(){},
    async checkpoint(){},
    current:null,
  };
  await W3._scoreAxis('implementability', {
    aborted:false,
    controller:{ signal:{} },
  });
  ok('评分：raw messages 携带相同 __aiNeeds',
    tagged && tagged.workId === 'work3'
    && tagged.sections.join(',') === 'sbu,personas,painMap,scenarios',
    JSON.stringify(tagged));

  console.log(`\n${pass} pass / ${fail} fail`);
  process.exit(fail ? 1 : 0);
})().catch(error=>{ console.error(error); process.exit(1); });
