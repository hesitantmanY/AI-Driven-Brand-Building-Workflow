<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5Editable from './W5Editable.vue'
import W5Provenance from './W5Provenance.vue'

const store = useWork5Store()
const revision = computed(() => store.revision)
/* 四轴列表要克隆：直接返回 store 里的数组时，append/splice 只在下一次动作
   触发重渲染时才被带出来（添加/删除"看起来没生效"）。每次 revision 变化换新引用。 */
const env = computed(() => {
  if (revision.value < 0) return {}
  const src = store.data.ch2_environment || {}
  const clone = list => Array.isArray(list) ? list.slice() : []
  return {
    ...src,
    strengths: clone(src.strengths),
    weaknesses: clone(src.weaknesses),
    opportunities: clone(src.opportunities),
    threats: clone(src.threats),
  }
})

const pestCells = [
  ['political', 'P', 'POLITICAL'],
  ['economic', 'E', 'ECONOMIC'],
  ['social', 'S', 'SOCIAL'],
  ['technological', 'T', 'TECHNOLOGICAL'],
]
const swotCells = [
  ['strengths', 'S', '优势'],
  ['weaknesses', 'W', '劣势'],
  ['opportunities', 'O', '机会'],
  ['threats', 'T', '威胁'],
]

async function importPest(event) {
  await store.importPest(event.currentTarget)
}

async function generateSwot(event) {
  await store.aiSwot(event.currentTarget)
}

function addSwot(key, value) {
  if (String(value || '').trim()) store.addSwotItem(key, value)
}

function readNodeText(node) {
  const raw = node?.innerText !== undefined ? node.innerText : (node?.textContent || '')
  return String(raw).replace(/\r\n?/g, '\n').replace(/\n+$/g, '').trim()
}

/* 回车即处理，不产生换行：添加行 → 建条目并清空、保持焦点；已有条目 → 提交，
   清空后提交等于删除（setSwotItem 对空值走 splice）。 */
function commitSwotEnter(key, index, event) {
  // 输入法候选期的回车是「选中候选词」，不是提交：直接放过，也不要 preventDefault
  // （模板因此不挂 .prevent，改在这里手动拦），否则中文输入会被吞。
  if (event.isComposing || event.keyCode === 229) return
  event.preventDefault()
  const node = event.currentTarget
  const value = readNodeText(node)
  if (index == null) {
    if (value) store.addSwotItem(key, value)
    node.textContent = ''
    node.focus()
    return
  }
  store.setSwotItem(key, index, value)
  if (!value) node.blur()
}
</script>

<template>
  <section class="chapter" data-chapter="2">
    <div class="chapter-head"><h2>2 环境分析</h2></div>
    <div class="plate">
      <W5Provenance :work="1" label="PEST（政治/经济/社会/技术）· SWOT" step="environment" />

      <div class="sub-head"><h3>2.1 PEST · 政治 / 经济 / 社会 / 技术</h3></div>
      <div class="ai-actions">
        <button type="button" class="ghost small w5-btn" @click="importPest">
          {{ pestCells.some(([key]) => String(env[key] || '').trim()) ? '重新导入 PEST' : '从 Work 1 导入 PEST' }}
        </button>
      </div>
      <div class="pest-2x2">
        <div v-for="[key, letter, label] in pestCells" :key="key" class="pest-cell">
          <div class="pest-letter">{{ letter }}</div>
          <div class="pest-label">{{ label }}</div>
          <W5Editable
            class="pest-text ctl-inset"
            :path="`ch2_environment.${key}`"
            :aria-label="label"
            placeholder="点击此处输入…"
            :model-value="env[key] || ''"
            @update:model-value="value => store.setPestField(key, value)"
          />
        </div>
      </div>

      <div class="sub-head"><h3>2.2 SWOT · 优势 / 劣势 / 机会 / 威胁</h3></div>
      <div class="ai-actions">
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="swot"
          data-bounce-loader="true"
          @click="generateSwot"
        >{{ swotCells.some(([key]) => (env[key] || []).length) ? '重新生成 SWOT' : 'AI 生成 SWOT' }}</button>
      </div>
      <div class="swot-2x2">
        <div v-for="[key, letter, label] in swotCells" :key="key" class="swot-cell" :class="key[0]">
          <div class="label">
            <span class="letter">{{ letter }}</span>
            <span>{{ label }}</span>
          </div>
          <div class="items ctl-inset">
            <div v-for="(item, index) in env[key] || []" :key="`${key}:${index}`" class="item-row">
              <span class="item-dot" aria-hidden="true">·</span>
              <W5Editable
                class="item"
                :path="`ch2_environment.${key}.${index}`"
                :aria-label="`${label}第 ${index + 1} 条`"
                :model-value="item"
                @update:model-value="value => store.setSwotItem(key, index, value)"
                @keydown.enter="commitSwotEnter(key, index, $event)"
              />
            </div>
            <div class="item-row item-add-row" :key="`add:${key}`">
              <W5Editable
                class="item item-add"
                :path="`ch2_environment.${key}.__add`"
                :aria-label="`添加${label}`"
                placeholder=""
                model-value=""
                :live="false"
                @commit="value => addSwot(key, value)"
                @keydown.enter="commitSwotEnter(key, null, $event)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
