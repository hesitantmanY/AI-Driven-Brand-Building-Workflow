<script setup>
import { computed, ref } from 'vue'
import DeleteBinButton from '../../components/DeleteBinButton.vue'
import SelectMenu from '../../components/SelectMenu.vue'
import { useWork3Store } from '../../stores/work3'
import W3CandidatesAi from './W3CandidatesAi.vue'

const store = useWork3Store()
const root = ref(null)
const candidates = computed(() => store.data.candidates || [])
const painMap = computed(() => store.data.mining?.painMap || [])
const scenarios = computed(() => store.data.scenarios || [])

const painOptions = computed(() => [
  { value: '', label: '—' },
  ...painMap.value.map(pain => ({
    value: pain.id,
    label: pain.pain + (pain.type ? ' (' + pain.type + ')' : ''),
  })),
  { value: '__custom', label: '自定义…' },
])

const scenarioOptions = computed(() => [
  { value: '', label: '—' },
  ...scenarios.value.map(scenario => ({
    value: scenario.id,
    label: scenario.name || '未命名',
  })),
])

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function painValue(candidate) {
  const Work3 = window.Work3
  if (typeof Work3?.candidatePainValue === 'function') return Work3.candidatePainValue(candidate)
  if (candidate.painId) return candidate.painId
  return String(candidate.pain || '').trim() ? '__custom' : ''
}

function setPain(index, value) {
  store.setCandidatePain(index, value)
  notifyChange()
}

function setScenario(index, value) {
  store.setCandidateScenario(index, value)
  notifyChange()
}

function addCandidate() {
  store.addCandidate()
  notifyChange()
}

function removeCandidate(index, event) {
  window.Work3?.removeCandidate?.(index, event?.currentTarget)
}

function deleteLabel(candidate, index) {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('备选卖点', candidate?.name || '', index, candidates.value, item => item.name)
  }
  return '删除备选卖点：' + (String(candidate?.name || '').trim() || `第 ${index + 1} 项`)
}
</script>

<template>
  <div ref="root" class="w3-candidates">
    <W3CandidatesAi />

    <p class="hint">
      关联痛点：AI 起草时自动绑定，可下拉修改，也可自定义。支撑证据：关联痛点后自动带入该痛点证据，可改为语料摘录（[真实]/[模拟]）、量化统计（N 篇评论提及）或可验证依据；确实没有就写「内部策略，无评论」。
    </p>

    <div class="table-wrap w3-candidates-table-wrap">
      <table class="data w3-candidates-table">
        <colgroup>
          <col style="width: 24%" />
          <col style="width: 19%" />
          <col style="width: 22%" />
          <col style="width: 16%" />
          <col style="width: 14%" />
          <col style="width: 52px" />
        </colgroup>
        <thead>
          <tr>
            <th>卖点（≤15字）</th>
            <th>关联痛点</th>
            <th>方案描述（≤50字）</th>
            <th>支撑证据</th>
            <th>场景</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(candidate, index) in candidates" :key="candidate.id">
            <td>
              <input
                class="w3-candidate-name"
                :value="candidate.name"
                placeholder="卖点（≤15字）"
                @input="store.setCandidateField(index, 'name', $event.target.value)"
              />
            </td>
            <td>
              <div class="w3-candidate-pain">
                <SelectMenu
                  :options="painOptions"
                  :initial-value="painValue(candidate)"
                  placeholder="—"
                  aria-label="关联痛点"
                  :on-select="value => setPain(index, value)"
                />
                <textarea
                  v-if="painValue(candidate) === '__custom'"
                  rows="2"
                  class="w3-candidate-custom-pain"
                  :value="candidate.pain || ''"
                  placeholder="自定义痛点（≤20字）"
                  @input="store.setCandidateCustomPain(index, $event.target.value)"
                ></textarea>
              </div>
            </td>
            <td>
              <textarea
                rows="3"
                class="w3-candidate-desc"
                :value="candidate.description || ''"
                placeholder="方案描述（≤50字）"
                @input="store.setCandidateField(index, 'description', $event.target.value)"
              ></textarea>
            </td>
            <td>
              <textarea
                rows="3"
                class="w3-candidate-evidence"
                :value="candidate.evidence || ''"
                placeholder="语料摘录 / N 篇评论提及 / 可验证依据"
                @input="store.setCandidateField(index, 'evidence', $event.target.value)"
              ></textarea>
            </td>
            <td>
              <SelectMenu
                :options="scenarioOptions"
                :initial-value="candidate.scenarioId || ''"
                placeholder="—"
                aria-label="场景"
                :on-select="value => setScenario(index, value)"
              />
            </td>
            <td class="w3-candidate-delete">
              <DeleteBinButton
                small
                :label="deleteLabel(candidate, index)"
                @trigger="removeCandidate(index, $event)"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <button type="button" class="w3-candidate-add" @click="addCandidate">+ 添加卖点</button>
  </div>
</template>
