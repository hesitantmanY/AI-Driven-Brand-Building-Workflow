<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

/* Imperative island (same pattern as the other AI draft bars): API.aiButton
   may replace the container in manual mode, so this subtree must not depend on
   reactive data while a draft is open. The title derives from whether the
   merged insight already exists (regenerate = direct overwrite). */
const store = useWork1Store()
const wrap = ref(null)
let button = null
let upgradedBuild = null

const hasInsights = computed(() => String(store.data.analysis?.insights || '').trim().length > 0)
const title = computed(() => (hasInsights.value ? '重新生成综合洞察' : '用 AI 综合洞察'))

function buildPrompt() {
  return [
    {
      role: 'system',
      content: '你是市场研究总监。根据给定的描述性统计与开放题主题，撰写 5-8 条可执行洞察。输出 JSON: {"insights":"..."}',
    },
    {
      role: 'user',
      content: window.Work1?.surveyDigest?.() || '',
    },
  ]
}

function notifyChange() {
  wrap.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

/* core-runtime.js declares `const API` at top level: it lives in the global
   lexical environment, not on window. Module code can read the bare
   identifier, so resolve that first and only fall back to window.API. */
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
      if (!result || typeof result.insights !== 'string' || !result.insights.trim()) {
        window.showToast?.('AI 未返回综合洞察，已保留原值')
        return
      }
      store.setAnalysisInsights(result.insights)
      notifyChange()
      window.Work1?.rerender?.('analysis')
    },
  })
}

onMounted(() => {
  button = wrap.value?.querySelector('.ai-draft-btn') || null
  button?.addEventListener('click', onClick)
  upgradedBuild = window.Work1?._ctx
    ? window.Work1._ctx(wrap.value, ['sbu', 'metrics'], buildPrompt)
    : buildPrompt
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  upgradedBuild = null
})
</script>

<template>
  <div ref="wrap" class="ai-draft analysis-ai">
    <button type="button" class="ai-draft-btn" data-domino-loader="true">
      <span class="ai-draft-title">{{ title }}</span>
      <span class="ai-draft-arrow">→</span>
    </button>
    <p class="ai-draft-hint">
      基于问卷统计与开放题，生成 5-8 条可执行洞察；重新生成会整段覆盖。
    </p>
  </div>
</template>