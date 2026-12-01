<script setup>
import { onMounted, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
})

const host = ref(null)

function render() {
  if (!host.value) return
  host.value.innerHTML = ''
  const chart = window.renderBarChart
  if (typeof chart !== 'function') return
  chart(host.value, props.items.slice(0, 15).map(item => ({ label: item.word, value: item.count })), {})
}

onMounted(render)
watch(() => props.items, render, { deep: true })
</script>

<template>
  <section class="plate">
    <span class="plate-label">F5 · TICK ROWS · 词频</span>
    <div ref="host"></div>
  </section>
</template>
