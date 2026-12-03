<script setup>
import { computed, nextTick, ref } from 'vue'
import W1PersonaCard from './W1PersonaCard.vue'
import { useWork1Store } from '../../stores/work1'

const store = useWork1Store()
const root = ref(null)
const openPersona = ref(null)
const pendingOpenId = ref(null)

const scenarios = computed(() => Array.isArray(store.data.scenarios) ? store.data.scenarios : [])
const personas = computed(() => Array.isArray(store.data.personas) ? store.data.personas : [])

const benefitFields = [
  ['usage', '使用价值：功能/性能/解决的问题'],
  ['service', '服务价值：售后/咨询/配送/维修'],
  ['staff', '人员价值：服务人员专业度与态度'],
  ['image', '形象价值：身份认同/心理满足'],
]

const costFields = [
  ['monetary', '货币成本：直接花费'],
  ['time', '时间成本：选购/等待/学习'],
  ['energy', '精力成本：挑选/对比/手续'],
  ['psychic', '心理成本：担心/焦虑/顾虑'],
]

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function setScenarioField(index, key, event) {
  store.setScenarioField(index, key, event.target.value)
}

function setMatrixField(index, group, key, event) {
  store.setScenarioMatrixField(index, group, key, event.target.value)
}

function togglePersona(index, personaId, event) {
  if (event.target.checked) store.toggleScenarioPersona(index, personaId)
  else if (scenarios.value[index]?.personaIds?.includes(personaId)) store.toggleScenarioPersona(index, personaId)
  notifyChange()
}

function addScenario() {
  store.addScenario()
  notifyChange()
}

function addPersona() {
  const index = store.addPersona()
  const persona = store.data.personas[index]
  openPersona.value = index
  pendingOpenId.value = persona?.id || null
  notifyChange()
  nextTick(() => {
    pendingOpenId.value = null
  })
}

function openGenerator() {
  if (typeof window.Work1?.openPersonaGenerator === 'function') window.Work1.openPersonaGenerator()
}

function removeScenario(index, event) {
  if (typeof window.Work1?.removeScenario === 'function') window.Work1.removeScenario(index, event.currentTarget)
}

function removePersona(index, event) {
  if (typeof window.Work1?.removePersona === 'function') window.Work1.removePersona(index, event.currentTarget)
}

function scenarioDeleteLabel(scenario, index) {
  if (typeof window.Interaction?.deleteLabel === 'function') {
    return window.Interaction.deleteLabel('场景', scenario.name, index, scenarios.value)
  }
  return `删除场景：${scenario.name || `第 ${index + 1} 项`}`
}

function scenarioBinIcons(index) {
  return window.Work1?.binScenarioIcons?.(`sc${index}`) || ''
}

function onPersonaToggle(index, open) {
  if (open) openPersona.value = index
  else if (openPersona.value === index) openPersona.value = null
}
</script>

<template>
  <div ref="root" class="w1-personas-step">
    <section class="scenario-section">
      <div class="scenario-head-row">
        <h3>场景级客户感知价值矩阵</h3>
        <button class="primary persona-generate-btn" type="button" @click="openGenerator">
          <span class="pgb-text">
            <span class="pgb-title">一键生成使用场景和用户画像</span>
            <span class="pgb-sub">基于 SBU 与已有画像，一次生成场景、画像与 4×4 感知价值矩阵</span>
          </span>
          <span class="pgb-arrow" aria-hidden="true">→</span>
        </button>
      </div>
      <p class="muted scenario-lede">
        客户感知价值 = 总利益（使用/服务/人员/形象）− 总成本（货币/时间/精力/心理）。按场景拆分（建议 2-4 个），每张矩阵勾选关联画像，并定位决定性短板（信任 / 易用 / 规模化成本）。
      </p>

      <div class="scenario-list">
        <article v-for="(scenario, index) in scenarios" :key="scenario.id || index" class="scenario-card">
          <div class="scenario-head">
            <input
              class="scenario-name"
              type="text"
              :value="scenario.name || ''"
              placeholder="场景名（如：自用购买 / 送礼 / 复购）"
              @input="setScenarioField(index, 'name', $event)"
            >
            <button
              class="bin-button scenario-remove"
              type="button"
              :aria-label="scenarioDeleteLabel(scenario, index)"
              :data-tooltip="scenarioDeleteLabel(scenario, index)"
              @click="removeScenario(index, $event)"
            >
              <span class="bin-icons" aria-hidden="true" v-html="scenarioBinIcons(index)"></span>
            </button>
          </div>

          <div v-if="personas.length" class="scenario-personas">
            <span class="mono scenario-personas-label">关联画像</span>
            <label
              v-for="(persona, personaIndex) in personas"
              :key="persona.id || personaIndex"
              :title="persona.name || `P${personaIndex + 1}`"
              class="scenario-persona-check"
            >
              <input
                type="checkbox"
                :checked="(scenario.personaIds || []).includes(persona.id)"
                @change="togglePersona(index, persona.id, $event)"
              >
              <span>画像 #{{ personaIndex + 1 }}</span>
            </label>
          </div>

          <div class="grid2 scenario-matrix-grid">
            <div class="scenario-bloc scenario-benefits">
              <h4>总利益</h4>
              <label v-for="[key, placeholder] in benefitFields" :key="key" class="scenario-cell">
                <textarea
                  rows="1"
                  :value="scenario.benefits?.[key] || ''"
                  :placeholder="placeholder"
                  @input="setMatrixField(index, 'benefits', key, $event)"
                ></textarea>
              </label>
            </div>
            <div class="scenario-bloc scenario-costs">
              <h4>总成本</h4>
              <label v-for="[key, placeholder] in costFields" :key="key" class="scenario-cell">
                <textarea
                  rows="1"
                  :value="scenario.costs?.[key] || ''"
                  :placeholder="placeholder"
                  @input="setMatrixField(index, 'costs', key, $event)"
                ></textarea>
              </label>
            </div>
          </div>

          <label class="scenario-field">
            <span>顾客价值锚点（客户真正用什么标尺评判，不是企业自评）</span>
            <input
              type="text"
              :value="scenario.anchor || ''"
              placeholder="如：送礼是否有面子、产地是否可信"
              @input="setScenarioField(index, 'anchor', $event)"
            >
          </label>
          <label class="scenario-field">
            <span>决定性短板（信任 / 易用 / 规模化成本 中是哪个，一句话说明）</span>
            <input
              type="text"
              :value="scenario.decisiveGap || ''"
              placeholder="如：信任——客户无法验证产地真伪"
              @input="setScenarioField(index, 'decisiveGap', $event)"
            >
          </label>
        </article>
      </div>

      <div class="ai-actions">
        <button class="ghost scenario-add" type="button" @click="addScenario">+ 添加场景</button>
      </div>
    </section>

    <hr class="rule">

    <section class="persona-section">
      <h3>客户画像</h3>
      <div id="personaList" class="persona-mosaic" :class="{ 'has-open': openPersona != null }">
        <div
          v-for="(persona, index) in personas"
          :key="persona.id || index"
          class="w1-persona-cell"
          :class="{ 'is-open': openPersona === index }"
        >
          <W1PersonaCard
            :persona-id="persona.id || ''"
            :index="index"
            :default-open="pendingOpenId != null && pendingOpenId === persona.id"
            @toggle="onPersonaToggle(index, $event)"
          />
        </div>
      </div>
      <div class="row persona-add-row">
        <button class="persona-add-btn" type="button" @click="addPersona">
          <span class="pa-text">添加画像</span>
          <span class="pa-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" height="24" width="24" xmlns="http://www.w3.org/2000/svg"></svg>
            <span class="pa-plus">+</span>
          </span>
        </button>
      </div>
    </section>
  </div>
</template>
