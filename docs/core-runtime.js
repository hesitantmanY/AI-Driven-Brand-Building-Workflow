/* Hand-maintained runtime asset (promoted from docs/global-brand-building.html when the runtime page was retired, 2026-11-29). */

/* ============================================================
   CORE STATE & UTILITIES
   ============================================================ */
const STORAGE_KEY = 'gbw_atelier_v1';

const DEFAULT_SETTINGS = {
  provider: 'deepseek',
  apiKey: '',
  baseUrl: 'https://api.deepseek.com',
  model: 'deepseek-v4-flash',
  temperature: 1.0,
  backendUrl: 'http://localhost:8765'
};

function defaultState(){
  return {
    meta: { savedAt: null, isDemo: false, demoSnapshot: null, currentWork: 1, currentStep: null,
            // BIZ14（2026-09-07）：位置真值改为 URL（?w=&s=&case=）。state.meta.currentWork/
            // currentStep 只是 URL 的镜像（init 时从 URL 写入、导航时同步更新），
            // 不再参与持久化/刷新恢复。旧 lastSavedStep/lastSavedWork 字段已退役，
            // 遗留存档里的值由 mergeWithDefaults 忽略，无迁移成本。
            // 2026-08-28：当前档案名。History.load 时写入 name+id，导出 MD 驱动
            // 文件名与文档标题；demoCase 存在时由它驱动；两者都无时隐藏。
            loadedFrom: null, loadedFromId: null },
    // 档案名从 state.meta.loadedFrom 取（2026-08-28 grilling 共识），
    // 由 History.load 写入，导出 MD 时驱动文件名与文档标题。
    settings: { api: {...DEFAULT_SETTINGS}, autoSave: true, manualMode: false },
    work1: Work1 ? Work1.defaultData() : {},
    work2: Work2 ? Work2.defaultData() : {},
    work3: Work3 ? Work3.defaultData() : {},
    work4: Work4 ? Work4.defaultData() : {},
    work5: Work5 ? Work5.defaultData() : {}
  };
}

let state = null;
let backendOnline = false;

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const el = (tag, attrs={}, ...children) => {
  const e = document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(k==='class') e.className=v;
    else if(k==='html') e.innerHTML=v;
    else if(k.startsWith('on') && typeof v==='function') e.addEventListener(k.slice(2), v);
    else if(k==='style'){
      if(typeof v==='object') Object.assign(e.style, v);
      else if(typeof v==='string') e.style.cssText=v;
    } else if(typeof v==='boolean'){
      if(v) e.setAttribute(k, ''); else e.removeAttribute(k);
    }
    // 2026-08-31：null/undefined = 不设置属性。setAttribute 会把 null 串成 "null"，
    // 而 readonly/disabled/checked 等布尔属性只要存在即生效 → readonly:"null" 也会锁死输入框。
    else if(v==null) continue;
    else e.setAttribute(k, v);
  }
  for(const c of children.flat()){
    if(c==null||c===false) continue;
    e.appendChild(typeof c==='string'||typeof c==='number' ? document.createTextNode(c) : c);
  }
  return e;
};
const esc = s => String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = (p='id') => p+'_'+Math.random().toString(36).slice(2,10);
const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const median = arr => { if(!arr.length) return 0; const s=[...arr].sort((a,b)=>a-b); const m=Math.floor(s.length/2); return s.length%2?s[m]:(s[m-1]+s[m])/2; }
const mean = arr => arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0;
const sd = arr => { if(arr.length<2) return 0; const m=mean(arr); return Math.sqrt(mean(arr.map(x=>(x-m)**2))); }

function showToast(msg, ms=1800, type=''){
  const t=$('#toast'); t.textContent=msg;
  t.classList.remove('alert--success','alert--info','alert--warning','alert--error');
  t.classList.add('alert','alert--'+(['success','info','warning','error'].includes(type)?type:'info'),'show');
  clearTimeout(showToast._t); showToast._t=setTimeout(()=>t.classList.remove('show'), ms);
}

/* ============================================================
   PERSISTENCE — server-backed store (replaces localStorage)
   State lives in server/data/default/current.json; every save
   overwrites the current workspace; named versions are created explicitly.
   ============================================================ */
function parseBackendUrl(value){
  if(typeof value!=='string' || !value) return null;
  try{
    const u=new URL(value);
    const loopback=['127.0.0.1','localhost','[::1]','::1'];
    if(!['http:','https:'].includes(u.protocol) || !loopback.includes(u.hostname)) return null;
    if(u.username || u.password || (u.pathname && u.pathname!=='/') || u.search || u.hash) return null;
    return u.origin;
  }catch(_){ return null; }
}
function runtimeBackendFallback(){
  try{
    if(typeof location!=='undefined'){
      const origin=parseBackendUrl(location.origin);
      if(origin) return origin;
    }
  }catch(_){}
  return DEFAULT_SETTINGS.backendUrl;
}
function normalizeBackendUrl(value){
  return parseBackendUrl(value) || runtimeBackendFallback();
}

// All API traffic must stay on the operator's machine. Older saved configs may
// contain an external backendUrl, so validate again at the last browser boundary.
function apiUrl(path){ return normalizeBackendUrl(state?.settings?.api?.backendUrl) + path; }



// Merge a (possibly partial) saved state over defaults so new fields exist.
// 也是 schema 迁移的统一入口（所有载入路径都经过这里）。
function runSchemaMigrations(st){
  // 2026-09-01 候选 4：迁移注册表驱动（SchemaMigrate.run）。各工作坊声明
  // WorkN.workKey + WorkN.migrations；幂等、JSON 对比判变更、变更落盘由
  // mergeWithDefaults 统一处理。
  return (typeof SchemaMigrate!=='undefined' && SchemaMigrate.run)
    ? SchemaMigrate.run(st, [Work1,Work2,Work3,Work4,Work5].filter(Boolean))
    : false;
}
function mergeWithDefaults(parsed, options){
  options=options||{};
  // Nested defaults must survive partial saved state. Arrays are values and are
  // replaced by the saved array; plain objects are recursively merged so newly
  // added fields do not depend on a migration being present.
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const mergeObj = (defVal, parsedVal) => {
    if(!isObj(defVal)) return parsedVal === undefined ? defVal : parsedVal;
    if(!isObj(parsedVal)) return defVal;
    const out = {...defVal};
    Object.keys(parsedVal).forEach(k=>{
      if(parsedVal[k] === undefined) return;
      out[k] = isObj(defVal[k]) && isObj(parsedVal[k])
        ? mergeObj(defVal[k], parsedVal[k])
        : parsedVal[k];
    });
    return out;
  };
  const def = defaultState();
  const merged = {
    ...def, ...(parsed||{}),
    meta: mergeObj(def.meta, parsed && parsed.meta),
    settings: mergeObj(def.settings, parsed && parsed.settings),
    work1: mergeObj(def.work1, parsed && parsed.work1),
    work2: mergeObj(def.work2, parsed && parsed.work2),
    work3: mergeObj(def.work3, parsed && parsed.work3),
    work4: mergeObj(def.work4, parsed && parsed.work4),
    work5: mergeObj(def.work5, parsed && parsed.work5)
  };
  const changed = runSchemaMigrations(merged);
  // 导入/历史加载由调用方统一 await 保存；不能另起未等待的请求，
  // 否则覆盖后的保存失败会被迁移请求的「已保存」状态掩盖。
  if(changed && options.persistMigrations!==false){
    try{
      Promise.resolve(Store.save(merged)).then(saved=>{
        if(typeof state!=='undefined' && state!==merged)return;
        if(saved===true){
          if(typeof showToast==='function')showToast('旧档案已迁移并保存，请复核关键数据。',3200);
        }else{
          if(typeof markDirty==='function')markDirty();
          const status=typeof $==='function'?$('#saveStatus'):null;
          if(status)status.textContent='未保存 · 迁移后的保存失败';
          if(typeof Interaction!=='undefined')Interaction.notice({key:'migration-save',message:'旧档案已迁移，但尚未保存。',actionLabel:'重试保存',onAction:()=>Interaction.retrySave('migration-save')});
        }
      }).catch(e=>{if(typeof markDirty==='function')markDirty();console.warn('[schema migrate persist]',e);});
    }catch(e){if(typeof markDirty==='function')markDirty();console.warn('[schema migrate persist]',e);}
  }
  return merged;
}


// 手动保存 + 未保存追踪。autosave() 只标记 dirty（状态栏「未保存」）；
// 实际写服务器由两种路径触发：显式 saveNow()（保存/载入案例/重置等），
// 以及 init 里每 2 分钟的周期保存（有改动时覆盖原档案，不新建版本）。
// 刷新/关闭时由 beforeunload 弹原生确认窗兜底。
// sendBeacon / fetch keepalive 的 64KB 上限按 UTF-8 **字节**计；中文内容字节≈字符×3，
// 用 String.length 判断会低估约 3 倍（约 2.2 万字符的中文档案实际已超限却不提示）。
function utf8ByteLength(str){
  const s = String(str == null ? '' : str);
  try{
    if(typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
  }catch(_){}
  let n = 0;
  for(const ch of s){
    const c = ch.codePointAt(0);
    n += c < 0x80 ? 1 : (c < 0x800 ? 2 : (c < 0x10000 ? 3 : 4));
  }
  return n;
}

// 关页兜底（pagehide 的 sendBeacon / fetch keepalive）受浏览器 64KB 硬上限约束：
// 大档案两条通道都会静默失败。首次标脏时提示一次，给出可点的「保存」。
const _BEACON_SAFE_BYTES = 60 * 1024;
let largeArchiveNoticed = false;
function noteLargeArchive(){
  if(largeArchiveNoticed) return;
  let bytes = (typeof window!=='undefined' && window.__gbwLastPayloadBytes) || 0;
  if(!bytes){
    try{ bytes = utf8ByteLength(JSON.stringify({project_id:(typeof Store!=='undefined' && Store.projectId)||'default', state})); }
    catch(_){ return; }
  }
  if(bytes <= _BEACON_SAFE_BYTES) return;
  largeArchiveNoticed = true;
  if(typeof Interaction==='undefined' || !Interaction || !Interaction.notice) return;
  Interaction.notice({
    key:'large-archive', tone:'warning',
    message:'当前档案约 '+Math.round(bytes/1024)+'KB，超过浏览器关页存盘上限（64KB）：关闭或刷新页面前的自动存盘不可靠，请先点「保存」。',
    actionLabel:'保存',
    onAction:()=>{ try{ Promise.resolve(saveNow()).catch(()=>{}); }catch(_){} }
  });
}

let dirty = false;
let changeRevision = 0;
let lastServerStamp = null;  // BIZ03：本页签上次写入后服务器上的 savedAt（对账基准）
function markDirty(){
  if(!state || state.meta?.isDemo || state.meta?.demoCase) return;
  changeRevision++;
  dirty = true;
  const ss=$('#saveStatus');
  if(ss) ss.textContent='未保存 · 有更改';
  noteLargeArchive();
}
let saveRetryTimer=null, saveRetryDelay=0;
function scheduleSaveRetry(){
  if(saveRetryTimer) return;
  saveRetryDelay = saveRetryDelay ? Math.min(saveRetryDelay*3, 60000) : 5000;
  const ss=$('#saveStatus');
  if(ss) ss.textContent='未保存 · 保存失败，'+Math.round(saveRetryDelay/1000)+'s 后重试';
  if(typeof setTimeout!=='function') return;
  saveRetryTimer=setTimeout(()=>{ saveRetryTimer=null; try{ Promise.resolve(saveNow()).catch(()=>{}); }catch(_){} }, saveRetryDelay);
}
let backendDownNoticed = false;
/* 本地服务在页面加载之后才挂掉时，init 的 #backendBlocker 不会出现，摘要区只剩一条
   红字「未连接」，用户只看到「保存失败」。请求发不出去即视为服务未启动：常驻 notice
   说明原因、给出启动命令，并提供重连（重连成功后立即补写）。 */
function noteBackendDown(){
  backendOnline = false;
  if(typeof App!=='undefined' && App && typeof App.updateSummary==='function'){
    try{ App.updateSummary(); }catch(_){}
  }
  if(typeof Interaction==='undefined' || !Interaction || !Interaction.notice) return;
  if(backendDownNoticed) return;
  backendDownNoticed = true;
  Interaction.notice({
    key:'backend-down', tone:'error',
    message:'本地服务未启动，无法保存与调用 AI。请在项目目录运行 cd server && python app.py，启动后点「重连」。',
    actionLabel:'重连',
    onAction:async()=>{
      const ok = (typeof Backend!=='undefined' && Backend && typeof Backend.health==='function')
        ? await Backend.health() : false;
      if(!ok) return;
      clearBackendDownNotice();
      try{ await saveNow(); }catch(_){}
    }
  });
}
function clearBackendDownNotice(){
  backendDownNoticed = false;
  if(typeof Interaction!=='undefined' && Interaction && Interaction.clearNotice) Interaction.clearNotice('backend-down');
}
function onSaveOk(){ saveRetryDelay=0; if(saveRetryTimer){ try{ clearTimeout(saveRetryTimer); }catch(_){} saveRetryTimer=null; } if(typeof clearBackendDownNotice==='function')clearBackendDownNotice(); if(typeof Interaction!=='undefined' && Interaction && Interaction.clearNotice) Interaction.clearNotice('large-archive'); }
async function saveNow(){
  // BIZ02：案例浏览（isDemo）为只读，任何路径都不写盘（退出案例会先清标志再保存）。
  if(state && state.meta && (state.meta.isDemo || state.meta.demoCase)) return true;
  // BIZ03：写前对账——另一页签/恢复操作已把服务器推到更新的版本时先问。
  // 静默覆盖会让「恢复旧版本」几分钟后又被别页签的旧内存内容顶掉。
  try{
    const pid = (typeof Store!=='undefined' && Store.projectId) || 'default';
    const cur = await (await fetch(apiUrl('/api/state')+'?project_id='+encodeURIComponent(pid))).json();
    const serverStamp = cur && cur.meta && cur.meta.savedAt;
    if(serverStamp && lastServerStamp && serverStamp !== lastServerStamp){
      const go = confirm('这份档案在另一个页签（或恢复操作）中已被更新。\n\n「确定」→ 用本页内容覆盖服务器版本\n「取消」→ 放弃本页未保存改动，载入服务器最新内容');
      if(!go){
        dirty = false;
        lastServerStamp = serverStamp || null;
        if(typeof Interaction!=='undefined')Interaction.invalidateUndo();
        // M1b：整份替换统一走 replaceState（hydrate Pinia stores）；旧路径兜底直写。
        if(window.__gbw&&typeof window.__gbw.replaceState==='function')window.__gbw.replaceState(cur);
        else state = cur;
        if(typeof App!=='undefined'){ App.renderAll(); App.updateSummary(); }
        return false; // 本次写入未完成，依赖保存成功的后续覆盖必须停止。
      }
    }
  }catch(_){ /* 服务器不可达/首存无档案：跳过对账 */ }
  const savingState=state, revision=changeRevision;
  try{
    const ok = await Store.save(savingState);
    if(ok){
    if(typeof onSaveOk==='function')onSaveOk();
      if(savingState!==state)return false;
      dirty=revision!==changeRevision;
      lastServerStamp = (savingState.meta && savingState.meta.savedAt) || null;
      if(dirty){const ss=$('#saveStatus');if(ss)ss.textContent='未保存 · 有更改';}
    }else{
      dirty=true;if(typeof scheduleSaveRetry==='function')scheduleSaveRetry();else{const ss=$('#saveStatus');if(ss)ss.textContent='未保存 · 保存失败';}
    }
    return ok;
  }catch(e){
    /* 保存失败时保持 dirty，状态栏仍显示未保存 */
    dirty=true;if(typeof scheduleSaveRetry==='function')scheduleSaveRetry();else{const ss=$('#saveStatus');if(ss)ss.textContent='未保存 · 保存失败';}
    return false;
  }
}
function autosave(){
  markDirty();
}

// BIZ08 + BIZ14：关页/刷新前尽力同步——只守 dirty（用户输入改动）。位置（w/s/case）
// 已由 URL 承担（BIZ14），导航不产生"未保存"、也不需要在 pagehide 补位。
// 失败静默，超大档案仍由 2 分钟周期保存兜底。
window.addEventListener('pagehide', ()=>{
  if(!dirty || !state) return;
  try{
    const pid = (typeof Store!=='undefined' && Store.projectId) || 'default';
    const payload = JSON.stringify({project_id: pid, state});
    const blob = new Blob([payload], {type:'application/json'});
    if(!navigator.sendBeacon || !navigator.sendBeacon(apiUrl('/api/state'), blob)){
      fetch(apiUrl('/api/state'), {method:'POST', keepalive:true,
        headers:{'Content-Type':'application/json'}, body:payload}).catch(()=>{});
    }
  }catch(_){}
});

/* ============================================================
   LLM API ENGINE
   ============================================================ */
const API = {
  config(){ return state.settings.api; },

  // All LLM traffic goes through the local backend proxy — the API key
  // never reaches the browser. Backend returns the provider response plus
  // a normalized `_text` field with the extracted content.
  async call(messages, opts={}){
    if(state && state.meta && (state.meta.isDemo || state.meta.demoCase)) throw new Error('案例浏览中，不可调用 AI'); // BIZ02
    if(this._blockMessagesNoContext(messages, opts.contextContainer)) throw this._noContextError();
    // 连接失败（服务未启动）与 provider 报错分开：前者只有一条 notice 有意义。
    let res;
    try{
      res = await fetch(apiUrl('/api/llm'), {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          messages,
          opts: {temperature: opts.temperature, response_format: opts.response_format},
          profile: opts.profile || null  // reserved: multi-model profiles (e.g. Delphi)
        }),
        signal: opts.signal || null
      });
    }catch(e){
      if(typeof noteBackendDown==='function') noteBackendDown();
      throw e;
    }
    if(!res.ok){
      let msg='HTTP '+res.status;
      try{ const j=await res.json(); msg=j.error?.message||msg; }catch{}
      if(res.status===401) throw new Error('API Key 无效 (401)');
      if(res.status===429) throw new Error('请求被限流 (429)，请稍后再试');
      throw new Error(msg);
    }
    const data=await res.json();
    return data._text || '';
  },

  // Call with JSON mode and parse. Falls back to extracting JSON from text.
  async callJson(messages, opts={}){
    if(state && state.meta && (state.meta.isDemo || state.meta.demoCase)) throw new Error('案例浏览中，不可调用 AI'); // BIZ02
    if(this._blockMessagesNoContext(messages, opts.contextContainer)) throw this._noContextError();
    const opts2={...opts};
    const provider=this.config().provider, model=this.config().model;
    const mode=(typeof Providers!=='undefined' && Providers.getMode)
      ? Providers.getMode(provider, model)
      : (provider==='gemini' ? 'gemini_response_mime_type' : 'openai_response_format');
    if(mode==='openai_response_format' || mode==='gemini_response_mime_type'){
      opts2.response_format={type:'json_object'};
    }
    // 2026-09-01 架构评审候选 1：JSON 调用走 CallJsonStrict（唯一已加载的实现）。
    // 解析失败自动带修正提示重试一次；传输失败仍抛错（与旧行为一致，保留 401/429 文案）。
    if(typeof CallJsonStrict!=='undefined' && CallJsonStrict.run){
      const r = await CallJsonStrict.run({
        messages,
        schema: opts.schema || null,
        call: (msgs, o) => this.call(msgs, {...opts2, ...o}),
        extractJson: text => this.extractJson(text),
        lastExtractError: (typeof JsonExtract!=='undefined') ? JsonExtract.lastError : null,
        signal: opts.signal
      });
      if(r.ok) return r.data;
      if(r.raw == null) throw new Error(r.error || 'LLM 调用失败');
      return null;
    }
    const text = await this.call(messages, opts2);
    return this.extractJson(text);
  },

  extractJson(text){
    if(!text) return null;
    // 2026-09-01 架构评审候选 1 切片 C：统一到 JsonExtract（唯一解析实现）。
    // JsonExtract 缺失时才用内联弱解析兜底（加载由 llm_seam.test.js 锁死）。
    if(typeof JsonExtract!=='undefined' && JsonExtract.run){
      return JsonExtract.run(text);
    }
    // Try direct parse first
    try{ return JSON.parse(text); }catch{}
    // Try fenced block
    const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if(fence){ try{ return JSON.parse(fence[1]); }catch{} }
    // Grab first { ... } or [ ... ]
    const firstObj=text.indexOf('{'), firstArr=text.indexOf('[');
    const start = firstObj===-1?firstArr : firstArr===-1?firstObj : Math.min(firstObj,firstArr);
    if(start===-1) return null;
    const open=text[start], close=open==='{'?'}':']';
    let depth=0, inStr=false, esc=false;
    for(let i=start;i<text.length;i++){
      const ch=text[i];
      if(inStr){ if(esc)esc=false; else if(ch==='\\')esc=true; else if(ch==='"')inStr=false; continue; }
      if(ch==='"'){inStr=true;continue;}
      if(ch===open)depth++;
      else if(ch===close){depth--; if(depth===0){ try{return JSON.parse(text.slice(start,i+1));}catch{} return null; }}
    }
    return null;
  },

  // Manual-mode helper: replace {var} in a template.
  fillVars(tpl, vars){
    return tpl.replace(/\{(\w+)\}/g, (_,k)=> vars[k] ?? `{${k}}`);
  },

  manualBox(container, promptText, onParse, opts={}){
    // 替换容器内容（移除触发按钮），整体为一块 hairline 卡片面板
    container.innerHTML = '';
    const panel = el('div',{class:'ai-panel'});
    // 头部：标题 + 复制
    const head = el('div',{class:'ai-panel-head'},
      el('span',{class:'ai-panel-title'}, opts.title || 'AI 辅助预填'),
      el('button',{type:'button',class:'ai-panel-copy',
        onclick:()=>{ navigator.clipboard.writeText(promptText); showToast('已复制'); }
      },'复制提示词')
    );
    panel.appendChild(head);
    // 提示词：灰底卡片，等宽，固定高度可滚动
    const promptEl = el('div',{class:'ai-prompt'}, promptText);
    panel.appendChild(promptEl);
    // 粘贴区 + 解析
    const ta = el('textarea',{class:'ai-paste',rows:3,placeholder:'把 AI 的回答粘贴到这里…'});
    const parseBtn = el('button',{type:'button',class:'ai-parse',onclick:()=>{
      let parsed=null;
      try{ parsed=JSON.parse(ta.value); }catch{ parsed=API.extractJson(ta.value); }
      if(!parsed){
        showToast('未能解析 JSON');
        // AI08：rawOnly（纯字段目标）解析失败时也给出口——正文区保存，
        // 与「作为文本填入」按钮同语义（onParse(null, raw) 由调用方决定落点）
        if(opts.rawOnly){
          pasteRow.appendChild(el('button',{type:'button',class:'ai-parse-ghost',
            onclick:()=>onParse(null, ta.value)}, '仅保存为段落文本'));
        }
        return;
      }
      onParse(parsed, ta.value);
    }}, '解析并填入');
    const pasteRow = el('div',{class:'ai-paste-row'}, ta, parseBtn);
    if(!opts.rawOnly) pasteRow.appendChild(el('button',{type:'button',class:'ai-parse-ghost',
      onclick:()=>onParse(null, ta.value)}, '作为文本填入'));
    panel.appendChild(pasteRow);
    container.appendChild(panel);
    return panel;
  },

  /* ---------- 无内容闸口（新项目冷启动） ----------
     上下文节全为空时不发请求：模型只会凭空编造，而用户看到的是「生成成功」。
     手动模式不拦——那是用户自己把提示词带去别处，知情且可控。 */
  _firstBlockedUpstream(){
    const fallback = { n:1, key:'I 业务价值体系', step:'sbu' };
    try{
      const list = (typeof Work5!=='undefined' && Work5.upstreamStatus) ? Work5.upstreamStatus() : null;
      if(!Array.isArray(list) || !list.length) return { ...fallback, allDone:false };
      const blocked = list.find(x => x && !x.done);
      if(!blocked) return { ...fallback, allDone:true };
      return { n:blocked.n, key:blocked.key||fallback.key, step:blocked.firstStep||fallback.step, allDone:false };
    }catch(_){ return { ...fallback, allDone:false }; }
  },

  noContextNotice(host, opts={}){
    const target = this._firstBlockedUpstream();
    const container = host || (opts.button && opts.button.parentElement);
    const text = opts.message || (target.allDone
      ? '上游都已完成，但这次要发送的上下文还是空的——先点「从 Work 1–4 一键汇总」把内容拉进策划书，再生成。'
      : '还没有可用于生成的上游内容，现在生成只会得到凭空编造的结论。');
    if(!container || typeof container.appendChild!=='function'){ showToast(text); return target; }
    if(typeof container.querySelectorAll==='function'){
      container.querySelectorAll('.ai-no-context').forEach(n => { if(typeof n.remove==='function') n.remove(); });
    }
    const children = [ el('p', { class:'ai-no-context-text' }, text) ];
    if(!target.allDone){
      children.push(el('button', {
        type:'button', class:'ghost small ai-no-context-go',
        'aria-label':'去 '+target.key+' 补齐',
        onclick: () => {
          const nav = typeof window!=='undefined' && window.__gbw && window.__gbw.navigate;
          if(typeof nav==='function') nav({ w:String(target.n), s:target.step });
          else showToast('请手动切到 '+target.key);
        }
      }, '去 '+target.key+' 补齐 →'));
    }
    container.appendChild(el('div', { class:'ai-no-context', role:'status' }, ...children));
    return target;
  },

  _needsAreEmpty(needs){
    if(!needs || typeof AiContext==='undefined' || !AiContext.hasContent) return false;
    const sections = typeof needs.sections==='function' ? needs.sections() : needs.sections;
    return !AiContext.hasContent(needs.workId, { sections: sections || [] });
  },

  // 返回 true = 已拦截，调用方不要再发请求。
  _blockIfNoContext(container, needs){
    if(!this._needsAreEmpty(needs)) return false;
    this.noContextNotice(container, {});
    return true;
  },

  _messagesNeeds(messages, buildPrompt){
    try{
      if(messages && typeof messages.__aiNeeds==='function') return messages.__aiNeeds();
      if(typeof buildPrompt==='function' && typeof buildPrompt.__aiNeeds==='function') return buildPrompt.__aiNeeds();
    }catch(_){}
    return null;
  },

  _blockMessagesNoContext(messages, container){
    const needs = this._messagesNeeds(messages, null);
    if(!needs) return false;
    if(!this._needsAreEmpty(needs)) return false;
    if(container) this.noContextNotice(container, {});
    return true;
  },

  _noContextError(){
    const error = new Error('上下文为空，未发送 AI 请求');
    error.code = 'NO_CONTEXT';
    return error;
  },

  _workspaceGuard(){
    const workspace=state,works=['work1','work2','work3','work4','work5'].map(k=>state[k]);
    return ()=>state===workspace && !(state.meta?.isDemo || state.meta?.demoCase) && works.every((w,i)=>state['work'+(i+1)]===w);
  },

  // One-button AI helper with progress + manual fallback + abort.
  async aiButton(opts){
    if(state && state.meta && (state.meta.isDemo || state.meta.demoCase)){ showToast('案例浏览中，不可用 AI'); return; } // BIZ02
    const { button, container, buildPrompt, onResult, jsonMode=true, label='用 AI 生成' } = opts;
    const isCurrent=this._workspaceGuard();
    const useManual = state.settings.manualMode || !this.config().apiKey;
    let prebuiltMessages = null;
    if(!useManual && typeof buildPrompt==='function'){
      try{ prebuiltMessages = buildPrompt(); }catch(_){ /* the real call will surface the error */ }
      const needs=this._messagesNeeds(prebuiltMessages, buildPrompt);
      if(this._blockIfNoContext(container, needs)) return;
    }
    if(useManual){
      // Manual mode: copy prompt, paste result. No background process, no Runner.
      const promptText = prebuiltMessages || (typeof buildPrompt==='function' ? buildPrompt() : buildPrompt);
      const fullPrompt = Array.isArray(promptText) ? promptText.map(m=>m.content).join('\n\n') : String(promptText);
      API.manualBox(container, fullPrompt, (parsed, raw)=>{
        if(isCurrent())onResult(parsed, raw, 'manual');
      }, {title: label, rawOnly: !jsonMode});
      return;
    }
    const task = Runner.start({id:label, label, button, pausable:false});
    if(!task) return;
    try{
      const messages = prebuiltMessages || (typeof buildPrompt==='function' ? buildPrompt() : buildPrompt);
      const result = jsonMode
        ? await this.callJson(messages, {signal: task.controller.signal, schema: opts.schema || null})
        : await this.call(messages, {signal: task.controller.signal});
      if(task.aborted || Runner.current!==task || !isCurrent()) return;
      onResult(result, null, 'api');
    }catch(e){
      if(task.aborted || (e && e.name==='AbortError')){ showToast('已中止'); return; }
      if(Runner.current!==task || !isCurrent())return;
      showToast('AI 失败: '+e.message);
      const promptText = typeof buildPrompt==='function' ? buildPrompt() : buildPrompt;
      const fullPrompt = Array.isArray(promptText) ? promptText.map(m=>m.content).join('\n\n') : String(promptText);
      API.manualBox(container, fullPrompt, (parsed,raw)=>{if(isCurrent())onResult(parsed,raw,'manual');}, {title: label, rawOnly: !jsonMode});
    }finally{
      if(Runner.current===task)Runner.finish();
    }
  },

  // ai_context.js 版按钮：ai-box = 主按键 + 「消息设置」折叠区。
  // cfg: {workId, needs, system(fn|str), instruction(fn|str), fewShotKey,
  //       fewShotDefault, jsonMode=true, label, onResult(r,raw,mode)}
  aiCtxBox(cfg){
    const box=el('div',{class:'ai-box'});
    const mid=el('div',{class:'ai-box-mid'});
    const btn=el('button',{class:'primary'}, cfg.label||'用 AI 生成');
    mid.appendChild(btn);
    const handle=typeof AiContext!=='undefined'
      ? AiContext.mountSettings(mid,{
          workId:cfg.workId, needs:cfg.needs||[],
          fewShotKey:cfg.fewShotKey||null, fewShotDefault:cfg.fewShotDefault,
          preview:()=>({
            system: typeof cfg.system==='function'?cfg.system():(cfg.system||''),
            instruction: typeof cfg.instruction==='function'?cfg.instruction():(cfg.instruction||'')
          })
        })
      : {current:()=>({sections:(cfg.needs||[]).slice(), fewShot:cfg.fewShotKey||null})};
    btn.addEventListener('click', async ()=>{
      const c=handle.current();
      const buildPrompt=()=>{
        if(typeof AiContext==='undefined'){
          const sys=typeof cfg.system==='function'?cfg.system():(cfg.system||'');
          const ins=typeof cfg.instruction==='function'?cfg.instruction():(cfg.instruction||'');
          return sys?[{role:'system',content:sys},{role:'user',content:ins}]:[{role:'user',content:ins}];
        }
        return AiContext.buildPrompt({
          workId:cfg.workId, sections:c.sections,
          system: typeof cfg.system==='function'?cfg.system():(cfg.system||''),
          instruction: typeof cfg.instruction==='function'?cfg.instruction():(cfg.instruction||''),
          fewShot: c.fewShot
        });
      };
      buildPrompt.__aiNeeds = () => ({ workId: cfg.workId, sections: c.sections });
      await this.aiButton({
        button:btn, container:mid, buildPrompt,
        jsonMode:cfg.jsonMode!==false, label:cfg.label||'用 AI 生成',
        schema:cfg.schema || null,
        onResult:cfg.onResult
      });
    });
    box.appendChild(mid);
    return {box, btn, handle};
  },

  // 多单元流水线（真流水线）：顺序执行、单元间可暂停/中止、断点续跑、
  // 单单元失败降级手动箱、手动模式逐单元推进。重跑语义由调用方决定。
  // opts: {button, container, label, units:[{key,label,buildPrompt(fn),
  //        onResult(r,raw,mode), jsonMode}], store:{get,set} 完成单元持久化}
  async aiPipeline(opts){
    if(state && state.meta && (state.meta.isDemo || state.meta.demoCase)){ showToast('案例浏览中，不可用 AI'); return; } // BIZ02
    const {button, container, label, units, store} = opts;
    const isCurrent=this._workspaceGuard();
    const done = new Set(store ? (store.get()||[]) : []);
    const markDone = k => { if(!isCurrent())return;done.add(k); if(store){ store.set([...done]); } autosave(); };
    const useManual = state.settings.manualMode || !this.config().apiKey;
    if(useManual) return this._manualPipeline(container, label, units, done, markDone,isCurrent);
    // 整条流水线的每个单元都要往模型送上下文：勾选的节全为空时没有可生成依据。
    const prebuilt = new Map();
    const declaredNeeds = new Map();
    const needsFor = u => {
      if(!u || typeof u.buildPrompt!=='function') return null;
      if(typeof u.buildPrompt.__aiNeeds==='function'){
        const needs=u.buildPrompt.__aiNeeds();
        if(needs) declaredNeeds.set(u,needs);
        return needs;
      }
      try{
        const messages=u.buildPrompt();
        prebuilt.set(u,messages);
        const needs=this._messagesNeeds(messages, u.buildPrompt);
        if(needs) declaredNeeds.set(u,needs);
        return needs;
      }catch(_){ return null; }
    };
    const declaring = units.filter(u => !!needsFor(u));
    if(declaring.length && declaring.length===units.length &&
       declaring.every(u => this._needsAreEmpty(declaredNeeds.get(u)))){
      this.noContextNotice(container, {});
      return;
    }
    let startIdx = units.findIndex(u=>!done.has(u.key));
    if(startIdx<0){ showToast('流水线已全部完成'); return; }
    let i = startIdx;
    const runBatch = async ()=>{
      if(!isCurrent())return false;
      const remaining = units.length - i;
      const task = Runner.start({id:label, label, button, total:remaining, pausable:true});
      if(!task) return false;
      try{
        while(i<units.length){
          if(task.aborted || Runner.current!==task || !isCurrent()) break;
          const u = units[i];
          if(done.has(u.key)){ i++; task.done++; Runner.renderUI(); continue; }
          try{
            const messages = prebuilt.get(u) || u.buildPrompt();
            const r = u.jsonMode===false
              ? await this.call(messages,{signal:task.controller.signal})
              : await this.callJson(messages,{signal:task.controller.signal, schema:u.schema || null});
            if(task.aborted || Runner.current!==task || !isCurrent()) break;
            u.onResult(r, null, 'api');
            markDone(u.key);
          }catch(e){
            if(task.aborted || (e&&e.name==='AbortError') || Runner.current!==task || !isCurrent()) break;
            showToast(label+' · 单元失败：'+e.message);
            if(Runner.current===task)Runner.finish();
            // 降级手动箱：完成/跳过后从下一单元继续（新 Runner 批次）。
            // AI04：跳过 ≠ 放弃整条流水线——跳过不 markDone，
            // 后续单元照跑，下次运行会回到被跳过的单元。
            const ok = await this._manualUnit(container, u, () => markDone(u.key), `${label} · ${u.label}`,isCurrent);
            if(!isCurrent())return false;
            i++;
            if(i>=units.length) return ok;
            return runBatch();
          }
          i++; task.done++;
          Runner.renderUI();
          try{ await Runner.checkpoint(); }catch{ break; }
        }
      }finally{
        if(Runner.current===task)Runner.finish();
      }
      return !task.aborted && isCurrent();
    };
    const finished = await runBatch();
    if(finished && i>=units.length && isCurrent()){
      showToast(label+' 完成');
      if(opts.onDone) opts.onDone();
    }
  },

  // 手动模式流水线：逐单元「复制提示词 → 粘贴 → 解析填入 → 下一单元」，
  // 可跳过；无后台进程（沿用 manualBox 语义）。
  _manualPipeline(container, label, units, done, markDone,isCurrent){
    isCurrent=isCurrent || this._workspaceGuard();
    let idx = units.findIndex(u=>!done.has(u.key));
    if(idx<0){ showToast('流水线已全部完成'); return; }
    const advance = ()=>{
      if(!isCurrent())return;
      idx++;
      while(idx<units.length && done.has(units[idx].key)) idx++;
      if(idx>=units.length){ showToast(label+' 完成'); return; }
      show();
    };
    const show = ()=>{ if(isCurrent())this._manualUnit(container, units[idx], ()=>markDone(units[idx].key), `${label} · ${units[idx].label}（${idx+1}/${units.length}）`,isCurrent).then(advance); };
    show();
  },

  // 单单元手动箱。返回 Promise<filled:boolean>（粘贴解析成功与否；跳过为 false）。
  _manualUnit(container, unit, onDone, title,isCurrent){
    isCurrent=isCurrent || this._workspaceGuard();
    if(!isCurrent())return Promise.resolve(false);
    return new Promise(resolve=>{
      container.innerHTML='';
      const panel=el('div',{class:'ai-panel'});
      const messages = unit.buildPrompt();
      const promptText = messages.map(m=>m.content).join('\n\n');
      panel.appendChild(el('div',{class:'ai-panel-head'},
        el('span',{class:'ai-panel-title'}, title||unit.label),
        el('button',{type:'button',class:'ai-panel-copy',onclick:()=>{navigator.clipboard.writeText(promptText); showToast('已复制');}},'复制提示词')
      ));
      panel.appendChild(el('div',{class:'ai-prompt'}, promptText));
      const ta=el('textarea',{class:'ai-paste',rows:3,placeholder:'把 AI 的回答粘贴到这里…'});
      const finish = filled => { container.innerHTML=''; resolve(filled); };
      const parseBtn=el('button',{type:'button',class:'ai-parse',onclick:()=>{
        if(!isCurrent()){finish(false);return;}
        let parsed=null;
        try{ parsed=JSON.parse(ta.value); }catch{ parsed=this.extractJson(ta.value); }
        if(!parsed){ showToast('未能解析 JSON'); return; }
        // onResult 抛错（如指标单元收到缺轴的 JSON）：toast 并保留面板，让用户重贴
        try{ unit.onResult(parsed, ta.value, 'manual'); }
        catch(e){ showToast(e.message || '填入失败'); return; }
        onDone();
        finish(true);
      }},'解析并填入');
      panel.appendChild(el('div',{class:'ai-paste-row'}, ta, parseBtn,
        unit.jsonMode===false ? el('button',{type:'button',class:'ai-parse-ghost',onclick:()=>{
          if(!isCurrent()){finish(false);return;}
          unit.onResult(ta.value, ta.value, 'manual'); onDone(); finish(true);
        }},'作为文本填入') : null,
        el('button',{type:'button',class:'ai-parse-ghost',onclick:()=>finish(false)},'跳过此单元')
      ));
      container.appendChild(panel);
    });
  }
};



/* ============================================================
   SETTINGS MODAL
   ============================================================ */


/* ============================================================
   APP
   ============================================================ */


/* ============================================================
   DEMO MENU — 多 case 选择器，挂在顶栏"演示案例"按钮
   ============================================================ */
// 用 var 而不是 const，确保 inline onclick="DemoMenu.toggle()" 在经典 script 顶层能解析到。
// 之前 const DemoMenu 不会挂到 window，inline onclick 解析时找不到。


/* ============================================================
   SAVE PANEL — 保存 = 持久化 + 手动创建版本（命名优先）。
   留空 = 服务端时间命名；重名自动加后缀；内容无变化不新建版本。
   ============================================================ */


/* ============================================================
   HISTORY — snapshot list / search / restore / rename / delete
   ============================================================ */


/* ============================================================
   SHARED UI COMPONENTS
   ============================================================ */
// Wrap ASCII Latin tokens (≥2 letters) in <em> for selective italic.
// Chinese characters render as ugly fake-italic under font-style:normal,
// so we only italicize Latin tokens and leave Chinese upright.
// XSS-safe: HTML-escape is applied BEFORE inserting <em> tags; the
// mark→escape→restore order prevents "&amp;" from being italicized.
function latinize(s){
  return s
    .replace(/[A-Za-z]{2,}/g, m => '\u0001'+m+'\u0002')
    .replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))
    .replace(/\u0001([\s\S]*?)\u0002/g, '<em>$1</em>');
}


/* ============================================================
   SHARED SVG MATRIX (Work 2 + Work 3)
   Plumb-scatter style, Atelier palette. No rounded corners.
   ============================================================ */
/* ============================================================
   HORIZONTAL BAR CHART (F5-style, Atelier)
   ============================================================ */
// Keyed by logical step (work+step), NOT the element — renderStep() recreates
// the container on every visit, so an element WeakSet would replay each time.
const _revealedSteps = new Set();
function _stepKey(container){
  const step=container.closest('.step');
  if(!step) return null;
  const w=step.closest('.workshop')?.dataset.workshop||'?';
  return w+'/'+step.dataset.step;
}
function renderBarChart(container, items, opts={}){
  const { unit='', max=null, height=14, decimals=1 }=opts;
  const m=max ?? Math.max(1,...items.map(i=>i.value));
  container.innerHTML='';
  // Bars grow from 0 only the first time a step's results are *visible*.
  // At startup renderAll() builds hidden workshops too — don't count those as
  // revealed, or the reveal plays invisibly and never fires when the user
  // actually visits the step. Later visits/data updates render instantly.
  const key=_stepKey(container);
  const step=container.closest('.step');
  const visible = !!step && step.classList.contains('active') &&
    step.closest('.workshop')?.classList.contains('active');
  const reveal = visible && key!=null && !_revealedSteps.has(key);
  if(reveal) _revealedSteps.add(key);
  const fills=[];
  items.forEach(it=>{
    const frac=clamp(it.value/m,0,1);
    const fill=el('div',{class:'bar-fill',
      style:{background:it.color||'var(--color-accent)',transform:'scaleX('+(reveal?0:frac)+')'}});
    const row=el('div',{class:'bar-row'+(reveal?' anim':'')},
      el('div',{style:{display:'flex','justify-content':'space-between','font-family':'var(--font-mono)','font-size':'11px',marginBottom:'3px'}},
        el('span',{},it.label), el('span',{},it.value.toFixed(decimals)+unit)),
      el('div',{class:'bar-track',style:{height:height+'px'}}, fill)
    );
    container.appendChild(row);
    fills.push({fill,frac});
  });
  if(reveal){
    // Double rAF ensures the initial scaleX(0) is painted before we retarget.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      fills.forEach(f=>f.fill.style.transform='scaleX('+f.frac+')');
    }));
  }
}

/* ============================================================
   HUNDRED FIELD (L14 dot grid, 100 dots)
   ============================================================ */
function renderHundredField(container, segments){
  // segments: [{label, count, color}]
  const total=segments.reduce((a,b)=>a+b.count,0);
  const W=240,H=30,dot=4,gap=2;
  let html=`<svg class="chart" viewBox="0 0 ${W} ${H}" style="max-width:${W}px">`;
  let i=0;
  segments.forEach(seg=>{
    for(let k=0;k<seg.count;k++){
      const col=i%20, row=Math.floor(i/20);
      html+=`<rect x="${col*(dot+gap)}" y="${row*(dot+gap)}" width="${dot}" height="${dot}" fill="${seg.color||'var(--color-ink)'}"/>`;
      i++;
    }
  });
  html+=`</svg>`;
  const legend=el('div',{class:'chip-row',style:'margin-top:6px'},
    ...segments.map(s=>el('span',{class:'chip'},
      el('span',{style:{display:'inline-block',width:'8px',height:'8px',background:s.color||'var(--color-ink)',marginRight:'4px'}}),
      s.label+' '+s.count+'%')));
  container.innerHTML='';
  container.insertAdjacentHTML('beforeend', html);
  container.appendChild(legend);
}

/* placehold for workshop modules — they are appended below and assigned */
var Work1={steps:[],defaultData:()=>({})};
var Work2={steps:[],defaultData:()=>({})};
var Work3={steps:[],defaultData:()=>({})};
var Work4={steps:[],defaultData:()=>({})};
var Work5={steps:[],defaultData:()=>({})};


/* Vue migration bridge: expose the runtime state object for Vue stores.
   replaceState is the M1b single entry point for whole-state swaps: classic
   callers use it so the Vue state service can hydrate every Pinia store. */
if (typeof window !== 'undefined') {
  window.__gbw = {
    getState: () => state,
    setState: (next) => { state = next; },
    replaceState: (next) => {
      state = next;
      if (typeof window.CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('gbw:state-replaced', { detail: next }));
      }
    },
    getDirty: () => dirty,
    setDirty: (value) => { dirty = !!value; },
    getChangeRevision: () => changeRevision,
    setChangeRevision: (value) => { changeRevision = value; },
    getLastServerStamp: () => lastServerStamp,
    setLastServerStamp: (value) => { lastServerStamp = value; },
    isBackendOnline: () => backendOnline,
    el, $, $$,
    DEFAULT_SETTINGS,
  };
}
