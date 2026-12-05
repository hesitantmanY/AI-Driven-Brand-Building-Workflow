<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  points: { type: Array, default: () => [] },
  cuts: { type: Object, default: () => ({ xCut: 0, yCut: 0 }) },
  xCut: { type: Number, default: null },
  yCut: { type: Number, default: null },
  showSector: { type: Boolean, default: true },
  sectorWidth: { type: Number, default: 1.5 },
})
const emit = defineEmits(['select'])
const host = ref(null)

function resolveRenderer() {
  try {
    if (typeof renderMatrix !== 'undefined' && typeof renderMatrix === 'function') return renderMatrix
  } catch (_) { /* bare global unavailable in tests */ }
  return window.renderMatrix || null
}

function validCut(value) {
  return value != null && Number.isFinite(Number(value))
}

function quadrant(point) {
  const xCut = props.cuts?.xCut
  const yCut = props.cuts?.yCut
  // 没有有效切分线时不要用 null→0 的隐式转换给出假象限。
  if (!validCut(xCut) || !validCut(yCut)) return '—'
  if (point.x >= xCut && point.y >= yCut) return '明星'
  if (point.x < xCut && point.y >= yCut) return '愿景'
  if (point.x >= xCut && point.y < yCut) return '产能'
  return '淘汰'
}

function draw() {
  const renderer = resolveRenderer()
  if (!renderer || !host.value) return
  host.value.innerHTML = ''
  const Work3 = window.Work3
  renderer({
    container: host.value,
    points: props.points.map(point => ({
      id: point.id,
      label: point.name + (Work3?.scenarioName?.(point.scenarioId) ? ' · ' + Work3.scenarioName(point.scenarioId) : ''),
      x: point.x,
      y: point.y,
    })),
    xLabel: '企业可实施性',
    yLabel: '客户合意性',
    xCut: props.xCut,
    yCut: props.yCut,
    showSector: props.showSector,
    sectorWidth: props.sectorWidth,
    selectedId: null,
    qHighHigh: '明星卖点',
    qHighYLowX: '愿景卖点',
    qlowYHighX: '产能卖点',
    qLowLow: '淘汰卖点',
    hover: point => point.label + '｜象限：' + quadrant(point) +
      '｜' + (Work3?.entrySuggestion?.(point.x, point.y)?.text || ''),
    onSelect: id => emit('select', id),
  })
}

onMounted(() => nextTick(draw))
watch(() => [props.points, props.cuts, props.xCut, props.yCut, props.showSector, props.sectorWidth], () => nextTick(draw), { deep: true })
onBeforeUnmount(() => {
  if (host.value) host.value.innerHTML = ''
})
</script>

<template>
  <div ref="host" class="w3-matrix-host"></div>
</template>
