<script setup>
import { computed, onMounted, ref } from 'vue'
import { useWork3Store } from '../../stores/work3'

const store = useWork3Store()
const button = ref(null)
const settings = ref(null)
let settingsHandle = null

const mining = computed(() => store.data.mining || {})
const simCount = computed(() => (mining.value.simulatedDocuments || []).length)
const counts = computed(() => {
  void store.revision
  const Work3 = window.Work3
  if (typeof Work3?.corpusCounts === 'function') return Work3.corpusCounts()
  return { realUsed: 0, simulatedUsed: 0, total: 0 }
})
const label = computed(() => (simCount.value ? '重新生成模拟语料' : '生成模拟语料（基于画像）'))

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onClick() {
  const Work3 = window.Work3
  if (!Work3 || typeof Work3.generateSimulatedDocs !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  Work3.generateSimulatedDocs(button.value, settings.value, settingsHandle?.current?.() || {})
}

onMounted(() => {
  const context = resolveContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work3',
        needs: ['sbu', 'personas', 'scenarios', 'valueFramework'],
        preview: () => ({
          system: '你是市场研究助手…',
          instruction: '画像 + 场景 + 价值体系 → ≥9 条模拟语料',
        }),
      })
    : null
  button.value?.addEventListener('click', onClick)
})
</script>

<template>
  <div class="ai-box w3-mining-sim">
    <div class="ai-box-mid">
      <p v-if="counts.total < 3" class="hint">
        当前纳入真实 {{ counts.realUsed }} 条、模拟 {{ counts.simulatedUsed }} 条，共 {{ counts.total }} 条，不足 3 条：可生成模拟语料补足后建模，模拟产出会全程标注。
      </p>
      <button ref="button" type="button" class="primary w3-sim-btn" data-bounce-loader="true">
        {{ label }}
      </button>
      <label class="w3-check">
        <input
          type="checkbox"
          :checked="mining.includeNegative !== false"
          @change="store.setMiningFlag('includeNegative', $event.target.checked)"
        />
        语料包含负面反馈/抱怨（默认勾选，支撑痛点证据）
      </label>
      <div ref="settings" class="w3-mining-settings"></div>
    </div>
  </div>
</template>
