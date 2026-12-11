<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useAppStore } from '../../stores/app'
import { useWork1Store } from '../../stores/work1'

/* Smile curve — Vue port of Work1.renderSmileCurve / renderSmileCurveGate.
   The gate ("让 AI 起草我的微笑曲线") only shows before a value chain exists
   and outside demo cases; dragging a node snaps to 0.5 and writes the chain
   back through the store. The derived conclusion is shown in the editable
   pull-quote card below the chart. Node hints use aria-label instead of an
   SVG <title>: the native title tooltip is the white box that must not show
   on hover. */

const emit = defineEmits(['draft'])
const store = useWork1Store()
const env = computed(() => store.data.environment)

const W = 800
const H = 320
const PAD_L = 60
const PAD_R = 40
const PAD_T = 30
const PAD_B = 80
const CW = W - PAD_L - PAD_R
const CH = H - PAD_T - PAD_B

const FALLBACK_NODES = [
  { label: '创意/概念', v: 7.5, tip: '商业模式/用户洞察/选题' },
  { label: '研发/设计', v: 8.5, tip: '产品/课程/菜谱设计 — 高附加值' },
  { label: '采购/生产', v: 4.0, tip: '原料/代工/中央厨房 — 微笑曲线谷底' },
  { label: '渠道/触达', v: 5.0, tip: '渠道/媒介/平台/本地配送' },
  { label: '品牌/营销', v: 9.0, tip: '品牌/口碑/内容 — 最高附加值' },
  { label: '复购/服务', v: 6.0, tip: '客服/CRM/会员/续费' },
]

/* demo 只读锁：SVG 拖动不受 body.is-demo 的控件锁覆盖，必须自己守卫。
   用 app store 的响应式 meta，不要在 setup 里快照一次——载入案例后组件可能不重挂。 */
const appStore = useAppStore()
const inDemo = computed(() => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
})

const hasUserCurve = computed(() => {
  const chain = env.value.valueChain
  return Array.isArray(chain) && chain.length > 0
})

function cloneNode(node) {
  return {
    label: String(node.label ?? ''),
    v: Math.max(0, Math.min(10, Number(node.v) || 0)),
    reason: String(node.reason || ''),
    tip: String(node.tip || ''),
  }
}

function initialNodes() {
  const chain = env.value.valueChain
  if (Array.isArray(chain) && chain.length) return chain.map(cloneNode)
  return FALLBACK_NODES.map(cloneNode)
}

const nodes = ref(initialNodes())
const conclusion = ref('')
const conclusionEl = ref(null)
const dragging = ref(false)
const dragIndex = ref(-1)
const svgEl = ref(null)

function span() {
  return Math.max(1, nodes.value.length - 1)
}

function xFor(index) {
  return PAD_L + (index / span()) * CW
}

function yFor(value) {
  const v = Math.max(0, Math.min(10, Number(value) || 0))
  return PAD_T + (1 - v / 10) * CH
}

function snapValue(value) {
  return Math.max(0, Math.min(10, Math.round(value / 0.5) * 0.5))
}

function valueFromY(y) {
  return snapValue((1 - (y - PAD_T) / CH) * 10)
}

function localReason(label, v) {
  if (v >= 7) return `${label} 处于高附加值区（${v}）：资源/能力/认知/价格力表现突出，是利润核心，建议持续投入并对外强化。`
  if (v >= 4) return `${label} 处于中段（${v}）：提供基础支撑，但难以独立溢价，需配合上下游环节放大价值。`
  return `${label} 处于低附加值区（${v}）：标准品化或被替代风险高，外部采购/外包/数字化往往比自建更划算。`
}

function whyFor(node) {
  return node.reason || node.tip || localReason(node.label, node.v)
}

function nodeTitle(node) {
  return `${node.label} · ${node.v} 分\n${whyFor(node)}`
}

function valueColor(v) {
  if (v >= 7) return 'var(--color-accent)'
  if (v <= 3) return 'var(--color-ink-2)'
  return 'var(--color-ink)'
}

function deriveConclusion(list) {
  const valid = (list || []).filter(n => n && typeof n.v === 'number')
  if (!valid.length) return ''
  const min = valid.reduce((a, b) => (a.v <= b.v ? a : b))
  const max = valid.reduce((a, b) => (a.v >= b.v ? a : b))
  if (min.label === max.label || min.v === max.v) {
    return `各环节附加值差异不大，建议从「${max.label}」环节（${max.v} 分）寻找差异化突破口。`
  }
  return `当前价值链重心在「${min.label}」（${min.v} 分，全链最低），建议向「${max.label}」（${max.v} 分，全链最高）移动：把资源从低附加环节逐步挪向高附加环节，提升整体利润弹性。`
}

function signature() {
  return nodes.value.map(n => n.label + '#' + n.v).join('|')
}

const linePath = computed(() => {
  const list = nodes.value
  if (!list.length) return ''
  let path = `M ${xFor(0)} ${yFor(list[0].v)}`
  for (let i = 1; i < list.length; i++) {
    const px = xFor(i - 1)
    const py = yFor(list[i - 1].v)
    const x = xFor(i)
    const y = yFor(list[i].v)
    const cx1 = px + (x - px) * 0.5
    const cx2 = px + (x - px) * 0.5
    path += ` C ${cx1} ${py}, ${cx2} ${y}, ${x} ${y}`
  }
  return path
})

const areaPath = computed(() => {
  const list = nodes.value
  if (!list.length) return ''
  const base = yFor(0)
  return `${linePath.value} L ${xFor(list.length - 1)} ${base} L ${xFor(0)} ${base} Z`
})

const valleyX = computed(() => xFor(Math.min(2, Math.max(0, nodes.value.length - 1))))

function syncDerivedConclusion() {
  const derived = deriveConclusion(nodes.value)
  const cap = env.value.ourCapabilities || {}
  if (!(cap.smileCurve || '').trim() || cap._vcSig !== signature()) {
    store.syncSmileDerived(derived, signature())
    conclusion.value = derived
  } else {
    conclusion.value = cap.smileCurve
  }
}

function paintConclusion(text) {
  const el = conclusionEl.value
  if (el && el.textContent !== text) el.textContent = text
}

onMounted(() => {
  syncDerivedConclusion()
  nextTick(() => paintConclusion(conclusion.value))
})

watch(conclusion, value => {
  nextTick(() => paintConclusion(value))
})

watch(() => env.value.valueChain, chain => {
  if (!Array.isArray(chain) || !chain.length) return
  nodes.value = chain.map(cloneNode)
  syncDerivedConclusion()
})

function onPointerDown(index, event) {
  if (inDemo.value) return
  event.preventDefault()
  dragging.value = true
  dragIndex.value = index
  try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch (_) { /* jsdom */ }
}

function onPointerMove(event) {
  if (!dragging.value || dragIndex.value < 0) return
  const svg = svgEl.value
  if (!svg) return
  const rect = svg.getBoundingClientRect()
  if (!rect.height) return
  const y = (event.clientY - rect.top) * (H / rect.height)
  const clamped = Math.max(PAD_T, Math.min(PAD_T + CH, y))
  const node = nodes.value[dragIndex.value]
  if (!node) return
  node.v = valueFromY(clamped)
  conclusion.value = deriveConclusion(nodes.value)
}

function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  dragIndex.value = -1
  const derived = deriveConclusion(nodes.value)
  store.setValueChain(nodes.value, derived)
  conclusion.value = derived
}

function onConclusionInput(event) {
  conclusion.value = event.target.textContent
  store.setSmileCurve(conclusion.value, signature())
}
</script>

<template>
  <div class="smile-curve-wrap">
    <template v-if="!hasUserCurve && !inDemo">
      <div class="env-gate">
        <div class="env-gate-kicker">微笑曲线 · 待起草</div>
        <p>AI 会根据你的 SBU（业务、品类、阶段、实况）和前面填的 PEST/竞品推导一条属于你的微笑曲线；之后你可以在图上拖动节点修改分数。</p>
        <button type="button" class="primary small" @click="emit('draft')">让 AI 起草我的微笑曲线</button>
      </div>
    </template>

    <template v-else>
      <svg
        ref="svgEl"
        :viewBox="`0 0 ${W} ${H}`"
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <defs>
          <linearGradient id="smile-grad-vue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--color-ink)" stop-opacity="0.18" />
            <stop offset="100%" stop-color="var(--color-ink)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <path class="smile-area" :d="areaPath" fill="url(#smile-grad-vue)" />
        <path class="smile-line" :d="linePath" fill="none" stroke="var(--color-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <line :x1="PAD_L" :y1="yFor(0)" :x2="W - PAD_R" :y2="yFor(0)" stroke="var(--color-rule)" stroke-width="1" stroke-dasharray="3,3" />
        <text :x="PAD_L - 8" :y="yFor(0) + 4" text-anchor="end" font-family="var(--font-mono)" font-size="10" fill="var(--color-ink-2)">低</text>
        <text :x="PAD_L - 8" :y="PAD_T + 10" text-anchor="end" font-family="var(--font-mono)" font-size="10" fill="var(--color-ink-2)">高</text>
        <text :x="W - PAD_R + 8" :y="yFor(0) + 4" text-anchor="start" font-family="var(--font-mono)" font-size="10" fill="var(--color-ink-2)">价值链 →</text>
        <g v-for="(node, index) in nodes" :key="index">
          <circle
            class="smile-node"
            :data-idx="index"
            role="img"
            :aria-label="nodeTitle(node)"
            :cx="xFor(index)"
            :cy="yFor(node.v)"
            :r="dragging && dragIndex === index ? 9 : 6"
            fill="var(--color-ink)"
            @pointerdown="onPointerDown(index, $event)"
          />
          <text
            :x="xFor(index)"
            :y="node.v >= 6 ? yFor(node.v) - 16 : yFor(node.v) + 24"
            text-anchor="middle"
            font-family="var(--font-display)"
            font-size="14"
            fill="var(--color-ink)"
          >{{ node.label }}</text>
          <text
            :x="xFor(index)"
            :y="node.v >= 6 ? yFor(node.v) - 4 : yFor(node.v) + 36"
            text-anchor="middle"
            font-family="var(--font-mono)"
            font-size="11"
            :fill="valueColor(node.v)"
          >附加值 {{ node.v }}</text>
        </g>
        <text :x="valleyX" :y="H - PAD_B + 20" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--color-accent)">↑ 微笑曲线谷底: 最低附加值</text>
        <text :x="W / 2" :y="H - 10" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--color-ink-2)" letter-spacing="0.15em">SMILE CURVE · 价值链附加值分布</text>
      </svg>

      <p class="smile-caption">
        {{ hasUserCurve
          ? 'AI 依据你的实况/竞品/资源盘点推导的附加值分布；点节点调整分数，改完自动更新下方结论。'
          : '微笑曲线 (Stan Shih, 1992): 创意/设计与品牌营销两端附加值最高, 中段采购/生产最低。' }}
      </p>
      <p class="smile-drag-hint">↑↓ 拖动节点调整分数（0-10，步长 0.5）</p>

      <div class="smile-conclusion-card">
        <div class="smile-conclusion-head">
          <span class="smile-conclusion-kicker">曲线收口</span>
          <span class="smile-conclusion-meta">自动推导 · 可手改</span>
        </div>
        <div
          ref="conclusionEl"
          class="smile-conclusion"
          role="textbox"
          aria-multiline="true"
          aria-label="曲线收口结论"
          contenteditable="true"
          @input="onConclusionInput"
        ></div>
        <div class="smile-conclusion-foot">供 Work3 定位 / Work5 策划书引用</div>
      </div>
    </template>
  </div>
</template>