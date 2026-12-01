<script setup>
import { onMounted, ref } from 'vue'

const props = defineProps({
  outside: { type: Array, default: () => [] },
})
const button = ref(null)
const host = ref(null)

function onClick() {
  const Work3 = window.Work3
  if (!Work3 || typeof Work3.generateMigration !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  Work3.generateMigration(button.value, host.value, props.outside)
}

onMounted(() => {
  button.value?.addEventListener('click', onClick)
})
</script>

<template>
  <div class="ai-box w3-matrix-migration-ai">
    <div class="ai-box-mid">
      <button ref="button" type="button" class="primary" data-cup-loader="true">AI 起草迁移路径</button>
      <div ref="host" class="w3-mining-settings"></div>
    </div>
  </div>
</template>
