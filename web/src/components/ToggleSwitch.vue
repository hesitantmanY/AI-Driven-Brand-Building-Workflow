<script setup>
import { ref } from 'vue'

const props = defineProps({
  initialValue: { type: Boolean, default: false },
  ariaLabel: { type: String, default: '' },
  onChange: { type: Function, default: null },
})

const checked = ref(!!props.initialValue)

function toggle() {
  checked.value = !checked.value
  if (typeof props.onChange === 'function') props.onChange(checked.value)
}
</script>

<template>
  <label class="toggle">
    <input
      class="toggle-input"
      type="checkbox"
      :checked="checked"
      :aria-label="ariaLabel || undefined"
      @change="toggle"
    />
    <span class="toggle-track" :class="{ 'is-on': checked }">
      <span class="toggle-knob">{{ checked ? '是' : '不' }}</span>
    </span>
  </label>
</template>

<style scoped>
.toggle {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.toggle-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.toggle-track {
  position: relative;
  width: 112px;
  height: 56px;
  box-sizing: border-box;
  border: 1px solid var(--color-rule);
  border-radius: 999px;
  background: var(--color-paper-2);
  transition: background-color 200ms var(--ease-out), border-color 200ms var(--ease-out);
}

.toggle-track.is-on {
  border-color: var(--color-switch-on, #16a34a);
  background: var(--color-switch-on, #16a34a);
}

.toggle-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #ffffff;
  color: var(--color-ink-2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  transition: transform 300ms cubic-bezier(0.33, 0.83, 0.99, 0.98), color 200ms var(--ease-out);
}

.toggle-track.is-on .toggle-knob {
  transform: translateX(56px);
  color: var(--color-switch-on-ink, #14532d);
}

.toggle-input:focus-visible + .toggle-track {
  outline: 2px solid var(--color-switch-on, #16a34a);
  outline-offset: 3px;
}
</style>
