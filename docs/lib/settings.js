/* ============================================================
 Settings — 2026-09-01 架构评审候选 4：从 global-brand-building.html 内联脚本抽出。
 多厂商配置（2026-09-03 决策锁）：
 - 服务端存多套命名配置（=厂商名），Key 各存 .env 的 LLM_API_KEY_<厂商> 行；
 - 本弹窗「保存」= 写入当前厂商并设为激活（没有独立"切换"，保存目标即激活）；
 - 「测试连接」打激活配置；表单与激活配置不一致且未保存时先问；
 - 各家 Key：留空=不动；有内容且该家已有 Key → 覆盖确认；「清除」按钮可删。
 依赖均为运行时全局（el / state / saveNow / Archive / App 等），浏览器可用。
 ============================================================ */
(function(){
 'use strict';

// 弹窗里展示用的厂商中文名（与 html <option> 初值一致）
var BASE_LABELS = {
  deepseek: 'DeepSeek',
  doubao: '火山方舟（豆包）',
  moonshot: 'Kimi（Moonshot）',
  minimax: 'MiniMax',
  qwen: '通义千问',
  zhipu: '智谱 GLM',
  openai: 'OpenAI',
  gemini: 'Google Gemini',
  custom: '其他（OpenAI 兼容）'
};

var Settings = {
  hasKey: function(){ return !!(state && state.settings && state.settings.api && state.settings.api.apiKey); },

  setMode: function(mode){
    if(state?.meta?.isDemo || state?.meta?.demoCase){showToast('案例浏览中，不可切换 AI 模式');return;}
    if(Runner.current){ showToast('请先中止当前 AI 任务'); return; }
    if(mode === 'api' && !this.hasKey()){
      showToast('请先点设置配置 API Key');
      this.renderModeSwitch();
      return;
    }
    var nextManual = mode === 'manual';
    var currentManual = !!state.settings.manualMode || !this.hasKey();
    if(nextManual === currentManual){
      this.renderModeSwitch();
      return;
    }
    state.settings.manualMode = nextManual;
    this.renderModeSwitch();
  },

  renderModeSwitch: function(){
    var sw = document.getElementById('modeSwitch');
    if(!sw) return;
    var manual = !!state.settings.manualMode || !this.hasKey();
    var forceManual = !this.hasKey();
    var active = manual ? 'manual' : 'api';
    if(typeof window!=='undefined' && window.dispatchEvent){
      window.dispatchEvent(new CustomEvent('gbw:mode-state-changed',{detail:{
        active,
        apiDisabled:forceManual,
        apiTitle:forceManual?'请先点设置配置 API Key':''
      }}));
    }
    var host=document.getElementById('mastheadActions');
    if(host && host.dataset && host.dataset.vueOwned==='true')return;
    for(var i = 0; i < sw.querySelectorAll('button').length; i++){
      var b = sw.querySelectorAll('button')[i];
      var m = b.dataset.mode;
      b.classList.toggle('active', (m === 'manual') === manual);
      b.setAttribute('aria-pressed',String((m === 'manual') === manual));
      b.disabled = (m === 'api' && forceManual);
      b.title = (m === 'api' && forceManual) ? '请先点设置配置 API Key' : '';
    }
  },

  // ---- 内部状态 ----
  _keyBtn: function(){ return $('#setClearKey'); },
  _banner: function(){ return $('#unmappedKeyBanner'); },

  _markOptions: function(){
    var sel = $('#setProvider');
    var opts = sel ? sel.options : [];
    for(var i = 0; i < opts.length; i++){
      var o = opts[i];
      var base = BASE_LABELS[o.value] || o.textContent.replace(/ ✓$/, '');
      var has = !!(this._providers && this._providers[o.value] && this._providers[o.value].apiKeyExists);
      o.textContent = base + (has ? ' ✓' : '');
    }
  },

  _currentHasKey: function(){
    var p = $('#setProvider').value;
    return !!(this._providers && this._providers[p] && this._providers[p].apiKeyExists);
  },

  /* 确认/选择统一走 controls 的 popup 卡（Interaction.confirm/choose → popup.vue）。
     无 Interaction 的运行环境（Node 测试、旧回退路径）退回原生 confirm。 */
  _confirm: async function({title, message, confirmLabel, trigger} = {}){
    if(typeof Interaction !== 'undefined' && Interaction && typeof Interaction.confirm === 'function'){
      try{ return (await Interaction.confirm({title, message, confirmLabel, trigger})) === true; }catch(_){}
    }
    return typeof confirm === 'function' ? confirm(message) : true;
  },
  _choose: async function({title, message, actions, trigger} = {}){
    if(typeof Interaction !== 'undefined' && Interaction && typeof Interaction.choose === 'function'){
      try{ return await Interaction.choose({title, message, actions, trigger}); }catch(_){}
    }
    return confirm(message) ? 'save' : 'active';
  },

  _syncKeyUI: function(){
    var has = this._currentHasKey();
    var btn = this._keyBtn();
    if(btn) btn.style.display = has ? '' : 'none';
    var inp = $('#setApiKey');
    inp.placeholder = has ? '已配置 · 留空保持不变' : 'sk-...';
  },

  open: async function(){
    var cfg = Object.assign({}, DEFAULT_SETTINGS, {apiKeyExists: !!(state && state.settings && state.settings.api && state.settings.api.apiKey)});
    try{ cfg = await (await fetch(apiUrl('/api/config'))).json(); }catch(e){}
    this._providers = {};
    if(Array.isArray(cfg.providers)){
      cfg.providers.forEach(function(p){ this._providers[p.name] = p; }, this);
    }
    // 快照 = 激活配置（测试连接前的对账基准）
    this._saved = {provider: cfg.provider, baseUrl: cfg.baseUrl, model: cfg.model};
    this._savedBackendUrl = cfg.backendUrl;
    $('#setProvider').value = cfg.provider;
    this._markOptions();
    $('#setBaseUrl').value = cfg.baseUrl || '';
    $('#setModel').value = cfg.model || '';
    $('#setApiKey').value = '';
    this._syncKeyUI();
    $('#setTemperature').value = cfg.temperature;
    $('#setTempVal').textContent = Number(cfg.temperature).toFixed(1);
    $('#setBackendUrl').value = cfg.backendUrl;
    // 重开面板时上一次「已连接」的结论已不代表当前输入，重置为未测试。
    var br = $('#setBackendResult');
    if(br){ br.textContent = '未测试'; br.style.color = ''; }
    $('#setTestResult').textContent = cfg.apiKeyExists ? ' 已配置 · 当前激活：' + (cfg.active || cfg.provider) : '';
    $('#setTestResult').style.color = 'var(--color-accent)';
    var banner = this._banner();
    if(banner) banner.style.display = cfg.unmappedKeyPending ? '' : 'none'; // 文案在 HTML 里
    $('#settingsModal').classList.add('open');
  },

  close: function(){ $('#settingsModal').classList.remove('open'); },

  onApiKeyInput: function(){
    var r = $('#setTestResult');
    var k = $('#setApiKey').value.trim();
    if(!k){ r.textContent = ''; return; }
    r.textContent = ' 已输入新 Key（保存后生效，点「测试连接」验证）';
    r.style.color = 'var(--color-accent)';
  },

  onProviderChange: function(){
    // 载入该厂商已存的 base/model/温度；没存过 → providers.js 注册表预填
    var p = $('#setProvider').value;
    var stored = this._providers && this._providers[p];
    var baseUrl = '', model = '', temperature = 1.0;
    if(stored){
      baseUrl = stored.baseUrl || '';
      model = stored.model || '';
      if(stored.temperature != null) temperature = stored.temperature;
    } else if(typeof Providers !== 'undefined'){
      var rec = Providers.getProviderConfig(p);
      if(rec){ baseUrl = rec.baseUrlHint || ''; model = rec.defaultModel || ''; }
    }
    if(!model && typeof Providers === 'undefined'){
      var m = {deepseek: 'deepseek-v4-flash', openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash'}[p];
      model = m || '';
    }
    $('#setBaseUrl').value = baseUrl;
    $('#setModel').value = model;
    $('#setTemperature').value = temperature;
    $('#setTempVal').textContent = Number(temperature).toFixed(1);
    $('#setApiKey').value = '';
    this._syncKeyUI();
  },

  // 持久化当前厂商（=激活）。Key 规则：留空不动；有 Key 且该家已有 → 覆盖确认。
  _persist: async function(){
    var provider = $('#setProvider').value;
    var key = $('#setApiKey').value.trim();
    if(key && this._currentHasKey()){
      // 旧方案（原生 confirm，已由 popup 卡替换）：
      // var go = confirm('将覆盖 ' + provider + ' 现有的 Key（旧 Key 立即失效，费用归属切换）。\n确定 → 覆盖；取消 → 保留旧 Key 不保存本次输入。');
      var go = await this._confirm({
        title: '覆盖现有 Key？',
        message: '将覆盖 ' + (BASE_LABELS[provider] || provider) + ' 现有的 Key：旧 Key 立即失效，费用归属切到新 Key。取消则保留旧 Key，本次输入不保存。',
        confirmLabel: '覆盖 Key',
        trigger: document.activeElement
      });
      if(!go){ showToast('已取消：旧 Key 保留'); return null; }
    }
    var body = {
      provider: provider,
      baseUrl: $('#setBaseUrl').value.trim(),
      model: $('#setModel').value.trim(),
      temperature: parseFloat($('#setTemperature').value),
      backendUrl: $('#setBackendUrl').value.trim() || DEFAULT_SETTINGS.backendUrl
    };
    if(key) body.apiKey = key;
    var backendUrl = typeof parseBackendUrl==='function' ? parseBackendUrl(body.backendUrl) : null;
    if(!backendUrl){
      showToast('本地服务地址仅支持 127.0.0.1 / localhost / ::1，且不能包含路径');
      return null;
    }
    body.backendUrl = backendUrl;
    try{
      var res = await fetch(apiUrl('/api/config'), {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body)
      });
      if(!res.ok) throw new Error('HTTP ' + res.status);
      var merged = await res.json();
      state.settings.api = Object.assign({}, merged, {apiKey: merged.apiKeyExists ? '********' : ''});
      this._providers = {};
      if(Array.isArray(merged.providers)){
        merged.providers.forEach(function(x){ this._providers[x.name] = x; }, this);
      }
      this._saved = {provider: merged.provider, baseUrl: merged.baseUrl, model: merged.model};
      if(merged.backendUrl) this._savedBackendUrl = merged.backendUrl;
      this._markOptions();
      this._syncKeyUI();
      $('#setApiKey').value = '';
      var banner = this._banner();
      if(banner && !merged.unmappedKeyPending) banner.style.display = 'none';
      return merged;
    }catch(e){
      showToast('设定保存失败: ' + e.message);
      return null;
    }
  },

  save: async function(){
    var merged = await this._persist();
    if(!merged) return;
    this.close();
    this.renderModeSwitch();
    // 关窗后再往 #setBackendResult 写结果是看不见的；把后端状态并进同一条 toast。
    var ok = false;
    try{ ok = !!(typeof Backend !== 'undefined' && Backend && typeof Backend.health === 'function' && await Backend.health()); }catch(_){}
    var name = BASE_LABELS[merged.provider] || merged.provider;
    if(ok) showToast('已保存并激活：' + name + ' · 本地服务已连接', 3200, 'success');
    else showToast('已保存并激活：' + name + ' · 本地服务未连接，LDA / Excel 将降级', 4600, 'warning');
    if(typeof App !== 'undefined' && App && typeof App.updateSummary === 'function'){ try{ App.updateSummary(); }catch(_){} }
  },

  clearKey: async function(){
    var p = $('#setProvider').value;
    // 旧方案（原生 confirm，已由 popup 卡替换）：
    // if(!confirm('清除 ' + p + ' 的 Key？清除后该厂商显示未配置，AI 自动模式将不可用（可随时重新填入）。')) return;
    var ok = await this._confirm({
      title: '清除 ' + (BASE_LABELS[p] || p) + ' 的 Key？',
      message: '清除后该厂商显示未配置；若它是当前激活厂商，AI 自动模式将不可用。可随时重新填入。',
      confirmLabel: '清除 Key',
      trigger: document.activeElement
    });
    if(!ok) return;
    try{
      var res = await fetch(apiUrl('/api/config/clear-key'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: p})
      });
      if(!res.ok) throw new Error('HTTP ' + res.status);
      var merged = await res.json();
      this._providers = {};
      if(Array.isArray(merged.providers)){
        merged.providers.forEach(function(x){ this._providers[x.name] = x; }, this);
      }
      if(p === merged.active){
        state.settings.api = Object.assign({}, merged, {apiKey: merged.apiKeyExists ? '********' : ''});
      }
      this._markOptions();
      this._syncKeyUI();
      showToast('已清除 ' + p + ' 的 Key');
      this.renderModeSwitch();
    }catch(e){ showToast('清除失败: ' + e.message); }
  },

  discardUnmappedKey: async function(){
    try{
      var res = await fetch(apiUrl('/api/config/discard-unmapped'), {method: 'POST'});
      if(!res.ok) throw new Error('HTTP ' + res.status);
      var banner = this._banner();
      if(banner) banner.style.display = 'none';
      showToast('已丢弃旧 Key');
    }catch(e){ showToast('操作失败: ' + e.message); }
  },

  test: async function(){
    var r = $('#setTestResult');
    r.textContent = '测试中…';
    r.style.color = 'var(--color-ink-2)';
    // 防误配：表单与激活配置不一致时先问（Key 输入框有内容也算未保存）
    var form = {
      provider: $('#setProvider').value,
      baseUrl: $('#setBaseUrl').value.trim(),
      model: $('#setModel').value.trim()
    };
    var saved = this._saved || form;
    var keyTyped = $('#setApiKey').value.trim();
    var formChanged = form.provider !== saved.provider || form.baseUrl !== saved.baseUrl ||
      form.model !== saved.model || !!keyTyped;
    if(formChanged){
      // 旧方案（原生 confirm，已由 popup 卡替换）：
      // var goSave = confirm('改动尚未保存：「测试连接」打的是已激活配置（…）。\n确定 → 先保存再测试\n取消 → 仍按已激活配置测试');
      // if(goSave){ …persist… }
      var choice = await this._choose({
        title: '改动尚未保存',
        message: '「测试连接」按已保存并激活的配置发起请求（' + (BASE_LABELS[saved.provider] || saved.provider) +
          ' / ' + (saved.model || '?') + '），不是弹窗里显示的 ' + (BASE_LABELS[form.provider] || form.provider) +
          ' / ' + (form.model || '?') + '。' + (keyTyped ? '\n新粘贴的 API Key 也尚未保存。' : ''),
        actions: [
          {value: 'save', label: '先保存再测试'},
          {value: 'active', label: '按已激活配置测试'}
        ],
        trigger: document.activeElement
      });
      if(choice === null){ r.textContent = '已取消测试'; r.style.color = 'var(--color-ink-2)'; return; }
      if(choice === 'save'){
        var merged = await this._persist();
        if(!merged){ r.textContent = '保存失败，未测试'; r.style.color = 'var(--color-warn)'; return; }
        saved = this._saved || saved;
      }
    }
    try{
      var text = await API.call([{role: 'user', content: '回复"OK"两个字符'}]);
      // 报告实际被测试的配置（saved），不是弹窗里尚未保存的选择。
      var testedName = BASE_LABELS[saved.provider] || saved.provider;
      var reply = String(text == null ? '' : text).trim();
      if(reply && reply.indexOf('OK') >= 0){
        r.textContent = '连接成功（' + testedName + (saved.model ? ' / ' + saved.model : '') + '）';
        r.style.color = 'var(--color-accent)';
      } else if(!reply){
        r.textContent = '已连通（' + testedName + '），但模型没有返回文本（检查模型名或 Key 权限）';
        r.style.color = 'var(--color-warn)';
      } else {
        r.textContent = '已连通（' + testedName + '），回复异常: ' + reply.slice(0, 30);
        r.style.color = 'var(--color-warn)';
      }
    }catch(e){
      r.textContent = '测试 ' + (BASE_LABELS[saved.provider] || saved.provider) + ' 失败: ' + e.message;
      r.style.color = 'var(--color-warn)';
    }
  },

  testBackend: async function(){
    var r = $('#setBackendResult');
    r.textContent = '测试中…';
    var raw = $('#setBackendUrl').value.trim() || DEFAULT_SETTINGS.backendUrl;
    var backendUrl = typeof parseBackendUrl==='function' ? parseBackendUrl(raw) : raw;
    if(!backendUrl){
      r.textContent = '地址无效：仅支持回环地址（127.0.0.1 / localhost / ::1），且不能包含路径';
      r.style.color = 'var(--color-warn)';
      return;
    }
    state.settings.api.backendUrl = backendUrl;
    // 地址与已保存值不同时必须标记未保存：否则状态栏仍显示「已保存」，
    // 刷新会在周期保存之前静默回退到旧地址。
    if(backendUrl !== this._savedBackendUrl && typeof autosave === 'function') autosave();
    var ok = await Backend.health();
    if(ok){ r.textContent = ' 本地服务已连接'; r.style.color = 'var(--color-accent)'; }
    else{ r.textContent = ' 未连接（LDA/Excel 将降级）'; r.style.color = 'var(--color-warn)'; }
    if(typeof App !== 'undefined' && App && typeof App.updateSummary === 'function'){ try{ App.updateSummary(); }catch(_){} }
  }
};

 if(typeof window !== 'undefined') window.Settings = Settings;
 if(typeof module !== 'undefined' && module.exports) module.exports = Settings;
})();
