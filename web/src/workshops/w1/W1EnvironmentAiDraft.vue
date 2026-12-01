<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

/* Imperative island on purpose: API.aiButton replaces the container with the
   manual-mode panel on failure, so this subtree must never be re-rendered by
   Vue while a draft is open. It has no reactive template dependencies. */
const store = useWork1Store()
const wrap = ref(null)
let button = null
let upgradedBuild = null

function basicsText() {
  const basics = store.data.environment?.basics || {}
  const rows = [
    ['规模', basics.scale],
    ['范围', basics.scope],
    ['产品', basics.products],
    ['客户', basics.customers],
    ['供应链', basics.supply],
    ['市占', basics.performance?.share],
    ['ROI', basics.performance?.roi],
    ['年增', basics.performance?.growth],
  ]
  const parts = rows
    .filter(([, row]) => row && row.actual && String(row.actual).trim())
    .map(([label, row]) => label + '=' + row.actual.trim())
  return parts.length ? '\n业务实况: ' + parts.join('；') : ''
}

function buildPrompt() {
  const sbu = store.data.sbu
  return [
    {
      role: 'system',
      content: '你是全球品牌战略顾问。基于 SBU 生成结构化市场分析。输出 JSON：{"political":"","economic":"","social":"","technological":"","industry":"市场格局摘要（活跃品牌/渗透率/价格带/垂直空白）","competitors":[{"name":"","price":"","strengths":"","weaknesses":"","position":""}],"ourCapabilities":{"delivery":"产品/服务交付能力（能交付什么？怎么交付？标准化？）","core":"核心能力/资源/关系（别人短期追不上的）","brand":"品牌资产/知名度/溢价能力","customer":"客户触达/渠道/关系","compliance":"监管/资质/准入门槛","defensive":"防御性优势（对手短期难复制的 1-2 点）","critical":"关键劣势（客户能直接感知的致命短板）","structural":"结构性劣势（受资源/位置限制、宜绕开）","smileCurve":"优势/劣势落在价值链哪一端、决定后续定位方向","trends":"3 个值得追踪的方向"},"valueChain":[{"label":"价值链环节名","v":0-10的分数,"reason":"为什么是这个分数——必须引用用户业务实况/竞品/资源盘点的具体事实作为依据"}]}。competitors 给 5-7 家同价位同场景直接竞品。valueChain 给 5-6 个环节（按该业务实际价值链命名，如：配方研发/原料采购/OEM代工/电商履约/品牌营销/客服会员），v 反映该环节对本业务的附加值高低，reason 必须基于用户提供的业务实况与能力盘点推导。',
    },
    {
      role: 'user',
      content: `SBU: ${sbu.name}\n品类: ${sbu.category}\n阶段: ${sbu.stage}\n范围: ${sbu.scope}\n概述: ${sbu.summary}${basicsText()}`,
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
    label: '起草环境与竞争分析',
    buildPrompt: build,
    onResult: result => {
      if (!result) {
        window.showToast?.('解析失败')
        return
      }
      store.applyEnvironmentDraft(result)
      notifyChange()
    },
  })
}

function trigger() {
  if (!button || !button.isConnected) {
    window.showToast?.('顶部 AI 起草入口未就绪')
    return
  }
  button.click()
}

onMounted(() => {
  button = wrap.value?.querySelector('.ai-draft-btn') || null
  button?.addEventListener('click', onClick)
  // 消息设置 is visible by default: mount the context panel now instead of
  // waiting for the first generate click. The upgraded prompt handle is reused
  // by onClick so the panel is only mounted once.
  upgradedBuild = window.Work1?._ctx
    ? window.Work1._ctx(wrap.value, ['sbu'], buildPrompt)
    : buildPrompt
})

onBeforeUnmount(() => {
  button?.removeEventListener('click', onClick)
  button = null
  upgradedBuild = null
})

defineExpose({ trigger })
</script>

<template>
  <div ref="wrap" class="ai-draft">
    <button type="button" class="ai-draft-btn" data-cup-loader="true">
      <span class="ai-draft-title">用 AI 起草环境与竞争分析</span>
      <span class="ai-draft-arrow">→</span>
    </button>
    <p class="ai-draft-hint">
      基于 SBU 一键生成 PEST 四维 · 市场格局 · 竞品 · 资源盘点 · 价值链。只填充空白项，已填内容不会被覆盖。
    </p>
  </div>
</template>
