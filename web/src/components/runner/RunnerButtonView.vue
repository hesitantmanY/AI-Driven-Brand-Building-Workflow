<script setup>
import { computed } from 'vue'

const props = defineProps({
  state: { type: Object, required: true },
  onAbort: { type: Function, default: null },
  onPause: { type: Function, default: null },
})

const title = computed(() => {
  if (props.state.hamster) return props.state.paused ? `已暂停 · ${props.state.label}` : `正在润色 · ${props.state.label}`
  if (props.state.pausable && props.state.paused) {
    return props.state.total
      ? `已暂停 · ${props.state.done}/${props.state.total}（点击中止）`
      : '已暂停（点击中止）'
  }
  return `生成中 · ${props.state.label}…`
})

const terminalText = computed(() => {
  const prefix = props.state.terminal === 'aborted'
    ? '已中止'
    : props.state.terminal === 'failed'
      ? '润色失败'
      : '已完成'
  return `${prefix} · ${props.state.label}`
})

const loaderLeftClass = computed(() => (
  props.state.loader === 'cup'
    ? 'ai-draft-left'
    : props.state.loader
      ? 'ai-draft-left ai-draft-left--loader'
      : ''
))

const progressStyle = computed(() => ({
  width: props.state.total > 0
    ? `${Math.round(100 * Math.min(1, props.state.done / props.state.total))}%`
    : '0%',
}))

function abort(event) {
  event.preventDefault()
  event.stopPropagation()
  props.onAbort?.()
}

function pause(event) {
  event.preventDefault()
  event.stopPropagation()
  props.onPause?.()
}

function keyboardAbort(event) {
  if (event.key === 'Enter' || event.key === ' ') abort(event)
}

function keyboardPause(event) {
  if (event.key === 'Enter' || event.key === ' ') pause(event)
}
</script>

<template>
  <span v-if="state.terminal" class="w5-polish-terminal" role="status" aria-live="polite">
    {{ terminalText }}
  </span>

  <span v-else-if="state.hamster" class="w5-polish-task">
    <span class="w5-polish-main">
      <span class="w5-hamster-slot">
        <span class="wheel-and-hamster" role="img" aria-label="Orange and tan hamster running in a metal wheel">
          <span class="wheel"></span>
          <span class="hamster">
            <span class="hamster__body">
              <span class="hamster__head">
                <span class="hamster__ear"></span>
                <span class="hamster__eye"></span>
                <span class="hamster__nose"></span>
              </span>
              <span class="hamster__limb hamster__limb--fr"></span>
              <span class="hamster__limb hamster__limb--fl"></span>
              <span class="hamster__limb hamster__limb--br"></span>
              <span class="hamster__limb hamster__limb--bl"></span>
              <span class="hamster__tail"></span>
            </span>
          </span>
          <span class="spoke"></span>
        </span>
      </span>
      <span class="w5-polish-copy">
        <span class="ai-draft-title">{{ title }}</span>
        <span class="w5-polish-chapter">
          {{ state.unit || (state.total ? `${state.done}/${state.total}` : '处理中') }}
        </span>
      </span>
    </span>
    <span class="w5-polish-right">
      <span class="ai-draft-state-time">已用 {{ state.elapsed }}s</span>
      <span
        v-if="state.pausable"
        class="w5-polish-pause"
        role="button"
        tabindex="0"
        :aria-label="`${state.paused ? '继续' : '暂停'} AI 润色：${state.label}`"
        @click="pause"
        @keydown="keyboardPause"
      >
        {{ state.paused ? '继续' : '暂停' }}
      </span>
      <span
        v-if="!state.aborted"
        class="abort-inline"
        role="button"
        tabindex="0"
        :title="`中止 AI 任务：${state.label}`"
        :aria-label="`中止 AI 任务：${state.label}`"
        @click="abort"
        @keydown="keyboardAbort"
      >{{ '中止' }}</span>
    </span>
    <span
      v-if="state.total > 0"
      class="w5-polish-progress"
      aria-hidden="true"
    >
      <span class="w5-polish-progress-fill" :style="progressStyle"></span>
    </span>
  </span>

  <template v-else>
    <span class="ai-draft-row">
      <span v-if="state.loader" :class="loaderLeftClass">
        <span v-if="state.loader === 'cup'" class="ai-cup-slot" aria-hidden="true">
          <span class="ai-cup-stage">
            <span class="ai-cup">
              <span class="ai-cup-handle"></span>
              <span class="ai-cup-smoke one"></span>
              <span class="ai-cup-smoke two"></span>
              <span class="ai-cup-smoke three"></span>
            </span>
          </span>
        </span>
        <span v-else-if="state.loader === 'cradle'" class="newtons-cradle" aria-hidden="true">
          <span class="newtons-cradle__dot"></span>
          <span class="newtons-cradle__dot"></span>
          <span class="newtons-cradle__dot"></span>
          <span class="newtons-cradle__dot"></span>
        </span>
        <span v-else-if="state.loader === 'domino'" class="dominos-spinner" aria-hidden="true">
          <span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
        </span>
        <span v-else-if="state.loader === 'square'" class="loadingspinner" aria-hidden="true">
          <span class="sq1"></span><span class="sq2"></span><span class="sq3"></span>
          <span class="sq4"></span><span class="sq5"></span>
        </span>
        <span v-else-if="state.loader === 'bounce'" class="bounce-loader" aria-hidden="true">
          <span class="bounce-circle"></span><span class="bounce-circle"></span><span class="bounce-circle"></span>
          <span class="bounce-shadow"></span><span class="bounce-shadow"></span><span class="bounce-shadow"></span>
        </span>
        <span v-else-if="state.loader === 'w2'" class="w2-loader" aria-hidden="true"></span>
        <span class="ai-draft-title">{{ title }}</span>
      </span>
      <span v-else class="ai-draft-title">{{ title }}</span>
      <span class="ai-draft-right">
        <span class="ai-draft-state-time">已用 {{ state.elapsed }}s</span>
        <span
          v-if="!state.paused && !state.aborted"
          class="abort-inline"
          role="button"
          tabindex="0"
          :title="`中止 AI 任务：${state.label}`"
          :aria-label="`中止 AI 任务：${state.label}`"
          @click="abort"
          @keydown="keyboardAbort"
        >{{ '中止' }}</span>
      </span>
    </span>
    <span v-if="!state.loader" class="ai-draft-progress">
      <span class="ai-draft-progress-fill indeterminate"></span>
    </span>
  </template>
</template>
