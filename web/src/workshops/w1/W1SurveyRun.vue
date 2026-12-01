<script setup>
import { computed, onMounted, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

/* 1.5 「运行合成调研」— independent module. The question designer stays runtime;
   this block is Vue. Settings go through Pinia actions; the run pipeline stays
   runtime (Work1.runSurvey / analyzeResponses / clearResponses) because it owns
   the Runner lock, resume checkpoints and the analysis backfill. */
const store = useWork1Store()
const root = ref(null)
const fileInput = ref(null)
const ragFileName = ref('')

/* RAG text is injected into EVERY persona call, so a full report multiplies
   tokens by (personas × rounds). Cap the upload and truncate with a toast. */
const RAG_MAX_CHARS = 12000

const TIERS = [
  { n: 1, name: '少量', desc: '快速看方向', time: '约 10–20 秒', het: '异质性较低，仅看大致方向', tok: '约 3–6k', badge: '' },
  { n: 2, name: '标准', desc: '推荐默认', time: '约 20–40 秒', het: '异质性较好，足够回填指标', tok: '约 6–12k', badge: '推荐' },
  { n: 4, name: '丰富', desc: '更稳分布', time: '约 40–90 秒', het: '异质性与一致性最好，成本更高', tok: '约 12–25k', badge: '' },
]

/* Runtime runSurvey writes status/progress on the raw survey object; the bridge
   bumps surveyRevision on every refreshDynamic('survey'). Reading the revision
   here keeps this snapshot fresh without replacing the shared survey object. */
const survey = computed(() => {
  store.surveyRevision
  const raw = store.data.survey || {}
  return {
    n: raw.n || 2,
    status: raw.status || 'idle',
    useFewShot: !!raw.useFewShot,
    ragContext: raw.ragContext || '',
    done: raw.progress?.done || 0,
    total: raw.progress?.total || 0,
    responses: raw.responses || [],
    error: raw.error || null,
  }
})

const personaCount = computed(() => Math.max(1, (store.data.personas || []).length))
const tierIndex = computed(() => Math.max(0, TIERS.findIndex(tier => tier.n === survey.value.n)))
const activeTier = computed(() => TIERS[tierIndex.value])
const totalResponses = computed(() => personaCount.value * survey.value.n)
const progress = computed(() => (survey.value.total ? Math.min(1, survey.value.done / survey.value.total) : 0))

const statusText = computed(() => {
  const s = survey.value
  if (s.status === 'running') return `进行中 ${s.done}/${s.total}`
  if (s.status === 'paused') return `已暂停 · 已完成 ${s.done}/${s.total}（点继续）`
  if (s.status === 'done') return `完成 · 共 ${s.responses.length} 份回答`
  if (s.status === 'error') return '错误：' + (s.error || '')
  return '就绪'
})

/* Runner takes over the button's innerHTML during a run, so keep this plain
   (not a reactive binding): the step remounts after a run/pause and the label
   is recomputed then. */
const runLabel = (survey.value.status === 'paused' || survey.value.status === 'aborted')
  ? '补全合成调研'
  : '运行合成调研'

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function selectTier(tier) {
  store.setSurveyTier(tier.n)
  notifyChange()
}

function setFewShot(event) {
  store.setSurveyFewShot(event.target.checked)
  notifyChange()
}

function pickFile() {
  fileInput.value?.click()
}

function applyRag(text, name) {
  const raw = String(text == null ? '' : text)
  const clipped = raw.slice(0, RAG_MAX_CHARS)
  store.setSurveyRagContext(clipped)
  ragFileName.value = name || ''
  notifyChange()
  if (raw.length > RAG_MAX_CHARS) {
    window.showToast?.(
      `已截取前 ${RAG_MAX_CHARS} 字（内容会随每次受访者调用进入 prompt，建议只放关键资料）`,
    )
  }
}

function onFile(event) {
  const file = event.target?.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    applyRag(reader.result, file.name)
    if (event.target) event.target.value = ''
  }
  reader.onerror = () => {
    window.showToast?.('读取文件失败')
    if (event.target) event.target.value = ''
  }
  reader.readAsText(file)
}

function clearRag() {
  applyRag('', '')
}

function runSurvey(event) {
  window.Work1?.runSurvey?.(event.currentTarget)
}

function analyzeResponses() {
  window.Work1?.analyzeResponses?.()
}

function clearResponses(event) {
  window.Work1?.clearResponses?.(event.currentTarget)
}

/* A step remount during a run detaches Runner's button. Rebind the active
   survey task to this fresh button so its loader / pause-stop come back. */
onMounted(() => {
  const button = root.value?.querySelector('.survey-run-btn')
  if (button && window.Runner?.current?.id === 'work1-survey') {
    window.Runner.attachButton(button)
  }
})
</script>

<template>
  <section ref="root" class="survey-run sbu-card">
    <div class="sbu-card-head">
      <span class="sbu-card-num">RUN</span>
      <h3>运行合成调研</h3>
      <span class="sbu-card-meta">AI 合成受访者</span>
    </div>

    <div class="survey-progress">
      <div class="survey-progress-fill" :style="{ transform: `scaleX(${progress})` }"></div>
    </div>
    <p class="survey-status">{{ statusText }}</p>

    <div class="survey-actions">
      <button
        v-once
        type="button"
        class="primary survey-run-btn"
        data-cradle-loader="true"
        :aria-label="runLabel"
        @click="runSurvey"
      >{{ runLabel }}</button>
      <button type="button" class="survey-btn" @click="analyzeResponses">重新分析</button>
      <button
        type="button"
        class="survey-btn survey-btn--danger"
        aria-label="清空调研回答"
        title="清空调研回答"
        data-tooltip="清空调研回答"
        @click="clearResponses"
      >清空回答</button>
    </div>

    <p v-if="survey.error" class="survey-error">{{ survey.error }}</p>

    <p class="survey-run-label">调研密度</p>
    <div class="survey-tier-tabs" role="radiogroup" aria-label="调研密度">
      <span
        class="survey-tier-indicator"
        :style="{ transform: `translateX(${tierIndex * 100}%)` }"
      ></span>
      <button
        v-for="tier in TIERS"
        :key="tier.n"
        type="button"
        class="survey-tier-tab"
        role="radio"
        :aria-checked="survey.n === tier.n ? 'true' : 'false'"
        @click="selectTier(tier)"
      >
        <span class="st-name">{{ tier.name }}</span>
        <span v-if="tier.badge" class="st-badge">{{ tier.badge }}</span>
      </button>
    </div>

    <div class="survey-tier-detail">
      <div><b>时间</b><span>{{ activeTier.time }}</span></div>
      <div><b>异质性</b><span>{{ activeTier.het }}</span></div>
      <div><b>token</b><span>{{ activeTier.tok }}</span></div>
      <div><b>回答</b><span>共 {{ totalResponses }} 份</span></div>
    </div>

    <p class="survey-run-note">
      总回答数 = 客户画像数（{{ personaCount }}）× 每位画像重复轮数（{{ survey.n }}）。这些是 AI 合成受访者的模拟回答，不是真人问卷。
    </p>

    <div class="survey-options">
      <label class="survey-check">
        <input type="checkbox" :checked="survey.useFewShot" @change="setFewShot" />
        <span class="survey-check-label">Few-shot 示例</span>
      </label>

      <div class="survey-rag">
        <div class="survey-rag-head">
          <span class="survey-field-label">RAG 上下文（可选）</span>
          <button type="button" class="survey-upload-btn" @click="pickFile">
            <svg class="survey-upload-icon" viewBox="0 0 16 16" aria-hidden="true" fill="none">
              <path d="M8 11.5V3" />
              <path d="M4.8 6.2 8 3l3.2 3.2" />
              <path d="M3.5 11v2.5h9V11" />
            </svg>
            <span>上传 .md / .txt</span>
          </button>
          <span v-if="ragFileName || survey.ragContext" class="survey-rag-file">
            {{ ragFileName || '已载入的 RAG 资料' }} · {{ survey.ragContext.length }} 字
            <button type="button" class="survey-rag-clear" @click="clearRag">清除</button>
          </span>
        </div>
        <input
          ref="fileInput"
          class="survey-file-input"
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          @change="onFile"
        />
        <p class="survey-rag-hint">
          上传的 .md / .txt 会作为受访者答题的参考资料随每次调用进入 prompt；建议只放关键资料（上限 {{ RAG_MAX_CHARS }} 字）。
        </p>
      </div>
    </div>

    </section>
</template>