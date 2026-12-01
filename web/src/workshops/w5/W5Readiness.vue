<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWork5Store } from '../../stores/work5'

const store = useWork5Store()
const router = useRouter()
const route = useRoute()

const items = computed(() => {
  if (store.revision < 0) return []
  return window.Work5?.upstreamStatus?.() || []
})

function firstStep(work) {
  return window['Work' + work]?.steps?.[0]?.id ||
    ({ 1: 'sbu', 2: 'decision', 3: 'scenarios', 4: 'route', 5: 'plan' }[work] || '')
}

/* 跳转到未过检查所在的那一步，而不是该坊第一步：用户已经填过前面的步骤时，
   落到 1.1 / 3.1 会误以为自己的填写丢了。 */
function jump(item) {
  const step = item.firstStep || firstStep(item.n)
  const query = { ...route.query, w: String(item.n) }
  if (step) query.s = step
  const navigation = router?.push?.({ query })
  if (navigation?.catch) navigation.catch(() => {})
}

function missingText(item) {
  const list = (item.missing || []).map(entry => entry.label).filter(Boolean)
  if (!list.length) return ''
  return list.length > 1 ? `缺少：${list[0]} 等 ${list.length} 项` : `缺少：${list[0]}`
}

function missingTitle(item) {
  const list = (item.missing || []).map(entry => entry.label).filter(Boolean)
  return list.length ? `未通过：${list.join('；')}` : `去完成 ${item.key}`
}
</script>

<template>
  <section class="plate readiness no-print w5-readiness" aria-label="上游成稿检查">
    <span class="plate-label">成稿检查 · 上游工作坊（未完成不卡完成，仅提示）</span>
    <div class="readiness-rows w5-readiness-rows">
      <div v-for="item in items" :key="item.n" class="readiness-row w5-readiness-row">
        <span class="readiness-dot" :class="{ ok: item.done }" aria-hidden="true">{{ item.done ? '✓' : '○' }}</span>
        <span class="readiness-name">{{ item.key }}</span>
        <span v-if="item.done" class="muted">已完成</span>
        <template v-else>
          <button
            type="button"
            class="ghost small w5-btn"
            :data-jump-work="item.n"
            :data-jump-step="item.firstStep || firstStep(item.n)"
            :aria-label="`去完成 ${item.key}`"
            :title="missingTitle(item)"
            @click="jump(item)"
          >去完成 {{ item.key }} →</button>
          <span v-if="missingText(item)" class="muted w5-readiness-why">{{ missingText(item) }}</span>
        </template>
      </div>
    </div>
  </section>
</template>
