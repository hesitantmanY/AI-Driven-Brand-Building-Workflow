<script setup>
import { ref } from 'vue'

defineProps({
  docs: { type: Array, default: () => [] },
})

const open = ref(false)
const chevronRight = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512" aria-hidden="true"><path fill="currentColor" d="M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z"></path></svg>'
const chevronDown = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z"></path></svg>'
</script>

<template>
  <div class="w3-docs">
    <label class="w3-docs-toggle">
      <input v-model="open" type="checkbox" class="w3-docs-check" />
      <span class="w3-docs-icon">
        <span class="chevron-right" v-html="chevronRight"></span>
        <span class="chevron-down" v-html="chevronDown"></span>
      </span>
      <span class="w3-docs-text">代表性文档</span>
    </label>
    <div v-show="open" class="w3-docs-body">
      <p v-for="(doc, index) in docs" :key="index" class="quote">{{ doc }}</p>
    </div>
  </div>
</template>
