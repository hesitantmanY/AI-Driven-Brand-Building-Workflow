<script setup>
function invoke(method, ...args) {
  if (typeof window.Settings?.[method] === 'function') return window.Settings[method](...args)
}

function syncTemperature(event) {
  const label = document.getElementById('setTempVal')
  if (label) label.textContent = event.target.value
}
</script>

<template>
  <div class="modal">
    <button class="modal-close" aria-label="关闭设置面板" title="关闭设置面板" @click="invoke('close')">×</button>
    <h2>设置</h2>
    <p class="muted">配置 LLM 提供商与本地服务。API Key 不会离开本机。每家厂商各有自己的 Key；「保存」会把当前厂商设为激活。</p>
    <div class="warning" id="unmappedKeyBanner" style="display:none;margin:0 0 12px">
      检测到旧 key，请到设置中重新配置
      <button type="button" class="ghost small" @click="invoke('discardUnmappedKey')">丢弃旧 Key</button>
    </div>
    <div class="field">
      <label for="setProvider">厂商（✓=已配置 Key，保存后激活）</label>
      <select id="setProvider" @change="invoke('onProviderChange')">
        <option value="deepseek">DeepSeek</option>
        <option value="doubao">火山方舟（豆包）</option>
        <option value="moonshot">Kimi（Moonshot）</option>
        <option value="minimax">MiniMax</option>
        <option value="qwen">通义千问</option>
        <option value="zhipu">智谱 GLM</option>
        <option value="openai">OpenAI</option>
        <option value="gemini">Google Gemini</option>
        <option value="custom">其他（OpenAI 兼容）</option>
      </select>
    </div>
    <div class="field">
      <label for="setBaseUrl">Base URL</label>
      <input type="text" id="setBaseUrl">
    </div>
    <div class="field">
      <label for="setModel">Model</label>
      <input type="text" id="setModel">
    </div>
    <div class="field">
      <label for="setApiKey">API Key</label>
      <div class="row">
        <input type="password" id="setApiKey" placeholder="sk-..." style="flex:1" @input="invoke('onApiKeyInput')">
        <button type="button" class="ghost" id="setClearKey" style="display:none" @click="invoke('clearKey')">清除此厂商 Key</button>
      </div>
    </div>
    <div class="field">
      <label for="setTemperature">
        Temperature: <span id="setTempVal">1.0</span>
        <span
          class="help-q"
          data-help="控制 LLM 答案的随机性:\n• 0.0 = 几乎确定, 每次答案接近, 适合事实/分类\n• 0.7-1.0 = 平衡, 推荐 (本工具默认 1.0)\n• 1.5-2.0 = 高随机, 适合头脑风暴但容易跑题\n\n调参建议: 合成调研/打分用 0.7-1.0 (稳定); 创意文案/命名用 1.2-1.5 (发散)"
        >?</span>
      </label>
      <input type="range" id="setTemperature" min="0" max="2" step="0.1" value="1" @input="syncTemperature">
    </div>
    <div class="row">
      <button class="primary" @click="invoke('save')">保存</button>
      <button class="settings-test" @click="invoke('test')">测试连接</button>
      <span id="setTestResult" class="mono"></span>
    </div>
    <hr class="rule">
    <div class="field">
      <label for="setBackendUrl">本地 Python 服务</label>
      <div class="row">
        <input type="text" id="setBackendUrl" value="http://localhost:8765">
        <button class="settings-test-backend" @click="invoke('testBackend')">测试</button>
      </div>
      <div class="hint" id="setBackendResult">未测试</div>
    </div>
  </div>
</template>
