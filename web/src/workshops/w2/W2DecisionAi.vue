<script setup>
import { onMounted, ref } from 'vue'
import { useWork2Store } from '../../stores/work2'

const store = useWork2Store()
const host = ref(null)

function resolveApi() {
  try {
    if (typeof API !== 'undefined' && API) return API
  } catch (_) { /* bare global unavailable in tests */ }
  return window.API || null
}

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

onMounted(() => {
  const api = resolveApi()
  const context = resolveContext()
  if (!api || typeof api.aiCtxBox !== 'function') return
  const points = window.Work2?.computeMatrix?.() || []
  const fmtCoord = value => value == null ? '—' : value.toFixed(2)
  const hasStar = points.some(point =>
    point.x != null && point.y != null && window.Work2?.quadrant?.(point.x, point.y) === '明星')
  const { box } = api.aiCtxBox({
    workId: 'work2',
    needs: ['sbu', 'recommendations', 'matrix', 'markets', 'indicators'],
    fewShotKey: 'work2.tiers',
    label: (Object.keys(store.data.decision.explanations || {}).length || store.data.decision.tier1?.marketId)
      ? '重新生成三档决策卡'
      : 'AI 解释 + 起三档决策卡',
    system: '你是国际市场战略顾问。基于矩阵结果，给出三档决策 + 每档象限解释 + 触发再评估条件。',
    instruction: () => {
      const boundary = window.__gbw?.getState?.()?.work1?.sbu?.boundary || ''
      const recommendations = window.__gbw?.getState?.()?.work1?.recommendations || {}
      return '边界: ' + boundary +
        '\n建议: 短期 ' + (recommendations.short || '') +
        ' / 中期 ' + (recommendations.mid || '') +
        ' / 长期 ' + (recommendations.long || '') +
        '\n矩阵结果:\n' + points.map(point =>
          '- [id=' + point.id + '] ' + point.name + ': 吸引力 ' + fmtCoord(point.y) +
          ', 竞争力 ' + fmtCoord(point.x) +
          ', 象限 ' + window.Work2?.quadrant?.(point.x, point.y)).join('\n') +
        '\n象限语义: 明星=双高·重点投入 / 潜力=吸引力高竞争力低·补能力 / 产能=竞争力高吸引力低·选择性收割 / 双低=放弃' +
        (hasStar ? '' : '\n当前无明星市场：tier1 选非明星市场时，rationale 必须写明取舍。') +
        '\n输出: explanations / tier1 / tier2 / tier3 四段 JSON。'
    },
    buildPrompt: options => context?.buildPrompt?.(options) || [],
    onResult: result => {
      if (!result || typeof result !== 'object') {
        window.showToast?.('AI 未返回三档决策，已保留原值')
        return
      }
      store.applyDecisionDraft(result, points.map(point => point.id))
      window.Work2?.rerender?.('decision')
      window.App?.updateSummary?.()
    },
  })
  // aiCtxBox 生成的按钮是 `button.primary`（墨底反白）。给它挂纸色 domino
  // loader：与 2.2 的 cradle、2.1 的 orbit 错开；样式在 w2.css。
  const aiButton = box?.querySelector?.('button.primary')
  if (aiButton) aiButton.dataset.dominoLoader = 'true'
  if (box) host.value?.appendChild(box)
})
</script>

<template>
  <div ref="host" class="w2-decision-ai"></div>
</template>
