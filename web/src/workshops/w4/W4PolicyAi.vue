<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { resolveGlobalApi } from '../../services/global-api'
import { useWork4Store } from '../../stores/work4'

const store = useWork4Store()
const button = ref(null)
const settings = ref(null)
const fallback = ref(null)
let settingsHandle = null

const value = computed(() => store.data.route?.politicalPower || '')
const generated = computed(() =>
  !!value.value.trim() && store.data.route?.politicalPowerAi === true)
const title = computed(() => generated.value ? '重新生成政企关系' : 'AI 起草政企关系')

function resolveContext() {
  try {
    if (typeof AiContext !== 'undefined' && AiContext) return AiContext
  } catch (_) { /* bare global is unavailable in some tests */ }
  return window.AiContext || null
}

function promptConfig() {
  return {
    sections: ['route', 'sbu', 'markets', 'environment'],
    fewShot: 'work4.politicalPower',
  }
}

function instruction(withInlineContext = false) {
  return window.Work4?.buildPoliticalPowerPrompt?.({
    includeContext: withInlineContext,
  }) || ''
}

function buildPrompt() {
  const context = resolveContext()
  const config = settingsHandle?.current?.() || promptConfig()
  if (context?.buildPrompt) {
    return context.buildPrompt({
      workId: 'work4',
      sections: config.sections || [],
      system: '',
      instruction: instruction(false),
      fewShot: config.fewShot || null,
    })
  }
  return [{ role: 'user', content: instruction(true) }]
}

function cleanDraft(result, raw) {
  const value = typeof result === 'string' ? result : (typeof raw === 'string' ? raw : '')
  return value
    .trim()
    .replace(/^```(?:text|markdown|md)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
}

async function generate() {
  const api = resolveGlobalApi(window)
  if (!api?.aiButton) {
    window.showToast?.('AI 服务未就绪')
    return
  }

  if (value.value.trim() && !generated.value) {
    const Interaction = window.Interaction
    const confirmed = Interaction?.confirm
      ? await Interaction.confirm({
          title: '覆盖已填写的政企关系？',
          message: '这段内容目前是手工填写。AI 将生成草案并覆盖当前全文，请确认已完成备份或不再需要原文。',
          confirmLabel: '生成并覆盖',
          trigger: button.value,
        })
      : true
    if (!confirmed) return
  }

  api.aiButton({
    button: button.value,
    container: fallback.value,
    jsonMode: false,
    label: title.value,
    buildPrompt,
    onResult: (result, raw) => {
      const content = cleanDraft(result, raw)
      if (!content) {
        window.showToast?.('AI 未返回政企关系草案')
        return
      }
      store.setPoliticalPower(content, true)
      window.showToast?.('已生成草稿，请向当地官方渠道核验许可与合规要求')
    },
  })
}

onMounted(() => nextTick(() => {
  const context = resolveContext()
  settingsHandle = context?.mountSettings
    ? context.mountSettings(settings.value, {
        workId: 'work4',
        needs: promptConfig().sections,
        fewShotKey: promptConfig().fewShot,
        preview: () => ({
          system: '海外市场准入与政企关系草案',
          instruction: instruction(false),
        }),
      })
    : null
}))

onBeforeUnmount(() => {
  if (settings.value) settings.value.innerHTML = ''
  if (fallback.value) fallback.value.innerHTML = ''
  settingsHandle = null
})
</script>

<template>
  <div class="w4-policy-ai">
    <button
      ref="button"
      type="button"
      class="primary small w4-policy-ai__button"
      data-square-loader="true"
      @click="generate"
    >{{ title }}</button>
    <div ref="settings" class="w4-policy-ai__settings"></div>
    <div ref="fallback" class="w4-policy-ai__fallback"></div>
  </div>
</template>
