<script setup>
import { computed, onMounted, ref } from 'vue'
import { useWork3Store } from '../../stores/work3'

const store = useWork3Store()
const button = ref(null)
const settings = ref(null)
let settingsHandle = null

const label = computed(() => {
  const identity = store.data.identity || {}
  const generated = !!((identity.mbti || '') || (identity.personalityTraits || []).length || (identity.sloganOptions || []).length)
  return generated ? '重新生成人格与 Slogan' : 'AI 起草人格与 Slogan'
})

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onClick() {
  const Work3 = window.Work3
  if (!Work3 || typeof Work3.runIdentityPipeline !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  Work3.runIdentityPipeline(button.value, settings.value, settingsHandle?.current?.() || {})
}

onMounted(() => {
  const context = resolveContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work3',
        needs: ['sbu', 'positioning', 'differentiators'],
        fewShotKey: 'work3.identity',
        preview: () => ({
          system: 'MBTI + 特质 → 5 个 slogan',
          instruction: '点击后按单元顺序执行',
        }),
      })
    : null
  button.value?.addEventListener('click', onClick)
})
</script>

<template>
  <div class="ai-box w3-identity-ai">
    <div class="ai-box-mid">
      <button ref="button" type="button" class="primary" data-w2-loader="true">{{ label }}</button>
      <div ref="settings" class="w3-mining-settings"></div>
    </div>
  </div>
</template>
