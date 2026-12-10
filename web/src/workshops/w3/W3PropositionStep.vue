<script setup>
import { computed, onMounted, ref } from 'vue'
import { DeleteBinButton } from '../../components/controls'
import { useAppStore } from '../../stores/app'
import { useWork3Store } from '../../stores/work3'
import W3PropositionAi from './W3PropositionAi.vue'

const store = useWork3Store()
const appStore = useAppStore()
const root = ref(null)
const dragId = ref('')
const inDemo = computed(() => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
})
const proposition = computed(() => store.data.proposition || {})
const alternatives = computed(() => proposition.value.alternatives || [])
const positioning = computed(() => proposition.value.positioning || {})
const selected = computed(() => {
  void store.revision
  const Work3 = window.Work3
  if (typeof Work3?.selectedCoreCandidates === 'function') return Work3.selectedCoreCandidates()
  return (store.data.candidates || []).filter(candidate => candidate.selected)
})
const preview = computed(() => {
  const p = positioning.value
  return `${p.brand || '〔品牌〕'} 是为 ${p.audience || '〔目标客群〕'} 提供 ${p.coreValue || '〔核心价值〕'} 的 ${p.category || '〔品类〕'}。`
})
const valueChain = computed(() => {
  try {
    const env = window.__gbw?.getState?.()?.work1?.environment
    const text = (env && env.ourCapabilities && env.ourCapabilities.smileCurve)
      || (typeof window.Work1?.smileConclusion === 'function' ? window.Work1.smileConclusion() : '')
    return String(text || '').trim()
  } catch (_) {
    return ''
  }
})

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function onDragStart(event, candidate) {
  if (inDemo.value) return
  dragId.value = candidate.id
  event.dataTransfer?.setData('text/plain', candidate.id)
}

function onDrop(event, candidate) {
  event.preventDefault()
  if (inDemo.value) return
  const id = dragId.value || event.dataTransfer?.getData('text/plain')
  if (!id || id === candidate.id) return
  store.moveCoreValue(id, candidate.id)
  dragId.value = ''
  notifyChange()
}

function removeAlternative(index, event) {
  window.Work3?.removeAlternative?.(index, event?.currentTarget)
}

function addAlternative() {
  store.addPropositionAlternative('')
  notifyChange()
}

function isChosen(alternative) {
  const text = String(alternative?.text || '')
  return text.trim() !== '' && text === String(proposition.value.chosenValueText || '')
}

function chooseAlternative(index) {
  if (!isChosenCandidate(index)) {
    window.showToast?.('请先填写备选主张')
    return
  }
  store.chooseProposition(index)
  notifyChange()
}

function isChosenCandidate(index) {
  return String(alternatives.value[index]?.text || '').trim() !== ''
}

function deleteAlternativeLabel(alternative, index) {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('价值主张候选', alternative?.text || '', index, alternatives.value, item => item.text)
  }
  return '删除价值主张候选：' + (String(alternative?.text || '').trim() || `第 ${index + 1} 项`)
}

onMounted(() => {
  // 案例只读：不得写入。非案例下用「派生默认值」预填品牌名——只写内存、不标脏，
  // 否则仅仅打开 3.4 就会把工作区变成「未保存」。
  if (inDemo.value) return
  if (!positioning.value.brand) {
    const name = window.__gbw?.getState?.()?.work1?.sbu?.name || ''
    if (name) store.prefillPositioningBrand(name)
  }
})
</script>

<template>
  <div ref="root" class="w3-proposition">
    <h4>入选核心卖点（拖拽排序 = 主辅）</h4>
    <div v-if="!selected.length" class="warning">尚未在矩阵中选择卖点。</div>
    <div v-else class="w3-core-list">
      <div
        v-for="(candidate, index) in selected"
        :key="candidate.id"
        class="card w3-core-card"
        :draggable="inDemo ? 'false' : 'true'"
        @dragstart="onDragStart($event, candidate)"
        @dragover.prevent
        @drop="onDrop($event, candidate)"
      >
        <span class="mono w3-core-index">#{{ index + 1 }}</span>
        <div class="w3-core-body">
          <div class="w3-core-name">{{ candidate.name }}</div>
          <div class="hint">{{ (candidate.description || '').slice(0, 60) }}</div>
        </div>
      </div>
    </div>

    <W3PropositionAi />

    <h4>价值主张备选</h4>
    <p class="hint">
      由上方「AI 起草主张与定位」生成，示例案例中为预置演示数据；可直接逐条改写，删光后仍可手动添加。
    </p>
    <div>
      <div
        v-for="(alternative, index) in alternatives"
        :key="alternative.id"
        class="card w3-alt-card"
        :class="{ selected: isChosen(alternative) }"
      >
        <div class="w3-alt-row">
          <textarea
            rows="2"
            class="sbu-textarea"
            placeholder="为谁、提供什么、有何不同"
            :value="alternative.text"
            @input="store.setPropositionAlternative(index, $event.target.value)"
          ></textarea>
          <div class="w3-alt-actions">
            <button
              type="button"
              class="small primary w3-alt-choose"
              :class="{ 'is-chosen': isChosen(alternative) }"
              :disabled="isChosen(alternative)"
              :aria-pressed="isChosen(alternative)"
              @click="chooseAlternative(index)"
            >{{ isChosen(alternative) ? '已选定' : '选定' }}</button>
            <DeleteBinButton
              small
              :label="deleteAlternativeLabel(alternative, index)"
              @trigger="removeAlternative(index, $event)"
            />
          </div>
        </div>
      </div>
    </div>
    <button type="button" class="w3-alt-add" @click="addAlternative">+ 添加备选主张</button>

    <hr class="rule" />
    <h4>定位句（四要素填空）</h4>
    <div class="grid2">
      <label class="field">
        <span>品牌</span>
        <input :value="positioning.brand" @input="store.setPositioningField('brand', $event.target.value)" />
      </label>
      <label class="field">
        <span>品类</span>
        <input :value="positioning.category" @input="store.setPositioningField('category', $event.target.value)" />
      </label>
    </div>
    <label class="field">
      <span>目标客群</span>
      <input :value="positioning.audience" @input="store.setPositioningField('audience', $event.target.value)" />
    </label>
    <label class="field">
      <span>核心价值（差异化卖点 + 可量化利益）</span>
      <textarea rows="2" :value="positioning.coreValue" @input="store.setPositioningField('coreValue', $event.target.value)"></textarea>
    </label>

    <div v-if="valueChain" class="callout w3-vc">
      <span class="callout-title">价值链重心 · 来自 Work1 微笑曲线</span>
      <p>{{ valueChain }}</p>
    </div>

    <div class="callout">
      <span class="callout-title">定位句预览</span>
      <p class="w3-positioning-preview">{{ preview }}</p>
    </div>
    <p class="hint">示例：比亚迪海狮 05EV 是为城市通勤家庭提供 5 分钟快充 + 405km 续航的高性价比纯电小型 SUV。</p>

    <div class="callout w3-soul">
      <span class="callout-title">灵魂三问自检</span>
      <p>这个价值主张长期成立吗？对客户真的有利吗？经得起社会拷问吗？（伦理 / 文化禁忌 / 长期影响）</p>
    </div>
  </div>
</template>
