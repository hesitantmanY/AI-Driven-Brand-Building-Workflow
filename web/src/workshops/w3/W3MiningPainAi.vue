<script setup>
import { computed, onMounted, ref } from 'vue'
import { useWork3Store } from '../../stores/work3'

const store = useWork3Store()
const button = ref(null)
const settings = ref(null)
let settingsHandle = null

const label = computed(() =>
  store.data._painMapGenerated ? '重新生成痛点地图' : 'AI 起草痛点地图')

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onClick() {
  const Work3 = window.Work3
  if (!Work3 || typeof Work3.runPainPipeline !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  Work3.runPainPipeline(button.value, settings.value, settingsHandle?.current?.() || {})
}

onMounted(() => {
  const context = resolveContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work3',
        needs: ['sbu', 'personas', 'scenarios'],
        fewShotKey: 'work3.painmap',
        preview: () => ({
          system: '你是用户研究专家…',
          instruction: '主题 + 语料 → 6-10 条痛点/痒点',
        }),
      })
    : null
  button.value?.addEventListener('click', onClick)
})
</script>

<template>
  <div class="ai-box w3-mining-pain">
    <div class="ai-box-mid">
      <button ref="button" type="button" class="primary w3-pain-btn" data-domino-loader="true">
        {{ label }}
      </button>
      <div ref="settings" class="w3-mining-settings"></div>
    </div>
  </div>
</template>
