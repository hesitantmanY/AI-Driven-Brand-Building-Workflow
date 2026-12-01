/* W4 runtime per-P AI draft dependency metadata and preflight.
   Run: node tests/work4_drafts_no_context.test.js */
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
  document: {
    body:{ dataset:{} },
    querySelector:()=>null,
    createElement:()=>({ style:{}, appendChild(){}, addEventListener(){}, setAttribute(){} }),
  },
  el(){ return { appendChild(){ return this; }, addEventListener(){ return this; }, querySelector(){ return null; } }; },
  uid:p=>p+'_id',
  mean:()=>0,
  median:()=>0,
  clamp:v=>v,
  autosave(){},
  showToast(){},
  state:null,
  Work1:{}, Work2:{}, Work3:{}, Work4:{}, Work5:{}, UI:{}, App:{}, Runner:{}, API:{},
  JsonExtract:{ structured:()=>null, lastError:'' },
  Interaction:{ deleteButton:a=>a, removeItem:async()=>{}, confirm:async()=>true },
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
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop4.js'), 'utf8'), sandbox, { filename:'workshop4.js' });
const W4 = sandbox.Work4;

function state(){
  return {
    meta:{},
    settings:{ manualMode:false, api:{ apiKey:'synthetic' } },
    work1:{ sbu:{ name:'测试品牌', category:'消费品', summary:'智能产品' }, environment:{ competitors:[] } },
    work2:{ selectedTiers:{ tier1:{ name:'德国' } } },
    work3:{
      proposition:{ chosenValueText:'可靠温控', positioningStatement:'为家庭提供稳定温控' },
      identity:{ mbti:'INTJ', chosenSlogan:'稳稳守护' },
      candidates:[{ name:'精准温控', selected:true, description:'温差小于 0.5 度' }],
    },
    work4:W4.defaultData(),
    work5:{},
  };
}

(async()=>{
  sandbox.state = state();
  W4.caseLocked = () => false;
  let blocked = null, aiCalls = 0;
  sandbox.API = {
    config(){ return { apiKey:'synthetic' }; },
    _blockIfNoContext(_container, needs){ blocked=needs; return true; },
    aiButton(){ aiCalls++; },
  };
  const blockedBtn = { textContent:'AI 起草', disabled:false, parentElement:null };
  const blockedResult = W4.runAiDraft('promotion', {}, blockedBtn);
  ok('W4 起草：空上下文在 AIButton 前拦截',
    blockedResult === false && aiCalls === 0 && blockedBtn.disabled === false);
  ok('W4 起草：promotion needs 与 Vue/单一来源一致',
    blocked && blocked.workId === 'work4'
    && blocked.sections.join(',') === 'route,sbu,markets,positioning,differentiators,product,price,place',
    JSON.stringify(blocked));

  sandbox.state = state();
  sandbox.API = {
    config(){ return { apiKey:'synthetic' }; },
    _blockIfNoContext(){ return false; },
    aiButton(options){
      const messages = options.buildPrompt();
      const tagged = messages.__aiNeeds ? messages.__aiNeeds() : null;
      ok('W4 起草：runtime raw prompt 携带 __aiNeeds',
        tagged && tagged.workId === 'work4'
        && tagged.sections.join(',') === 'route,sbu,markets,positioning,differentiators,product,price,place',
        JSON.stringify(tagged));
    },
  };
  const liveBtn = { textContent:'AI 起草', disabled:false, parentElement:null };
  W4.runAiDraft('promotion', {}, liveBtn);
  ok('W4 起草：有上下文时进入 AIButton', liveBtn.disabled === true && liveBtn.textContent === '生成中…');
  ok('W4 单一依赖表包含四步',
    ['product','price','place','promotion'].every(k=>Array.isArray(W4.AI_PROMPT_NEEDS[k])));

  console.log(`\n${pass} pass / ${fail} fail`);
  process.exit(fail ? 1 : 0);
})().catch(error=>{ console.error(error); process.exit(1); });
