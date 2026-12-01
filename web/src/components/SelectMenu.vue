<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  options: { type: Array, default: () => [] },
  initialValue: { type: String, default: '' },
  placeholder: { type: String, default: '请选择' },
  ariaLabel: { type: String, default: '' },
  onSelect: { type: Function, default: null },
})

const root = ref(null)
const selected = ref(props.initialValue ?? '')
const open = ref(false)
const activeIndex = ref(-1)
const uid = 'select-' + Math.random().toString(36).slice(2, 8)

const selectedLabel = computed(() => {
  const hit = props.options.find(o => o.value === selected.value)
  return hit && hit.value !== '' ? hit.label : props.placeholder
})
const hasValue = computed(() =>
  selected.value !== '' && !!props.options.find(o => o.value === selected.value),
)

watch(() => props.initialValue, value => {
  selected.value = value ?? ''
}, { flush: 'sync' })

function optionId(index) {
  return `${uid}-opt-${index}`
}

function openMenu() {
  if (open.value) return
  open.value = true
  const index = props.options.findIndex(o => o.value === selected.value)
  activeIndex.value = index >= 0 ? index : 0
}

function closeMenu(focusTrigger = false) {
  if (!open.value) return
  open.value = false
  activeIndex.value = -1
  if (focusTrigger) {
    nextTick(() => root.value?.querySelector('.select-trigger')?.focus())
  }
}

function toggle() {
  if (open.value) closeMenu(true)
  else openMenu()
}

function choose(option) {
  selected.value = option.value
  open.value = false
  activeIndex.value = -1
  if (typeof props.onSelect === 'function') props.onSelect(option.value)
  nextTick(() => root.value?.querySelector('.select-trigger')?.focus())
}

function move(delta) {
  if (!open.value) {
    openMenu()
    return
  }
  const n = props.options.length
  if (!n) return
  activeIndex.value = (activeIndex.value + delta + n) % n
}

function onKeydown(event) {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      move(1)
      break
    case 'ArrowUp':
      event.preventDefault()
      move(-1)
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      if (!open.value) openMenu()
      else if (props.options[activeIndex.value]) choose(props.options[activeIndex.value])
      break
    case 'Escape':
      if (open.value) {
        event.preventDefault()
        closeMenu(true)
      }
      break
    case 'Home':
      if (open.value) {
        event.preventDefault()
        activeIndex.value = 0
      }
      break
    case 'End':
      if (open.value) {
        event.preventDefault()
        activeIndex.value = props.options.length - 1
      }
      break
  }
}

function onClickOutside(event) {
  if (!open.value) return
  if (root.value && !root.value.contains(event.target)) closeMenu()
}

onMounted(() => document.addEventListener('click', onClickOutside, true))
onBeforeUnmount(() => document.removeEventListener('click', onClickOutside, true))
</script>

<template>
  <div ref="root" class="select-menu">
    <button
      type="button"
      class="select-trigger"
      :class="{ 'is-open': open, 'is-placeholder': !hasValue }"
      :aria-label="ariaLabel ? `${ariaLabel}：${selectedLabel}` : selectedLabel"
      aria-haspopup="listbox"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-activedescendant="open && activeIndex >= 0 ? optionId(activeIndex) : undefined"
      @click.stop="toggle"
      @keydown="onKeydown"
    >
      <span class="select-value">
        <span class="select-label">{{ selectedLabel }}</span>
      </span>
      <svg class="select-chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 5.5 8 10l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
      </svg>
    </button>

    <transition name="select-pop">
      <ul v-if="open" class="select-list" role="listbox" :aria-label="ariaLabel || placeholder">
        <li
          v-for="(option, index) in options"
          :id="optionId(index)"
          :key="`${option.value}-${index}`"
          class="select-option"
          :class="{ 'is-active': index === activeIndex, 'is-selected': option.value === selected }"
          role="option"
          :aria-selected="option.value === selected ? 'true' : 'false'"
          @mouseenter="activeIndex = index"
          @click.stop="choose(option)"
        >
          <span class="select-option-label">{{ option.value === '' ? placeholder : option.label }}</span>
        </li>
      </ul>
    </transition>
  </div>
</template>

<style scoped>
.select-menu {
  position: relative;
  width: 100%;
}

.select-trigger {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  min-height: 45px;
  padding: 9px 12px;
  border: 2px solid transparent;
  border-radius: var(--radius-control, 10px);
  background: var(--color-paper-2);
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 1.0625rem;
  line-height: 1.5;
  font-weight: 400;
  letter-spacing: 0;
  text-transform: none;
  text-align: left;
  cursor: pointer;
  transition: color 300ms var(--ease-out), border-color 300ms var(--ease-out), box-shadow 300ms var(--ease-out), background-color 300ms var(--ease-out);
}

.select-trigger::after {
  content: none;
}

.select-trigger:hover,
.select-trigger.is-open,
.select-trigger:focus-visible {
  outline: none;
  border-color: var(--color-input-focus, #4a9dec);
  box-shadow: 0 0 0 7px var(--color-input-focus-soft, rgba(74, 157, 236, 0.2));
  background: var(--color-paper);
}

.select-trigger > * {
  position: relative;
  z-index: 1;
}

.select-trigger.is-placeholder .select-label {
  color: var(--color-ink-2);
  opacity: 0.6;
}

.select-trigger:hover .select-label,
.select-trigger.is-open .select-label {
  color: var(--color-ink);
  opacity: 1;
}

.select-value {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.select-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}


.select-chevron {
  width: 14px;
  height: 14px;
  flex: 0 0 14px;
  transition: transform 160ms var(--ease-out);
}

.select-trigger.is-open .select-chevron {
  transform: rotate(180deg);
}

.select-list {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 6px);
  z-index: 40;
  max-height: 280px;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
  background: var(--color-paper);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-float, 16px);
  box-shadow: var(--shadow-float, 0 8px 24px rgba(0, 0, 0, 0.1));
}

.select-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 10px;
  color: var(--color-ink);
  font-family: var(--font-body);
  font-size: 0.9375rem;
  line-height: 1.5;
  cursor: pointer;
  transition: background-color 120ms var(--ease-out), color 120ms var(--ease-out);
}

.select-option.is-active {
  background: var(--color-paper-2);
  color: var(--color-ink);
}

.select-option.is-selected {
  color: var(--color-accent);
  font-weight: 500;
  box-shadow: inset 2px 0 0 var(--color-accent);
}

.select-option.is-selected.is-active {
  color: var(--color-accent);
  background: var(--color-paper-2);
}

.select-option-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.select-pop-enter-active,
.select-pop-leave-active {
  transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out);
}

.select-pop-enter-from,
.select-pop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
