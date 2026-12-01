<script setup>
import { ref } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  placeholder: { type: String, default: '输入后回车添加' },
  type: { type: String, default: '标签' },
  onChange: { type: Function, default: null },
})

const input = ref(null)

function notify() {
  props.onChange?.()
}

function commit() {
  const value = String(input.value?.value || '').trim()
  if (!value) return
  props.items.push(value)
  input.value.value = ''
  notify()
}

function onKeydown(event) {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault()
    commit()
  }
}

function remove(index, event) {
  const item = props.items[index]
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.removeItem === 'function') {
    return Interaction.removeItem({
      list: () => props.items,
      index,
      type: props.type,
      name: item,
      trigger: event?.currentTarget,
      onChange: notify,
    })
  }
  props.items.splice(index, 1)
  notify()
}
</script>

<template>
  <div class="chip-row w3-tag-editor">
    <span v-for="(item, index) in items" :key="item + ':' + index" class="chip">
      {{ item }}
      <button
        type="button"
        class="w3-tag-remove"
        :aria-label="'删除' + type + '：' + item"
        @click="remove(index, $event)"
      >×</button>
    </span>
    <input ref="input" class="w3-tag-input" :placeholder="placeholder" @keydown="onKeydown" @blur="commit" />
  </div>
</template>
