<script setup>
/* Supplied bin template (2026-11-29): round ink button with a two-part bin
   icon; hover turns red and tilts the lid. The accessible name still comes
   from the caller (Interaction.deleteLabel), and removal/undo stays in the
   caller's Interaction.removeItem handler. */
import { useId } from 'vue'

defineProps({
  label: { type: String, required: true },
  // 32px variant for dense table rows; card-level deletes keep the 40px circle.
  small: { type: Boolean, default: false },
})
const emit = defineEmits(['trigger'])

// Each row renders its own copy; unique clip ids keep the SVG valid.
const domId = useId()
const topClip = `bin-clip-top-${domId}`
const bottomClip = `bin-clip-bottom-${domId}`

function onClick(event) {
  emit('trigger', event)
}
</script>

<template>
  <button
    type="button"
    class="bin-delete"
    :class="{ 'bin-delete--sm': small }"
    :aria-label="label"
    :title="label"
    :data-tooltip="label"
    @click="onClick"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 69 14"
      class="bin-icon bin-top"
      aria-hidden="true"
    >
      <g :clip-path="`url(#${topClip})`">
        <path
          fill="currentColor"
          d="M20.8232 2.62734L19.9948 4.21304C19.8224 4.54309 19.4808 4.75 19.1085 4.75H4.92857C2.20246 4.75 0 6.87266 0 9.5C0 12.1273 2.20246 14.25 4.92857 14.25H64.0714C66.7975 14.25 69 12.1273 69 9.5C69 6.87266 66.7975 4.75 64.0714 4.75H49.8915C49.5192 4.75 49.1776 4.54309 49.0052 4.21305L48.1768 2.62734C47.3451 1.00938 45.6355 0 43.7719 0H25.2281C23.3645 0 21.6549 1.00938 20.8232 2.62734ZM64.0023 20.0648C64.0397 19.4882 63.5822 19 63.0044 19H5.99556C5.4178 19 4.96025 19.4882 4.99766 20.0648L8.19375 69.3203C8.44018 73.0758 11.6746 76 15.5712 76H53.4288C57.3254 76 60.5598 73.0758 60.8062 69.3203L64.0023 20.0648Z"
        ></path>
      </g>
      <defs>
        <clipPath :id="topClip">
          <rect fill="white" height="14" width="69"></rect>
        </clipPath>
      </defs>
    </svg>

    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 69 57"
      class="bin-icon bin-bottom"
      aria-hidden="true"
    >
      <g :clip-path="`url(#${bottomClip})`">
        <path
          fill="currentColor"
          d="M20.8232 -16.3727L19.9948 -14.787C19.8224 -14.4569 19.4808 -14.25 19.1085 -14.25H4.92857C2.20246 -14.25 0 -12.1273 0 -9.5C0 -6.8727 2.20246 -4.75 4.92857 -4.75H64.0714C66.7975 -4.75 69 -6.8727 69 -9.5C69 -12.1273 66.7975 -14.25 64.0714 -14.25H49.8915C49.5192 -14.25 49.1776 -14.4569 49.0052 -14.787L48.1768 -16.3727C47.3451 -17.9906 45.6355 -19 43.7719 -19H25.2281C23.3645 -19 21.6549 -17.9906 20.8232 -16.3727ZM64.0023 1.0648C64.0397 0.4882 63.5822 0 63.0044 0H5.99556C5.4178 0 4.96025 0.4882 4.99766 1.0648L8.19375 50.3203C8.44018 54.0758 11.6746 57 15.5712 57H53.4288C57.3254 57 60.5598 54.0758 60.8062 50.3203L64.0023 1.0648Z"
        ></path>
      </g>
      <defs>
        <clipPath :id="bottomClip">
          <rect fill="white" height="57" width="69"></rect>
        </clipPath>
      </defs>
    </svg>
  </button>
</template>

<style scoped>
.bin-delete {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background-color: var(--color-ink);
  color: var(--color-paper);
  border: none;
  padding: 0;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.164);
  cursor: pointer;
  transition-duration: 0.3s;
  overflow: hidden;
  position: relative;
}

.bin-delete--sm {
  width: 32px;
  height: 32px;
  box-shadow: 0 0 12px rgba(0, 0, 0, 0.14);
}

.bin-delete--sm .bin-icon {
  width: 8px;
}

.bin-icon {
  width: 10px;
  height: auto;
  /* Browser UA defaults differ (Safari paints SVG overflow as visible). Without
     this, the lid SVG's out-of-viewBox body would paint again over the body
     SVG, making the bin look duplicated. */
  overflow: hidden;
  transition-duration: 0.3s;
}

.bin-top {
  transform-origin: bottom right;
}

.bin-delete:hover {
  transition-duration: 0.3s;
  background-color: rgb(255, 69, 69);
  gap: 0;
}

.bin-delete:hover .bin-top {
  transition-duration: 0.5s;
  transform: rotate(160deg);
}

@media (prefers-reduced-motion: reduce) {
  .bin-delete,
  .bin-icon,
  .bin-delete:hover .bin-top {
    transition-duration: 0s;
  }
}
</style>