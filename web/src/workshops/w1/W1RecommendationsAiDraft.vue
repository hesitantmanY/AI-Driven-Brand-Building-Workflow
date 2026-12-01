<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

/* Imperative island (same pattern as the other AI draft bars): API.aiButton
   may replace the container in manual mode, so this subtree must not depend on
   reactive data while a draft is open. Regenerate = replace all four fields. */
const store = useWork1Store()
const wrap = ref(null)
let button = null
let upgradedBuild = null

const aiGenerated = computed(() => !!store.data.recommendations?._aiGenerated)
const title = computed(() => (aiGenerated.value ? '重新生成建议' : '用 AI 起草建议'))

function buildPrompt() {
  const sbu = store.data.sbu || {}
  const values = store.data.values || {}
  const insights = store.data.analysis?.insights || ''
  return [
    {
      role: 'system',
      content: '你是品牌战略顾问。根据价值框架与洞察，输出短中长期建议与关键风险。JSON: {"short":"","mid":"","long":"","risks":[""]}',
    },
    {
      role: 'user',
      content: `SBU:${sbu.name}\n价值: 功能=${values.chosenFunctional} 情感=${values.chosenEmotional} 社会=${values.chosenSocial}\n洞察:\n${insights}`,
    },
  ]
}

function notifyChange() {
  wrap.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function resolveApi() {
  try {
    if (typeof API !== 'undefined' && API) return API
  } catch (_) { /* bare identifier unavailable */ }
  return window.API || null
}

function onClick() {
  const api = resolveApi()
  if (!api || typeof api.aiButton !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  // Reuse the prompt handle mounted at setup; re-running _ctx here would
  // mount a second 消息设置 panel on every click.
  const build = upgradedBuild || buildPrompt
  api.aiButton({
    button,
    container: wrap.value,
    label: title.value,
    buildPrompt: build,
    onResult: result => {
      if (!result || typeof result !== 'object') {
        window.showToast?.('AI 未返回建议，已保留原值')
        return
      }
      store.applyRecommendationsDraft(result)
      notifyChange()
      window.Work1?.rerender?.('recommendations')
    },
  })
}

onMounted(() => {
  button = wrap.value?.querySelector('.ai-draft-btn') || null
  button?.addEventListener('click', onClick)
  upgradedBuild = window.Work1?._ctx
    ? window.Work1._ctx(wrap.value, ['sbu', 'valueFramework', 'insights'], buildPrompt)
    : buildPrompt
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  upgradedBuild = null
})
</script>

<template>
  <div ref="wrap" class="ai-draft rec-ai">
    <button type="button" class="ai-draft-btn" data-bounce-loader="true">
      <span class="ai-draft-title">{{ title }}</span>
      <span class="ai-draft-arrow">→</span>
    </button>
    <p class="ai-draft-hint">
      把价值主轴与调研洞察转化为短 / 中 / 长期行动路线 + 关键风险；重新生成会整体覆盖。
    </p>
  </div>
</template>