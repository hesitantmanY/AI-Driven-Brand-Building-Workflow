<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork2Store } from '../../stores/work2'

const store = useWork2Store()
const wrap = ref(null)
const settings = ref(null)
let button = null
let settingsHandle = null

const title = computed(() => {
  const generated = (store.data._pipeDone || []).length > 0 || store.data._frameworkGenerated === true
  return generated ? '重新推导评估体系' : '从 work1 推导评估体系'
})

function resolveAiContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onClick() {
  const Work2 = window.Work2
  if (!Work2 || typeof Work2.runFrameworkPipeline !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  const cfg = settingsHandle?.current?.() || {
    sections: ['sbu', 'environment', 'personas', 'competitors'],
    fewShot: null,
  }
  Work2.runFrameworkPipeline(button, settings.value, cfg)
}

onMounted(() => {
  button = wrap.value?.querySelector('.w2-ai-generate') || null
  button?.addEventListener('click', onClick)
  const context = resolveAiContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work2',
        needs: ['sbu', 'environment', 'personas', 'competitors'],
        preview: () => ({
          system: '4 单元流水线（候选清单→筛选标准→应用筛选→指标体系）',
          instruction: '点击后按单元顺序执行',
        }),
      })
    : null
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  settingsHandle = null
})
</script>

<template>
  <div ref="wrap" class="ai-draft w2-framework-ai">
    <button type="button" class="ai-draft-btn w2-ai-generate" data-w2-loader="true">
      <span class="ai-draft-title">{{ title }}</span>
      <span class="ai-draft-arrow">→</span>
    </button>
    <div ref="settings" class="w2-ai-settings"></div>
    <p class="ai-draft-hint">
      按候选清单 → 筛选标准 → 应用筛选 → 4×2 指标体系四单元运行；重新生成会整组覆盖。
    </p>
  </div>
</template>
