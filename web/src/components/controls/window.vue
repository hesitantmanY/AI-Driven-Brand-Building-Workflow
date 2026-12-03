<script setup>
/* MacWindow — macOS 窗口卡片（用户 2026-11-29 提供的参考稿）。
   标题栏 = 三色圆点 + 标题 + 右侧 meta；正文由调用方塞 slot。
   只用于只读展示卡（3.1 上游上下文、2.3 矩阵结论）；承载编辑控件的卡片用
   项目自己的 .sbu-card + .sbu-card-head。w2.css / w3.css 里的历史复制待收。 */
defineProps({
  title: { type: String, default: '' },
})
</script>

<template>
  <section class="ctl-window">
    <div class="ctl-window-bar">
      <span class="ctl-window-dots" aria-hidden="true">
        <span class="ctl-window-dot ctl-window-dot--red"></span>
        <span class="ctl-window-dot ctl-window-dot--yellow"></span>
        <span class="ctl-window-dot ctl-window-dot--green"></span>
      </span>
      <span v-if="title" class="ctl-window-title">{{ title }}</span>
      <span class="ctl-window-meta"><slot name="meta" /></span>
    </div>
    <div class="ctl-window-body">
      <slot />
    </div>
  </section>
</template>
