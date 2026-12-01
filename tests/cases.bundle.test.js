/* Node test: 案例 bundle 与 HTML 挂载（2026-09-01 架构评审候选 3）。

   - bundle.js 是唯一浏览器入口（file:// 兼容，不能 fetch JSON）；
   - HTML 只挂 bundle.js + loader.js，不再有 30 个 per-case script 标签；
   - bundle 与源码文件等价（同一组 window 全局）。

   Run: node tests/cases.bundle.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const bundlePath = path.join(root, 'docs', 'cases', 'bundle.js');
// 2026-12-01：运行时脚本由 Vue 入口的单一 manifest 顺序加载。
const runtimeLoaderSrc = fs.readFileSync(path.join(root, 'web', 'src', 'runtime', 'load-runtime.js'), 'utf8');
const loaderSrc = fs.readFileSync(path.join(root, 'docs', 'cases', 'loader.js'), 'utf8');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

ok('bundle.js exists', fs.existsSync(bundlePath));
const bundleSrc = fs.existsSync(bundlePath) ? fs.readFileSync(bundlePath, 'utf8') : '';

// Bundle 与源码一致：每个品牌 index.js 的 global 赋值都出现
const brandRe = /^[ ]*'([a-z0-9-]+)': \{/gm;
const brands = [];
let m;
while((m = brandRe.exec(loaderSrc)) !== null) brands.push(m[1]);
ok('loader registry has 5 brands', brands.length === 5, String(brands.length));
for(const b of brands){
  ok('bundle includes ' + b + ' index global',
    bundleSrc.includes('window.__case_' + b.replace(/-/g, '_') + ' = index'));
}

// Bundle 加载等价性：fake window 下产生 30 个全局
const fakeWindow = {};
const savedWindow = global.window;
global.window = fakeWindow;
global.document = { addEventListener(){} };
require(bundlePath);
global.window = savedWindow;
const globals = Object.keys(fakeWindow).filter(k => k.startsWith('__case_'));
ok('bundle defines 30 case globals', globals.length === 30, String(globals.length));

// 2026-11-29: demo personas are intentionally unnamed — P1/P2… is derived at
// render time; do not add names back to the case sources.
const namedPersonas = [];
for(const key of globals){
  if(key.endsWith('_work1')){
    (fakeWindow[key].personas || []).forEach(p => {
      if(String(p.name || '').trim()) namedPersonas.push(key + ':' + p.name);
    });
  }
  if(key.endsWith('_work3')){
    ((fakeWindow[key].context || {}).personas || []).forEach(p => {
      if(String(p.name || '').trim()) namedPersonas.push(key + ':' + p.name);
    });
  }
}
ok('demo personas carry no names', namedPersonas.length === 0, namedPersonas.join(', '));

// 2026-11-29: demo work3 LDA results are regenerated with the POS-filtered
// engine (no old hand-written frequency lists / keywords).
const staleCaseLda = [];
const shortCaseFreq = [];
for(const key of globals.filter(k => k.endsWith('_work3'))){
  const mining = (fakeWindow[key].mining || {});
  if(mining.stats && mining.ldaEngine !== 'pos-v1') staleCaseLda.push(key);
  (mining.wordFreqTop || []).forEach(row => {
    if(String(row.word || '').length < 2) shortCaseFreq.push(key + ':' + row.word);
  });
}
ok('demo case LDA results use engine pos-v1', staleCaseLda.length === 0, staleCaseLda.join(', '));
ok('demo case frequency lists contain no single-char tokens', shortCaseFreq.length === 0, shortCaseFreq.join(', '));

// 运行时 manifest 只挂 bundle + loader，无 per-case 标签、无 demo-data
ok('runtime loader loads cases/bundle.js', /\/cases\/bundle\.js/.test(runtimeLoaderSrc));
ok('runtime loader loads cases/loader.js', /\/cases\/loader\.js/.test(runtimeLoaderSrc));
ok('no per-case script entries remain', !/\/cases\/[a-z0-9-]+\/work[0-9]\.js/.test(runtimeLoaderSrc));
ok('no demo-data.js entry remains', !/\/demo-data\.js/.test(runtimeLoaderSrc));
ok('demo-data.js deleted from repo', !fs.existsSync(path.join(root, 'docs', 'demo-data.js')));

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
