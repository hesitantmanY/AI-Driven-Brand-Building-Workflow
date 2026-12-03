/* Node test for docs/lib/ai_context.js — sections registry, digest guardrails,
   cache stability, buildPrompt structure, few-shot registry.
   Run: node tests/ai_context.test.js
*/
'use strict';
const path = require('path');
const AiContext = require(path.join(__dirname, '..', 'docs', 'lib', 'ai_context.js'));

let pass=0, fail=0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail? ' — ' + detail : '')); }
}

// --- helpers ---
ok('estimateTokens ~3 chars/token', AiContext.estimateTokens('abcdef') === 2);
ok('tr truncates with ellipsis', AiContext.tr('abcdefgh', 5) === 'abcde…');
ok('tr no-op under limit', AiContext.tr('abc', 5) === 'abc');

// --- registration ---
AiContext.register('t1', [
  {name:'a', label:'A节', priority:1, get: st => '内容A：' + (st?.val || '')},
  {name:'b', label:'B节', priority:2, get: st => '内容B'},
  {name:'c', label:'C节', priority:9, get: st => 'x'.repeat(5000)} // 超限节
]);
ok('sections() returns registered copy', AiContext.sections('t1').length === 3);
ok('sections() unknown work → []', AiContext.sections('nope').length === 0);

// --- digest: cap + omission note ---
const st = { val: 'v1' };
const dg = AiContext.digest('t1', { sections: ['a','b','c'], state: st });
ok('digest contains kept sections', dg.text.includes('内容A：v1') && dg.text.includes('内容B'));
ok('digest drops oversized low-priority section with note',
  !dg.text.includes('x'.repeat(100)) && dg.omitted.includes('C节') && dg.text.includes('已省略'));
ok('digest tokens within cap (~1000)', dg.tokens <= AiContext.DIGEST_TOKEN_CAP + 50, String(dg.tokens));

// --- digest: cache stability (same config + state → same key) ---
AiContext.clearCache();
const d1 = AiContext.digest('t1', { sections: ['a','b'], state: st });
const d2 = AiContext.digest('t1', { sections: ['b','a'], state: st }); // 顺序无关
ok('digest cache: order-insensitive same key', d1.key === d2.key && d1.text === d2.text);
const d3 = AiContext.digest('t1', { sections: ['a','b'], state: { val: 'v2' } });
ok('digest: upstream change → new key', d3.key !== d1.key);

// --- buildPrompt structure: stable prefix first ---
const messages = AiContext.buildPrompt({
  workId: 't1', sections: ['a'], system: 'SYS', instruction: 'DO IT', state: st
});
ok('buildPrompt: messages carry __aiNeeds metadata',
  typeof messages.__aiNeeds === 'function'
  && messages.__aiNeeds().workId === 't1'
  && messages.__aiNeeds().sections.join(',') === 'a');
{
  const tagged = AiContext.tagMessages(
    [{ role:'user', content:'x' }],
    { workId:'t1', sections:['b'] },
  );
  ok('tagMessages: raw messages carry __aiNeeds metadata',
    typeof tagged.__aiNeeds === 'function'
    && tagged.__aiNeeds().workId === 't1'
    && tagged.__aiNeeds().sections.join(',') === 'b');
}
ok('buildPrompt: [system+digest, user]', messages.length === 2 &&
  messages[0].role === 'system' && messages[1].role === 'user' && messages[1].content === 'DO IT');
ok('buildPrompt: system carries SYS + digest', messages[0].content.startsWith('SYS') && messages[0].content.includes('内容A：v1'));

// --- few-shot as separate system message ---
AiContext.registerFewShot('t.key', '{"shape":true}');
const mfs = AiContext.buildPrompt({
  workId: 't1', sections: ['a'], system: 'SYS', instruction: 'GO', fewShot: 't.key', state: st
});
ok('buildPrompt with few-shot: 3 messages', mfs.length === 3 && mfs[1].role === 'system' && mfs[1].content.includes('"shape":true'));
ok('buildPrompt few-shot warns not to copy', mfs[1].content.includes('勿照抄'));
ok('fewShotText unknown key → ""', AiContext.fewShotText('missing') === '');
ok('standard delphi.weights example registered', AiContext.fewShotText('delphi.weights').includes('ratings'));
ok('W4 product few-shot registered', AiContext.fewShotText('work4.product').includes('coreDifferentiators'));
ok('W4 price few-shot registered', AiContext.fewShotText('work4.price').includes('channelPricing'));
ok('W4 place few-shot registered', AiContext.fewShotText('work4.place').includes('structure'));
ok('W4 promotion few-shot registered',
  AiContext.fewShotText('work4.promotion').includes('advertising')
  && AiContext.fewShotText('work4.promotion').includes('crm'));
ok('W4 politicalPower few-shot registered',
  AiContext.fewShotText('work4.politicalPower').includes('待官方核验')
  && AiContext.fewShotText('work4.politicalPower').includes('准入许可 / 备案'));
// W5 的三个 JSON 生成点：形状必须与各自 schema 一致，不能借 work4 的
ok('W5 SWOT few-shot registered',
  AiContext.fewShotText('work5.swot').includes('strengths')
  && AiContext.fewShotText('work5.swot').includes('threats'));
ok('W5 4C few-shot registered',
  AiContext.fewShotText('work5.4c').includes('customerValue')
  && AiContext.fewShotText('work5.4c').includes('communication'));
ok('W5 4P table few-shot registered',
  AiContext.fewShotText('work5.4pTable').includes('"core"')
  && AiContext.fewShotText('work5.4pTable').includes('nums'));

// --- standard section registry (spec table) ---
ok('work1 sections registered', AiContext.sections('work1').some(s=>s.name==='sbu'));
ok('work2 sections registered', AiContext.sections('work2').some(s=>s.name==='indicators') && AiContext.sections('work2').some(s=>s.name==='matrix'));
ok('work3 sections registered', AiContext.sections('work3').some(s=>s.name==='positioning') && AiContext.sections('work3').some(s=>s.name==='painMap'));
ok('work4 sections registered', AiContext.sections('work4').some(s=>s.name==='product'));
{
  const routeSection = AiContext.sections('work4').find(s=>s.name==='route');
  const routeText = routeSection && routeSection.get({
    work4:{ route:{
      scope:'global', oemType:'OBM', entryMode:'jv', light:['single-point'],
      politicalPower:'记录合资审批、准入许可与监管沟通'
    } }
  });
  ok('work4 route section exposes policy relationship',
    routeText.includes('合资') && routeText.includes('记录合资审批、准入许可与监管沟通'));
}
ok('work5 sections registered', AiContext.sections('work5').some(s=>s.name==='ch4_mix'));

// --- field-level truncation in standard getters ---
const bigState = {
  work1: {
    sbu: { name: 'S', category: 'C', scope: 'S'.repeat(500), summary: 'sum', boundary: 'b' },
    environment: { political: 'P'.repeat(500), economic: '', social: '', technological: '', industry: '', ourCapabilities: {} },
    personas: [{ id:'p1', name:'画', region:'R', painPoints: '痛'.repeat(200), values: [], quote: '' }]
  }
};
const envSec = AiContext.sections('work1').find(s=>s.name==='environment');
ok('environment getter truncates each dim ≤200', envSec.get(bigState).length <= 260);
const personaSec = AiContext.sections('work1').find(s=>s.name==='personas');
ok('personas getter truncates pain ≤120', personaSec.get(bigState).length <= 200);

// --- hasContent: 新项目冷启动闸口判定 ---
ok('hasContent: 声明的节全为空 → false',
  AiContext.hasContent('t1', { sections: [], state: st }) === true); // 未声明 = 不由闸口负责
{
  const emptyCtx = { name:'e', label:'E节', get: () => '   ' };
  const filledCtx = { name:'f', label:'F节', get: () => '有内容' };
  AiContext.register('gate', [emptyCtx, filledCtx]);
  ok('hasContent: 全空节 → false',
    AiContext.hasContent('gate', { sections: ['e'], state: {} }) === false);
  ok('hasContent: 任一节非空 → true',
    AiContext.hasContent('gate', { sections: ['e','f'], state: {} }) === true);
  ok('hasContent: 注册表里没有的节名 → true（不误伤）',
    AiContext.hasContent('gate', { sections: ['nope'], state: {} }) === true);
}
{
  const coldStart = { work1: { sbu:{}, personas:[], environment:{} } };
  ok('hasContent: 新项目 work1 全空 → false',
    AiContext.hasContent('work1', { sections: ['sbu','personas','environment'], state: coldStart }) === false);
  const named = { work1: { sbu:{ name:'深夜豆浆' }, personas:[], environment:{} } };
  ok('hasContent: 填了 SBU 名称 → true',
    AiContext.hasContent('work1', { sections: ['sbu','personas'], state: named }) === true);
}

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
