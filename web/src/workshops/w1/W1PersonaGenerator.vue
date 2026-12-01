<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'

const store = useWork1Store()
const mode = ref('idle')
const product = ref('')
const audience = ref('')
const versions = reactive([])
const versionIndex = ref(0)
const generating = ref(false)
const collapsed = ref(false)
const adopted = reactive({ personas: false, scenarios: false })
const manualHost = ref(null)
const generateButton = ref(null)

const isModal = computed(() => mode.value === 'input' || mode.value === 'preview')
const currentVersion = computed(() => versions[versionIndex.value] || null)
const drawerVersion = computed(() => versions[versionIndex.value] || null)

function collectUpstream() {
  const work = store.data
  const sbu = work.sbu || {}
  const personas = Array.isArray(work.personas) ? work.personas : []
  return {
    sbuName: sbu.name || '',
    sbuCategory: sbu.category || '',
    sbuSummary: sbu.summary || '',
    sbuScope: sbu.scope || '',
    industry: work.environment?.industry || '',
    existingPersonas: personas.map(persona => ({
      name: persona.name || '',
      gender: persona.gender || '',
      age: persona.age || '',
      occupation: persona.occupation || '',
      painPoints: persona.painPoints || '',
      values: persona.values || [],
    })),
  }
}

function buildMessages() {
  const upstream = collectUpstream()
  const systemContent = '你是用户研究专家。基于 SBU 信息、目标客群描述与已有画像，'
    + '输出 2-4 个使用场景、每场景 2-3 个客户画像，以及每个场景的 4×4 感知价值矩阵。\n'
    + '约束：\n'
    + '- 画像用编号 P1/P2/...P{n} 命名（不要生成真实姓名）\n'
    + '- gender 取值：女 / 男 / 其他 / 不透露\n'
    + '- 场景名为常见使用场景（自用/送礼/复购 等），不要超过 12 字\n'
    + '- 4×4 矩阵 = 总利益 4 类（使用/服务/人员/形象）− 总成本 4 项（货币/时间/精力/心理），每格一句话\n'
    + '- 决定性短板：信任 / 易用 / 规模化成本 中选一个 + 一句说明\n'
    + '- 输出 JSON: '
    + '{"personas":[{"name":"P1","gender":"","age":"","occupation":"","income":"","region":"","values":[""],"painPoints":"","channels":[""],"quote":""}],'
    + '"scenarios":[{"name":"场景名","personaNames":["P1","P2"],"benefits":{"usage":"...","service":"...","staff":"...","image":"..."},'
    + '"costs":{"monetary":"...","time":"...","energy":"...","psychic":"..."},"anchor":"...","decisiveGap":"..."}]}'
  const userContent = `SBU: ${upstream.sbuName}\n品类: ${upstream.sbuCategory}\n范围: ${upstream.sbuScope}\n概述: ${upstream.sbuSummary}\n行业: ${upstream.industry}\n`
    + `用户补充：\n  产品/服务: ${product.value || '(未填)'}\n  目标客群: ${audience.value || '(未填)'}\n`
    + (upstream.existingPersonas.length
      ? `\n已有画像（可参考/可替换）:\n${upstream.existingPersonas.map(persona => `  ${persona.name}: ${persona.gender} ${persona.age} ${persona.occupation}; 痛点=${persona.painPoints}; 价值观=${(persona.values || []).join('/')}`).join('\n')}\n`
      : '\n（无已有画像）\n')
  return [
    { role: 'system', content: systemContent },
    { role: 'user', content: userContent },
  ]
}

function loadStoredDraft() {
  try {
    const raw = sessionStorage.getItem('w1.personaDraft')
    return raw ? JSON.parse(raw) : null
  } catch (_) {
    return null
  }
}

function saveDraft() {
  try {
    sessionStorage.setItem('w1.personaDraft', JSON.stringify({
      product: product.value,
      audience: audience.value,
      lastResult: currentVersion.value,
      savedAt: Date.now(),
    }))
  } catch (_) { /* storage can be unavailable */ }
}

function clearDraft() {
  try { sessionStorage.removeItem('w1.personaDraft') } catch (_) { /* ignore */ }
}

function normalizeVersion(result, source) {
  return {
    personas: (Array.isArray(result.personas) ? result.personas : []).map(persona => ({
      ...persona,
      _sourceName: persona._sourceName || persona.name || '',
    })),
    scenarios: (Array.isArray(result.scenarios) ? result.scenarios : []).map(scenario => ({
      ...scenario,
      personaNames: Array.isArray(scenario.personaNames) ? scenario.personaNames : [],
      benefits: { usage: '', service: '', staff: '', image: '', ...(scenario.benefits || {}) },
      costs: { monetary: '', time: '', energy: '', psychic: '', ...(scenario.costs || {}) },
    })),
    generatedAt: Date.now(),
    source,
  }
}

function open() {
  if (!String(store.data.sbu?.name || '').trim()) {
    window.showToast?.('请先填写 SBU 信息')
    return
  }
  const draft = loadStoredDraft()
  product.value = draft?.product || store.data.sbu?.summary || ''
  audience.value = draft?.audience || ''
  versions.splice(0, versions.length)
  if (draft?.lastResult) {
    versions.push(normalizeVersion(draft.lastResult, draft.lastResult.source || 'draft'))
    versionIndex.value = 0
    mode.value = 'preview'
    return
  }
  mode.value = 'input'
}

function close(save = true) {
  if (save) saveDraft()
  else clearDraft()
  mode.value = 'idle'
}

function resolveApi() {
  try {
    if (typeof API !== 'undefined' && API) return API
  } catch (_) { /* bare identifier unavailable */ }
  return window.API || null
}

function generate() {
  const api = resolveApi()
  if (!api || typeof api.aiButton !== 'function') {
    window.showToast?.('AI 服务未就绪')
    return
  }
  const upstream = collectUpstream()
  if (!upstream.sbuName && !product.value.trim()) {
    window.showToast?.('请填写产品/服务描述')
    return
  }
  generating.value = true
  const messages = buildMessages()
  nextTick(() => {
    const container = manualHost.value
    const buildPrompt = window.Work1?._ctx
      ? window.Work1._ctx(container, ['sbu'], () => messages)
      : () => messages
    api.aiButton({
      button: generateButton.value,
      container,
      buildPrompt,
      label: '生成使用场景和用户画像',
      onResult: (result, _raw, source) => {
        generating.value = false
        if (!result) {
          window.showToast?.('生成失败')
          return
        }
        const version = normalizeVersion(result, source)
        versions.push(version)
        versionIndex.value = versions.length - 1
        saveDraft()
        mode.value = 'preview'
      },
    })
  })
}

function adopt() {
  if (!currentVersion.value) return
  if (!store.applyPersonaDraftVersion(currentVersion.value)) {
    window.showToast?.('采纳失败，请重试')
    return
  }
  adopted.personas = true
  adopted.scenarios = true
  clearDraft()
  mode.value = 'drawer'
  window.Work1?.rerender?.('personas')
}

async function clearAdopted() {
  const cleared = await window.Work1?.clearAdoptedPersonas?.(document.activeElement)
  if (cleared) {
    clearDraft()
    mode.value = 'idle'
  }
}

function onKeydown(event) {
  if (event.key === 'Escape' && isModal.value) close(true)
}

function openFromRuntime() { open() }
function closeFromRuntime() { mode.value = 'idle' }

onMounted(() => {
  window.addEventListener('gbw:w1-persona-generator-open', openFromRuntime)
  window.addEventListener('gbw:w1-persona-generator-close', closeFromRuntime)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('gbw:w1-persona-generator-open', openFromRuntime)
  window.removeEventListener('gbw:w1-persona-generator-close', closeFromRuntime)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div id="persona-draft-overlay" class="persona-draft-overlay" :class="{ show: isModal }">
    <div v-if="isModal" class="pd-veil" @click="close(true)"></div>

    <div v-if="mode === 'input'" class="pd-modal" role="dialog" aria-label="一键生成使用场景和用户画像">
      <div class="pd-head">
        <span class="pd-title">一键生成使用场景和用户画像</span>
        <button
          class="pd-close"
          type="button"
          aria-label="关闭画像生成面板"
          title="关闭画像生成面板"
          data-tooltip="关闭画像生成面板"
          @click="close(true)"
        >×</button>
      </div>

      <details class="pd-summary">
        <summary>上游数据 ({{ collectUpstream().sbuName || 'SBU 未填' }} / 已有 {{ collectUpstream().existingPersonas.length }} 个画像)</summary>
        <div class="pd-summary-body">
          <div><strong>SBU：</strong> {{ collectUpstream().sbuName || '—' }} · {{ collectUpstream().sbuCategory || '—' }}</div>
          <div><strong>概述：</strong> {{ collectUpstream().sbuSummary || '—' }}</div>
          <div><strong>行业：</strong> {{ collectUpstream().industry || '—' }}</div>
          <div v-if="collectUpstream().existingPersonas.length" class="pd-existing-personas">
            <strong>已有画像：</strong>
            <ul>
              <li v-for="(persona, index) in collectUpstream().existingPersonas" :key="index">
                {{ persona.name }} · {{ persona.gender }} {{ persona.age }} · 痛点：{{ persona.painPoints || '—' }}
              </li>
            </ul>
          </div>
          <div v-else class="pd-no-personas">（无已有画像）</div>
        </div>
      </details>

      <div class="pd-field">
        <label>产品 / 服务（已从 SBU 带入，可修改）</label>
        <input v-model="product" type="text" class="pd-input" placeholder="默认取 SBU 概述，可修改">
      </div>
      <div class="pd-field">
        <label>目标客群（可选，用于收窄画像）</label>
        <input v-model="audience" type="text" class="pd-input" placeholder="可选，如：25-35 岁都市女性 / 送礼场景">
      </div>
      <div ref="manualHost" class="pd-manual-host"></div>
      <div class="pd-actions">
        <button class="ghost" type="button" @click="close(true)">取消</button>
        <button ref="generateButton" class="primary" type="button" :disabled="generating" @click="generate">
          {{ generating ? '生成中…' : '生成' }}
        </button>
      </div>
    </div>

    <div v-else-if="mode === 'preview' && currentVersion" class="pd-modal pd-modal--wide" role="dialog" aria-label="生成结果预览">
      <div class="pd-head">
        <span class="pd-title">生成结果预览 · v{{ versionIndex + 1 }}/{{ versions.length || 1 }}</span>
        <button
          class="pd-close"
          type="button"
          aria-label="关闭画像预览面板"
          title="关闭画像预览面板"
          data-tooltip="关闭画像预览面板"
          @click="close(true)"
        >×</button>
      </div>

      <div class="pd-block" :class="{ 'pd-block--adopted': adopted.personas }">
        <div class="pd-block-head">
          <span class="pd-block-title">客户画像{{ adopted.personas ? ' ✓' : '' }}</span>
          <span class="pd-block-meta">{{ currentVersion.personas.length }} 项</span>
        </div>
        <div class="pd-list">
          <div v-for="(persona, index) in currentVersion.personas" :key="index" class="pd-card">
            <div class="pd-card-title">
              <input v-model="persona.name" class="pd-edit-inline pd-name" type="text" placeholder="P1">
              <span class="pd-card-separator">·</span>
              <input v-model="persona.gender" class="pd-edit-inline pd-gender" type="text" placeholder="性别">
              <span class="pd-card-separator">·</span>
              <input v-model="persona.age" class="pd-edit-inline pd-age" type="text" placeholder="年龄">
            </div>
            <label class="pd-card-field">
              <strong>职业</strong>
              <textarea v-model="persona.occupation" class="pd-edit" rows="1" placeholder="—"></textarea>
            </label>
            <label class="pd-card-field">
              <strong>痛点</strong>
              <textarea v-model="persona.painPoints" class="pd-edit" rows="1" placeholder="—"></textarea>
            </label>
            <label class="pd-card-field">
              <strong>价值观</strong>
              <textarea
                class="pd-edit"
                rows="1"
                placeholder="—"
                :value="(persona.values || []).join(' / ')"
                @input="persona.values = $event.target.value.split(' / ').map(item => item.trim()).filter(Boolean)"
              ></textarea>
            </label>
            <label class="pd-card-field">
              <strong>渠道</strong>
              <textarea
                class="pd-edit"
                rows="1"
                placeholder="—"
                :value="(persona.channels || []).join(' / ')"
                @input="persona.channels = $event.target.value.split(' / ').map(item => item.trim()).filter(Boolean)"
              ></textarea>
            </label>
            <label class="pd-card-field">
              <strong>引言</strong>
              <textarea v-model="persona.quote" class="pd-edit" rows="1" placeholder="—"></textarea>
            </label>
          </div>
        </div>
      </div>

      <div class="pd-block" :class="{ 'pd-block--adopted': adopted.scenarios }">
        <div class="pd-block-head">
          <span class="pd-block-title">使用场景与价值矩阵{{ adopted.scenarios ? ' ✓' : '' }}</span>
          <span class="pd-block-meta">{{ currentVersion.scenarios.length }} 项</span>
        </div>
        <div class="pd-list">
          <div v-for="(scenario, index) in currentVersion.scenarios" :key="index" class="pd-card">
            <div class="pd-card-title">
              <input v-model="scenario.name" class="pd-edit-inline pd-scenario-name" type="text" placeholder="场景名">
            </div>
            <label class="pd-card-field">
              <strong>关联画像（P1/P2 用 / 分隔）</strong>
              <input
                class="pd-edit-inline"
                type="text"
                :value="(scenario.personaNames || []).join(' / ')"
                @input="scenario.personaNames = $event.target.value.split(' / ').map(item => item.trim()).filter(Boolean)"
              >
            </label>
            <div class="pd-grid">
              <label v-for="[key, label] in [['usage','使用价值'],['service','服务价值'],['staff','人员价值'],['image','形象价值']]" :key="key">
                <strong>{{ label }}</strong>
                <textarea v-model="scenario.benefits[key]" class="pd-edit" rows="1" placeholder="—"></textarea>
              </label>
              <label v-for="[key, label] in [['monetary','货币成本'],['time','时间成本'],['energy','精力成本'],['psychic','心理成本']]" :key="key">
                <strong>{{ label }}</strong>
                <textarea v-model="scenario.costs[key]" class="pd-edit" rows="1" placeholder="—"></textarea>
              </label>
            </div>
            <label class="pd-card-field">
              <strong>价值锚点</strong>
              <textarea v-model="scenario.anchor" class="pd-edit" rows="1" placeholder="—"></textarea>
            </label>
            <label class="pd-card-field">
              <strong>决定性短板</strong>
              <textarea v-model="scenario.decisiveGap" class="pd-edit" rows="1" placeholder="—"></textarea>
            </label>
          </div>
        </div>
      </div>

      <div class="pd-actions">
        <button class="ghost" type="button" @click="close(true)">关闭（保存草稿）</button>
        <button class="primary" type="button" @click="adopt">采纳到页面</button>
      </div>
    </div>

    <aside v-else-if="mode === 'drawer' && drawerVersion" class="pd-drawer" :class="{ collapsed }" role="complementary">
      <button
        class="pd-drawer-tab"
        type="button"
        :title="collapsed ? '展开' : '收回'"
        @click="collapsed = !collapsed"
      >{{ collapsed ? '▶' : '◀' }}</button>
      <div class="pd-drawer-head"><span>已采纳 · v{{ versionIndex + 1 }}</span></div>
      <div class="pd-drawer-body">
        <div class="pd-block-title">画像 · {{ drawerVersion.personas.length }}</div>
        <div v-for="(persona, index) in drawerVersion.personas" :key="`drawer-p-${index}`" class="pd-drawer-row">
          {{ persona.name }} · {{ persona.gender }} · {{ persona.age }}
        </div>
        <div class="pd-block-title pd-drawer-scenarios-title">场景 · {{ drawerVersion.scenarios.length }}</div>
        <div v-for="(scenario, index) in drawerVersion.scenarios" :key="`drawer-s-${index}`" class="pd-drawer-row">
          {{ scenario.name }} · 短板：{{ scenario.decisiveGap || '—' }}
        </div>
      </div>
      <div class="pd-drawer-foot">
        <button
          class="ghost small danger delete-control"
          type="button"
          aria-label="清空已采纳画像和场景"
          title="清空已采纳画像和场景"
          data-tooltip="清空已采纳画像和场景"
          @click="clearAdopted"
        >清空采纳</button>
      </div>
    </aside>
  </div>
</template>
