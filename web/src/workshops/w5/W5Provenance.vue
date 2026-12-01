<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5UpstreamButton from './W5UpstreamButton.vue'

const props = defineProps({
  work: { type: [String, Number], required: true },
  label: { type: String, required: true },
  step: { type: String, default: '' },
})

const store = useWork5Store()
const defaults = { 1: 'sbu', 2: 'decision', 3: 'proposition', 4: 'route' }
const numericWork = computed(() => Number(props.work))
const hasLink = computed(() => Number.isInteger(numericWork.value) && numericWork.value >= 1 && numericWork.value <= 4)
const timeLabel = computed(() => {
  if (!store.data.lastAggregated) return ''
  try {
    return ' · 同步 ' + new Date(store.data.lastAggregated).toLocaleTimeString()
  } catch (_) {
    return ''
  }
})
</script>

<template>
  <div class="provenance-bar">
    <span>来自 Work {{ work }} · {{ label }}{{ timeLabel }}</span>
    <W5UpstreamButton
      v-if="hasLink"
      :work="numericWork"
      :step="step || defaults[numericWork]"
      :label="`去 Work ${numericWork} 修改`"
    />
  </div>
</template>
