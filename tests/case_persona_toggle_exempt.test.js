/* Node test: demo case lock must leave the persona card's 「展开详情」 toggle
   clickable while editors stay locked.

   Contract spans two files:
   1. web/src/services/app.js — syncCaseLock() skips .persona-card-toggle in its
      disable loop (alongside provenance links / step CTAs / data-readonly-nav).
   2. web/src/styles/persona-card.css — body.is-demo #steps1 .persona-card-toggle
      keeps pointer-events:auto, cursor:pointer, opacity:1.

   Run: node tests/case_persona_toggle_exempt.test.js
*/
'use strict';
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function ok(name, cond, detail){
  if(cond){ pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + String(detail).slice(0,200) : '')); }
}

const appSrc = fs.readFileSync(path.join(__dirname, '..', 'web', 'src', 'services', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'web', 'src', 'styles', 'persona-card.css'), 'utf8');
const w3Src = fs.readFileSync(path.join(__dirname, '..', 'docs', 'workshop3.js'), 'utf8');

const exemptMatch = appSrc.match(/control\.matches\?\.\('([^']+)'\)\s*\)\s*return/);
ok('syncCaseLock has an exemption selector', !!exemptMatch);
const selector = exemptMatch ? exemptMatch[1] : '';
ok('exemption keeps provenance links', selector.includes('.provenance-go'), selector);
ok('exemption keeps step CTAs', selector.includes('.metric-next button'), selector);
ok('exemption keeps data-readonly-nav', selector.includes('[data-readonly-nav]'), selector);
ok('exemption covers the persona card toggle', selector.includes('.persona-card-toggle'), selector);
ok('exemption covers the representative-docs toggle', selector.includes('.w3-docs-check'), selector);
ok('representative-docs checkbox uses .w3-docs-check',
  /type:'checkbox',class:'w3-docs-check'/.test(w3Src));

ok('lock still disables other buttons', /control\.disabled\s*=\s*true/.test(appSrc));

const cssRule = css.match(/body\.is-demo\s+#steps1\s+\.persona-card-toggle\s*\{([^}]*)\}/s);
ok('persona-card demo CSS exemption exists', !!cssRule);
if(cssRule){
  const body = cssRule[1];
  ok('exemption sets pointer-events:auto', /pointer-events\s*:\s*auto/.test(body), body);
  ok('exemption sets cursor:pointer', /cursor\s*:\s*pointer/.test(body), body);
  ok('exemption sets opacity:1', /opacity\s*:\s*1/.test(body), body);
}

console.log(`\n${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
