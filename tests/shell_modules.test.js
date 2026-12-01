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
const coreSrc = read('docs/core-runtime.js');
const appServiceSrc = read('web/src/services/app.js');
const runnerServiceSrc = read('web/src/services/runner.js');
const shellViewSrc = read('web/src/views/ShellView.vue');
const shellBootstrapSrc = read('web/src/services/shell-bootstrap.js');
const runtimeLoaderSrc = read('web/src/runtime/load-runtime.js');
const bridgesSrc = read('web/src/bridges/index.js');
const mainSrc = read('web/src/main.js');
const runtimeAppSrc = read('docs/lib/app.js');
const w2BridgeSrc = read('web/src/bridges/w2-bridge.js');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

ok('index has one Vue module entry and no manual runtime tags',
  /<script type="module" src="\/src\/main\.js"><\/script>/.test(htmlSrc) &&
  (htmlSrc.match(/<script\b/g) || []).length === 1);
ok('runtime loader keeps backend loading',
  /'\/lib\/backend\.js\?v=\d+'/.test(runtimeLoaderSrc));
ok('runtime loader keeps extracted shell libs',
  ['store','ui','settings','savepanel','demomenu','history','schema_migrate','markdown_exchange']
    .every(n => new RegExp("'\\/lib\\/" + n + "\\.js\\?v=\\d+'").test(runtimeLoaderSrc)));
ok('runtime loader excludes Vue App and Runner services',
  !/\/lib\/app\.js/.test(runtimeLoaderSrc) &&
  !/\/lib\/runner\.js/.test(runtimeLoaderSrc));
ok('runtime loader keeps global dependency order',
  runtimeLoaderSrc.indexOf('/core-runtime.js') < runtimeLoaderSrc.indexOf('/lib/backend.js') &&
  runtimeLoaderSrc.indexOf('/lib/backend.js') < runtimeLoaderSrc.indexOf('/workshop1.js') &&
  runtimeLoaderSrc.indexOf('/workshop5.js') < runtimeLoaderSrc.indexOf('/cases/bundle.js'));
ok('main loads runtime before pinia hydration and Vue mount',
  /await loadRuntime\(\)[\s\S]*installStoreHydration\(\)[\s\S]*createApp\(App\)/.test(mainSrc));
ok('runtime files remain on disk for node tests',
  fs.existsSync(path.join(root, 'docs', 'lib', 'app.js')) &&
  fs.existsSync(path.join(root, 'docs', 'lib', 'runner.js')));

ok('App service assigns the window.App facade', /window\.App\s*=\s*App/.test(appServiceSrc));
ok('Runner service assigns the window.Runner facade', /window\.Runner\s*=\s*Runner/.test(runnerServiceSrc));
ok('shell view delegates startup to one bootstrap service',
  /startShell\(vueRouter\)/.test(shellViewSrc) &&
  /installAppService/.test(shellBootstrapSrc) &&
  /installStateService/.test(shellBootstrapSrc) &&
  /installRunner/.test(shellBootstrapSrc));
ok('bridge manifest installs the W2 complete-Vue bridge',
  /installW2Bridge/.test(bridgesSrc) &&
  /Work2\.render\[step\]/.test(w2BridgeSrc) &&
  /useWork2Store/.test(w2BridgeSrc));
ok('runtime app.js keeps no URL sync (M1b moves it to Vue Router)',
  !/syncUrl\s*\(\)\s*\{/.test(runtimeAppSrc) &&
  !/posFromUrl\s*\(\)\s*\{/.test(runtimeAppSrc) &&
  !/restoreFromUrl\s*\(\)\s*\{/.test(runtimeAppSrc));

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
