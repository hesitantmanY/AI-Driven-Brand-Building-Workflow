<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import SelectMenu from '../../components/SelectMenu.vue'
import { useWork2Store } from '../../stores/work2'

const store = useWork2Store()
const root = ref(null)
const settings = ref(null)
const scope = ref('all')
let scoreButton = null
let settingsHandle = null

const markets = computed(() => store.data.retained || [])
const axes = [
  { key: 'attractiveness', label: '市场吸引力' },
  { key: 'competitiveness', label: '业务竞争力' },
]

const indicators = computed(() => {
  const rows = []
  for (const axis of axes) {
    ;(store.data[axis.key]?.categories || []).forEach(category => {
      ;(category.indicators || []).forEach(indicator => {
        rows.push({
          ...indicator,
          axis: axis.key,
          catName: category.name,
          catWeight: category.weight,
        })
      })
    })
  }
  return rows
})

const scopeOptions = computed(() => [
  { value: 'all', label: '范围：全部市场' },
  ...markets.value.map(market => ({
    value: market.id,
    label: '范围：仅 ' + (market.name || '未命名'),
  })),
])

const hasScores = computed(() => store.hasAnyScore())
const hasMarkets = computed(() => markets.value.length > 0)
const hasIndicators = computed(() => indicators.value.length > 0)

function resolveAiContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global unavailable in tests */ }
  return window.AiContext || null
}

function onScope(value) {
  scope.value = value
}

function onClickScore() {
  const Work2 = window.Work2
  if (!Work2 || typeof Work2.aiScore !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  Work2.aiScore(
    scoreButton,
    settings.value,
    scope.value,
    settingsHandle?.current?.() || { sections: ['sbu', 'competitors'], fewShot: 'work2.scores' },
  )
}

function cells(axis) {
  return indicators.value.filter(indicator => indicator.axis === axis)
}

function axisMarkets() {
  return markets.value
}

function cellFor(marketId, indicatorId) {
  return store.getScore(marketId, indicatorId)
}

function indicatorWeight(axis, indicatorId) {
  return window.Work2?.effectiveWeights?.()?.[axis]?.[indicatorId] || 0
}

function onScore(marketId, indicatorId, event) {
  const value = store.setScore(marketId, indicatorId, 'score', event.target.value)
  event.target.value = value == null ? '' : value
}

function onEvidence(marketId, indicatorId, event) {
  store.setScore(marketId, indicatorId, 'evidence', event.target.value)
}

function onUrl(marketId, indicatorId, event) {
  store.setScore(marketId, indicatorId, 'url', event.target.value)
}

onMounted(() => {
  scoreButton = root.value?.querySelector('.w2-ai-score') || null
  const context = resolveAiContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work2',
        needs: ['sbu', 'competitors', 'personas', 'metrics', 'indicators'],
        fewShotKey: 'work2.scores',
        preview: () => ({
          system: '你是市场进入评分员…',
          instruction: '对每个市场在每个指标上打 0-10 分',
        }),
      })
    : null
})

onBeforeUnmount(() => {
  scoreButton = null
  settingsHandle = null
})
</script>

<template>
  <div ref="root" class="w2-evaluate">
    <div v-if="!hasMarkets || !hasIndicators" class="w2-warning">
      {{ !hasMarkets ? '请先在「应用筛选」保留恰好 3 个市场。' : '请先完成指标体系。' }}
    </div>

    <section class="sbu-card w2-section w2-ai-bar">
      <div class="w2-ai-controls">
        <SelectMenu
          :options="scopeOptions"
          :initial-value="scope"
          aria-label="AI 评分范围"
          :on-select="onScope"
        />
        <button
          type="button"
          class="w2-btn w2-btn--primary primary w2-ai-score"
          data-cradle-loader="true"
          @click="onClickScore"
        >
          {{ hasScores ? '重新生成' : 'AI 评分' }}
        </button>
      </div>
      <div ref="settings" class="w2-ai-settings"></div>
      <p class="w2-note">AI 打分后逐格复核依据；手动改分会覆盖 AI 标记。</p>
    </section>

    <template v-if="hasMarkets && hasIndicators">
      <section v-for="axis in axes" :key="axis.key" class="sbu-card w2-section">
        <div class="sbu-card-head">
          <span class="sbu-card-num">{{ axis.key === 'attractiveness' ? 'A' : 'C' }}</span>
          <h3>{{ axis.label }}</h3>
          <span class="sbu-card-meta">{{ markets.length }} 个市场 · {{ cells(axis.key).length }} 个指标</span>
        </div>
        <div class="w2-score-table-wrap">
          <table class="w2-score-table">
            <thead>
              <tr>
                <th>市场</th>
                <th v-for="indicator in cells(axis.key)" :key="indicator.id">
                  <span>{{ indicator.name || '未命名指标' }}</span>
                  <small>{{ indicator.catName }} · w={{ Math.round(indicatorWeight(axis.key, indicator.id) * 100) }}%</small>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="market in markets" :key="market.id">
                <th>{{ market.name || '未命名' }}</th>
                <td
                  v-for="indicator in cells(axis.key)"
                  :key="indicator.id"
                  class="w2-score-cell"
                  data-w2="score-cell"
                >
                  <div class="w2-score-line">
                    <input
                      class="sbu-input w2-score-input"
                      data-w2="score"
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      :value="cellFor(market.id, indicator.id).score ?? ''"
                      placeholder="—"
                      @input="onScore(market.id, indicator.id, $event)"
                    />
                    <span
                      v-if="cellFor(market.id, indicator.id).source === 'ai' && cellFor(market.id, indicator.id).score != null"
                      class="w2-ai-mark"
                      title="AI 生成，编辑后变为人工"
                    >AI</span>
                  </div>
                  <input
                    class="sbu-input w2-evidence-input"
                    data-w2="evidence"
                    :value="cellFor(market.id, indicator.id).evidence || ''"
                    placeholder="依据（必填 10-30 字）"
                    @input="onEvidence(market.id, indicator.id, $event)"
                  />
                  <input
                    class="sbu-input w2-url-input"
                    data-w2="url"
                    :value="cellFor(market.id, indicator.id).url || ''"
                    placeholder="URL（可选）"
                    @input="onUrl(market.id, indicator.id, $event)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>
