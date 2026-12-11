<script setup>
import { computed, ref } from 'vue'
import { DeleteBinButton, MacWindow, SelectMenu } from '../../components/controls'
import { useWork2Store } from '../../stores/work2'
import W2DecisionAi from './W2DecisionAi.vue'
import W2MatrixChart from './W2MatrixChart.vue'

const store = useWork2Store()
const root = ref(null)
const data = computed(() => store.data)
const markets = computed(() => data.value.retained || [])
const points = computed(() => {
  void store.revision
  return store.computeMatrix()
})
const cuts = computed(() => {
  void store.revision
  return store.matrixCuts()
})
const scoredPoints = computed(() => points.value.filter(point => point.x != null && point.y != null))
/* 有 ≥2 个可定位市场却拿不到切分线 = 某一轴上分数全相同（退化轴）：
   中点就是点自身的坐标，>= 平局会把全部市场判成明星，所以不给自动切线。 */
const degenerateAxis = computed(() =>
  scoredPoints.value.length >= 2 && (cuts.value.xCut == null || cuts.value.yCut == null))
const starMarkets = computed(() => scoredPoints.value.filter(point => window.Work2?.quadrant?.(point.x, point.y) === '明星'))
const verdictText = computed(() => {
  if (!scoredPoints.value.length) {
    return '尚无有效评分：矩阵中没有可定位的市场，矩阵结论不可用；请先回 2.2 完成市场评分。'
  }
  if (degenerateAxis.value) {
    return '某一轴上所有市场得分相同：切分线无法自动推导，矩阵不分象限。请手填 X / Y 轴切分线，或直接在三档决策卡里写明取舍。'
  }
  const stars = starMarkets.value
  if (!stars.length) {
    return '当前无明星市场（双高象限空缺）：tier1 主战场是战略取舍而非矩阵结论，请让理由说明取舍。'
  }
  const names = stars.map(point => point.name || '未命名').join('、')
  return `明星市场：${names}。主战场优先从明星市场中选择；若另选市场，理由需说明取舍。`
})
const tier1Options = computed(() => [
  { value: '', label: '— 必选 —' },
  ...markets.value.map(market => ({ value: market.id, label: market.name || '未命名' })),
])

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function quadrant(point) {
  return window.Work2?.quadrant?.(point.x, point.y) || '—'
}

function fmtCoord(value) {
  return value == null ? '—' : value.toFixed(2)
}

function selectTier1(value) {
  // demo 只读锁只覆盖表单控件；矩阵散点是 SVG 点击，必须自行守卫。
  if (inDemo.value) return
  if (value) {
    store.setTier1(value)
    notifyChange()
  }
}

function toggleTier(tier, marketId, event) {
  store.toggleTierMarket(tier, marketId, event.target.checked)
  notifyChange()
}

function addMilestone() {
  store.addMilestone()
  notifyChange()
}

function addObservation() {
  store.addObservationMetric()
  notifyChange()
}

function deleteLabel(type, name, index, list) {
  if (typeof window.Interaction?.deleteLabel === 'function') {
    return window.Interaction.deleteLabel(type, name, index, list)
  }
  return '删除' + type + '：' + (String(name || '').trim() || `第 ${index + 1} 项`)
}

function removeMilestone(index) {
  store.removeMilestone(index)
  notifyChange()
}

function removeObservation(index) {
  store.removeObservationMetric(index)
  notifyChange()
}
</script>

<template>
  <div ref="root" class="w2-decision">
    <div v-if="!points.length" class="w2-warning">请先完成候选市场与评分。</div>
    <MacWindow v-else-if="points.length >= 2" class="w2-verdict-card">
      <template #meta>自动推导 · 随切分线更新</template>
      <div class="w2-verdict-body">
        <div class="w2-verdict-head">
          <span class="w2-verdict-kicker">矩阵结论 · MATRIX VERDICT</span>
        </div>
        <p class="w2-verdict">{{ verdictText }}</p>
        <div class="w2-verdict-foot">供三档决策卡 / 策划书引用</div>
      </div>
    </MacWindow>

    <W2DecisionAi />

    <section v-if="points.length" class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">M</span>
        <h3>吸引力 × 竞争力矩阵</h3>
        <span class="sbu-card-meta">F8 · PLUMB SCATTER</span>
      </div>
      <W2MatrixChart
        v-if="scoredPoints.length"
        :points="scoredPoints"
        :cuts="cuts"
        :selected-id="data.decision.tier1.marketId || ''"
        @select="selectTier1"
      />
      <div v-else class="w2-warning">尚无有效评分，散点图暂不显示；请回 2.2 完成市场评分。</div>
      <div class="w2-matrix-fields">
        <label class="w2-field">
          <span>X 轴切分线 · 留空=自动</span>
          <input
            class="sbu-input"
            data-w2="matrix-x"
            type="number"
            min="0"
            max="10"
            step="0.1"
            :value="data.matrix.xCut ?? ''"
            @change="store.setMatrixField('xCut', $event.target.value)"
          />
        </label>
        <label class="w2-field">
          <span>Y 轴切分线 · 留空=自动</span>
          <input
            class="sbu-input"
            type="number"
            min="0"
            max="10"
            step="0.1"
            :value="data.matrix.yCut ?? ''"
            @change="store.setMatrixField('yCut', $event.target.value)"
          />
        </label>
        <label class="w2-field">
          <span>矩阵备注</span>
          <input
            class="sbu-input"
            data-w2="matrix-notes"
            :value="data.matrix.notes || ''"
            @input="store.setMatrixField('notes', $event.target.value)"
          />
        </label>
      </div>
      <div v-if="data.decision.cutsChanged && Object.keys(data.decision.explanations || {}).length" class="w2-warning">
        矩阵口径已变，AI 解释可能过期——可点上方按钮重新生成。
      </div>
      <p v-if="degenerateAxis" class="hint">
        某一轴上所有市场得分相同，「留空=自动」推不出切分线；需要象限判定就手填 X / Y 轴切分线。
      </p>
    </section>

    <section v-if="points.length" class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">R</span>
        <h3>排名</h3>
        <span class="sbu-card-meta">{{ points.length }} 个保留市场</span>
      </div>
      <div class="table-wrap">
        <table class="data w2-table">
          <thead>
            <tr><th>#</th><th>市场</th><th>吸引力</th><th>竞争力</th><th>象限</th><th>解释</th></tr>
          </thead>
          <tbody>
            <tr
              v-for="(point, index) in points.slice().sort((a, b) => ((b.x ?? 0) + (b.y ?? 0)) - ((a.x ?? 0) + (a.y ?? 0)))"
              :key="point.id"
              data-w2="ranking-row"
            >
              <td>{{ index + 1 }}</td>
              <td>
                {{ point.name }}
                <span v-if="point.id === data.decision.tier1.marketId" class="w2-star-tag">主战场</span>
              </td>
              <td class="mono">{{ fmtCoord(point.y) }}</td>
              <td class="mono">{{ fmtCoord(point.x) }}</td>
              <td><span class="w2-tag">{{ quadrant(point) }}</span></td>
              <td class="w2-explanation">{{ data.decision.explanations?.[point.name] || '' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="points.length" class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">T</span>
        <h3>三档决策卡</h3>
        <span class="sbu-card-meta">主战场 / 观察期 / 暂时放弃</span>
      </div>
      <div class="w2-tier-stack">
        <article class="w2-tier-card w2-tier-card--primary">
          <span class="w2-tier-kicker">TIER 1 · 主战场</span>
          <div class="w2-tier-top">
            <div class="w2-field">
              <span>主战场市场</span>
              <SelectMenu
                data-w2="tier1-select"
                :options="tier1Options"
                :initial-value="data.decision.tier1.marketId || ''"
                aria-label="主战场"
                :on-select="selectTier1"
              />
            </div>
            <label class="w2-field">
              <span>资源占比 %</span>
              <input
                class="sbu-input"
                data-w2="tier1-resources"
                type="number"
                min="0"
                max="100"
                :value="data.decision.tier1.resourcesPct"
                @input="store.setDecisionField('tier1', 'resourcesPct', $event.target.value)"
              />
            </label>
          </div>
          <label class="w2-field">
            <span>为什么选它</span>
            <textarea
              class="sbu-textarea"
              data-w2="tier1-rationale"
              rows="3"
              :value="data.decision.tier1.rationale || ''"
              @input="store.setDecisionField('tier1', 'rationale', $event.target.value)"
            ></textarea>
          </label>
          <div class="w2-field">
            <span>6 个月里程碑</span>
            <div v-for="(milestone, index) in data.decision.tier1.milestones" :key="index" class="w2-inline-row">
              <input class="sbu-input" :value="milestone" @input="store.setMilestone(index, $event.target.value)" />
              <DeleteBinButton
                small
                :label="deleteLabel('里程碑', milestone, index, data.decision.tier1.milestones)"
                @trigger="removeMilestone(index)"
              />
            </div>
            <button type="button" class="w2-btn w2-btn--small" data-w2="add-milestone" @click="addMilestone">添加里程碑</button>
          </div>
          <label class="w2-field">
            <span>触发再评估条件</span>
            <input class="sbu-input" :value="data.decision.tier1.reEvalTrigger" @input="store.setDecisionField('tier1', 'reEvalTrigger', $event.target.value)" />
          </label>
        </article>

        <div class="w2-tier-subgrid">
          <article v-for="tier in ['tier2', 'tier3']" :key="tier" class="w2-tier-card">
            <span class="w2-tier-kicker">{{ tier === 'tier2' ? 'TIER 2 · 观察期' : 'TIER 3 · 暂时放弃' }}</span>
            <div class="w2-check-list">
              <label v-for="market in markets.filter(item => item.id !== data.decision.tier1.marketId)" :key="market.id" class="w2-check">
                <input
                  type="checkbox"
                  :checked="(data.decision[tier].marketIds || []).includes(market.id)"
                  @change="toggleTier(tier, market.id, $event)"
                />
                <span>{{ market.name || '未命名' }}</span>
              </label>
            </div>
            <template v-if="tier === 'tier2'">
              <div class="w2-field">
                <span>观察指标</span>
                <div v-for="(metric, index) in data.decision.tier2.observationMetrics" :key="index" class="w2-inline-row">
                  <input class="sbu-input" :value="metric" @input="store.setObservationMetric(index, $event.target.value)" />
                  <DeleteBinButton
                    small
                    :label="deleteLabel('观察指标', metric, index, data.decision.tier2.observationMetrics)"
                    @trigger="removeObservation(index)"
                  />
                </div>
                <button type="button" class="w2-btn w2-btn--small" data-w2="add-observation" @click="addObservation">添加观察指标</button>
              </div>
            </template>
            <label class="w2-field">
              <span>触发再评估条件</span>
              <input class="sbu-input" :value="data.decision[tier].reEvalTrigger" @input="store.setDecisionField(tier, 'reEvalTrigger', $event.target.value)" />
            </label>
          </article>
        </div>
      </div>
    </section>
  </div>
</template>
