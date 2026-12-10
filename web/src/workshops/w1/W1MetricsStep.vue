<script setup>
import { computed, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'
import { DeleteBinButton } from '../../components/controls'
import W1MetricsAiDraft from './W1MetricsAiDraft.vue'

/* 1.4 价值体系（CBBE 指标评分）— complete Vue slice. Runtime state stays the
   persistence source: every edit goes through the Pinia work1 actions, while
   delete keeps the runtime cascade service (Work1.removeMetric →
   Interaction.removeItem + survey question cleanup). */
const store = useWork1Store()
const root = ref(null)

const dimensions = computed(() => store.data.metrics?.dimensions || [])
const templates = computed(() => window.Work1?.METRIC_TEMPLATES || [])
const surveyQuestions = computed(() => store.data.survey?.questions || [])

const pad = index => String(index + 1).padStart(2, '0')

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function addDimension() {
  store.addMetricDimension()
  notifyChange()
}

function addSecondary(dimIndex) {
  store.addMetricSecondary(dimIndex)
  notifyChange()
}

function applyTemplate(template) {
  store.applyMetricTemplate(template)
  notifyChange()
}

function onDimensionName(dimIndex, event) {
  store.setMetricDimensionName(dimIndex, event.target.value)
}

function onSecondaryField(dimIndex, secIndex, key, event) {
  store.setMetricSecondaryField(dimIndex, secIndex, key, event.target.value)
}

function onScoreInput(dimIndex, secIndex, event) {
  const value = store.setMetricSelfScore(dimIndex, secIndex, event.target.value)
  event.target.value = value == null ? '' : value
}

function deleteLabel(type, name, index, list) {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel(type, name, index, list)
  }
  const label = String(name || '').trim()
  return '删除' + type + '：' + (label || `第 ${index + 1} 项`)
}

function dimensionDeleteLabel(dim, index) {
  return deleteLabel('一级指标', dim.name, index, dimensions.value)
}

function secondaryDeleteLabel(dim, secondary, index) {
  return deleteLabel('测评点', secondary.name, index, dim.secondaries || [])
}

/* Deletion is the runtime cascade service: it reports impact (linked survey
   questions/answers), clears references and rerenders the step. */
function removeDimension(index, event) {
  window.Work1?.removeMetric?.(index, null, event.currentTarget)
}

function removeSecondary(dimIndex, secIndex, event) {
  window.Work1?.removeMetric?.(dimIndex, secIndex, event.currentTarget)
}

function generateMissingQuestions() {
  window.Work1?.generateMissingQuestions?.()
}

function deltaOf(secondary) {
  return (secondary.actual != null && secondary.selfScore != null)
    ? secondary.actual - secondary.selfScore
    : null
}

function deltaText(secondary) {
  const delta = deltaOf(secondary)
  if (delta == null) return '—'
  return (delta > 0 ? '+' : '') + delta.toFixed(1)
}

function deltaClass(secondary) {
  const delta = deltaOf(secondary)
  if (delta == null) return ''
  if (delta < -1.5) return 'is-warn'
  if (delta > 1.5) return 'is-focus'
  return ''
}

function actualText(secondary) {
  if (secondary.actual == null) return '—'
  return (secondary.actualN != null && secondary.actualN < 10)
    ? String(secondary.actual)
    : secondary.actual.toFixed(1)
}

function actualTitle(secondary) {
  return (secondary.actual != null && secondary.actualN != null)
    ? `≈ 李克特 1-5 均值映射至 1-10（n=${secondary.actualN}）`
    : '实测分由合成调研回填'
}

const issues = computed(() => {
  const dims = dimensions.value
  const list = []
  if (dims.length < 4) list.push('一级指标只有 ' + dims.length + ' 个，建议至少 4 个以覆盖品牌功效与品牌形象。')

  const shortDim = dims.filter(dim => (dim.secondaries || []).length < 3).map(dim => dim.name || '(未命名)')
  if (shortDim.length) list.push('以下一级指标测评点少于 3 个：' + shortDim.join('、'))

  const noMeasure = []
  dims.forEach(dim => (dim.secondaries || []).forEach(s => {
    if (!(s.measure || '').trim()) noMeasure.push(s.name || '(未命名)')
  }))
  if (noMeasure.length) list.push(noMeasure.length + ' 个测评点缺量化口径（无法复核）。')

  const noScore = []
  dims.forEach(dim => (dim.secondaries || []).forEach(s => {
    if (s.selfScore == null) noScore.push(s.name || '(未命名)')
  }))
  if (noScore.length) list.push(noScore.length + ' 个测评点还没打自评分。')

  const qIds = new Set(surveyQuestions.value.map(q => q.sourceIndicatorId).filter(Boolean))
  const noQuestion = []
  dims.forEach(dim => (dim.secondaries || []).forEach(s => {
    if (!qIds.has(s.id)) noQuestion.push(s.name || '(未命名)')
  }))
  if (noQuestion.length) list.push(noQuestion.length + ' 个测评点没有对应调研题，实测分无法回填。')
  return list
})

const missingQuestionCount = computed(() => {
  const qIds = new Set(surveyQuestions.value.map(q => q.sourceIndicatorId).filter(Boolean))
  let count = 0
  dimensions.value.forEach(dim => (dim.secondaries || []).forEach(s => {
    if (!qIds.has(s.id)) count++
  }))
  return count
})

const summaryRows = computed(() => dimensions.value.map(dim => {
  const scores = (dim.secondaries || []).filter(s => s.selfScore != null).map(s => s.selfScore)
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null
  return { id: dim.id, name: dim.name || '(未命名)', avg, n: scores.length }
}))

const summaryNote = computed(() => {
  const withDelta = []
  dimensions.value.forEach(dim => (dim.secondaries || []).forEach(s => {
    if (s.actual != null && s.selfScore != null) withDelta.push(s)
  }))
  if (!withDelta.length) return '尚无实测分——运行 合成调研并完成 分析后，这里会显示回填偏差。'
  withDelta.sort((a, b) => (b.actual - b.selfScore) - (a.actual - a.selfScore))
  const best = withDelta[0]
  const worst = withDelta[withDelta.length - 1]
  return '高估最多（认知断点，优先修）：' + (worst.actual - worst.selfScore).toFixed(1) + '（' + worst.name + '）；低估最多（意外优势，可放大）：+' + (best.actual - best.selfScore).toFixed(1) + '（' + best.name + '）。|Δ|>1.5 为断点阈值。'
})
</script>

<template>
  <div ref="root" class="w1-metrics-vue">
    <W1MetricsAiDraft />

    <section class="metrics-intro">
      <div class="metrics-intro-head">
        <p class="metrics-lead">
          按 CBBE 金字塔搭层级指标：显著性 / 功效 / 形象 / 共鸣。每层恰好 3 个测评点（共 12 个），每个测评点打 1-10 自评分 + 量化口径；调研后回填实测分并对照偏差。
        </p>
        <button type="button" class="metrics-btn metrics-btn--add" @click="addDimension">添加一级指标</button>
      </div>

      <div class="metrics-intro-grid">
        <p><strong>怎么打分：</strong>1-3 = 行业中下游 / 明显短板；4-6 = 行业平均 / 基本达标；7-8 = 行业前列 / 优势；9-10 = 品类标杆 / 难以复制。</p>
        <p><strong>两列分数：</strong>「自评」= 你现在对品牌现状的判断（参考 CBBE 金字塔，越往上层越难得分）；「实测」由调研回填，Δ = 实测 − 自评（n&lt;10 时取整显示，避免小样本伪精度）。</p>
        <p><strong>Δ 怎么看：</strong>Δ 超 −1.5（红）= 高估了，客户认可度低于你的判断 → 认知断点，优先修；Δ 超 +1.5（蓝）= 低估了，客户比你预期的更认可 → 意外优势，可放大。</p>
        <p><strong>量化口径：</strong>每个测评点必须写清「用什么数据衡量」——没有口径的分数无法复核，也无法在调研后对照。</p>
      </div>
    </section>

    <div v-if="!dimensions.length" class="metrics-empty">
      <p>还没有指标体系。点上方「一键生成指标体系」，按 CBBE 4 层（显著性 / 功效 / 形象 / 共鸣）结合你的 SBU、客户画像与场景生成专属测评点，每层 3 个（共 12 个）；也可点选下面的常用模板作为起点。</p>
      <div class="metrics-suggest">
        <button
          v-for="template in templates"
          :key="template.name"
          type="button"
          class="metrics-chip"
          @click="applyTemplate(template)"
        >+ {{ template.name }}</button>
      </div>
    </div>

    <div class="metrics-list">
      <article
        v-for="(dim, dimIndex) in dimensions"
        :key="dim.id || dimIndex"
        class="sbu-card metrics-dim"
      >
        <div class="sbu-card-head metrics-dim-head">
          <span class="sbu-card-num">{{ pad(dimIndex) }}</span>
          <input
            class="sbu-input metrics-dim-name"
            type="text"
            :value="dim.name || ''"
            placeholder="一级指标名称（如：品牌功效·产品）"
            title="把同类测评点归到一个一级指标下，例如「品牌功效·产品」或「品牌形象·知名度」"
            @input="onDimensionName(dimIndex, $event)"
          />
          <span class="sbu-card-meta">{{ (dim.secondaries || []).length }} 个测评点</span>
          <DeleteBinButton
            :label="dimensionDeleteLabel(dim, dimIndex)"
            @trigger="removeDimension(dimIndex, $event)"
          />
        </div>

        <div class="metrics-table-wrap">
          <table class="metrics-table">
            <colgroup>
              <col class="c-name" />
              <col class="c-measure" />
              <col class="c-score" />
              <col class="c-actual" />
              <col class="c-delta" />
              <col class="c-del" />
            </colgroup>
            <thead>
              <tr>
                <th>二级测评点</th>
                <th>量化口径（怎么衡量 / 什么算高分）</th>
                <th>自评 1-10</th>
                <th>实测</th>
                <th>Δ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(secondary, secIndex) in (dim.secondaries || [])" :key="secondary.id || secIndex">
                <td>
                  <input
                    class="sbu-input metrics-cell-input"
                    type="text"
                    :value="secondary.name || ''"
                    placeholder="测评点名称（具体、可感知）"
                    title="写客户能感知的具体点，例如「产地溯源可信度」，不要写「品质好」这种空话"
                    @input="onSecondaryField(dimIndex, secIndex, 'name', $event)"
                  />
                </td>
                <td>
                  <input
                    class="sbu-input metrics-cell-input"
                    type="text"
                    :value="secondary.measure || ''"
                    placeholder="如：NPS / 复购率 / 5分占比"
                    title="这个测评点用什么数据衡量？没有口径的分数无法复核"
                    @input="onSecondaryField(dimIndex, secIndex, 'measure', $event)"
                  />
                </td>
                <td>
                  <input
                    class="sbu-input metrics-score"
                    type="number"
                    min="1"
                    max="10"
                    step="1"
                    :value="secondary.selfScore == null ? '' : secondary.selfScore"
                    placeholder="1-10"
                    title="自评分（1-10）：你现在对品牌现状的主观判断，参考评分标尺"
                    @input="onScoreInput(dimIndex, secIndex, $event)"
                  />
                </td>
                <td class="metrics-actual" :title="actualTitle(secondary)">
                  <span class="mono">{{ actualText(secondary) }}</span>
                </td>
                <td
                  class="metrics-delta"
                  :class="deltaClass(secondary)"
                  title="Δ = 实测 − 自评。Δ<−1.5：高估（认知断点，优先修）；Δ>+1.5：低估（意外优势，可放大）"
                >{{ deltaText(secondary) }}</td>
                <td class="metrics-row-actions">
                  <DeleteBinButton
                    small
                    :label="secondaryDeleteLabel(dim, secondary, secIndex)"
                    @trigger="removeSecondary(dimIndex, secIndex, $event)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="metrics-dim-actions">
          <button type="button" class="metrics-btn metrics-btn--small" @click="addSecondary(dimIndex)">添加测评点</button>
        </div>
      </article>
    </div>

    <div v-if="issues.length" class="metrics-health">
      <strong>待完善：</strong>
      <ul>
        <li v-for="issue in issues" :key="issue">{{ issue }}</li>
      </ul>
      <button
        v-if="missingQuestionCount"
        type="button"
        class="metrics-btn metrics-btn--small"
        @click="generateMissingQuestions"
      >一键生成缺题</button>
    </div>

    <div class="metrics-summary">
      <h4>汇总（整组均分 / 单项）</h4>
      <div class="metrics-summary-grid">
        <div v-for="(row, index) in summaryRows" :key="row.id || ('summary-' + index)" class="metrics-summary-card">
          <div class="metrics-summary-name">{{ row.name }}</div>
          <div class="metrics-summary-avg">{{ row.avg != null ? row.avg.toFixed(1) : '—' }}</div>
          <div class="metrics-summary-n">{{ row.n }} 个自评分</div>
        </div>
      </div>
      <p class="metrics-summary-note">{{ summaryNote }}</p>
    </div>
  </div>
</template>