<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

const props = defineProps({
  themeIndex: { type: Number, required: true },
})

const store = useWork1Store()
const root = ref(null)
let button = null
let upgradedBuild = null

function theme() {
  return store.data.analysis?.openThemes?.[props.themeIndex] || null
}

function buildPrompt() {
  const item = theme()
  return [
    {
      role: 'system',
      content: '你是定性研究分析师。从开放题答案中归纳 4-6 个主题。输出 JSON: {"themes":[{"label":"","count":0}],"quotes":[""]}',
    },
    {
      role: 'user',
      content: `题目：${item?.question || ''}\n\n回答：\n${(item?.texts || []).map((text, index) => `${index + 1}. ${text}`).join('\n')}`,
    },
  ]
}

function resolveApi() {
  try {
    if (typeof API !== 'undefined' && API) return API
  } catch (_) { /* bare identifier unavailable */ }
  return window.API || null
}

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function onClick() {
  const api = resolveApi()
  if (!api || typeof api.aiButton !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  api.aiButton({
    button,
    container: root.value,
    buildPrompt: upgradedBuild || buildPrompt,
    onResult: result => {
      if (!store.applyOpenThemeDraft(props.themeIndex, result)) {
        window.showToast?.('AI 未返回主题，已保留原值')
        return
      }
      notifyChange()
    },
  })
}

onMounted(() => {
  button = root.value?.querySelector('.analysis-btn') || null
  button?.addEventListener('click', onClick)
  upgradedBuild = window.Work1?._ctx
    ? window.Work1._ctx(root.value, ['sbu'], buildPrompt)
    : buildPrompt
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  upgradedBuild = null
})
</script>

<template>
  <div ref="root" class="analysis-theme-ai">
    <button type="button" class="analysis-btn analysis-btn--small">用 AI 归纳主题</button>
  </div>
</template>
