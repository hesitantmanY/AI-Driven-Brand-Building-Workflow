<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

/* Imperative island (same pattern as the other AI draft bars): API.aiButton
   may replace the container in manual mode, so this subtree must not depend on
   reactive data while a draft is open. Regenerate = the whole framework is
   replaced (missing fields clear), matching Work1.render.values. */
const store = useWork1Store()
const wrap = ref(null)
let button = null
let upgradedBuild = null

const DIMS = ['functional', 'emotional', 'social', 'epistemic', 'conditional']
const hasValues = computed(() => {
  const values = store.data.values || {}
  return DIMS.some(key => (values[key] || []).length) ||
    !!(values.chosenFunctional || values.chosenEmotional || values.chosenSocial)
})
const title = computed(() => (hasValues.value ? '重新生成价值框架' : '一键生成价值框架'))

function buildPrompt() {
  const sbu = store.data.sbu || {}
  const personas = store.data.personas || []
  const insights = store.data.analysis?.insights || ''
  return [
    {
      role: 'system',
      content: '你是品牌价值框架专家。根据 SBU、客户画像、调研洞察，提出功能/情感/社会/认知/条件 5 类价值要素，并从中选出三条主轴。输出 JSON: {"functional":[],"emotional":[],"social":[],"epistemic":[],"conditional":[],"chosenFunctional":"","chosenEmotional":"","chosenSocial":"","rationale":""}',
    },
    {
      role: 'user',
      content: `SBU:${sbu.name}\n画像:${personas.map(p => p.name + ':' + p.painPoints).join('\n')}\n洞察:\n${insights}`,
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
        window.showToast?.('AI 未返回价值框架，已保留原值')
        return
      }
      store.applyValuesDraft(result)
      notifyChange()
      window.Work1?.rerender?.('values')
    },
  })
}

onMounted(() => {
  button = wrap.value?.querySelector('.ai-draft-btn') || null
  button?.addEventListener('click', onClick)
  upgradedBuild = window.Work1?._ctx
    ? window.Work1._ctx(wrap.value, ['sbu', 'personas', 'insights'], buildPrompt)
    : buildPrompt
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  upgradedBuild = null
})
</script>

<template>
  <div ref="wrap" class="ai-draft values-ai">
    <button type="button" class="ai-draft-btn" data-square-loader="true">
      <span class="ai-draft-title">{{ title }}</span>
      <span class="ai-draft-arrow">→</span>
    </button>
    <p class="ai-draft-hint">
      从五维提炼价值要素并选出三条主轴；重新生成会整组覆盖（含取舍理由）。
    </p>
  </div>
</template>