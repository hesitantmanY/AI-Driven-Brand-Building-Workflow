<script setup>
import { computed } from 'vue'
import { useAppStore } from '../../stores/app'

const store = useAppStore()

const tabs = [
  { work: 1, num: 'I.', label: '业务价值体系' },
  { work: 2, num: 'II.', label: '目标市场' },
  { work: 3, num: 'III.', label: '价值主张' },
  { work: 4, num: 'IV.', label: '营销组合' },
  { work: 5, num: 'V.', label: '策划书' },
]

const activeWork = computed(() => store.currentWork)

function goWork(work) {
  if (typeof window.App?.goWork === 'function') window.App.goWork(work)
}
</script>

<template>
  <button
    v-for="tab in tabs"
    :key="tab.work"
    type="button"
    class="tab"
    :class="{ active: activeWork === tab.work }"
    :data-work="tab.work"
    :aria-current="activeWork === tab.work ? 'page' : 'false'"
    @click="goWork(tab.work)"
  >
    <span class="tab-num">{{ tab.num }}</span>{{ tab.label }}
  </button>
  <span class="tabs-slidebar" aria-hidden="true"></span>
</template>
