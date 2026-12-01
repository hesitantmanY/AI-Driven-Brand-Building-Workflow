<script setup>
import { onMounted, ref } from 'vue'
import { useWork3Store } from '../../stores/work3'

const store = useWork3Store()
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

function work1() {
  return window.__gbw?.getState?.()?.work1 || {}
}

onMounted(() => {
  const api = resolveApi()
  const context = resolveContext()
  if (!api || typeof api.aiCtxBox !== 'function') return
  const c = store.data.context || {}
  const scenarios = store.data.scenarios || []
  const painMap = store.data.mining?.painMap || []
  const candidates = store.data.candidates || []
  const { box } = api.aiCtxBox({
    workId: 'work3',
    needs: ['sbu', 'personas', 'scenarios', 'painMap', 'valueFramework'],
    fewShotKey: 'work3.candidates',
    label: candidates.some(item => String(item.name || '').trim())
      ? '重新生成备选卖点'
      : 'AI 起草备选卖点',
    system: '你是产品策略专家。基于痛点地图生成 8-12 个备选卖点。每个卖点必须绑定一个痛点（painId 取自下方痛点地图列表，不得编造）；证据可沿用该痛点的 evidence，或给出语料摘录/量化统计。关联场景（可为空字符串）。',
    instruction: () => {
      const w1 = work1()
      return 'SBU:' + (w1.sbu?.name || '') +
        '\n目标市场:' + (c.targetMarket || '') +
        '\n价值框架:' + (c.valueFramework || []).join('/') +
        '\n场景:' + JSON.stringify(scenarios.map(item => ({ id: item.id, name: item.name }))) +
        '\n痛点地图:\n' + painMap.map(item => '- [' + item.id + '] ' + item.pain + ' (' + item.type + '): ' + item.evidence).join('\n') +
        '\n输出: {"candidates":[{"name":"","painId":"<上方痛点地图的 id，无法对应时留空>","pain":"<逐字复制 painId 对应的痛点地图文本，不得改写、不得填 id>","description":"","evidence":"","scenarioId":""}]}'
    },
    onResult: (result) => {
      if (!result?.candidates?.length) {
        window.showToast?.('AI 未返回候选卖点，已保留原值')
        return
      }
      store.applyCandidatesDraft(result)
      window.Work3?.rerender?.('candidates')
    },
  })
  // 3.3 生成按钮用 Newton's cradle loader（W1 调研 / W2 2.2 已用过的纸色圆点）。
  const aiButton = box?.querySelector?.('button.primary')
  if (aiButton) aiButton.dataset.cradleLoader = 'true'
  if (box) host.value?.appendChild(box)
})
</script>

<template>
  <div ref="host" class="w3-candidates-ai"></div>
</template>
