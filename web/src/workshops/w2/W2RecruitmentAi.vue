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

onMounted(() => {
  const api = resolveApi()
  if (!api || typeof api.aiCtxBox !== 'function') return

  const { box } = api.aiCtxBox({
    workId: 'work2',
    needs: ['sbu', 'environment'],
    fewShotKey: 'delphi.perspectives',
    label: 'AI 招聘：该听哪 5 个视角',
    system: '你是营销研究方法专家。给定一个 SBU，建议做“海外市场选择”时应该重点听哪 5 个视角/利益方。',
    instruction: () => '行业: ' + (store.data.work1?.environment?.industry || window.__gbw?.getState?.()?.work1?.environment?.industry || '') +
      '\n输出: {"perspectives": [{"name": "视角名", "rationale": "为什么这个视角重要", "keySignals": ["3-5 个该视角最在意的信号"]}]}',
    onResult: result => {
      if (!Array.isArray(result?.perspectives) || !result.perspectives.length) {
        window.showToast?.('AI 未招募到专家视角，已保留原值')
        return
      }
      store.applyRecruitment(result.perspectives.slice(0, 7).map(item => ({
        name: String(item?.name || ''),
        rationale: String(item?.rationale || ''),
        keySignals: Array.isArray(item?.keySignals) ? item.keySignals : [],
      })))
      window.Work2?.rerender?.('framework')
    },
  })
  if (box) host.value?.appendChild(box)
})
</script>

<template>
  <div ref="host" class="w2-recruitment-ai"></div>
</template>
