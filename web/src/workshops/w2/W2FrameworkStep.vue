<script setup>
import { computed, reactive, ref } from 'vue'
import { DeleteBinButton } from '../../components/controls'
import { useWork2Store } from '../../stores/work2'
import W2FrameworkAi from './W2FrameworkAi.vue'
import W2DelphiPanel from './W2DelphiPanel.vue'

const store = useWork2Store()
const root = ref(null)
const fillHosts = reactive({})

const data = computed(() => store.data)
const maxCats = computed(() => Number(window.Work2?.MAX_CATS) || 4)
const maxInds = computed(() => Number(window.Work2?.MAX_INDS) || 2)
const axes = [
  { key: 'attractiveness', label: '市场吸引力' },
  { key: 'competitiveness', label: '业务竞争力' },
]
const rubricFields = [
  { key: 'high', label: '高分锚点 (8-10)' },
  { key: 'mid', label: '中分锚点 (4-7)' },
  { key: 'low', label: '低分锚点 (0-3)' },
]

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function setFillHost(axis, node) {
  if (node) fillHosts[axis] = node
  else delete fillHosts[axis]
}

function deleteLabel(type, name, index, list) {
  if (typeof window.Interaction?.deleteLabel === 'function') {
    return window.Interaction.deleteLabel(type, name, index, list)
  }
  return '删除' + type + '：' + (String(name || '').trim() || `第 ${index + 1} 项`)
}

function effectiveWeight(axis, category, indicator) {
  const rows = data.value[axis]?.categories || []
  let total = 0
  let selected = 0
  rows.forEach(cat => {
    ;(cat.indicators || []).forEach(ind => {
      const weight = (Number(cat.weight) || 0) * (Number(ind.weight) || 0)
      total += weight
      if (cat === category && ind === indicator) selected += weight
    })
  })
  return total > 0 ? selected / total : 0
}

function percent(value) {
  return Math.round((Number(value) || 0) * 100) + '%'
}

function addCandidate() {
  store.addCandidate()
  notifyChange()
}

function addCriterion() {
  store.addCriterion()
  notifyChange()
}

function addRetained() {
  store.addRetained()
  notifyChange()
}

function addCategory(axis) {
  store.addAxisCategory(axis)
  notifyChange()
}

function addIndicator(axis, categoryIndex) {
  store.addIndicator(axis, categoryIndex)
  notifyChange()
}

async function removeCandidate(index, event) {
  await store.removeCandidate(index, event.currentTarget)
  notifyChange()
}

async function removeCriterion(index, event) {
  await store.removeCriterion(index, event.currentTarget)
  notifyChange()
}

async function removeRetained(index, event) {
  await store.removeRetained(index, event.currentTarget)
  notifyChange()
}

async function removeCategory(axis, index, event) {
  await store.removeAxisCategory(axis, index, event.currentTarget)
  notifyChange()
}

async function removeIndicator(axis, categoryIndex, indicatorIndex, event) {
  await store.removeIndicator(axis, categoryIndex, indicatorIndex, event.currentTarget)
  notifyChange()
}

function fillMissing(axis, event) {
  const host = fillHosts[axis]
  window.Work2?.fillMissingCats?.(axis, event.currentTarget, host)
}

function restoreAxis(axis, event) {
  window.Work2?.restoreAxisTemplate?.(axis, event.currentTarget)
}

/* 恢复按钮是可图标化的动作：aria-label + 应用内 data-tooltip（不用原生 title 的白框）。
   禁用态（已是默认模板）走原生 title —— InteractionOverlay 对 disabled 元素不弹 tip。 */
function restoreLabel(axis) {
  return isDefaultTemplate(axis.key)
    ? '本轴已经是默认 4×2 模板，无需恢复'
    : `恢复${axis.label}默认模板`
}

/* 读 data.value 而不是 state，Vue 才能追踪指标增删改名并刷新禁用态。 */
function isDefaultTemplate(axis) {
  return !!window.Work2?.categoriesMatchTemplate?.(axis, data.value?.[axis]?.categories || [])
}

function missingLabel(axis) {
  const missing = window.Work2?.missingTemplateCats?.(axis) || []
  return missing.length
    ? 'AI 补齐一级：' + missing.map(item => item[0]).join(' / ')
    : 'AI 补齐缺失的一级'
}
</script>

<template>
  <div ref="root" class="w2-framework">
    <W2FrameworkAi />

    <section class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">01</span>
        <h3>候选市场清单</h3>
        <span class="sbu-card-meta">5-10 个</span>
      </div>
      <div class="table-wrap">
        <table class="data w2-table">
          <thead>
            <tr>
              <th style="width:24%">市场</th>
              <th>入选理由（需求 / 规模 / 趋势）</th>
              <th style="width:52px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(candidate, index) in data.candidates" :key="candidate.id || index" data-w2="candidate">
              <td>
                <input
                  class="sbu-input"
                  data-w2="candidate-name"
                  :value="candidate.name || ''"
                  placeholder="如：德国"
                  @input="store.setCandidateField(index, 'name', $event.target.value)"
                />
              </td>
              <td>
                <input
                  class="sbu-input"
                  :value="candidate.reason || ''"
                  placeholder="1 句，含需求 / 规模 / 趋势之一"
                  @input="store.setCandidateField(index, 'reason', $event.target.value)"
                />
              </td>
              <td data-delete="candidate">
                <DeleteBinButton
                  small
                  :label="deleteLabel('候选市场', candidate.name, index, data.candidates)"
                  @trigger="removeCandidate(index, $event)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" class="w2-btn w2-btn--add" data-w2="add-candidate" @click="addCandidate">
        添加候选市场
      </button>
    </section>

    <section class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">02</span>
        <h3>筛选标准</h3>
        <span class="sbu-card-meta">3-5 个可观测、可量化</span>
      </div>
      <div class="table-wrap">
        <table class="data w2-table">
          <thead>
            <tr>
              <th>标准（如：Hofstede UAI &gt; 80）</th>
              <th style="width:30%">数据源</th>
              <th style="width:52px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(criterion, index) in data.screening.criteria" :key="criterion.id || index" data-w2="criterion">
              <td>
                <input
                  class="sbu-input"
                  :value="criterion.name || ''"
                  placeholder="写成可淘汰的量化阈值"
                  @input="store.setCriterionField(index, 'name', $event.target.value)"
                />
              </td>
              <td>
                <input
                  class="sbu-input"
                  :value="criterion.source || ''"
                  placeholder="公开数据源"
                  @input="store.setCriterionField(index, 'source', $event.target.value)"
                />
              </td>
              <td data-delete="criterion">
                <DeleteBinButton
                  small
                  :label="deleteLabel('筛选标准', criterion.name, index, data.screening.criteria)"
                  @trigger="removeCriterion(index, $event)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" class="w2-btn w2-btn--add" data-w2="add-criterion" @click="addCriterion">
        添加标准
      </button>
    </section>

    <section class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">03</span>
        <h3>应用筛选 → 保留 3 个市场</h3>
        <span class="sbu-card-meta">{{ data.retained.length }} / 3</span>
      </div>
      <div class="w2-retained-grid">
        <article
          v-for="(market, index) in data.retained"
          :key="market.id || index"
          class="w2-retained-card"
          data-w2="retained-market"
        >
          <div class="w2-retained-head">
            <input
              class="sbu-input w2-market-name"
              :value="market.name || ''"
              placeholder="保留市场"
              @input="store.setRetainedField(index, 'name', $event.target.value)"
            />
            <span class="w2-count">{{ String(index + 1).padStart(2, '0') }}</span>
            <DeleteBinButton
              :label="deleteLabel('保留市场', market.name, index, data.retained)"
              @trigger="removeRetained(index, $event)"
            />
          </div>
          <label class="w2-field">
            <span>地区</span>
            <input class="sbu-input" :value="market.region || ''" @input="store.setRetainedField(index, 'region', $event.target.value)" />
          </label>
          <label class="w2-field">
            <span>人口 / 规模</span>
            <input class="sbu-input" :value="market.population || ''" @input="store.setRetainedField(index, 'population', $event.target.value)" />
          </label>
          <label class="w2-field">
            <span>人均 GDP</span>
            <input class="sbu-input" :value="market.gdpPerCapita || ''" @input="store.setRetainedField(index, 'gdpPerCapita', $event.target.value)" />
          </label>
          <label class="w2-field">
            <span>为什么保留</span>
            <textarea
              class="sbu-textarea"
              rows="2"
              data-w2="retained-reason"
              :value="market.reason || ''"
              @input="store.setRetainedField(index, 'reason', $event.target.value)"
            ></textarea>
          </label>
          <label class="w2-field">
            <span>备注</span>
            <textarea class="sbu-textarea" rows="1" :value="market.notes || ''" @input="store.setRetainedField(index, 'notes', $event.target.value)"></textarea>
          </label>
        </article>
        <button
          v-if="data.retained.length < 3"
          type="button"
          class="w2-empty-market"
          @click="addRetained"
        >
          <span>＋</span>
          手动添加保留市场
        </button>
      </div>
    </section>

    <section class="sbu-card w2-section">
      <div class="sbu-card-head">
        <span class="sbu-card-num">04</span>
        <h3>指标体系</h3>
        <span class="sbu-card-meta">每轴 4×2 · 默认可覆写</span>
      </div>

      <div v-for="axis in axes" :key="axis.key" class="w2-axis">
        <div class="w2-axis-head">
          <div>
            <span class="w2-axis-kicker">{{ axis.key === 'attractiveness' ? 'AXIS A' : 'AXIS C' }}</span>
            <h4>{{ axis.label }}</h4>
          </div>
          <span class="w2-count">{{ data[axis.key].categories.length }} / {{ maxCats }} 个一级</span>
        </div>

        <article
          v-for="(category, categoryIndex) in data[axis.key].categories"
          :key="category.id || categoryIndex"
          class="w2-category"
          data-w2="category"
        >
          <header class="w2-category-head">
            <span class="w2-index">{{ String(categoryIndex + 1).padStart(2, '0') }}</span>
            <input
              class="sbu-input w2-category-name"
              :value="category.name || ''"
              placeholder="一级维度名称"
              @input="store.setAxisCategoryField(axis.key, categoryIndex, 'name', $event.target.value)"
            />
            <label class="w2-weight">
              <span>一级权重</span>
              <input
                type="number"
                min="0"
                max="1"
                step="0.05"
                :value="category.weight ?? 0.25"
                @input="store.setAxisCategoryField(axis.key, categoryIndex, 'weight', $event.target.value)"
              />
            </label>
            <span class="w2-count">{{ (category.indicators || []).length }} 个二级</span>
            <span data-delete="category">
              <DeleteBinButton
                :label="deleteLabel('一级维度', category.name, categoryIndex, data[axis.key].categories)"
                @trigger="removeCategory(axis.key, categoryIndex, $event)"
              />
            </span>
          </header>

          <div
            v-for="(indicator, indicatorIndex) in category.indicators"
            :key="indicator.id || indicatorIndex"
            class="w2-indicator"
            data-w2="indicator"
          >
            <div class="w2-indicator-line">
              <input
                class="sbu-input"
                :value="indicator.name || ''"
                placeholder="二级指标名称"
                @input="store.setIndicatorField(axis.key, categoryIndex, indicatorIndex, 'name', $event.target.value)"
              />
              <span class="w2-eff">有效 {{ percent(effectiveWeight(axis.key, category, indicator)) }}</span>
              <label class="w2-weight">
                <span>二级权重</span>
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.05"
                  :value="indicator.weight ?? 0.5"
                  @input="store.setIndicatorField(axis.key, categoryIndex, indicatorIndex, 'weight', $event.target.value)"
                />
              </label>
              <span data-delete="indicator">
                <DeleteBinButton
                  small
                  :label="deleteLabel('二级指标', indicator.name, indicatorIndex, category.indicators)"
                  @trigger="removeIndicator(axis.key, categoryIndex, indicatorIndex, $event)"
                />
              </span>
            </div>
            <div class="w2-rubric-grid">
              <label v-for="rubric in rubricFields" :key="rubric.key" class="w2-field">
                <span>{{ rubric.label }}</span>
                <textarea
                  class="sbu-textarea"
                  rows="2"
                  data-w2="rubric-high"
                  :value="indicator.rubric?.[rubric.key] || ''"
                  placeholder="写成可观察、可查证的事实"
                  @input="store.setIndicatorField(axis.key, categoryIndex, indicatorIndex, `rubric.${rubric.key}`, $event.target.value)"
                ></textarea>
              </label>
            </div>
          </div>

          <button
            type="button"
            class="w2-btn w2-btn--small"
            data-w2="add-indicator"
            :disabled="(category.indicators || []).length >= maxInds"
            @click="addIndicator(axis.key, categoryIndex)"
          >
            添加二级指标
          </button>
        </article>

        <div class="w2-axis-actions">
          <button
            type="button"
            class="w2-btn"
            data-w2="add-category"
            :disabled="data[axis.key].categories.length >= maxCats"
            @click="addCategory(axis.key)"
          >
            添加一级维度
          </button>
          <div :ref="node => setFillHost(axis.key, node)" class="w2-fill-host">
            <button
              type="button"
              class="w2-btn w2-btn--ghost"
              data-w2="fill-axis"
              @click="fillMissing(axis.key, $event)"
            >
              {{ missingLabel(axis.key) }}
            </button>
          </div>
          <button
            type="button"
            class="w2-btn w2-btn--danger"
            data-w2="restore-axis"
            :disabled="isDefaultTemplate(axis.key)"
            :aria-label="restoreLabel(axis)"
            :data-tooltip="restoreLabel(axis)"
            :title="isDefaultTemplate(axis.key) ? restoreLabel(axis) : null"
            @click="restoreAxis(axis.key, $event)"
          >
            恢复默认 4×2 模板
          </button>
        </div>
      </div>
    </section>

    <W2DelphiPanel />
  </div>
</template>
