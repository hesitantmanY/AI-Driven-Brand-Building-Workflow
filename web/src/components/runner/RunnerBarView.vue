<script setup>
import { computed } from 'vue'

const props = defineProps({
  state: { type: Object, required: true },
})

const indeterminate = computed(() => !(props.state.total > 0))
const scale = computed(() => props.state.total > 0
  ? Math.min(1, props.state.done / props.state.total)
  : 0)
const text = computed(() => {
  if (!(props.state.total > 0)) return `${props.state.label} · 生成中…`
  const pct = Math.round(100 * Math.min(1, props.state.done / props.state.total))
  const paused = props.state.paused ? ' · 已暂停（点击中止）' : ''
  return `${props.state.label} · ${pct}% · ${props.state.done}/${props.state.total}${paused}`
})
</script>

<template>
  <div class="runner-bar">
    <div class="runner-bar-track">
      <div
        class="runner-bar-fill"
        :class="{ indeterminate }"
        :style="indeterminate ? null : { transform: `scaleX(${scale})` }"
      ></div>
    </div>
    <span class="runner-bar-text">{{ text }}</span>
  </div>
</template>
