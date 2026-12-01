<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

/* Imperative island on purpose: API.aiButton replaces the container with the
   manual-mode panel on failure, so this subtree must never be re-rendered by
   Vue while a draft is open. The title derives from _aiGenerated; after a
   successful run the step remounts and the label becomes「重新生成指标体系」. */
const store = useWork1Store()
const wrap = ref(null)
let button = null
let upgradedBuild = null

const title = computed(() =>
  store.data.metrics?._aiGenerated ? '重新生成指标体系' : '一键生成指标体系',
)

function buildPrompt() {
  const sbu = store.data.sbu || {}
  const scenarios = store.data.scenarios || []
  const personas = store.data.personas || []
  return [
    {
      role: 'system',
      content: '你是品牌资产管理专家（CBBE，Keller 1998）。为给定 SBU 设计品牌资产指标体系：严格输出 4 个一级指标，按 CBBE 金字塔——品牌显著性 / 品牌功效 / 品牌形象 / 品牌共鸣，每层必须恰好 3 个二级测评点（共 12 个，不多不少）。每个测评点给出：量化口径（用什么数据衡量、什么算高分）与自评分（1-10，基于前文资料对品牌现状的主观估计；1-3 行业中下游 / 4-6 行业平均 / 7-8 行业前列 / 9-10 品类标杆）。测评点要具体可感知，不用"品质好"这类空话。输出 JSON: {"dimensions":[{"name":"一级指标名","secondaries":[{"name":"测评点","measure":"量化口径","selfScore":6}]}]}',
    },
    {
      role: 'user',
      content: `SBU:${sbu.name}\n品类:${sbu.category}\n概述:${sbu.summary}\n场景短板:\n${scenarios.map(s => s.name + ': ' + (s.decisiveGap || '')).join('\n')}\n画像痛点:\n${personas.map(p => p.name + ':' + p.painPoints).join('\n')}`,
    },
  ]
}

function notifyChange() {
  wrap.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

/* core-runtime.js declares `const API` at top level: it lives in the global
   lexical environment, not on window. Module code can read the bare
   identifier, so resolve that first and only fall back to window.API for
   injected stubs/tests. */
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
      if (!result || !Array.isArray(result.dimensions)) {
        window.showToast?.('生成失败')
        return
      }
      // The runtime helper owns the 4×3 normalization (pad missing secondaries,
      // fill missing CBBE layers from the standard templates).
      const normalized = window.Work1?.normalizeMetricDims?.(result.dimensions)
      const dimensions = normalized ? normalized.dimensions : result.dimensions
      store.applyMetricsDraft(dimensions)
      if (normalized && normalized.patched) {
        window.showToast?.('AI 少给了 ' + normalized.patched + ' 个测评点，已按 4×3 结构补空行，请补全名称与评分')
      }
      notifyChange()
      // Remount keeps the AI button label and the MVO rail in sync.
      window.Work1?.rerender?.('metrics')
    },
  })
}

onMounted(() => {
  button = wrap.value?.querySelector('.ai-draft-btn') || null
  button?.addEventListener('click', onClick)
  // 消息设置 is visible by default: mount the context panel now instead of
  // waiting for the first generate click. The upgraded prompt handle is reused
  // by onClick so the panel is only mounted once.
  upgradedBuild = window.Work1?._ctx
    ? window.Work1._ctx(wrap.value, ['sbu', 'personas'], buildPrompt)
    : buildPrompt
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  upgradedBuild = null
})
</script>

<template>
  <div ref="wrap" class="ai-draft">
    <button type="button" class="ai-draft-btn">
      <span class="ai-draft-title">{{ title }}</span>
      <span class="ai-draft-arrow">→</span>
    </button>
    <p class="ai-draft-hint">
      按 CBBE 4 层生成 4×3 结构（显著性 / 功效 / 形象 / 共鸣），每个测评点带量化口径与 1-10 自评分。重新生成会整组覆盖。
    </p>
  </div>
</template>