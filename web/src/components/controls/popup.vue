<script setup>
import { computed } from 'vue'

const props = defineProps({
  dialog: { type: Object, required: true },
})
const emit = defineEmits(['pick'])

/* 参考稿的按钮顺序是「破坏性动作在上、取消在下」，而 Interaction.confirm 传入的
   actions 是 [取消, 确认]。这里按 danger 优先重排显示顺序，data-default-action
   仍落在 value==null 的取消键上，开场焦点不会停在删除键。 */
const ordered = computed(() => [
  ...props.dialog.actions.filter(action => action.danger),
  ...props.dialog.actions.filter(action => !action.danger),
])
</script>

<template>
  <div
    :id="dialog.id"
    class="ctl-confirm"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="`${dialog.id}-title`"
    :aria-describedby="dialog.message ? `${dialog.id}-message` : undefined"
    tabindex="-1"
  >
    <span class="ctl-confirm-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path
          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
    </span>

    <h2 :id="`${dialog.id}-title`" class="ctl-confirm-title">{{ dialog.title }}</h2>
    <p v-if="dialog.message" :id="`${dialog.id}-message`" class="ctl-confirm-message">{{ dialog.message }}</p>

    <div class="ctl-confirm-actions">
      <button
        v-for="action in ordered"
        :key="String(action.value)"
        type="button"
        :class="['ctl-confirm-btn', action.danger ? 'ctl-confirm-btn--danger' : 'ctl-confirm-btn--quiet']"
        :data-default-action="action.value == null ? 'true' : 'false'"
        @click="emit('pick', action.value)"
      >
        {{ action.label }}
      </button>
    </div>
  </div>
</template>