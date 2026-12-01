<script setup>
import { computed } from 'vue'

const props = defineProps({
  state: { type: Object, required: true },
  onAction: { type: Function, default: null },
  onAbort: { type: Function, default: null },
})

const phase = computed(() => props.state.aborted ? '正在中止' : props.state.paused ? '已暂停' : '生成中')
const status = computed(() => {
  const count = props.state.total ? ` · ${props.state.done}/${props.state.total}` : ''
  return `${props.state.label} · ${phase.value}${count}`
})
const actionLabel = computed(() => {
  if (props.state.aborted) return '中止中…'
  if (props.state.pausable && !props.state.paused) return '暂停'
  return '中止'
})
const actionDanger = computed(() => !props.state.pausable || props.state.paused || props.state.aborted)
const actionGhost = computed(() => props.state.pausable && !props.state.paused && !props.state.aborted)
const showSeparateAbort = computed(() => props.state.pausable && !props.state.paused && !props.state.aborted)

function action() {
  props.onAction?.()
}

function abort() {
  props.onAbort?.()
}
</script>

<template>
  <div
    id="globalAiTaskControl"
    class="no-print"
    role="region"
    aria-label="AI 任务控制"
    :hidden="!state.controlVisible"
    :style="{
      position: 'fixed', left: '16px', bottom: '16px', zIndex: '2050', display: 'flex',
      flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px',
      maxWidth: 'min(440px, calc(100vw - 32px))', padding: '12px 16px', boxSizing: 'border-box',
      background: 'var(--color-paper)', color: 'var(--color-ink)', border: '1px solid var(--color-ink)',
      font: '13px/1.6 var(--font-mono)',
    }"
  >
    <span role="status" aria-live="polite" aria-atomic="true" style="flex:1;min-width:140px">
      {{ status }}
    </span>
    <button
      type="button"
      data-runner-control="true"
      :class="{ danger: actionDanger, ghost: actionGhost }"
      :disabled="state.aborted"
      :aria-label="`${actionLabel} AI 任务：${state.label}`"
      @click="action"
    >
      {{ actionLabel }}
    </button>
    <button
      v-if="showSeparateAbort"
      type="button"
      class="danger"
      data-runner-control="true"
      :aria-label="`中止 AI 任务：${state.label}`"
      @click="abort"
    >
      中止
    </button>
  </div>
</template>
