<script setup>
import { computed } from 'vue'

const props = defineProps({
  sectionData: { type: Object, default: () => ({}) },
})

const segments = computed(() => {
  if (!props.sectionData?.aiResult) return []
  return window.Work4?.segResult?.(props.sectionData.aiResult) || []
})

function prose(body) {
  const note = '\n（结构化数据已填入上方表单，此处不重复展示）'
  return window.Work4?.renderMarkdown?.(
    String(body || '').replace(/```(?:json|JSON)?[\s\S]*?```/g, note),
  ) || ''
}
</script>

<template>
  <div v-if="segments.length" class="w4-narrative" aria-label="AI 叙事正文">
    <article v-for="segment in segments" :key="segment.segId" class="w4-narrative-card">
      <h5>{{ segment.heading }}</h5>
      <div class="w4-narrative-prose" v-html="prose(segment.body)"></div>
    </article>
  </div>
</template>
