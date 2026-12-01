<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAppStore } from '../../stores/app'

const store = useAppStore()
const visibleWork = ref(store.currentWork)
const revision = ref(0)

const workModule = computed(() => window[`Work${visibleWork.value}`] || null)
const steps = computed(() => workModule.value?.steps || [])
const parsedSteps = computed(() => steps.value.map(step => {
  const label = String(step.label || '')
  const match = label.match(/^(\S+)\s+(.+)$/)
  return {
    ...step,
    num: match ? match[1] : '',
    text: match ? match[2] : label,
  }
}))
const slidebarStyle = computed(() => ({
  '--subtab-count': String(Math.max(steps.value.length, 1)),
}))

const metricsBadge = computed(() => {
  revision.value
  if (visibleWork.value !== 1) return ''
  const dimensions = store.root?.work1?.metrics?.dimensions || []
  const count = dimensions.reduce((sum, dim) =>
    sum + (dim.secondaries || []).reduce((n, item) => n + (item.actual != null ? 1 : 0), 0), 0)
  return count > 0 ? `回填 ${count}` : ''
})

function syncHost() {
  const host = document.getElementById('subtabsBar')
  if (host) host.style.display = steps.value.length <= 1 ? 'none' : ''
}

function refresh(event) {
  const work = Number(event?.detail?.work)
  if ([1, 2, 3, 4, 5].includes(work)) visibleWork.value = work
  revision.value++
  void nextTick(syncHost)
}

function goStep(id) {
  if (typeof window.App?.goStep === 'function') window.App.goStep(id)
}

watch(() => store.currentWork, work => {
  if ([1, 2, 3, 4, 5].includes(Number(work))) visibleWork.value = Number(work)
  void nextTick(syncHost)
})

onMounted(() => {
  window.addEventListener('gbw:subtabs-refresh', refresh)
  void nextTick(syncHost)
})

onBeforeUnmount(() => {
  window.removeEventListener('gbw:subtabs-refresh', refresh)
})
</script>

<template>
  <button
    v-for="step in parsedSteps"
    :key="step.id"
    type="button"
    class="subtab"
    :class="{ active: store.currentStep === step.id }"
    :data-target="step.id"
    :aria-current="store.currentStep === step.id ? 'step' : 'false'"
    @click="goStep(step.id)"
  >
    <span v-if="step.num" class="sub-num">{{ step.num }}</span>
    {{ step.text }}
    <span v-if="step.id === 'metrics' && metricsBadge" class="subtab-badge">
      {{ metricsBadge }}
    </span>
  </button>
  <span class="subtabs-slidebar" aria-hidden="true" :style="slidebarStyle"></span>
</template>
