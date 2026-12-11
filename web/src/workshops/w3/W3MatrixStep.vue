<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { DeleteBinButton } from '../../components/controls'
import { useAppStore } from '../../stores/app'
import { useWork3Store } from '../../stores/work3'
import W3MatrixChart from './W3MatrixChart.vue'
import W3MatrixMigrationAi from './W3MatrixMigrationAi.vue'
import W3MatrixScoreAi from './W3MatrixScoreAi.vue'

const store = useWork3Store()
const appStore = useAppStore()
const root = ref(null)
const inDemo = computed(() => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
})
const candidates = computed(() => store.data.candidates || [])
const dimensions = computed(() => store.data.dimensions || { desirability: [], implementability: [] })
const matrix = computed(() => store.data.matrix || {})
const context = computed(() => store.data.context || {})
const points = computed(() => {
  void store.revision
  const Work3 = window.Work3
  if (typeof Work3?.computeMatrix !== 'function') return []
  return Work3.computeMatrix().filter(point => String(point.name || '').trim())
})
const cuts = computed(() => {
  void store.revision
  const Work3 = window.Work3
  if (typeof Work3?.effectiveCuts === 'function') return Work3.effectiveCuts()
  return { xCut: 0, yCut: 0 }
})
const scoredNamed = computed(() => points.value.filter(point =>
  typeof window.Work3?.hasCompleteScores !== 'function' || window.Work3.hasCompleteScores(point)))
/* 完整评分候选 ≥2 却拿不到切分线 = 某一轴上分数全相同（退化轴）：
   中点就是点自身的坐标，象限判定没有意义，也不自动入选。 */
const cutsMissing = computed(() =>
  scoredNamed.value.length >= 2 && (!validCut(cuts.value.xCut) || !validCut(cuts.value.yCut)))
const suggestedWidth = computed(() => {
  void store.revision
  const Work3 = window.Work3
  if (typeof Work3?.computeMatrix !== 'function') return null
  const c = cuts.value
  // 没有可推导的切分线就不存在「第一象限」，参考带宽无从谈起。
  if (!validCut(c.xCut) || !validCut(c.yCut)) return null
  const scored = Work3.computeMatrix().filter(point =>
    String(point.name || '').trim() &&
    point.x >= c.xCut && point.y >= c.yCut &&
    (typeof Work3.hasCompleteScores !== 'function' || Work3.hasCompleteScores(point)))
  // 第一象限没有可依据的候选时不产生参考值：保持用户当前带宽，不覆盖。
  if (!scored.length) return null
  const deltas = scored.map(point => Math.abs(point.y - point.x)).sort((a, b) => a - b)
  const target = Math.min(3, deltas.length)
  return Math.min(3, Math.max(0.5, Math.round(deltas[target - 1] * 10) / 10))
})

/* 带宽只在缺失/非法时兜底填一次：滑块是用户可见控件，自动回抢会让人以为自己没拖过
   （旧方案还把「上次自动赋过的参考值」_wRef 写进档案）。参考值改为下方 hint 只读展示。 */
watch(suggestedWidth, w => {
  const matrixLive = store.data.matrix
  if (!matrixLive) return
  if ('_wRef' in matrixLive) delete matrixLive._wRef
  if (w == null) return
  const current = Number(matrixLive.sectorWidth)
  if (Number.isFinite(current) && current > 0) return
  store.setMatrixField('sectorWidth', w)
  store.syncMatrixSelection()
  notifyChange()
}, { immediate: true })

const sortedPoints = computed(() => [...points.value].sort((a, b) => (b.x + b.y) - (a.x + a.y)))
const manualIds = computed(() => {
  void store.revision
  return new Set(store.data.matrix?.manualSelected || [])
})
const outside = computed(() => points.value.filter(point => !window.Work3?.isInSector?.(point.x, point.y)))
const analyses = computed(() => store.data.migration?.analyses || [])

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function scoreValue(value) {
  const Work3 = window.Work3
  if (typeof Work3?.scoreValue === 'function') return Work3.scoreValue(value)
  const number = Number(value)
  return value == null || value === '' || !Number.isFinite(number) ? null : number
}

function dimensionValue(candidate, dimension) {
  const Work3 = window.Work3
  const desirability = (dimensions.value.desirability || []).some(item => item.key === dimension.key)
  if (desirability && typeof Work3?.desirabilityDimensionValue === 'function') {
    return Work3.desirabilityDimensionValue(candidate, dimension)
  }
  return scoreValue(candidate[dimension.key])
}

function scenarioName(point) {
  return window.Work3?.scenarioName?.(point.scenarioId) || '—'
}

/* 手输超界时立刻把输入框拉回 0..10：只 clamp store 的话，
   「原本就是 10、用户改成 15」的框会继续显示 15 而模型已是 10。 */
function onScoreInput(event, index, key) {
  const raw = event.target.value
  const number = raw === '' ? null : Number(raw)
  if (Number.isFinite(number) && (number < 0 || number > 10)) {
    event.target.value = String(Math.min(10, Math.max(0, number)))
  }
  store.setCandidateScore(index, key, event.target.value)
}

function personaMeans(candidate) {
  const personas = context.value.personas || []
  const dims = dimensions.value.desirability || []
  return personas.map(persona => {
    const scores = candidate.desirabilityScores?.[persona.id]
    const values = dims.map(dimension => scoreValue(scores?.[dimension.key])).filter(value => value != null)
    const name = String(persona.name || '').slice(0, 2)
    return name + ':' + (values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1) : '—')
  }).join(' ')
}

function validCut(value) {
  return value != null && Number.isFinite(Number(value))
}

function quadrant(point) {
  const xCut = cuts.value.xCut
  const yCut = cuts.value.yCut
  // null 不被 JS 关系运算强制成 0：没有有效切分线时不给象限标签，
  // 否则未评分 (0,0) 会显示「明星」但复选框并未入选。
  if (!validCut(xCut) || !validCut(yCut)) return '—'
  if (point.x >= xCut && point.y >= yCut) return '明星'
  if (point.x < xCut && point.y >= yCut) return '愿景'
  if (point.x >= xCut && point.y < yCut) return '产能'
  return '淘汰'
}

function inside(point) {
  return !!window.Work3?.isInSector?.(point.x, point.y)
}

function suggestion(point) {
  return window.Work3?.entrySuggestion?.(point.x, point.y)?.text || ''
}

function candidateIndex(id) {
  return (store.data.candidates || []).findIndex(candidate => candidate.id === id)
}

function toggleSelected(id, selected) {
  const index = candidateIndex(id)
  if (index < 0) return
  store.toggleCandidateSelected(index, selected)
  store.syncMatrixSelection()
  notifyChange()
}

function onChartSelect(id) {
  if (inDemo.value) return
  const candidate = store.data.candidates?.[candidateIndex(id)]
  if (!candidate) return
  toggleSelected(id, !candidate.selected)
}

function manualTitle(point) {
  return '手动入选：扇面/切线调整不会改动这一行；点击恢复自动推导（取消勾选也可）'
}

function unpinManual(id) {
  store.unpinMatrixSelection(id)
  notifyChange()
}

function onRowSelect(point, event) {
  toggleSelected(point.id, event.target.checked)
}

function setShowSector(event) {
  store.setMatrixField('showSector', event.target.checked)
  store.syncMatrixSelection()
  notifyChange()
}

function setSectorWidth(event) {
  store.setMatrixField('sectorWidth', event.target.value)
  store.syncMatrixSelection()
}

function removeDimension(axis, index, event) {
  window.Work3?.removeDimension?.(axis, index, event?.currentTarget)
}

function deleteDimensionLabel(axis, dimension, index) {
  const Interaction = window.Interaction
  const list = dimensions.value[axis] || []
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('评分维度', dimension?.label || '', index, list, item => item.label)
  }
  return '删除评分维度：' + (String(dimension?.label || '').trim() || `第 ${index + 1} 项`)
}

function addDimension(axis) {
  store.addDimension(axis)
  notifyChange()
}

function analysisName(candidateId) {
  return (store.data.candidates || []).find(candidate => candidate.id === candidateId)?.name || '已删除卖点'
}

onMounted(() => {
  store.syncMatrixSelection()
})
</script>

<template>
  <div ref="root" class="w3-matrix">
    <W3MatrixScoreAi />

    <details class="w3-score-details">
      <summary class="hint">展开/收起评分子项</summary>
      <div class="table-wrap">
        <table class="data w3-score-table">
          <thead>
            <tr>
              <th>卖点</th>
              <th v-if="context.hasSurvey">逐 persona 子分</th>
              <th
                v-for="dimension in [...(dimensions.desirability || []), ...(dimensions.implementability || [])]"
                :key="dimension.key"
                :title="dimension.definition"
              >{{ dimension.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(candidate, index) in candidates" :key="candidate.id">
              <td class="w3-score-name">{{ candidate.name }}</td>
              <td v-if="context.hasSurvey" class="mono w3-persona-means">{{ personaMeans(candidate) }}</td>
              <td
                v-for="dimension in [...(dimensions.desirability || []), ...(dimensions.implementability || [])]"
                :key="dimension.key"
                class="score-cell"
              >
                <input
                  type="number" min="0" max="10" step="0.1"
                  :value="dimensionValue(candidate, dimension) ?? ''"
                  @input="onScoreInput($event, index, dimension.key)"
                />
                <span v-if="candidate['src_' + dimension.key] === 'ai'" class="ai-mark"></span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>

    <details class="w3-dim-details">
      <summary class="hint">评分维度管理</summary>
      <template v-for="axis in ['desirability', 'implementability']" :key="axis">
        <div class="hint w3-dim-title">{{ axis === 'desirability' ? '合意性维度' : '可实施性维度' }}</div>
        <div v-for="(dimension, index) in (dimensions[axis] || [])" :key="dimension.key" class="w3-dim-row">
          <input class="sbu-input w3-dim-label" :value="dimension.label" @input="store.setDimensionField(axis, index, 'label', $event.target.value)" />
          <input class="sbu-input w3-dim-def" :value="dimension.definition" @input="store.setDimensionField(axis, index, 'definition', $event.target.value)" />
          <DeleteBinButton
            small
            :label="deleteDimensionLabel(axis, dimension, index)"
            @trigger="removeDimension(axis, index, $event)"
          />
        </div>
        <button type="button" class="small ghost w3-dim-add" @click="addDimension(axis)">+ 维度</button>
      </template>
    </details>

    <hr class="rule" />
    <div class="grid3 w3-matrix-params">
      <label class="w3-check">
        <input type="checkbox" :checked="matrix.showSector !== false" @change="setShowSector" />
        显示扇面
      </label>
      <label class="field">
        <span>带宽 w ({{ matrix.sectorWidth }})</span>
        <input type="range" min="0.5" max="3" step="0.1" :value="matrix.sectorWidth" @input="setSectorWidth" @change="setSectorWidth" />
      </label>
      <p class="hint">
        最优 = 第一象限（切分线内）∩ 均衡带 |合意性−可实施性| ≤ w
        <template v-if="suggestedWidth != null">· 按当前评分分布，参考带宽 {{ suggestedWidth }}</template>
        <template v-else-if="cutsMissing">· 某一轴上所有候选得分相同，切分线无法自动推导，象限不可用；要保留哪些卖点请用下方「入选」勾选钉住</template>
      </p>
    </div>

    <section class="plate">
      <span class="plate-label">F8 · PLUMB SCATTER · 客户合意性 × 企业可实施性</span>
      <W3MatrixChart
        :points="points"
        :cuts="cuts"
        :x-cut="cuts.xCut"
        :y-cut="cuts.yCut"
        :show-sector="matrix.showSector !== false"
        :sector-width="matrix.sectorWidth"
        @select="onChartSelect"
      />
    </section>

    <h5>卖点排名</h5>
    <div class="table-wrap">
      <table class="data w3-ranking-table">
        <thead>
          <tr>
            <th>#</th><th>卖点</th><th>场景</th><th>合意性</th><th>可实施性</th><th>象限</th><th>扇面</th><th>入选</th><th>如何进入最优</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(point, index) in sortedPoints" :key="point.id">
            <td>{{ index + 1 }}</td>
            <td class="w3-ranking-name">{{ point.name }}</td>
            <td class="hint">{{ scenarioName(point) }}</td>
            <td class="mono">{{ point.y.toFixed(2) }}</td>
            <td class="mono">{{ point.x.toFixed(2) }}</td>
            <td><span class="tag" :class="{ maroon: quadrant(point) === '明星' }">{{ quadrant(point) }}</span></td>
            <td>
              <span v-if="matrix.showSector !== false" class="tag" :class="{ soft: inside(point) }">{{ inside(point) ? '扇面内' : '外' }}</span>
              <span v-else class="muted">—</span>
            </td>
            <td>
              <label class="w3-check w3-inline-check">
                <input type="checkbox" :checked="!!point.selected" @change="onRowSelect(point, $event)" />
              </label>
              <button v-if="manualIds.has(point.id)" type="button" class="w3-manual-mark"
                :title="manualTitle(point)"
                @click.stop="unpinManual(point.id)">{{ point.selected ? '手动' : '手动排除' }}</button>
            </td>
            <td class="hint">{{ suggestion(point) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="manualIds.size" class="hint w3-manual-hint">
      其中 {{ manualIds.size }} 行是手动入选：扇面与切线调整不会改动它们；点击「手动」或取消勾选即可恢复自动推导。
    </p>

    <template v-if="outside.length">
      <hr class="rule" />
      <h5>迁移路径（扇面外卖点）</h5>
      <W3MatrixMigrationAi :outside="outside" />
      <div v-for="analysis in analyses" :key="analysis.candidateId" class="card w3-migration-card">
        <div class="w3-migration-name">{{ analysisName(analysis.candidateId) }}</div>
        <p>{{ analysis.diagnosis }}</p>
        <div v-for="(action, index) in analysis.actions || []" :key="index" class="w3-migration-action">
          {{ index + 1 }}. {{ action }}
        </div>
        <p v-if="analysis.targetScores" class="hint">
          目标分数：合意性 {{ analysis.targetScores.desirability || '—' }} / 可实施性 {{ analysis.targetScores.implementability || '—' }}
        </p>
      </div>
    </template>
  </div>
</template>
