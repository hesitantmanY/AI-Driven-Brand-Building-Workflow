<script setup>
import { computed } from 'vue'

/* L14 hundred field, re-implemented from renderHundredField: 100 dots max
   (20 × 5 grid, 4px dots / 2px gap), one dot per percentage point, plus the
   chip legend. Kept declarative so the analysis step stays Vue. */
const props = defineProps({
  segments: { type: Array, default: () => [] },
})

const DOT = 4
const GAP = 2
const COLS = 20
const DOT_COLOR = 'var(--color-ink)'

const dots = computed(() => {
  const out = []
  let index = 0
  props.segments.forEach(segment => {
    for (let k = 0; k < segment.count; k++) {
      out.push({
        key: index,
        x: (index % COLS) * (DOT + GAP),
        y: Math.floor(index / COLS) * (DOT + GAP),
        fill: segment.color || DOT_COLOR,
      })
      index++
    }
  })
  return out
})
</script>

<template>
  <div class="w1-hundred">
    <svg class="w1-hundred-svg" viewBox="0 0 240 30" aria-hidden="true">
      <rect
        v-for="dot in dots"
        :key="dot.key"
        :x="dot.x"
        :y="dot.y"
        :width="DOT"
        :height="DOT"
        :fill="dot.fill"
      />
    </svg>
    <div class="chip-row w1-hundred-legend">
      <span v-for="(segment, index) in segments" :key="index" class="chip">
        <span class="w1-hundred-swatch" :style="{ background: segment.color || DOT_COLOR }"></span>
        {{ segment.label }} {{ segment.count }}%
      </span>
    </div>
  </div>
</template>