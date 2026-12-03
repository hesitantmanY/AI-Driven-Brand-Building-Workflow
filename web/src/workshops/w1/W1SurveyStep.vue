<script setup>
import { computed, nextTick, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'
import { useAppStore } from '../../stores/app'
import { DeleteBinButton } from '../../components/controls'
import W1SurveyRun from './W1SurveyRun.vue'

/* 1.5 合成消费者调研 — complete Vue slice: question designer + run module.
   Runtime state stays the persistence source: question edits/reorder/add go
   through Pinia actions; deletion keeps Work1.removeQuestion (impact confirm,
   answer/stat cleanup, undo); generate/rebuild keep the runtime service. */
const store = useWork1Store()
const appStore = useAppStore()
const root = ref(null)
// Demo cases are read-only; native inputs are locked by syncCaseLock, but
// HTML5 drag reorder bypasses it.
const inDemo = computed(() => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
})

const LIKERT5 = ['非常不同意', '不同意', '一般', '同意', '非常同意']

const personas = computed(() => store.data.personas || [])
const questions = computed(() => store.data.survey?.questions || [])

const dragIndex = ref(null)
const dragging = ref(-1)

const pad = index => String(index + 1).padStart(2, '0')

function anchorsOf(question) {
  return Array.isArray(question.anchors) && question.anchors.length === 5
    ? question.anchors
    : LIKERT5
}

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function onQuestionText(index, event) {
  store.setSurveyQuestionText(index, event.target.value)
}

function onAnchor(index, anchorIndex, event) {
  store.setSurveyAnchor(index, anchorIndex, event.target.value)
}

async function addQuestion() {
  const index = store.addSurveyQuestion()
  notifyChange()
  if (index >= 0) {
    await nextTick()
    root.value
      ?.querySelectorAll('.survey-question-text')
      [index]?.focus()
  }
}

function generateFromMetrics() {
  window.Work1?.generateMissingQuestions?.()
}

function rebuildQuestions(event) {
  window.Work1?.rebuildQuestionsFromMetrics?.(event.currentTarget)
}

function deleteLabel(question, index) {
  const Interaction = window.Interaction
  const name = String(question.text || '').trim()
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('问卷题目', name, index, questions.value, item => item.text)
  }
  return '删除问卷题目：' + (name || `第 ${index + 1} 题`)
}

/* Deletion is the runtime cascade service (answers/stats/themes cleanup). */
function removeQuestion(index, event) {
  window.Work1?.removeQuestion?.(index, event.currentTarget)
}

/* Native HTML5 drag-and-drop reorder (same semantics as the runtime list). */
function onDragStart(index, event) {
  if (inDemo.value) return
  dragIndex.value = index
  dragging.value = index
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

function onDrop(targetIndex, event) {
  event.preventDefault()
  const from = dragIndex.value
  dragIndex.value = null
  dragging.value = -1
  if (inDemo.value || from == null || from === targetIndex) return
  if (store.moveSurveyQuestion(from, targetIndex)) notifyChange()
}

function onDragEnd() {
  dragIndex.value = null
  dragging.value = -1
}
</script>

<template>
  <div ref="root" class="w1-survey-vue">
    <div v-if="!personas.length" class="warning">
      请先在「客户画像」步骤至少添加一个画像。
    </div>

    <template v-else>
      <div class="q-design-head">
        <h3>问卷设计</h3>
        <div class="q-design-actions survey-design-actions">
          <button
            type="button"
            class="survey-btn survey-btn--primary survey-btn--small"
            @click="generateFromMetrics"
          >从指标体系生成李克特题目</button>
          <button
            type="button"
            class="survey-btn survey-btn--danger survey-btn--small"
            aria-label="重建全部指标生成题"
            data-tooltip="重建全部指标生成题"
            @click="rebuildQuestions"
          >重建全部题目</button>
          <button type="button" class="survey-btn survey-btn--small" @click="addQuestion">添加题目</button>
        </div>
      </div>

      <div v-if="!questions.length" class="survey-designer-empty">
        还没有题目。用上方「从指标体系生成李克特题目」，或点「添加题目」手动创建。
      </div>

      <div class="q-card-list survey-card-list">
        <article
          v-for="(question, index) in questions"
          :key="question.id || index"
          class="q-card"
          :class="{ dragging: dragging === index }"
          :draggable="inDemo ? 'false' : 'true'"
          @dragstart="onDragStart(index, $event)"
          @dragover.prevent
          @drop.prevent="onDrop(index, $event)"
          @dragend="onDragEnd"
        >
          <header>
            <span class="q-num">Q{{ pad(index) }}</span>
            <span class="q-type-tag">李克特 5 级</span>
            <DeleteBinButton :label="deleteLabel(question, index)" @trigger="removeQuestion(index, $event)" />
          </header>

          <input
            class="sbu-input survey-question-text"
            type="text"
            :value="question.text || ''"
            placeholder="输入陈述，如：该品牌在产品品质方面表现稳定可靠"
            @input="onQuestionText(index, $event)"
          />

          <div class="q-anchors">
            <div v-for="(anchor, anchorIndex) in anchorsOf(question)" :key="anchorIndex" class="q-anchor">
              <span class="q-anchor-n">{{ anchorIndex + 1 }}</span>
              <input
                type="text"
                :value="anchor"
                @input="onAnchor(index, anchorIndex, $event)"
              />
            </div>
          </div>
        </article>
      </div>

      <W1SurveyRun />
    </template>
  </div>
</template>