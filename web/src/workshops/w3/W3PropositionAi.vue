<script setup>
import { computed, onMounted, ref } from 'vue'
import { useWork3Store } from '../../stores/work3'

const store = useWork3Store()
const button = ref(null)
const settings = ref(null)
let settingsHandle = null

const label = computed(() =>
  (store.data.proposition?.alternatives || []).length
    ? '重新生成主张与定位'
    : 'AI 起草主张与定位')

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onClick() {
  const Work3 = window.Work3
  if (!Work3 || typeof Work3.runPropositionPipeline !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  Work3.runPropositionPipeline(button.value, settings.value, settingsHandle?.current?.() || {})
}

onMounted(() => {
  const context = resolveContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work3',
        needs: ['sbu', 'personas', 'differentiators', 'scenarios', 'painMap'],
        fewShotKey: 'work3.alternatives',
        preview: () => ({
          system: '3 个备选主张 → 定位句四要素',
          instruction: '点击后按单元顺序执行',
        }),
      })
    : null
  button.value?.addEventListener('click', onClick)
})
</script>

<template>
  <div class="ai-box w3-proposition-ai">
    <div class="ai-box-mid">
      <button ref="button" type="button" class="primary" data-cradle-loader="true">{{ label }}</button>
      <div ref="settings" class="w3-mining-settings"></div>
    </div>
  </div>
</template>
