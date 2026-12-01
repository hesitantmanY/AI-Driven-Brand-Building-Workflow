<script setup>
import { computed, onMounted, ref } from 'vue'
import { useWork3Store } from '../../stores/work3'

const store = useWork3Store()
const button = ref(null)
const settings = ref(null)
let settingsHandle = null

const scored = computed(() => {
  const dimensions = store.data.dimensions || {}
  return (store.data.candidates || []).some(candidate =>
    (dimensions.desirability || []).some(dimension => candidate[dimension.key] != null) ||
    (dimensions.implementability || []).some(dimension => candidate[dimension.key] != null) ||
    Object.keys(candidate.desirabilityScores || {}).length > 0)
})
const label = computed(() => scored.value ? '重新生成双维评分' : 'AI 起草双维评分')

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onClick() {
  const Work3 = window.Work3
  if (!Work3 || typeof Work3.runDoubleScoring !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  button.value._regenerate = scored.value
  Work3.runDoubleScoring(button.value, settings.value, settingsHandle?.current?.() || {})
}

onMounted(() => {
  const context = resolveContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work3',
        needs: ['sbu', 'personas', 'painMap', 'scenarios'],
        fewShotKey: 'work3.dims',
        preview: () => ({ system: '逐维打 0-10 分', instruction: '合意性 → 可实施性' }),
      })
    : null
  button.value?.addEventListener('click', onClick)
})
</script>

<template>
  <div class="ai-box w3-matrix-score-ai">
    <div class="ai-box-mid">
      <button ref="button" type="button" class="primary" data-w2-loader="true">{{ label }}</button>
      <div ref="settings" class="w3-mining-settings"></div>
    </div>
  </div>
</template>
