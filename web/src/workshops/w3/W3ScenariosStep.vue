<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DeleteBinButton from '../../components/DeleteBinButton.vue'
import { useAppStore } from '../../stores/app'
import { useWork3Store } from '../../stores/work3'
import W3ScenariosAi from './W3ScenariosAi.vue'

const store = useWork3Store()
const appStore = useAppStore()
const router = useRouter()
const route = useRoute()
const root = ref(null)
const data = computed(() => store.data)
const context = computed(() => data.value.context || {})
const scenarios = computed(() => data.value.scenarios || [])
const personas = computed(() => context.value.personas || [])
const tier2Names = computed(() =>
  (context.value.tier2 || []).map(item => item.name).filter(Boolean).join('、') || '—')
const tier1Reason = computed(() => (context.value.targetMarketReason || '').slice(0, 60))
const missingTier1 = computed(() => !context.value.tier1)
// Demo cases are read-only: hide the "去修改" affordances (and the missing
// tier-1 warning) because they would point at edits the user cannot make.
const inDemo = computed(() => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
})

const NEEDS = [
  { key: 'pain', label: '痛点真实度' },
  { key: 'willingness', label: '支付意愿' },
  { key: 'frequency', label: '决策频率' },
]

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

/* Jump to an upstream step by writing the position query only. The push adds
   a browser history entry; afterEach → handleRouteQuery → applyRouteQuery then
   performs the actual work/step switch. */
function jumpTo(work, step) {
  const navigation = router?.push?.({
    query: { ...route.query, w: String(work), s: String(step) },
  })
  if (navigation && typeof navigation.catch === 'function') navigation.catch(() => {})
}

function onName(index, event) {
  store.setScenarioField(index, 'name', event.target.value)
  notifyChange()
}

function onDescription(index, event) {
  store.setScenarioField(index, 'description', event.target.value)
}

function onNeed(index, key, event) {
  store.setNeedStrength(index, key, event.target.value)
  notifyChange()
}

function onSelected(index, event) {
  store.setScenarioSelected(index, event.target.checked)
  notifyChange()
}

function isLinked(scenario, personaId) {
  return (scenario.personaIds || []).includes(personaId)
}

function togglePersona(index, personaId) {
  store.togglePersona(index, personaId)
  notifyChange()
}

function addScenario() {
  store.addScenario()
  notifyChange()
}

function removeScenario(index, event) {
  window.Work3?.removeScenario?.(index, event?.currentTarget)
}

function deleteLabel(scenario, index) {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('场景', scenario?.name || '', index, scenarios.value, item => item.name)
  }
  return '删除场景：' + (String(scenario?.name || '').trim() || `第 ${index + 1} 项`)
}
</script>

<template>
  <div ref="root" class="w3-scenarios">
    <section class="w3-context-card">
      <div class="w3-context-tools" aria-hidden="true">
        <span class="w3-context-dot w3-context-dot--red"></span>
        <span class="w3-context-dot w3-context-dot--yellow"></span>
        <span class="w3-context-dot w3-context-dot--green"></span>
      </div>
      <div class="w3-context-body">
        <span class="w3-context-kicker">UPSTREAM CONTEXT</span>
        <div class="grid3 w3-context-grid">
          <div class="w3-context-cell">
            <div class="hint">SBU</div>
            <div class="w3-context-value">{{ context.sbuName || '—' }}</div>
            <div class="hint">{{ context.sbuOneLine }}</div>
          </div>
          <div class="w3-context-cell">
            <div class="hint">主战场（TIER1）</div>
            <div class="w3-context-value">
              {{ context.tier1 ? (context.tier1.name || '未命名') : (inDemo ? '— 未设置' : '— 请在 Work 2 完成') }}
            </div>
            <div class="hint">{{ tier1Reason }}</div>
            <button
              v-if="missingTier1 && !inDemo"
              type="button"
              class="ghost small"
              @click="jumpTo(2, 'decision')"
            >去修改 →</button>
          </div>
          <div class="w3-context-cell">
            <div class="hint">观察市场（TIER2）</div>
            <div class="mono w3-context-mono">{{ tier2Names }}</div>
          </div>
          <div class="w3-context-cell">
            <div class="hint">客户画像</div>
            <div class="mono w3-context-mono">{{ personas.length }} 位</div>
            <button v-if="!inDemo" type="button" class="ghost small" @click="jumpTo(1, 'personas')">去修改 →</button>
          </div>
          <div class="w3-context-cell">
            <div class="hint">合成调研</div>
            <div class="mono w3-context-mono">
              {{ context.hasSurvey ? '已完成' : '未完成（评分将用 AI 直评）' }}
            </div>
            <button v-if="!inDemo" type="button" class="ghost small" @click="jumpTo(1, 'survey')">去修改 →</button>
          </div>
        </div>
      </div>
    </section>

    <div v-if="missingTier1 && !inDemo" class="warning">
      尚未读取 Work 2 主战场。请先去 Work 2 完成矩阵选择（或旧版"选择目标市场"）。
    </div>

    <W3ScenariosAi />

    <div class="w3-scenario-list">
      <section
        v-for="(scenario, index) in scenarios"
        :key="scenario.id"
        class="card w3-scenario"
        :class="{ selected: scenario.selected }"
      >
        <div class="w3-scenario-head">
          <input
            class="w3-scenario-name"
            :value="scenario.name"
            placeholder="场景名（≤12 字）"
            @input="onName(index, $event)"
          />
          <label class="ai-settings-check">
            <input
              type="checkbox"
              :checked="scenario.selected"
              @change="onSelected(index, $event)"
            />
            主战场
          </label>
          <DeleteBinButton
            :label="deleteLabel(scenario, index)"
            @trigger="removeScenario(index, $event)"
          />
        </div>
        <textarea
          class="w3-scenario-desc"
          rows="2"
          placeholder="描述：客群 / 规模 / 痛点命中 / 竞品空档"
          :value="scenario.description"
          @input="onDescription(index, $event)"
        ></textarea>
        <div class="grid3 w3-scenario-needs">
          <label v-for="dim in NEEDS" :key="dim.key" class="field">
            <span>{{ dim.label }} {{ scenario.needStrength[dim.key] }}</span>
            <input
              type="range"
              min="1"
              max="10"
              :value="scenario.needStrength[dim.key]"
              @change="onNeed(index, dim.key, $event)"
            />
          </label>
        </div>
        <div class="hint w3-scenario-persona-label">关联画像（点击选择）</div>
        <div class="chip-row w3-scenario-personas">
          <span
            v-for="persona in personas"
            :key="persona.id"
            class="chip"
            :class="{ maroon: isLinked(scenario, persona.id), 'is-on': isLinked(scenario, persona.id) }"
            role="button"
            tabindex="0"
            :aria-pressed="isLinked(scenario, persona.id) ? 'true' : 'false'"
            @click="togglePersona(index, persona.id)"
            @keydown.enter.prevent="togglePersona(index, persona.id)"
            @keydown.space.prevent="togglePersona(index, persona.id)"
          >{{ persona.name }}</span>
        </div>
      </section>
    </div>

    <button type="button" class="w3-scenario-add" @click="addScenario">+ 添加场景</button>
  </div>
</template>
