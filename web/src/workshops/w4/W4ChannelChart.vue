<script setup>
import { computed, onMounted, ref } from 'vue'

const props = defineProps({
  structure: { type: Array, default: () => [] },
  partners: { type: Array, default: () => [] },
  revision: { type: Number, default: 0 },
})

const CHANNEL_COLORS = ['#2f6b6d', '#3f6fa8', '#8c5a3c', '#5c7a4a', '#8b4f6a', '#59658f']

const reveal = ref(false)

const groups = computed(() => {
  if (props.revision < 0) return []
  let colorIndex = 0
  return (props.structure || []).map(group => {
    const children = Array.isArray(group.children) ? group.children : []
    const total = children.reduce((sum, child) => sum + (Number(child.share) || 0), 0)
    return {
      ...group,
      total,
      children: children.map(child => ({
        ...child,
        color: CHANNEL_COLORS[colorIndex++ % CHANNEL_COLORS.length],
        fraction: Math.max(0, Math.min(1, (Number(child.share) || 0) / 100)),
      })),
      partners: (props.partners || []).filter(partner => partner?.side === group.name),
    }
  })
})

const unclassified = computed(() => {
  if (props.revision < 0) return []
  return (props.partners || [])
    .filter(partner => partner && partner.name && partner.side !== '线上' && partner.side !== '线下')
})

const unmounted = computed(() => {
  if (props.revision < 0) return []
  const names = new Set((props.structure || []).map(group => String(group?.name || '').trim()))
  return (props.partners || [])
    .filter(partner => partner && partner.name && ['线上', '线下'].includes(partner.side) && !names.has(partner.side))
})

const treemap = computed(() => {
  if (props.revision < 0) return []
  const all = groups.value
  const total = all.reduce((sum, group) => sum + group.total, 0)
  let x = 0
  return all.map(group => {
    const width = total ? (group.total / total) * 640 : 0
    let y = 20
    const innerHeight = 188
    const children = group.children.map(child => {
      const height = group.total ? ((Number(child.share) || 0) / group.total) * innerHeight : 0
      const rect = {
        ...child,
        x: x + 3,
        y: y + 3,
        width: Math.max(0, width - 6),
        height: Math.max(0, height - 6),
      }
      y += height
      return rect
    })
    const item = { ...group, x, width, children }
    x += width
    return item
  })
})

onMounted(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => { reveal.value = true })
  })
})
</script>

<template>
  <div class="w4-channel-chart" :data-revision="revision">
    <div class="w4-channel-groups">
      <section v-for="group in groups" :key="group.id || group.name" class="w4-channel-group">
        <header>
          <strong>{{ group.name }}</strong>
          <span>{{ group.total }}%</span>
        </header>
        <div v-if="group.partners.length" class="chip-row w4-channel-partners">
          <span v-for="partner in group.partners" :key="partner.id || partner.name" class="chip">
            {{ partner.name }}
          </span>
        </div>
        <div class="w4-channel-rows">
          <div v-for="child in group.children" :key="child.id || child.name" class="w4-channel-row">
            <div class="w4-channel-row-head">
              <span>{{ child.name || '未命名渠道' }}</span>
              <span>{{ Number(child.share) || 0 }}%</span>
            </div>
            <div class="w4-channel-track">
              <span
                class="w4-channel-fill"
                :style="{ background: child.color, transform: `scaleX(${reveal ? child.fraction : 0})` }"
              ></span>
            </div>
          </div>
          <p v-if="!group.children.length" class="w4-muted">尚未添加二级渠道。</p>
        </div>
      </section>
    </div>

    <svg class="w4-treemap" viewBox="0 0 640 220" role="img" aria-label="渠道销售占比树图">
      <rect width="640" height="220" fill="var(--color-paper-2)" />
      <g v-for="group in treemap" :key="group.id || group.name">
        <rect
          :x="group.x"
          :y="0"
          :width="group.width"
          height="220"
          fill="none"
          stroke="var(--color-ink)"
        />
        <text
          :x="group.x + 6"
          y="14"
          font-family="var(--font-mono)"
          font-size="10"
          fill="var(--color-ink)"
        >{{ group.name }} {{ group.total }}%</text>
        <rect
          v-for="child in group.children"
          :key="child.id || child.name"
          :x="child.x"
          :y="child.y"
          :width="child.width"
          :height="child.height"
          :fill="child.color"
        />
        <text
          v-for="child in group.children.filter(item => item.height > 22 && item.width > 90)"
          :key="`label:${child.id || child.name}`"
          :x="child.x + 6"
          :y="child.y + child.height / 2 + 4"
          font-family="var(--font-mono)"
          font-size="10"
          fill="var(--color-paper)"
        >{{ child.name }} {{ Number(child.share) || 0 }}%</text>
      </g>
    </svg>

    <p v-if="unclassified.length" class="w4-muted">
      未分类伙伴：{{ unclassified.map(partner => partner.name).join('、') }}。请在上方标注线上或线下。
    </p>
    <p v-if="unmounted.length" class="w4-muted">
      未挂载伙伴：{{ unmounted.map(partner => `${partner.name}（${partner.side}）`).join('、') }}。渠道结构里没有同名的分组，把一级渠道名改回「线上」/「线下」即可重新挂载。
    </p>
  </div>
</template>
