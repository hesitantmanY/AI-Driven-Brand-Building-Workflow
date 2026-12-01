/* W2 Delphi persona dependency metadata and preflight gate.
   Run: node tests/work2_persona_no_context.test.js */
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
  uid: (p='id') => p + '_id',
  mean: () => 0,
  median: () => 0,
  clamp: (v,lo,hi) => Math.max(lo, Math.min(hi, v)),
  autosave(){},
  showToast(){},
  state: null,
  Work2: {}, UI: {}, App: {}, Runner: {}, API: {},
};
sandbox.window = sandbox;
sandbox.AiContext = {
  tr: (text) => String(text || ''),
  fewShotText: () => '',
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
const W2 = sandbox.Work2;

function baseState(){
  const work2 = W2.defaultData();
  work2.delphi.recruitment.perspectives = [{
    name:'财务视角',
    rationale:'关注回本',
    keySignals:['回本周期'],
  }];
  return {
    meta:{},
    settings:{ manualMode:false, api:{ apiKey:'synthetic' } },
    work1:{
      sbu:{ name:'测试品牌', category:'消费品', scope:'东南亚' },
      environment:{ ourCapabilities:{}, competitors:[] },
      personas:[],
    },
    work2,
  };
}

(async()=>{
  sandbox.state = baseState();
  let blockedNeeds = null;
  let starts = 0;
  let calls = 0;
  sandbox.API = {
    _blockIfNoContext(_container, needs){
      blockedNeeds = needs;
      return true;
    },
    async callJson(){ calls++; return {}; },
  };
  sandbox.Runner = {
    start(){ starts++; return { done:0, aborted:false, controller:new AbortController() }; },
    signal(){ return undefined; },
    tick(){},
    renderUI(){},
    finish(){},
  };
  await W2.runPersonas(null);
  ok('空上下文预检发生在 Runner/API 之前', blockedNeeds && starts === 0 && calls === 0);
  ok('W2 persona needs 五节声明（含 sbu 与环境/竞品/画像）',
    blockedNeeds.workId === 'work2'
    && blockedNeeds.sections.join(',') === 'sbu,environment,competitors,personas,indicators',
    JSON.stringify(blockedNeeds));

  sandbox.state = baseState();
  let tagged = null;
  starts = 0;
  calls = 0;
  sandbox.API = {
    _blockIfNoContext(){ return false; },
    async callJson(messages){
      calls++;
      tagged = messages.__aiNeeds ? messages.__aiNeeds() : null;
      const ratings = {};
      W2.allIndicators().forEach(ind => { ratings[ind.id] = 0.5; });
      return { ratings, reasoning:'测试赋权' };
    },
  };
  W2.rerender = () => {};
  await W2.runPersonas(null);
  ok('实际 messages 携带相同 __aiNeeds', tagged
    && tagged.workId === 'work2'
    && tagged.sections.join(',') === 'sbu,environment,competitors,personas,indicators',
    JSON.stringify(tagged));
  ok('有上下文时照常启动并完成调用', starts === 1 && calls === 1);

  console.log(`\n${pass} pass / ${fail} fail`);
  process.exit(fail ? 1 : 0);
})().catch(error=>{ console.error(error); process.exit(1); });
