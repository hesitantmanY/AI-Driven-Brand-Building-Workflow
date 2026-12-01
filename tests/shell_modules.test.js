/* Node test: 外壳模块抽出（2026-09-01 架构评审候选 4；M1b 2026-11-29 更新）。

   Runner / Backend 从旧版单页内联脚本迁入 lib/，外壳只挂标签；
   M1b 起 App / Runner 进一步迁成 Vue services（web/src/services/*），
   旧 docs/lib/app.js / runner.js 只保留给 node 测试，不再进加载清单。

   Run: node tests/shell_modules.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const htmlSrc = read('web/index.html');
const coreSrc = read('docs/legacy-core.js');
const appServiceSrc = read('web/src/services/app.js');
const runnerServiceSrc = read('web/src/services/runner.js');
const shellViewSrc = read('web/src/views/ShellView.vue');
const legacyAppSrc = read('docs/lib/app.js');
const w2BridgeSrc = read('web/src/legacy/w2-bridge.js');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

ok('shell loads lib/backend.js', /<script src="\/lib\/backend\.js\?v=\d+"><\/script>/.test(htmlSrc));
ok('shell loads extracted shell libs',
  ['store','ui','settings','savepanel','demomenu','history','schema_migrate','markdown_exchange']
    .every(n => new RegExp('<script src="/lib/' + n + '\\.js\\?v=\\d+"><\\/script>').test(htmlSrc)));
ok('shell no longer loads legacy lib/app.js', !/\/lib\/app\.js/.test(htmlSrc));
ok('shell no longer loads legacy lib/runner.js', !/\/lib\/runner\.js/.test(htmlSrc));
ok('legacy files remain on disk for node tests',
  fs.existsSync(path.join(root, 'docs', 'lib', 'app.js')) &&
  fs.existsSync(path.join(root, 'docs', 'lib', 'runner.js')));

ok('App service assigns the window.App facade', /window\.App\s*=\s*App/.test(appServiceSrc));
ok('Runner service assigns the window.Runner facade', /window\.Runner\s*=\s*Runner/.test(runnerServiceSrc));
ok('shell installs App/state/Runner services',
  /installAppService/.test(shellViewSrc) &&
  /installStateService/.test(shellViewSrc) &&
  /installRunner/.test(shellViewSrc));
ok('shell installs the W2 complete-Vue bridge',
  /installW2Bridge/.test(shellViewSrc) &&
  /Work2\.render\[step\]/.test(w2BridgeSrc) &&
  /useWork2Store/.test(w2BridgeSrc));
ok('legacy app.js keeps no URL sync (M1b moves it to Vue Router)',
  !/syncUrl\s*\(\)\s*\{/.test(legacyAppSrc) &&
  !/posFromUrl\s*\(\)\s*\{/.test(legacyAppSrc) &&
  !/restoreFromUrl\s*\(\)\s*\{/.test(legacyAppSrc));

ok('inline core has no const Runner', !/const Runner = \{/.test(coreSrc));
ok('inline core has no const Backend', !/const Backend = \{/.test(coreSrc));
ok('inline core has no buttonRestore', !/function buttonRestore/.test(coreSrc));
ok('inline core has no const Store/App/UI/History/SavePanel/Settings',
  !/const (Store|App|UI|History|SavePanel|Settings) = \{/.test(coreSrc) && !/var DemoMenu = \{/.test(coreSrc));
ok('inline runSchemaMigrations delegates to SchemaMigrate',
  /SchemaMigrate\.run\(st, \[Work1,Work2,Work3,Work4,Work5\]/.test(coreSrc));
ok('runner.js / backend.js exist',
  fs.existsSync(path.join(root, 'docs', 'lib', 'runner.js')) &&
  fs.existsSync(path.join(root, 'docs', 'lib', 'backend.js')));

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
