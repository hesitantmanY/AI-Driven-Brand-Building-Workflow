<script setup>
import { nextTick, onMounted, ref } from 'vue'

const host = ref(null)

onMounted(() => nextTick(() => {
  if (!host.value) return
  const cfg = window.Work5?.mvo?.()
  if (!cfg || typeof window.UI?.mvoCard !== 'function') return
  const card = window.UI.mvoCard(cfg, host.value)
  if (card) host.value.appendChild(card)
}))
</script>

<template>
  <div ref="host" class="w5-mvo-host"></div>
</template>
