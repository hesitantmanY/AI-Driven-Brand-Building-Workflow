<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useAppStore } from '../../stores/app'

const props = defineProps({
  modelValue: { type: String, default: '' },
  path: { type: String, default: '' },
  placeholder: { type: String, default: '点击此处输入…' },
  tag: { type: String, default: 'div' },
  ariaLabel: { type: String, default: '策划书正文' },
  live: { type: Boolean, default: true },
})
const emit = defineEmits(['update:modelValue', 'commit'])
const appStore = useAppStore()
const root = ref(null)
/* 中文输入法：composition 期间的 input 事件带的是拼音候选，不是最终文本。
   期间不写 store（否则半个拼音会被 autosave 落盘），compositionend 再提交一次。 */
const composing = ref(false)

const isLocked = () => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
}

function readEditable(node) {
  if (!node) return ''
  const raw = node.innerText !== undefined ? node.innerText : (node.textContent || '')
  return String(raw).replace(/\r\n?/g, '\n').replace(/\n+$/g, '')
}

function syncFromModel() {
  const node = root.value
  if (!node || document.activeElement === node) return
  const next = String(props.modelValue || '')
  if ((node.textContent || '') !== next) node.textContent = next
}

function onInput(event) {
  if (composing.value) return
  if (props.live) emit('update:modelValue', readEditable(event.currentTarget))
}

function onCompositionStart() {
  composing.value = true
}

function onCompositionEnd(event) {
  composing.value = false
  if (props.live) emit('update:modelValue', readEditable(event.currentTarget))
}

function onBlur(event) {
  const node = event.currentTarget
  const value = readEditable(node)
  emit('commit', value)
  if (!props.live) node.textContent = ''
  if (!value && node.innerHTML) node.innerHTML = ''
}

function onPaste(event) {
  if (isLocked()) return
  event.preventDefault()
  const text = event.clipboardData?.getData('text/plain') || ''
  const selection = window.getSelection?.()
  if (!selection || !selection.rangeCount) return
  selection.deleteFromDocument()
  selection.getRangeAt(0).insertNode(document.createTextNode(text))
  selection.collapseToEnd()
  if (props.live) emit('update:modelValue', readEditable(event.currentTarget))
}

onMounted(() => nextTick(syncFromModel))
watch(() => props.modelValue, () => nextTick(syncFromModel))
watch(() => appStore.root?.meta?.isDemo ?? appStore.root?.meta?.demoCase, () => nextTick(syncFromModel))
</script>

<template>
  <component
    :is="tag"
    ref="root"
    class="w5-editable"
    :contenteditable="isLocked() ? 'false' : 'true'"
    :data-w5-path="path || undefined"
    :data-placeholder="placeholder"
    :aria-label="ariaLabel"
    role="textbox"
    aria-multiline="true"
    spellcheck="false"
    @input="onInput"
    @compositionstart="onCompositionStart"
    @compositionend="onCompositionEnd"
    @blur="onBlur"
    @paste="onPaste"
  ></component>
</template>
