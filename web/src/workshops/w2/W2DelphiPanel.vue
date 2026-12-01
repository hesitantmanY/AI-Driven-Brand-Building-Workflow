<script setup>
import { computed, ref } from 'vue'
import DeleteBinButton from '../../components/DeleteBinButton.vue'
import { useWork2Store } from '../../stores/work2'
import W2RecruitmentAi from './W2RecruitmentAi.vue'

const store = useWork2Store()
const root = ref(null)
const aiHost = ref(null)
const delphi = computed(() => store.data.delphi)
const perspectives = computed(() => delphi.value.recruitment?.perspectives || [])
const personas = computed(() => delphi.value.personas || [])
const indicators = computed(() => {
  const out = []
  for (const axis of ['attractiveness', 'competitiveness']) {
    ;(store.data[axis]?.categories || []).forEach(category => {
      ;(category.indicators || []).forEach(indicator => {
        out.push({
          ...indicator,
          axis,
          catId: category.id,
          catName: category.name,
          catWeight: category.weight,
        })
      })
    })
  }
  return out
})

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function deleteLabel(index) {
  const name = perspectives.value[index]?.name
  if (typeof window.Interaction?.deleteLabel === 'function') {
    return window.Interaction.deleteLabel('招聘视角', name, index, perspectives.value)
  }
  return '删除招聘视角：' + (name || `第 ${index + 1} 项`)
}

function runPersonas(event) {
  window.Work2?.runPersonas?.(event.currentTarget)
}

function restartRecruitment(event) {
  window.Work2?.restartRecruitment?.(event.currentTarget)
}

function converge(event) {
  window.Work2?.converge?.(event.currentTarget, aiHost.value)
}

async function removePerspective(index, event) {
  await window.Work2?.removePerspective?.(index, event.currentTarget)
  notifyChange()
}

function axisIndicators(axis) {
  return indicators.value.filter(indicator => indicator.axis === axis)
}

function effectiveWeights() {
  return window.Work2?.effectiveWeights?.() || { attractiveness: {}, competitiveness: {} }
}
</script>

<template>
  <section ref="root" class="sbu-card w2-section w2-delphi">
    <div class="sbu-card-head">
      <span class="sbu-card-num">05</span>
      <h3>权重：Hybrid 2 Delphi</h3>
      <span class="sbu-card-meta">先招聘后画像</span>
    </div>
    <p class="w2-note">
      先招聘视角，再由 persona 并行赋权；你可以手改分权、保留分歧，或用本地均值收敛。论文依据：AI-Human Hybrids for Marketing Research（JM 2025）。
    </p>

    <W2RecruitmentAi v-if="!perspectives.length" />

    <template v-else>
      <div class="w2-perspective-row">
        <span
          v-for="(perspective, index) in perspectives"
          :key="perspective.name || index"
          class="w2-perspective-chip"
          data-w2="perspective-chip"
          :title="perspective.rationale || ''"
        >
          {{ perspective.name || '未命名视角' }}
          <DeleteBinButton
            small
            :label="deleteLabel(index)"
            @trigger="removePerspective(index, $event)"
          />
        </span>
      </div>

      <div class="w2-actions">
        <button
          v-if="!personas.length || delphi.status === 'personas'"
          type="button"
          class="w2-btn w2-btn--primary"
          data-w2="run-personas"
          @click="runPersonas"
        >
          {{ personas.length ? '补全 persona 赋权' : `运行 ${perspectives.length} persona 并行赋权` }}
        </button>
        <button
          type="button"
          class="w2-btn w2-btn--danger"
          data-w2="restart-recruitment"
          @click="restartRecruitment"
        >
          重新招聘
        </button>
      </div>

      <template v-if="personas.length">
        <div class="w2-hosted-note">
          <span>USER HOSTED</span>
          <p>{{ personas.length }} 位视角的权重可手改；分歧保留后也可以分别跑矩阵。</p>
        </div>

        <div class="w2-persona-grid">
          <article
            v-for="(persona, personaIndex) in personas"
            :key="persona.id || personaIndex"
            class="w2-persona-card"
            data-w2="delphi-persona"
          >
            <header>
              <h4>{{ persona.perspectiveName || `Persona ${personaIndex + 1}` }}</h4>
              <span v-if="persona.userOverride">已手改</span>
            </header>
            <p v-if="persona.reasoning">{{ persona.reasoning }}</p>

            <div v-for="axis in ['attractiveness', 'competitiveness']" :key="axis" class="w2-persona-axis">
              <span class="w2-axis-kicker">{{ axis === 'attractiveness' ? '吸引力' : '竞争力' }}</span>
              <label
                v-for="indicator in axisIndicators(axis)"
                :key="indicator.id"
                class="w2-persona-weight"
              >
                <span>{{ indicator.name || '未命名指标' }}</span>
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  data-w2="persona-weight"
                  :value="persona.ratings?.[axis]?.[indicator.id] ?? 0"
                  @input="store.setPersonaRating(personaIndex, axis, indicator.id, $event.target.value)"
                />
              </label>
            </div>
          </article>
        </div>

        <div ref="aiHost" class="w2-converge-ai">
          <button
            type="button"
            class="w2-btn w2-btn--primary primary w2-converge"
            data-w2="converge"
            data-w2-loader="true"
            @click="converge"
          >
            AI 收敛（取均值归一化）
          </button>
        </div>
      </template>

      <template v-if="delphi.status === 'done'">
        <div class="w2-final-weights">
          <h4>最终权重（已回填到指标体系）</h4>
          <div v-for="axis in ['attractiveness', 'competitiveness']" :key="axis" class="w2-weight-chart">
            <h5>{{ axis === 'attractiveness' ? '市场吸引力' : '业务竞争力' }}</h5>
            <div
              v-for="indicator in axisIndicators(axis).slice().sort((a, b) =>
                (effectiveWeights()[axis]?.[b.id] || 0) - (effectiveWeights()[axis]?.[a.id] || 0))"
              :key="indicator.id"
              class="w2-weight-bar-row"
            >
              <span>{{ indicator.name }}</span>
              <span class="w2-weight-track">
                <span
                  class="w2-weight-bar"
                  :style="{ transform: `scaleX(${effectiveWeights()[axis]?.[indicator.id] || 0})` }"
                ></span>
              </span>
              <b>{{ (effectiveWeights()[axis]?.[indicator.id] || 0).toFixed(2) }}</b>
            </div>
          </div>
        </div>
        <div v-if="delphi.drifted" class="w2-warning">
          指标权重已手改，评分与矩阵已使用最新权重；如需回到收敛结果，请重新收敛。
        </div>
        <blockquote v-if="delphi.summary" class="w2-summary">{{ delphi.summary }}</blockquote>
      </template>
    </template>
  </section>
</template>
