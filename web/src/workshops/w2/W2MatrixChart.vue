<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  points: { type: Array, default: () => [] },
  cuts: { type: Object, default: () => ({ xCut: null, yCut: null }) },
  selectedId: { type: String, default: '' },
})
const emit = defineEmits(['select'])
const host = ref(null)

function resolveRenderer() {
  try {
    if (typeof renderMatrix !== 'undefined' && typeof renderMatrix === 'function') return renderMatrix
  } catch (_) { /* bare global unavailable in tests */ }
  return window.renderMatrix || null
}

function draw() {
  const renderer = resolveRenderer()
  if (!renderer || !host.value) return
  host.value.innerHTML = ''
  renderer({
    container: host.value,
    points: props.points.map(point => ({ id: point.id, label: point.name, x: point.x, y: point.y })),
    xLabel: '业务竞争力（加权）',
    yLabel: '市场吸引力（加权）',
    xCut: props.cuts?.xCut,
    yCut: props.cuts?.yCut,
    selectedId: props.selectedId,
    qHighHigh: '明星市场（重点投入）',
    qHighYLowX: '潜力市场（补能力）',
    qlowYHighX: '产能市场（选择性收割）',
    qLowLow: '放弃市场',
    onSelect: id => emit('select', id),
  })
}

onMounted(() => nextTick(draw))
watch(() => [props.points, props.cuts, props.selectedId], () => nextTick(draw), { deep: true })
onBeforeUnmount(() => {
  if (host.value) host.value.innerHTML = ''
})
</script>

<template>
  <div ref="host" class="w2-matrix-host"></div>
</template>
