<script setup>
import { computed, useId } from 'vue'

const props = defineProps({
  options: { type: Array, default: () => [] },
  modelValue: { type: [String, Array], default: '' },
  multiple: { type: Boolean, default: false },
  columns: { type: Number, default: 2 },
  ariaLabel: { type: String, default: '' },
  revision: { type: Number, default: 0 },
})

const emit = defineEmits(['change'])
const uid = 'w4-choice-' + useId()

const selectedValues = computed(() => {
  if (props.multiple) return Array.isArray(props.modelValue) ? props.modelValue : []
  return props.modelValue ? [props.modelValue] : []
})

function isSelected(value) {
  return selectedValues.value.includes(value)
}

function onChange(option, event) {
  emit('change', option.value, event.target.checked)
}
</script>

<template>
  <div
    class="w4-choice-grid"
    :class="`w4-choice-grid--${columns}`"
    :data-revision="revision"
    :role="multiple ? 'group' : 'radiogroup'"
    :aria-label="ariaLabel || undefined"
  >
    <label
      v-for="option in options"
      :key="option.value"
      class="w4-choice"
      :class="{ 'is-selected': isSelected(option.value) }"
    >
      <input
        :data-choice-value="option.value"
        :type="multiple ? 'checkbox' : 'radio'"
        :name="multiple ? undefined : uid"
        :value="option.value"
        :checked="isSelected(option.value)"
        @change="onChange(option, $event)"
      />
      <span class="w4-choice-check" aria-hidden="true"></span>
      <span class="w4-choice-copy">
        <span class="w4-choice-label">{{ option.label }}</span>
        <span v-if="option.description" class="w4-choice-description">{{ option.description }}</span>
      </span>
    </label>
  </div>
</template>
