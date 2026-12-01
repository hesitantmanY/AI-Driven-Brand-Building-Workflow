<script setup>
import { ref } from 'vue'
import DeleteBinButton from '../../components/DeleteBinButton.vue'

const props = defineProps({
  partners: { type: Array, required: true },
  revision: { type: Number, default: 0 },
})
const emit = defineEmits(['add', 'side', 'change'])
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
  const partner = props.partners[index]
  if (Interaction?.removeItem) {
    return Interaction.removeItem({
      list: () => props.partners,
      index,
      type: '关键伙伴',
      name: partner?.name || '',
      trigger: event?.currentTarget,
      onChange: () => emit('change'),
    })
  }
  props.partners.splice(index, 1)
  emit('change')
}
</script>

<template>
  <div class="chip-row w4-partner-row" :data-revision="revision">
    <span
      v-for="(partner, index) in partners"
      :key="partner.id || `${partner.name}:${index}`"
      class="partner-chip w4-partner-chip"
    >
      <span class="partner-name">{{ partner.name }}</span>
      <span class="w4-partner-segments" role="group" :aria-label="`${partner.name} 渠道归属`">
        <button
          v-for="side in ['线上', '线下']"
          :key="side"
          type="button"
          class="w4-partner-seg"
          :class="{ 'is-on': partner.side === side }"
          :data-side="side"
          :aria-pressed="partner.side === side ? 'true' : 'false'"
          @click="emit('side', index, side)"
        >{{ side }}</button>
      </span>
      <span class="w4-partner-status">{{ partner.side || '未分类' }}</span>
      <DeleteBinButton
        small
        :label="`删除关键伙伴：${partner.name || `第 ${index + 1} 项`}`"
        @trigger="remove(index, $event)"
      />
    </span>
    <input
      ref="input"
      class="sbu-input w4-partner-input"
      placeholder="输入伙伴名称回车添加"
      @keydown="onKeydown"
      @blur="commit"
    />
  </div>
</template>
