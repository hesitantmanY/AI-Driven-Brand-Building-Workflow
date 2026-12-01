<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useWork4Store } from '../../stores/work4'

const FALLBACK_PROMPT_NEEDS = {
  product: ['route', 'sbu', 'markets', 'positioning', 'differentiators'],
  price: ['route', 'sbu', 'markets', 'positioning', 'differentiators', 'product', 'competitors'],
  place: ['route', 'sbu', 'markets', 'positioning', 'differentiators', 'product', 'price'],
  promotion: ['route', 'sbu', 'markets', 'positioning', 'differentiators', 'product', 'price', 'place'],
}

const FEW_SHOT_KEYS = {
  product: 'work4.product',
  price: 'work4.price',
  place: 'work4.place',
  promotion: 'work4.promotion',
}

const props = defineProps({
  section: { type: String, required: true },
  label: { type: String, required: true },
  shortLabel: { type: String, default: '' },
  loader: { type: String, default: 'square' },
})

const store = useWork4Store()
const button = ref(null)
const draftBox = ref(null)
const settingsBox = ref(null)
let settingsHandle = null

const generated = computed(() => {
  const section = store.data[props.section]
  return !!section?.aiResult || section?._aiGenerated === true
})

const title = computed(() => generated.value
  ? '重新生成' + (props.shortLabel || props.section)
  : props.label)

const contextSummary = computed(() => {
  try {
    return window.Work4?.contextSummary?.() || ''
  } catch (_) {
    return ''
  }
})

const preview = computed(() => contextSummary.value.split(' · ').slice(0, 3).join(' · '))

const loaderAttrs = computed(() => {
  const attrs = {}
  const maps = {
    cup: { 'data-cup-loader': 'true' },
    cradle: { 'data-cradle-loader': 'true' },
    domino: { 'data-domino-loader': 'true' },
    square: { 'data-square-loader': 'true' },
    bounce: { 'data-bounce-loader': 'true' },
    orbit: { 'data-w2-loader': 'true' },
  }
  Object.assign(attrs, maps[props.loader] || maps.square)
  return attrs
})

function promptDefaults() {
  const liveNeeds = window.Work4?.AI_PROMPT_NEEDS?.[props.section]
  return {
    sections: (liveNeeds || FALLBACK_PROMPT_NEEDS[props.section] || ['sbu']).slice(),
    fewShot: FEW_SHOT_KEYS[props.section] || null,
  }
}

function mountPromptSettings() {
  const context = window.AiContext
  if (!settingsBox.value || !context?.mountSettings) return
  settingsHandle = context.mountSettings(settingsBox.value, {
    workId: 'work4',
    needs: promptDefaults().sections,
    fewShotKey: FEW_SHOT_KEYS[props.section] || null,
    preview: () => ({
      system: '',
      instruction: window.Work4?.buildStepPrompt?.(props.section, { includeRoute: false }) || '',
    }),
  })
}

onMounted(() => nextTick(mountPromptSettings))
onBeforeUnmount(() => {
  if (settingsBox.value) settingsBox.value.innerHTML = ''
  settingsHandle = null
})

function resolveApi() {
  try {
    if (typeof API !== 'undefined' && API) return API
  } catch (_) { /* module scope */ }
  return window.API || null
}

function resultText(result, raw) {
  if (typeof result === 'string') return result
  if (typeof raw === 'string' && raw) return raw
  if (result && typeof result === 'object') return JSON.stringify(result, null, 2)
  return ''
}

function buildPrompt() {
  const context = window.AiContext
  const config = settingsHandle?.current?.() || promptDefaults()
  if (context?.buildPrompt) {
    const instruction = window.Work4?.buildStepPrompt?.(props.section, { includeRoute: false }) || ''
    return context.buildPrompt({
      workId: 'work4',
      sections: config.sections || [],
      system: '',
      instruction,
      fewShot: config.fewShot || null,
    })
  }
  const instruction = window.Work4?.buildStepPrompt?.(props.section) || ''
  return [{ role: 'user', content: instruction }]
}

function generate() {
  const api = resolveApi()
  if (!api?.aiButton) {
    window.showToast?.('AI 服务未就绪')
    return
  }
  api.aiButton({
    button: button.value,
    container: draftBox.value,
    jsonMode: false,
    label: title.value,
    buildPrompt,
    onResult: (result, raw) => {
      const content = resultText(result, raw)
      if (!content) {
        window.showToast?.('AI 未返回内容')
        return
      }
      const applied = store.applyDraftText(props.section, content)
      window.Work4?.rerender?.(props.section)
      if (applied.ok) {
        let message = `已生成并填入 ${applied.n}/${applied.total} 个字段，请逐项审改`
        if (applied.warnings?.length) {
          message += ' ｜ ' + applied.warnings.slice(0, 3).join('；') +
            (applied.warnings.length > 3 ? '…' : '')
        }
        window.showToast?.(message)
      } else {
        window.showToast?.('未能解析字段：' + applied.reason + '；正文已存入段落区')
      }
    },
  })
}

async function clearNarrative() {
  const target = store.data[props.section]
  if (!target?.aiResult) return
  const Interaction = window.Interaction
  const confirmed = Interaction?.confirm
    ? await Interaction.confirm({
        title: '清空叙事正文？',
        message: '清空 AI 起草的叙事正文？表单内容不受影响。此操作不可撤销。',
        confirmLabel: '清空正文',
      })
    : true
  if (!confirmed) return
  store.clearNarrative(props.section)
  window.Work4?.rerender?.(props.section)
}
</script>

<template>
  <div class="w4-ai-draft">
    <div class="w4-ai-context-stack">
      <details class="w4-ai-context">
        <summary>
          <span>基于：{{ preview || '当前 4P 上游数据' }}</span>
          <span v-if="preview" class="w4-ai-context-more">…</span>
        </summary>
        <div class="w4-ai-context-body">
          <p>{{ contextSummary || '—' }}</p>
          <p class="w4-ai-context-note">
            一次生成本步全部字段并填入下方表单，可逐项审改。重新生成会直接整体替换上一次 AI 结果。
          </p>
        </div>
      </details>
      <div ref="settingsBox" class="w4-ai-settings-host"></div>
    </div>

    <div ref="draftBox" class="w4-ai-actions">
      <button
        ref="button"
        type="button"
        class="ai-draft-btn primary w4-ai-btn"
        v-bind="loaderAttrs"
        @click="generate"
      >
        <span class="ai-draft-title">{{ title }}</span>
        <span class="ai-draft-arrow">→</span>
      </button>
      <button
        v-if="store.data[section]?.aiResult"
        type="button"
        class="w4-btn w4-btn--small w4-btn--danger w4-clear-narrative"
        @click="clearNarrative"
      >清空正文</button>
    </div>
  </div>
</template>
