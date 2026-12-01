<script setup>
function close() {
  if (typeof window.History?.close === 'function') window.History.close()
}

function render() {
  if (typeof window.History?.render === 'function') window.History.render()
}
</script>

<template>
  <div class="modal">
    <button class="modal-close" aria-label="关闭历史记录面板" title="关闭历史记录面板" @click="close">×</button>
    <h2>历史记录.</h2>
    <p class="muted">加载会直接覆盖当前工作区，不会自动创建恢复备份；如需保留当前内容，请先保存版本。</p>
    <p class="muted">自定义名版本永久保留；时间名版本保留最近 10 个。</p>
    <input
      type="text"
      id="snapSearch"
      class="snap-search"
      placeholder="检索版本名…"
      aria-label="检索版本名"
      autocomplete="off"
      @input="render"
    >
    <hr class="rule">
    <div id="snapList"></div>
  </div>
</template>
