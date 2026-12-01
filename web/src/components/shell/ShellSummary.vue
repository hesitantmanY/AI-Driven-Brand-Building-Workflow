<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const sbu = ref('— 未填写')
const market = ref('— 未填写')
const value = ref('— 未填写')
const backendOnline = ref(false)
const saveStatus = ref('— 未保存')
const buildTag = ref('—')

const backendStyle = computed(() => ({
  color: backendOnline.value ? 'var(--color-accent)' : 'var(--color-warn)',
}))

function onSummary(event) {
  const detail = event.detail || {}
  sbu.value = detail.sbu || '— 未填写'
  market.value = detail.market || '— 未填写'
  value.value = detail.value || '— 未填写'
  backendOnline.value = !!detail.backendOnline
}

function onSaveStatus(event) {
  saveStatus.value = String(event.detail || '— 未保存')
}

function onBuildTag(event) {
  buildTag.value = String(event.detail || '—')
}

function goWork(work) {
  if (typeof window.App?.goWork === 'function') window.App.goWork(work)
}

onMounted(() => {
  window.addEventListener('gbw:summary-changed', onSummary)
  window.addEventListener('gbw:save-status-changed', onSaveStatus)
  window.addEventListener('gbw:build-tag-changed', onBuildTag)
})

onBeforeUnmount(() => {
  window.removeEventListener('gbw:summary-changed', onSummary)
  window.removeEventListener('gbw:save-status-changed', onSaveStatus)
  window.removeEventListener('gbw:build-tag-changed', onBuildTag)
})
</script>

<template>
  <span>SBU: <strong id="sumSbu">{{ sbu }}</strong></span>
  <span
    class="clickable"
    role="link"
    tabindex="0"
    @click="goWork(2)"
    @keydown.enter.prevent="goWork(2)"
    @keydown.space.prevent="goWork(2)"
  >
    目标市场: <strong id="sumMarket">{{ market }}</strong>
  </span>
  <span
    class="clickable"
    role="link"
    tabindex="0"
    @click="goWork(3)"
    @keydown.enter.prevent="goWork(3)"
    @keydown.space.prevent="goWork(3)"
  >
    价值主张: <strong id="sumValue">{{ value }}</strong>
  </span>
  <span id="saveStatus">{{ saveStatus }}</span>
  <span id="buildTag" class="build-tag" title="前端构建戳：刷新后仍显示旧值说明浏览器在用缓存 JS，请 Cmd+Shift+R 硬刷新">{{ buildTag }}</span>
  <span>本地服务: <strong id="sumBackend" :style="backendStyle">{{ backendOnline ? '已连接' : '未连接' }}</strong></span>
</template>
