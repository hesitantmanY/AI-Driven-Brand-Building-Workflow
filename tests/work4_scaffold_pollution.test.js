/* Regression: W4 example/scaffold content must not make a cold W5 look authored.
   Run: node tests/work4_scaffold_pollution.test.js */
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
    body: { dataset: {} },
    querySelector: () => null,
    getElementById: () => null,
    createElement: () => ({ style:{}, appendChild(){}, addEventListener(){}, setAttribute(){} }),
  },
  el(){ return { appendChild(){ return this; }, addEventListener(){ return this; }, querySelector(){ return null; } }; },
  uid: p => p + '_id',
  mean: () => 0,
  median: () => 0,
  clamp: value => value,
  autosave(){},
  showToast(){},
  state: null,
  Work1: {}, Work2: {}, Work3: {}, Work4: {}, Work5: {},
  UI: {}, App: {}, Runner: {}, API: {},
  JsonExtract: { structured: () => null, lastError: '' },
  Interaction: { deleteButton: attrs => attrs, removeItem: async () => {}, confirm: async () => true },
  AiContext: { buildPrompt: () => [] },
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop4.js'), 'utf8'), sandbox, { filename:'workshop4.js' });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop5.js'), 'utf8'), sandbox, { filename:'workshop5.js' });

const W4 = sandbox.Work4;
const W5 = sandbox.Work5;

const scaffolds = {
  competitorPrices: '【自动从 Work 1 竞品表预填，可编辑覆盖】\n- 竞品 A：$199（高端）',
  ppp: '【自动从 Work 2 · 德国 预填】\n请结合该市场可支配收入（PPP/IMF 数据）、与母国市场的价差建议 1-2 句话谈。可点步首「AI 起草」生成。',
  pricingNumbers: '【自动从 Work 2 · 德国 预填】\n请结合该市场的吉庆数字、.99/.95 习惯、是否含税、增值税惯例填 1-2 句话。可点步首「AI 起草」生成。',
  fxSensitivity: '【自动从 Work 2 · 德国 预填】\n请结合该市场本币稳定性、汇损风险、对冲策略填 1-2 句话。可点步首「AI 起草」生成。',
};

for(const [key, value] of Object.entries(scaffolds)){
  ok('识别精确 scaffold: ' + key, W4.isScaffoldText(key, value) === true);
}
ok('用户编辑过的 scaffold 不识别', W4.isScaffoldText('ppp', scaffolds.ppp + '\n我补充了渠道毛利。') === false);

const migrated = { price: { ...scaffolds, competitorPrices: scaffolds.competitorPrices } };
ok('W4 迁移清空四个精确模板字段', W4.migrateClearScaffolds(migrated) === true
  && Object.values(migrated.price).every(value => value === ''));
ok('W4 迁移幂等', W4.migrateClearScaffolds(migrated) === false);

const edited = { price: { ...scaffolds, ppp:'德国购买力强，但价格敏感。' } };
W4.migrateClearScaffolds(edited);
ok('W4 迁移保留用户手写内容', edited.price.ppp === '德国购买力强，但价格敏感。'
  && edited.price.pricingNumbers === '');
ok('W4 迁移注册在加载期', W4.migrations.includes(W4.migrateClearScaffolds));

const w4 = W4.defaultData();
w4.price = { ...w4.price, ...scaffolds, ppp:'德国购买力强，但价格敏感。' };
sandbox.state = { work4:w4, work5:W5.defaultData(), work1:{ environment:{ competitors:[] } }, work2:{}, work3:{} };
const priceSummary = W4.summaryText('price');
ok('W4 summaryText 不含精确脚手架', !priceSummary.includes('【自动从 Work') && !priceSummary.includes('【自动从 Work 1'));
ok('W4 summaryText 保留真实 PPP', priceSummary.includes('德国购买力强'));
const placeSummary = W4.summaryText('place');
ok('W4 导出不把示例渠道结构当事实', !placeSummary.includes('渠道结构：'));

const seededPlace = '渠道结构：\n- 线上: 自营 20%、第三方平台 80%\n- 线下: 直营 30%、经销商 50%、KA 20%';
const oldW5 = W5.defaultData();
oldW5.ch4_mix.route = '市场范围：出海/跨国';
oldW5.ch4_mix.price = [
  'PPP 校准：' + scaffolds.ppp,
  '数字与尾数：' + scaffolds.pricingNumbers,
  '汇率敏感度：' + scaffolds.fxSensitivity,
  '竞品价格信息：' + scaffolds.competitorPrices,
].join('\n');
oldW5.ch4_mix.place = seededPlace;
ok('W5 迁移清空旧派生脚手架', W5.migrateClearImportedScaffolds(oldW5) === true
  && oldW5.ch4_mix.route === ''
  && oldW5.ch4_mix.price === ''
  && oldW5.ch4_mix.place === '');
ok('W5 迁移幂等', W5.migrateClearImportedScaffolds(oldW5) === false);

const userEdited = W5.defaultData();
userEdited.ch4_mix.price = 'PPP 校准：德国购买力强，但价格敏感。';
userEdited.ch4_mix.place = '线上自营：官网\n渠道结构：\n- 线上: 品牌站 100%';
W5.migrateClearImportedScaffolds(userEdited);
ok('W5 迁移保留已改正文', userEdited.ch4_mix.price.includes('德国购买力强')
  && userEdited.ch4_mix.place.includes('品牌站 100%'));

sandbox.state = {
  work1:{ environment:{ competitors:[] } },
  work2:{},
  work3:{},
  work4:W4.defaultData(),
  work5:W5.defaultData(),
};
const cold = W5.compose4P();
ok('冷启动 compose4P 不含示例渠道/预填价格/默认市场范围',
  !cold.place && !cold.price && !cold.route, JSON.stringify(cold));

sandbox.state.work4.price.ppp = '德国购买力强，价格带需上移。';
sandbox.state.work4.place.structure = [{ name:'线上', children:[{ name:'品牌站', share:100 }] }];
const real = W5.compose4P();
ok('真实用户内容仍进入 compose4P',
  real.price.includes('德国购买力强') && real.place.includes('品牌站 100%'), JSON.stringify(real));

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
