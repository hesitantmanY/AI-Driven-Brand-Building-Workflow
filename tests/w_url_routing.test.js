/* Node test: 位置 URL 路由（BIZ14 → M1b，2026-11-29）

   M1b 起 Vue Router 独占 `?w=&s=&case=` 的读写：
   - 旧 App 的 syncUrl / posFromUrl / restoreFromUrl 退役；
   - router.afterEach → handleRouteQuery，App.goWork/goStep → position writer；
   - URL 形态不变（站内导航 push、URL 对账 replace、非法参数静默回退、案例深链）。
   行为覆盖见 web/tests/position.test.js（Vitest，纯函数 + writer）。

   Run: node tests/w_url_routing.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const runtimeApp = read('docs/lib/app.js');
const coreSrc = read('docs/core-runtime.js');
const routerSrc = read('web/src/router.js');
const positionSrc = read('web/src/services/position.js');
const appServiceSrc = read('web/src/services/app.js');
const shellBootstrapSrc = read('web/src/services/shell-bootstrap.js');
const runtimeLoaderSrc = read('web/src/runtime/load-runtime.js');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + String(detail).slice(0,200) : '')); }
}

// ─────────────────────────── 源层契约 ───────────────────────────
// BIZ11/12 退役：schema 不再声明 lastSaved*，saveNow 不再写，pagehide 不比对位置
ok('defaultState 不再声明 lastSavedStep',
   !/lastSavedStep\s*:/.test(coreSrc));
ok('defaultState 不再声明 lastSavedWork',
   !/lastSavedWork\s*:/.test(coreSrc));

const saveNowBody = coreSrc.match(/async function saveNow\(\)\{[\s\S]+?\n\}/);
ok('saveNow 函数体在源里', !!saveNowBody);
if(saveNowBody){
  ok('saveNow 不再写 lastSavedStep/lastSavedWork',
     !/lastSavedStep|lastSavedWork/.test(saveNowBody[0]));
  ok('saveNow 的写前对账整份替换走 replaceState',
     /__gbw\.replaceState\(cur\)/.test(saveNowBody[0]));
}

const pagehideBlock = coreSrc.match(/window\.addEventListener\('pagehide'[\s\S]+?\}\);/);
ok('pagehide 处理器在源里', !!pagehideBlock);
if(pagehideBlock){
  ok('pagehide 守门回归 dirty-only（不再比对 stepChanged/workChanged）',
     /if\s*\(\s*!dirty\s*\|\|\s*!state\s*\)\s*return;/.test(pagehideBlock[0]));
  ok('pagehide 不再引用 lastSaved*',
     !/lastSavedStep|lastSavedWork|stepChanged|workChanged/.test(pagehideBlock[0]));
}

// BIZ13 退役：不再有 localStorage 位置兜底
ok('runtime app.js 不再引用 brand.lastPos',
   !/brand\.lastPos/.test(runtimeApp));

// M1b：旧 App 的 URL 三件套退役
ok('runtime app.js 不再定义 syncUrl', !/syncUrl\s*\(\)\s*\{/.test(runtimeApp));
ok('runtime app.js 不再定义 posFromUrl', !/posFromUrl\s*\(\)\s*\{/.test(runtimeApp));
ok('runtime app.js 不再定义 restoreFromUrl', !/restoreFromUrl\s*\(\)\s*\{/.test(runtimeApp));
ok('runtime app.js 不再写 history.replaceState', !/history\.replaceState/.test(runtimeApp));

// M1b：Vue Router 接管 query
ok('router 用 afterEach 接收 query 变化',
   /router\.afterEach\s*\(/.test(routerSrc) && /handleRouteQuery/.test(routerSrc));
ok('position 校验函数保留非法参数静默回退',
   /export function parsePositionQuery/.test(positionSrc) && /\^\[1-5\]\$/.test(positionSrc));
ok('position writer 站内导航用 router.push 且只改 query',
   /replace\s*\?\s*router\.replace\s*:\s*router\.push/.test(appServiceSrc)
   && /navigate\(\{\s*query\s*\}\)/.test(appServiceSrc));
ok('position writer 对账时用 router.replace',
   /replace\s*\?\s*router\.replace\s*:\s*router\.push/.test(appServiceSrc)
   && /replace\s*=\s*false/.test(appServiceSrc));
ok('writer 保留无关 query 参数', /buildPositionQuery/.test(positionSrc));
ok('case 深链在 applyRouteQuery 中处理',
   /pos\.case/.test(appServiceSrc) && /toggleDemo/.test(appServiceSrc));
ok('初始 query 在 App.init 后应用',
   /await window\.App\.init\(\)[\s\S]*applyInitialRoute\(initialQuery\)/.test(shellBootstrapSrc));
ok('runtime loader 不加载 runtime app.js', !/\/lib\/app\.js/.test(runtimeLoaderSrc));
ok('面包屑与上游跳转统一使用 push',
   !/router\??\.replace\??\.\(\s*\{\s*query/.test(
     ['web/src/workshops/w3/W3ScenariosStep.vue','web/src/workshops/w4/W4ProductStep.vue',
      'web/src/workshops/w5/W5UpstreamButton.vue','web/src/workshops/w5/W5Readiness.vue',
      'web/src/bridges/w5-bridge.js'].map(read).join('\n')));

// M1b：整份状态替换统一入口
ok('core-runtime 暴露 __gbw.replaceState', /replaceState:\s*\(next\)/.test(coreSrc));
ok('history 加载走 replaceState',
   /__gbw\.replaceState\(next\)/.test(read('docs/lib/history.js')));

console.log('\n' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);
