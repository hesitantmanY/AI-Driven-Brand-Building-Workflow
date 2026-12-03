<script setup>
import { computed } from 'vue'

const props = defineProps({
  checks: { type: Array, default: () => [] },
  // Bumped by the runtime bridge on input/change and after a step renders.
  // Passed as a getter so Vue tracks the underlying ref across the runtime
  // bridge (a raw Ref prop would not be auto-unwrapped by createApp props).
  revision: { default: 0 },
  getRevision: { type: Function, default: null },
  // W1 analysis: the incomplete "综合洞察" row gets a warning state + jump link.
  alertLabel: { type: String, default: null },
  jumpHref: { type: String, default: null },
})

const revisionValue = computed(() =>
  typeof props.getRevision === 'function' ? props.getRevision() : props.revision,
)

const rows = computed(() => {
  void revisionValue.value // re-evaluate test() on every revision bump
  const results = props.checks.map(c => {
    try { return !!c.test() } catch { return false }
  })
  const firstOpen = results.findIndex(v => !v)
  return props.checks.map((c, i) => {
    const done = results[i]
    const active = !done && i === firstOpen
    const warning = !done && !!props.alertLabel && String(c.label).includes(props.alertLabel)
    return { label: c.label, done, active, warning }
  })
})

function jump(event) {
  if (!props.jumpHref) return
  event.preventDefault()
  const target = document.querySelector(props.jumpHref)
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="stepper-box">
    <div
      v-for="(row, i) in rows"
      :key="i"
      class="stepper-step"
      :class="[row.done ? 'stepper-completed' : row.active ? 'stepper-active' : 'stepper-pending', row.warning ? 'stepper-warning' : '']"
    >
      <div class="stepper-circle">{{ i + 1 }}</div>
      <div v-if="i < rows.length - 1" class="stepper-line"></div>
      <div class="stepper-content">
        <div class="stepper-title">{{ row.label }}</div>
        <div class="stepper-status">
          {{ row.done ? '已完成' : row.active ? '下一步' : '待完成' }}
          <a
            v-if="row.warning && jumpHref"
            :href="jumpHref"
            class="stepper-jump"
            @click="jump"
          >去填 →</a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stepper-box {
  background-color: #ffffff;
  border-radius: var(--radius-card, 16px);
  padding: 32px;
  width: 100%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.stepper-step {
  display: flex;
  margin-bottom: 32px;
  position: relative;
}

.stepper-step:last-child {
  margin-bottom: 0;
}

.stepper-line {
  position: absolute;
  left: 19px;
  top: 40px;
  bottom: -32px;
  width: 2px;
  background-color: #e2e8f0;
  z-index: 1;
}

.stepper-step:last-child .stepper-line {
  display: none;
}

.stepper-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  z-index: 2;
  flex: 0 0 auto;
  font-size: 14px;
  font-weight: 600;
}

.stepper-completed .stepper-circle {
  background-color: #0f172a;
  color: #ffffff;
}

.stepper-active .stepper-circle {
  border: 2px solid #0f172a;
  color: #0f172a;
}

.stepper-pending .stepper-circle {
  border: 2px solid #e2e8f0;
  color: #64748b;
}

.stepper-warning .stepper-circle {
  border: 2px solid #b91c1c;
  color: #b91c1c;
}

.stepper-content {
  flex: 1;
  min-width: 0;
}

.stepper-title {
  font-weight: 600;
  margin-bottom: 4px;
  font-size: 16px;
  line-height: 1.45;
}

.stepper-completed .stepper-title,
.stepper-active .stepper-title {
  color: #0f172a;
}

.stepper-pending .stepper-title {
  color: #64748b;
}

.stepper-status {
  font-size: 14px;
  line-height: 1.5;
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  margin-top: 4px;
}

.stepper-completed .stepper-status {
  background-color: #dcfce7;
  color: #166534;
}

.stepper-active .stepper-status {
  background-color: #dbeafe;
  color: #1d4ed8;
}

.stepper-pending .stepper-status {
  background-color: #f1f5f9;
  color: #64748b;
}

.stepper-warning .stepper-status {
  background-color: #fee2e2;
  color: #991b1b;
}

.stepper-jump {
  margin-left: 6px;
  color: #991b1b;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
</style>
