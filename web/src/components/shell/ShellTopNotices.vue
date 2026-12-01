<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const demoActive = ref(false)
const demoText = ref('— 已载入案例 · 可编辑可保存 · 点「退出案例」回到进入前的内容 —')

function onDemoState(event) {
  const detail = event.detail || {}
  demoActive.value = !!detail.active
  demoText.value = detail.bannerText || (detail.active
    ? `当前案例：${detail.caseKey || ''} · 只读浏览（可查看 / 复制文本）· 点「退出案例」回到进入前内容`
    : '— 已载入案例 · 可编辑可保存 · 点「退出案例」回到进入前的内容 —')
}

onMounted(() => window.addEventListener('gbw:demo-state-changed', onDemoState))
onBeforeUnmount(() => window.removeEventListener('gbw:demo-state-changed', onDemoState))
</script>

<template>
  <aside class="narrow-width-notice" role="note">
    当前窗口宽度小于 1024px，不在支持范围内。建议使用电脑或扩大窗口；下方保留桌面界面，可横向滚动。
  </aside>
  <div class="demo-banner" id="demoBanner" :class="{ show: demoActive }">
    <span id="demoBannerText">{{ demoText }}</span>
  </div>
</template>
