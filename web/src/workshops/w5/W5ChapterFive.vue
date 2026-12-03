<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5Editable from './W5Editable.vue'
import W5Provenance from './W5Provenance.vue'

const store = useWork5Store()
const revision = computed(() => store.revision)
const outlook = computed(() => {
  if (revision.value < 0) return ''
  return store.data.ch5_outlook || ''
})

async function generate(event) {
  await store.aiOutlook(event.currentTarget)
}
</script>

<template>
  <section class="chapter" data-chapter="5">
    <div class="chapter-head"><h2>5 总结与展望</h2></div>
    <div class="plate">
      <W5Provenance work="1–4" label="各章汇总" />
      <div class="ai-actions">
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="outlook"
          data-square-loader="true"
          @click="generate"
        >{{ outlook ? '重新生成总结展望' : 'AI 生成总结展望' }}</button>
      </div>
      <W5Editable
        class="chapter-text ctl-inset"
        path="ch5_outlook"
        aria-label="总结与展望"
        placeholder="点击此处输入总结与展望：里程碑、关键风险、长期愿景。"
        :model-value="outlook"
        @update:model-value="value => store.setChapterField('ch5_outlook', value)"
      />
    </div>
  </section>
</template>
