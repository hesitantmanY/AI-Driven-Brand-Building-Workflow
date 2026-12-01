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
  const { box } = api.aiCtxBox({
    workId: 'work3',
    needs: ['sbu', 'personas', 'markets'],
    fewShotKey: 'work3.scenarios',
    label: store.data._scenariosGenerated ? '重新生成场景细分' : 'AI 起草场景细分',
    system: '你是市场研究专家。请把客户画像与使用场景翻译为 3–5 个"目标市场细分场景"（不是产品使用情境），每个场景须：客群规模可估算、痛点可被现有产品功能命中、竞品未垄断心智。为每个场景给需求强度三维分（1–10）：pain 痛点真实度 / willingness 支付意愿 / frequency 决策频率；关联 1–2 个最匹配的画像 id；默认标记 3 个主战场（selected=true）。',
    instruction: () => {
      const w1 = work1()
      return '业务"' + (w1.sbu?.name || '') + '"面向目标市场"' + (c.targetMarket || '未定') + '"（观察市场：' + ((c.tier2 || []).map(t => t.name).join('、') || '无') + '）。'
        + '\n画像：' + JSON.stringify((c.personas || []).map(p => ({ id: p.id, name: p.name, region: p.region, painPoints: p.painPoints, values: p.values })))
        + '\n使用场景（Work 1 感知价值矩阵）：' + JSON.stringify((w1.scenarios || []).map(s => ({ id: s.id, name: s.name, personaIds: s.personaIds })))
        + '\nJSON 返回 {"scenarios":[{"name":"","description":"","personaIds":[],"needStrength":{"pain":0,"willingness":0,"frequency":0},"selected":true}]}'
    },
    onResult: result => {
      if (!result?.scenarios?.length) {
        window.showToast?.('AI 未返回场景，已保留原值')
        return
      }
      store.applyScenariosDraft(result)
      window.Work3?.rerender?.('scenarios')
    },
  })
  // 3.1 生成按钮用纸色五方块 snake loader（与 2.2 cradle、2.3 domino 错开）。
  const aiButton = box?.querySelector?.('button.primary')
  if (aiButton) aiButton.dataset.squareLoader = 'true'
  if (box) host.value?.appendChild(box)
})
</script>

<template>
  <div ref="host" class="w3-scenarios-ai"></div>
</template>
