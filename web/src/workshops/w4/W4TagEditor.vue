<script setup>
import { ref } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  placeholder: { type: String, default: '输入后回车添加' },
  type: { type: String, default: '标签' },
  inputClass: { type: String, default: '' },
  revision: { type: Number, default: 0 },
})
const emit = defineEmits(['add', 'change'])
const input = ref(null)

function commit() {
  const value = String(input.value?.value || '').trim()
  if (!value) return
  emit('add', value)
  input.value.value = ''
}

function onKeydown(event) {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault()
    commit()
  }
}

function remove(index, event) {
  const Interaction = window.Interaction
  if (Interaction?.removeItem) {
    return Interaction.removeItem({
      list: () => props.items,
      index,
      type: props.type,
      name: props.items[index],
      trigger: event?.currentTarget,
      onChange: () => emit('change'),
    })
  }
  props.items.splice(index, 1)
  emit('change')
}
</script>

<template>
  <div class="chip-row w4-tag-editor" :data-revision="revision">
    <span v-for="(item, index) in items" :key="`${item}:${index}`" class="chip w4-tag-chip">
      {{ item }}
      <button
        type="button"
        class="w4-tag-remove"
        :aria-label="`删除${type}：${item}`"
        @click="remove(index, $event)"
      >×</button>
    </span>
    <input
      ref="input"
      class="sbu-input w4-tag-input"
      :class="inputClass"
      :placeholder="placeholder"
      @keydown="onKeydown"
      @blur="commit"
    />
  </div>
</template>
