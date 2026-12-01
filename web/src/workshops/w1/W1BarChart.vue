<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'

/* Tick-row bar chart, re-implemented from renderBarChart for the Vue analysis
   step. Bars animate from 0 on first paint, then track the data. */
const props = defineProps({
  items: { type: Array, default: () => [] },
  decimals: { type: Number, default: 1 },
  unit: { type: String, default: '' },
})

const reveal = ref(false)
const max = computed(() => Math.max(1, ...props.items.map(item => Number(item.value) || 0)))
const frac = item => Math.max(0, Math.min(1, (Number(item.value) || 0) / max.value))
const valueText = item => (Number(item.value) || 0).toFixed(props.decimals) + props.unit

onMounted(() => {
  nextTick(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => { reveal.value = true }))
  })
})
</script>

<template>
  <div class="w1-bars">
    <div v-for="(item, index) in items" :key="`${item.label}-${index}`" class="w1-bar-row">
      <div class="w1-bar-head">
        <span>{{ item.label }}</span>
        <span>{{ valueText(item) }}</span>
      </div>
      <div class="w1-bar-track">
        <div
          class="w1-bar-fill"
          :style="{
            background: item.color || 'var(--color-accent)',
            transform: `scaleX(${reveal ? frac(item) : 0})`,
          }"
        ></div>
      </div>
    </div>
  </div>
</template>