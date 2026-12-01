/* Regression: switching AI mode is a session preference, not content editing.

   Same-mode clicks must be no-ops. Switching mode never calls autosave/save
   by itself and never changes the dirty state. The current mode is naturally
   included the next time content is saved manually or by autosave.

   Run: node tests/settings_mode_save.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0;
let fail = 0;
function ok(name, condition, detail) {
  if (condition) {
    pass++;
    console.log('PASS ' + name);
  } else {
    fail++;
    console.log('FAIL ' + name + (detail ? ' — ' + detail : ''));
  }
}

function fixture({ manualMode = false, dirty = false, hasKey = true } = {}) {
  class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }
  const calls = { autosave: 0, saveNow: 0, render: 0 };
  const sandbox = {
    console,
    CustomEvent,
    state: {
      meta: { isDemo: false, demoCase: null },
      settings: {
        manualMode,
        api: { apiKey: hasKey ? 'synthetic' : '' },
      },
    },
    Runner: { current: null },
    dirty,
    document: {},
    showToast() {},
    autosave() { calls.autosave++; },
    saveNow: async () => { calls.saveNow++; return true; },
  };
  sandbox.window = sandbox;
  sandbox.dispatchEvent = () => {};
  vm.createContext(sandbox);
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, '..', 'docs', 'lib', 'settings.js'), 'utf8'),
    sandbox,
    { filename: 'settings.js' },
  );
  sandbox.Settings.renderModeSwitch = () => { calls.render++; };
  return { sandbox, calls };
}

(async () => {
  {
    const { sandbox, calls } = fixture({ manualMode: false, dirty: false });
    await sandbox.Settings.setMode('api');
    ok('clicking the active auto mode is a no-op',
      calls.autosave === 0 && calls.saveNow === 0 && sandbox.state.settings.manualMode === false,
      JSON.stringify(calls));
  }

  {
    const { sandbox, calls } = fixture({ manualMode: false, dirty: false });
    await sandbox.Settings.setMode('manual');
    ok('clean mode switch only updates the session preference',
      calls.autosave === 0 && calls.saveNow === 0 && sandbox.state.settings.manualMode === true,
      JSON.stringify(calls));
  }

  {
    const { sandbox, calls } = fixture({ manualMode: true, dirty: false });
    await sandbox.Settings.setMode('api');
    ok('clean switch back to auto does not trigger saving',
      calls.autosave === 0 && calls.saveNow === 0 && sandbox.state.settings.manualMode === false,
      JSON.stringify(calls));
  }

  {
    const { sandbox, calls } = fixture({ manualMode: true, dirty: true });
    await sandbox.Settings.setMode('api');
    ok('switch inside an already-dirty workspace adds no save side effect',
      calls.autosave === 0 && calls.saveNow === 0 &&
      sandbox.dirty === true && sandbox.state.settings.manualMode === false,
      JSON.stringify(calls));
  }

  console.log(`\n${pass} pass / ${fail} fail`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(error => {
  console.error('TEST CRASH: ' + error.stack);
  process.exit(1);
});
