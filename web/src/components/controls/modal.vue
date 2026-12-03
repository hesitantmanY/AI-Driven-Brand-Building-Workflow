<script setup>
import { useId } from 'vue'

defineProps({
  title: { type: String, required: true },
  closeLabel: { type: String, default: '' },
})
const emit = defineEmits(['close'])
const titleId = useId()

/* 三个 shell 弹层（设置/历史/PDF）共用的外壳：标题 + 关闭键 + 可滚动内容区。
   根节点保留 .modal 类：#settingsModal .modal button:not(.modal-close) 等既有
   选择器按它取按钮皮肤；关闭键保留 .modal-close 类，测试与运行时都按它查。
   内容区的 id/class 由各弹层自己负责，不要在这里包一层重置它们。 */
</script>

<template>
  <div class="modal ctl-modal" role="dialog" aria-modal="true" :aria-labelledby="titleId">
    <header class="ctl-modal-head">
      <h2 :id="titleId" class="ctl-modal-title">{{ title }}</h2>
      <button
        type="button"
        class="modal-close ctl-modal-close"
        :aria-label="closeLabel || `关闭${title}`"
        :title="closeLabel || `关闭${title}`"
        @click="emit('close')"
      >
        ×
      </button>
    </header>
    <div class="ctl-modal-body">
      <slot />
    </div>
  </div>
</template>