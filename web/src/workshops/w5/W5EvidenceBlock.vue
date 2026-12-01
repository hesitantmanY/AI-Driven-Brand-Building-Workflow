<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  method: { type: String, required: true },
  revision: { type: Number, default: 0 },
})

const host = ref(null)

function render() {
  if (!host.value) return
  host.value.innerHTML = ''
  const renderer = window.Work5?.[props.method]
  if (typeof renderer === 'function') renderer(host.value)
}

onMounted(() => nextTick(render))
watch(() => [props.method, props.revision], () => nextTick(render))
onBeforeUnmount(() => {
  if (host.value) host.value.innerHTML = ''
})
</script>

<template>
  <div ref="host" class="w5-evidence-island" :data-method="method"></div>
</template>
