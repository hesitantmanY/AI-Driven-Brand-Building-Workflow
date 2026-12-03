<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5Editable from './W5Editable.vue'
import W5EvidenceBlock from './W5EvidenceBlock.vue'
import W5Provenance from './W5Provenance.vue'

const store = useWork5Store()
const revision = computed(() => store.revision)
const business = computed(() => {
  if (revision.value < 0) return ''
  return store.data.ch1_business || ''
})
const valueChainLine = computed(() => {
  if (revision.value < 0) return ''
  return window.Work5?.valueChainLine?.() || ''
})

async function aggregate(event) {
  await store.aggregateCh1(false, event.currentTarget)
}

async function polish(event) {
  await store.aiPolish('ch1_business', '业务概况', event.currentTarget)
}
</script>

<template>
  <section class="chapter" data-chapter="1">
    <div class="chapter-head"><h2>1 业务与市场</h2></div>
    <div class="plate">
      <div class="sub-head"><h3>1.1 企业与业务概况</h3></div>
      <W5Provenance :work="1" label="业务概况 · 价值链 · 洞察" />
      <div class="ai-actions">
        <button type="button" class="ghost small w5-btn" @click="aggregate">
          {{ business ? '重新汇总' : '从 Work 1 汇总' }}
        </button>
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="polish-ch1"
          data-hamster-loader="true"
          @click="polish"
        >{{ business ? '重新生成业务概况' : 'AI 改写为章节语言' }}</button>
      </div>
      <W5Editable
        class="chapter-text ctl-inset"
        path="ch1_business"
        aria-label="企业与业务概况"
        placeholder="点击此处输入企业及业务概况：业务基本面、为什么做、我们是谁 / 不是谁。"
        :model-value="business"
        @update:model-value="value => store.setChapterField('ch1_business', value)"
      />
      <p v-if="valueChainLine" class="w5-value-chain">价值链定位：{{ valueChainLine }}</p>
      <div class="sub-head"><h3>1.2 品牌价值体系</h3></div>
      <W5EvidenceBlock method="valueSummaryBlock" :revision="store.revision" />
    </div>
  </section>
</template>
