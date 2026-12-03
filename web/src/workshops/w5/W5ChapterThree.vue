<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5Editable from './W5Editable.vue'
import W5EvidenceBlock from './W5EvidenceBlock.vue'
import W5Provenance from './W5Provenance.vue'

const store = useWork5Store()
const revision = computed(() => store.revision)
const strategy = computed(() => {
  if (revision.value < 0) return {}
  return store.data.ch3_strategy || {}
})
const stpRows = [
  ['segmentation', 'S', '细分', 'Segmentation'],
  ['targeting', 'T', '目标', 'Targeting'],
  ['positioning', 'P', '定位', 'Positioning'],
]

async function importTargeting(event) {
  await store.importTargeting(event.currentTarget)
}

async function importPositioning(event) {
  await store.importPositioning(event.currentTarget)
}
</script>

<template>
  <section class="chapter" data-chapter="3">
    <div class="chapter-head"><h2>3 市场选择与定位</h2></div>
    <div class="plate">
      <W5Provenance :work="2" label="市场矩阵 · 决策卡 · 痛点地图 · 卖点矩阵 · STP" />

      <div class="sub-head"><h3>3.1 市场吸引力 × 竞争力矩阵</h3></div>
      <W5EvidenceBlock method="marketMatrixBlock" :revision="store.revision" />

      <div class="sub-head"><h3>3.2 三档决策卡</h3></div>
      <W5EvidenceBlock method="decisionCardBlock" :revision="store.revision" />
      <W5EvidenceBlock method="weightsBlock" :revision="store.revision" />

      <div class="sub-head"><h3>3.3 客户痛点地图</h3></div>
      <W5EvidenceBlock method="painMapBlock" :revision="store.revision" />
      <W5EvidenceBlock method="topicsBlock" :revision="store.revision" />

      <div class="sub-head"><h3>3.4 卖点矩阵与排名</h3></div>
      <W5EvidenceBlock method="sellingPointBlock" :revision="store.revision" />

      <div class="sub-head"><h3>3.5 STP：细分 / 目标 / 定位</h3></div>
      <div class="ai-actions">
        <button type="button" class="ghost small w5-btn" @click="importTargeting">
          {{ strategy.targeting ? '重新导入目标市场' : '从 Work 2 导入目标市场' }}
        </button>
        <button type="button" class="ghost small w5-btn" @click="importPositioning">
          {{ strategy.positioning ? '重新导入细分与定位' : '从 Work 3 导入细分与定位' }}
        </button>
      </div>
      <div class="stp">
        <div v-for="[key, letter, zh, en] in stpRows" :key="key" class="stp-row">
          <div class="stp-label">
            <span class="name">{{ letter }} — {{ zh }}</span>
            <span>{{ en }}</span>
          </div>
          <W5Editable
            class="stp-text ctl-inset"
            :path="`ch3_strategy.${key}`"
            :aria-label="en"
            placeholder="点击此处输入…"
            :model-value="strategy[key] || ''"
            @update:model-value="value => store.setStpField(key, value)"
          />
        </div>
      </div>
    </div>
  </section>
</template>
