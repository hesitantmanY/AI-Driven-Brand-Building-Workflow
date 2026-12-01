<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5Editable from './W5Editable.vue'
import W5Provenance from './W5Provenance.vue'

const store = useWork5Store()
const revision = computed(() => store.revision)
const env = computed(() => {
  if (revision.value < 0) return {}
  return store.data.ch2_environment || {}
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
            class="pest-text"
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
          <div class="items">
            <W5Editable
              v-for="(item, index) in env[key] || []"
              :key="`${key}:${index}`"
              class="item"
              :path="`ch2_environment.${key}.${index}`"
              :aria-label="`${label}第 ${index + 1} 条`"
              :model-value="item"
              @update:model-value="value => store.setSwotItem(key, index, value)"
            />
            <W5Editable
              :key="`add:${key}`"
              class="item item-add"
              :path="`ch2_environment.${key}.__add`"
              :aria-label="`添加${label}`"
              placeholder=""
              model-value=""
              :live="false"
              @commit="value => addSwot(key, value)"
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
