<script setup>
import { computed, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'
import W1HundredField from './W1HundredField.vue'
import W1BarChart from './W1BarChart.vue'
import W1AnalysisAiDraft from './W1AnalysisAiDraft.vue'
import W1OpenThemeAi from './W1OpenThemeAi.vue'

/* 1.6 数据分析与回填 — complete Vue slice. Insights and open-theme drafts
   write through Pinia; only score backfill remains a runtime domain service. */
const store = useWork1Store()
const root = ref(null)

const LIKERT5 = ['非常不同意', '不同意', '一般', '同意', '非常同意']
const DOT_COLORS = ['#1a1a1a', '#3a3a3a', '#7a7a7a', '#bababa', '#e0e0e0']

const analysis = computed(() => store.data.analysis || {})
const survey = computed(() => store.data.survey || {})
const responses = computed(() => survey.value.responses || [])
const insights = computed(() => String(analysis.value.insights || ''))
const openThemes = computed(() => analysis.value.openThemes || [])

/* 本步很长（洞察 + 12 张图），顶部给章节跳接；锚点与各 section 的 id 一一对应。
   对照表只在有回填行时渲染，锚点不存在的跳接不给（点了没反应）。 */
const sectionLinks = computed(() => {
  const links = [
    { href: '#sec-dist', label: 'Likert 题项分布' },
    { href: '#sec-means', label: '指标均值排名' },
  ]
  if (backfillRows.value.length) links.push({ href: '#sec-backfill', label: '自评/实测对照' })
  links.push({ href: '#sec-insights', label: '综合洞察' })
  return links
})

function scrollToSection(href) {
  root.value?.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const pad = index => String(index + 1).padStart(2, '0')

function onInsightsInput(event) {
  store.setAnalysisInsights(event.target.value)
}

const likertRows = computed(() => {
  const questions = survey.value.questions || []
  const stats = analysis.value.likertStats || {}
  const rows = []
  questions.forEach(q => {
    if (q.type !== 'likert') return
    const stat = stats[q.id]
    if (!stat) return
    const anchors = Array.isArray(q.anchors) && q.anchors.length === 5 ? q.anchors : LIKERT5
    const n = stat.n || 0
    const pct = value => (n ? Math.round((stat.dist[value] || 0) / n * 100) : 0)
    // Blank statements carry no survey meaning — never chart them (they used
    // to surface as an "未命名" bar until the question was filled or rebuilt).
    const text = String(q.text || '').trim()
    if (!text) return
    rows.push({
      id: q.id,
      text,
      barLabel: text.length > 22 ? text.slice(0, 22) + '…' : text,
      meanValue: Number(stat.mean || 0),
      n,
      // n=0 是「没人答」，不是均值 0：显示「—」并排除出均值排名。
      mean: n ? Number(stat.mean || 0).toFixed(2) : '—',
      sd: n ? Number(stat.sd || 0).toFixed(2) : '—',
      segments: [
        { label: '5 ' + anchors[4], count: pct(4), color: DOT_COLORS[0] },
        { label: '4 ' + anchors[3], count: pct(3), color: DOT_COLORS[1] },
        { label: '3 ' + anchors[2], count: pct(2), color: DOT_COLORS[2] },
        { label: '2 ' + anchors[1], count: pct(1), color: DOT_COLORS[3] },
        { label: '1 ' + anchors[0], count: pct(0), color: DOT_COLORS[4] },
      ],
    })
  })
  return rows
})

/* Derived from the live likert rows (not the stored indicatorMeans): blank
   statements keep their Q-number fallback and the bars always match the stats. */
const meanRows = computed(() => likertRows.value
  .filter(row => row.n > 0)
  .map(row => ({ label: row.barLabel, value: row.meanValue }))
  .sort((x, y) => y.value - x.value))

const backfillRows = computed(() => {
  const dimensions = store.data.metrics?.dimensions || []
  const rows = []
  dimensions.forEach(dim => (dim.secondaries || []).forEach(secondary => {
    if (secondary.selfScore != null || secondary.actual != null) {
      rows.push({
        dim: dim.name || '',
        name: secondary.name || '',
        selfScore: secondary.selfScore,
        actual: secondary.actual,
        actualN: secondary.actualN,
      })
    }
  }))
  const deltaOf = row => (row.actual != null && row.selfScore != null)
    ? row.actual - row.selfScore
    : null
  rows.sort((x, y) => {
    const dx = deltaOf(x)
    const dy = deltaOf(y)
    return (dy == null ? -1 : Math.abs(dy)) - (dx == null ? -1 : Math.abs(dx))
  })
  return rows.map((row, index) => {
    const delta = deltaOf(row)
    return {
      key: index,
      dim: row.dim,
      name: row.name,
      selfScore: row.selfScore == null ? '—' : row.selfScore,
      actualText: row.actual == null
        ? '—'
        : (row.actualN != null && row.actualN < 10 ? String(row.actual) : row.actual.toFixed(1)),
      actualTitle: (row.actual != null && row.actualN != null)
        ? `≈ 李克特 1-5 均值映射至 1-10（n=${row.actualN}）`
        : '实测分由合成调研回填',
      deltaText: delta == null ? '—' : (delta > 0 ? '+' : '') + delta.toFixed(1),
      deltaClass: delta == null ? '' : delta < -1.5 ? 'is-warn' : delta > 1.5 ? 'is-focus' : '',
    }
  })
})

</script>

<template>
  <div ref="root" class="w1-analysis-vue">
    <div v-if="!responses.length" class="warning">尚无调研数据，请先运行合成调研。</div>

    <template v-else>
      <nav class="section-nav" aria-label="本步章节跳转">
        <template v-for="(item, index) in sectionLinks" :key="item.href">
          <span v-if="index" aria-hidden="true"> · </span>
          <a class="sec-jump" :href="item.href" @click.prevent="scrollToSection(item.href)">{{ item.label }}</a>
        </template>
      </nav>

      <section id="sec-insights" class="plate insight-block analysis-insights-card">
        <span class="plate-label">综合洞察 · INSIGHTS · step 6 结论</span>
        <p class="analysis-note">
          把调研数字（题项分布、均值、|Δ| 断点）压成 5-8 条可执行洞察。写满 30 字后，左栏「写了综合洞察」会自动打勾——下方图表是写它时的参考证据。
        </p>
        <textarea
          class="sbu-textarea analysis-insights"
          rows="8"
          :value="insights"
          placeholder="例：
1. 制造能力是强项，多题均值 ≥4.6……
2. 自有品牌认知是核心短板……
……"
          @input="onInsightsInput"
        ></textarea>
        <W1AnalysisAiDraft />
      </section>

      <h3 id="sec-dist">Likert 题项分布</h3>
      <section
        v-for="row in likertRows"
        :key="row.id"
        class="plate analysis-q"
      >
        <span class="plate-label">L14 · HUNDRED FIELD · {{ row.text }}</span>
        <div class="analysis-q-row">
          <W1HundredField :segments="row.segments" />
          <div class="analysis-q-meta">
            <p class="mono">n={{ row.n }} · 均值 {{ row.mean }} · SD {{ row.sd }}</p>
            <p class="analysis-q-text">{{ row.text }}</p>
          </div>
        </div>
      </section>

      <h3 id="sec-means">指标均值排名</h3>
      <section class="plate">
        <span class="plate-label">F5 · TICK ROWS · 指标均值</span>
        <W1BarChart :items="meanRows" />
      </section>

      <template v-if="backfillRows.length">
        <h3 id="sec-backfill">自评/实测对照（按 |Δ| 降序，断点置顶）</h3>
        <section class="plate">
          <span class="plate-label">BACKFILL · 李克特 1-5 映射为 1-10</span>
          <table class="data analysis-table">
            <thead>
              <tr>
                <th>一级指标</th>
                <th>测评点</th>
                <th>自评(1-10)</th>
                <th>实测(1-10)</th>
                <th>Δ(实测−自评)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in backfillRows" :key="row.key">
                <td>{{ row.dim }}</td>
                <td>{{ row.name }}</td>
                <td class="mono">{{ row.selfScore }}</td>
                <td class="mono" :title="row.actualTitle">{{ row.actualText }}</td>
                <td class="analysis-delta" :class="row.deltaClass">{{ row.deltaText }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </template>

      <template v-if="openThemes.length">
        <h3>开放题主题</h3>
        <div class="hallmark-list">
          <article v-for="(theme, index) in openThemes" :key="index" class="hallmark-item">
            <div class="hallmark-num">{{ pad(index) }}</div>
            <div class="hallmark-mid">
              <h4 class="hallmark-headline">{{ theme.question }}</h4>
              <template v-if="theme.themes && theme.themes.length">
                <p v-for="(quote, quoteIndex) in (theme.quotes || []).slice(0, 3)" :key="quoteIndex" class="hallmark-quote">{{ quote }}</p>
              </template>
              <template v-else>
                <p class="hallmark-empty">共 {{ (theme.texts || []).length }} 条文本，尚未生成主题。</p>
                <div class="hallmark-action">
                  <W1OpenThemeAi :theme-index="index" />
                </div>
              </template>
            </div>
            <div class="hallmark-right">
              <span class="hallmark-label">KEY POINTS</span>
              <div v-if="theme.themes && theme.themes.length" class="hallmark-themes">
                <div v-for="(item, itemIndex) in theme.themes" :key="itemIndex" class="hallmark-theme-row">
                  <span class="hallmark-theme-label">{{ item.label }}</span>
                  <span class="hallmark-theme-count">×{{ item.count }}</span>
                </div>
              </div>
              <span v-else class="hallmark-empty">—</span>
            </div>
          </article>
        </div>
      </template>
    </template>
  </div>
</template>
