<script setup>
import { computed, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'
import W1ValuesAiDraft from './W1ValuesAiDraft.vue'

/* 1.7 客户价值框架 — complete Vue slice. Runtime state stays the persistence
   source: dimension tags and the three axes go through Pinia actions; chip
   removal keeps Interaction.removeItem (undo). */
const store = useWork1Store()
const root = ref(null)

const DIMS = [
  { key: 'functional', title: '功能性价值', desc: '解决具体问题 / 性能 / 可靠性' },
  { key: 'emotional', title: '情感性价值', desc: '感受 / 情绪 / 自我表达' },
  { key: 'social', title: '社会性价值', desc: '身份 / 归属 / 社交货币' },
  { key: 'epistemic', title: '认知性价值', desc: '新奇 / 学习 / 好奇心' },
  { key: 'conditional', title: '条件性价值', desc: '特定场景 / 时节 / 文化' },
]

const AXES = [
  { key: 'chosenFunctional', label: '功能主轴', ph: '例：可追溯原产地 · 节气限定' },
  { key: 'chosenEmotional', label: '情感主轴', ph: '例：慢生活仪式感 · 文化亲近' },
  { key: 'chosenSocial', label: '社会主轴', ph: '例：高品位送礼场景 · 文化身份认同' },
]

const values = computed(() => store.data.values || {})
const pad = index => String(index + 1).padStart(2, '0')

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function onField(key, event) {
  store.setValuesField(key, event.target.value)
}

/* Same tag semantics as the persona card: IME Enter commits the composition
   (no tag yet), blur commits anything typed but not entered. */
function commitTag(dimKey, event) {
  if (event && event.isComposing) return false
  const input = event && event.target
  const ok = store.addValuesTag(dimKey, input ? input.value : '')
  if (ok) {
    if (input) input.value = ''
    notifyChange()
  }
  return ok
}

function onTagEnter(dimKey, event) {
  if (event && event.isComposing) return
  event.preventDefault()
  commitTag(dimKey, event)
}

async function removeTag(dimKey, index, tag, event) {
  const Interaction = window.Interaction
  if (!Interaction || typeof Interaction.removeItem !== 'function') return
  await Interaction.removeItem({
    list: () => store.valuesTagList(dimKey),
    index,
    type: '价值要素',
    name: tag,
    trigger: event.currentTarget,
    onChange: notifyChange,
  })
}
</script>

<template>
  <div ref="root" class="w1-values-vue">
    <p class="values-lead">
      从功能 / 情感 / 社会 / 认知 / 条件五维提炼客户价值要素，选定三条主轴并写清取舍理由（调研洞察是输入）。
    </p>

    <W1ValuesAiDraft />

    <div class="hallmark-list hallmark-value-list">
      <article v-for="(dim, index) in DIMS" :key="dim.key" class="hallmark-item">
        <div class="hallmark-num">{{ pad(index) }}</div>
        <div class="hallmark-mid">
          <h4 class="hallmark-headline">{{ dim.title }}</h4>
          <p class="hallmark-hint">{{ dim.desc }}</p>
          <div class="chip-row values-chip-row">
            <span v-for="(tag, tagIndex) in (values[dim.key] || [])" :key="`${dim.key}-${tagIndex}-${tag}`" class="chip">
              {{ tag }}
              <button
                type="button"
                class="chip-remove"
                :aria-label="`删除价值要素：${tag}`"
                :title="`删除价值要素：${tag}`"
                @click="removeTag(dim.key, tagIndex, tag, $event)"
              >×</button>
            </span>
            <input
              class="values-tag-input"
              type="text"
              placeholder="输入后回车添加"
              @keydown.enter="onTagEnter(dim.key, $event)"
              @blur="commitTag(dim.key, $event)"
            />
          </div>
        </div>
        <div class="hallmark-right">
          <span class="hallmark-label">KEY POINTS</span>
          <div class="hallmark-count">
            <span class="hallmark-count-num">{{ (values[dim.key] || []).length }}</span> values
          </div>
        </div>
      </article>
    </div>

    <hr class="rule" />
    <h3>选定的三层核心价值</h3>

    <div class="values-axes">
      <label v-for="axis in AXES" :key="axis.key" class="values-axis">
        <span class="values-axis-label">{{ axis.label }}</span>
        <input
          class="sbu-input"
          type="text"
          :value="values[axis.key] || ''"
          :placeholder="axis.ph"
          @input="onField(axis.key, $event)"
        />
      </label>
      <label class="values-axis values-axis--full">
        <span class="values-axis-label">取舍理由</span>
        <textarea
          class="sbu-textarea"
          rows="4"
          :value="values.rationale || ''"
          placeholder="为什么是这三条？为什么放弃了另两条？"
          @input="onField('rationale', $event)"
        ></textarea>
      </label>
    </div>
  </div>
</template>