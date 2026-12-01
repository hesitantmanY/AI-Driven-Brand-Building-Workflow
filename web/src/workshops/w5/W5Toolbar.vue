<script setup>
import { useWork5Store } from '../../stores/work5'

const store = useWork5Store()

async function aggregateAll(event) {
  await store.aggregateAll(event.currentTarget)
}

async function polishAll(event) {
  await store.aiPolishAll(event.currentTarget)
}
</script>

<template>
  <div class="plate no-print w5-toolbar" role="toolbar" aria-label="策划书工具">
    <div class="w5-toolbar-copy">
      <span class="plate-label">LONG DOCUMENT · EVIDENCE FIRST</span>
    </div>
    <div class="w5-toolbar-actions">
      <button type="button" class="primary small w5-btn w5-btn--primary" @click="aggregateAll">
        从 Work 1–4 一键汇总 <span class="arrow" aria-hidden="true">→</span>
      </button>
      <button
        type="button"
        class="primary small w5-btn w5-ai-btn"
        data-w5-ai="polish-all"
        data-hamster-loader="true"
        @click="polishAll"
      >AI 润色全文</button>
    </div>
  </div>
</template>
