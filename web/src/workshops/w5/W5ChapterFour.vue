<script setup>
import { computed } from 'vue'
import { useWork5Store } from '../../stores/work5'
import W5Editable from './W5Editable.vue'
import W5EvidenceBlock from './W5EvidenceBlock.vue'
import W5Provenance from './W5Provenance.vue'
import W5UpstreamButton from './W5UpstreamButton.vue'

const store = useWork5Store()
const revision = computed(() => store.revision)
const mix = computed(() => {
  if (revision.value < 0) return {}
  return store.data.ch4_mix || {}
})
const pTable = computed(() => mix.value.pTable || {})
const pTableHas = computed(() =>
  pRows.some(([key]) => {
    const row = pTable.value[key] || {}
    return ['core', 'actions', 'nums'].some(field => String(row[field] || '').trim())
  }) || ['product', 'price', 'place', 'promotion'].some(key => String(mix.value[key] || '').trim()))
const fourCEmpty = computed(() =>
  ['customerValue', 'customerCost', 'convenience', 'communication']
    .every(key => !String(mix.value[key] || '').trim()))

const pRows = [
  ['product', '产品'],
  ['price', '价格'],
  ['place', '渠道'],
  ['promotion', '促销'],
]
const cRows = [
  ['customerValue', 'C', 'Customer Value', '客户价值'],
  ['customerCost', 'C', 'Customer Cost', '客户成本'],
  ['convenience', 'C', 'Convenience', '客户便利'],
  ['communication', 'C', 'Communication', '客户沟通'],
]
const deltaRows = computed(() => {
  if (revision.value < 0) return []
  return window.Work5?.w1DeltaRows?.(3) || []
})

async function import4P(event) {
  await store.import4P(event.currentTarget)
}

async function polish4P(event) {
  await store.aiPolish4P(event.currentTarget)
}

async function summary4P(event) {
  await store.aiSummary4P(event.currentTarget)
}

async function convert4C(event) {
  await store.convert4C(event.currentTarget)
}

async function draftReaction(event) {
  await store.aiReaction(event.currentTarget)
}
</script>

<template>
  <section class="chapter" data-chapter="4">
    <div class="chapter-head"><h2>4 营销组合</h2></div>
    <div class="plate">
      <W5Provenance :work="4" label="渠道路径 · 4P · 4C · 反应机制" />
      <div class="ai-actions">
        <button type="button" class="ghost small w5-btn" @click="import4P">
          {{ mix.product ? '重新导入' : '从 Work 4 导入' }}
        </button>
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="polish-4p"
          data-hamster-loader="true"
          @click="polish4P"
        >AI 润色 4P（保持结构）</button>
      </div>

      <div class="sub-head"><h3>4.1 渠道路径</h3></div>
      <W5Editable
        class="chapter-text ctl-inset"
        path="ch4_mix.route"
        aria-label="渠道路径"
        placeholder="点击此处输入模式 / 路径 / 节奏…"
        :model-value="mix.route || ''"
        @update:model-value="value => store.setMixField('route', value)"
      />

      <div class="sub-head"><h3>4.2 营销组合 4P</h3></div>
      <div class="sub-head"><h3>4.2.1 4P 摘要表</h3></div>
      <div class="ai-actions">
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="4p-summary"
          data-square-loader="true"
          @click="summary4P"
        >{{ pTableHas ? '重新生成 4P 表' : 'AI 总结 4P 表' }}</button>
      </div>
      <div class="fourp-table">
        <div class="tbl-caption">表 4-1 营销组合 4P 摘要</div>
        <div class="table-wrap">
          <table class="paper-tbl">
            <thead>
              <tr><th>要素</th><th>核心策略</th><th>关键举措</th><th>关键数字 / 依据</th></tr>
            </thead>
            <tbody>
              <tr v-for="[key, label] in pRows" :key="key">
                <td class="elem">{{ label }}</td>
                <W5Editable
                  tag="td"
                  class="w5-cell-edit"
                  :path="`ch4_mix.pTable.${key}.core`"
                  :aria-label="`${label}核心策略`"
                  placeholder="核心策略"
                  :model-value="pTable[key]?.core || ''"
                  @update:model-value="value => store.setPTableField(key, 'core', value)"
                />
                <W5Editable
                  tag="td"
                  class="w5-cell-edit"
                  :path="`ch4_mix.pTable.${key}.actions`"
                  :aria-label="`${label}关键举措`"
                  placeholder="· 关键举措"
                  :model-value="pTable[key]?.actions || ''"
                  @update:model-value="value => store.setPTableField(key, 'actions', value)"
                />
                <W5Editable
                  tag="td"
                  class="w5-cell-edit"
                  :path="`ch4_mix.pTable.${key}.nums`"
                  :aria-label="`${label}关键数字`"
                  placeholder="—"
                  :model-value="pTable[key]?.nums || ''"
                  @update:model-value="value => store.setPTableField(key, 'nums', value)"
                />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="sub-head"><h3>4.2.2 渠道结构</h3></div>
      <W5EvidenceBlock method="channelBlock" :revision="store.revision" />

      <div class="sub-head"><h3>4.2.3 媒介预算构成</h3></div>
      <W5EvidenceBlock method="budgetBarBlock" :revision="store.revision" />

      <details class="detail-layer">
        <summary>4P 详述</summary>
        <W5Editable
          v-for="[key, label] in pRows"
          :key="key"
          class="chapter-text ctl-inset"
          :path="`ch4_mix.${key}`"
          :aria-label="`${label}详述`"
          :placeholder="`${label}详述`"
          :model-value="mix[key] || ''"
          @update:model-value="value => store.setMixField(key, value)"
        />
      </details>

      <div class="sub-head"><h3>4.3 4C：客户价值 / 成本 / 便利 / 沟通</h3></div>
      <div class="ai-actions">
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="4c"
          data-cup-loader="true"
          @click="convert4C"
        >{{ fourCEmpty ? 'AI 生成 4C' : '重新生成 4C' }}</button>
      </div>
      <div class="four-grid">
        <div v-for="[key, letter, en, zh] in cRows" :key="key" class="four-cell">
          <div class="four-label">{{ letter }} · {{ en }}</div>
          <div class="four-name">{{ zh }}</div>
          <W5Editable
            class="four-text ctl-inset"
            :path="`ch4_mix.${key}`"
            :aria-label="zh"
            placeholder="点击此处输入…"
            :model-value="mix[key] || ''"
            @update:model-value="value => store.setMixField(key, value)"
          />
        </div>
      </div>

      <div class="sub-head"><h3>4.4 反应机制</h3></div>
      <div v-if="deltaRows.length" class="plate w5-reaction-evidence">
        <span class="plate-label">反应机制 · W1 指标 Δ（偏差最大 3 项）</span>
        <div v-for="row in deltaRows" :key="`${row.dim}:${row.name}`" class="evidence-line">
          {{ row.dim || '—' }} · {{ row.name || '—' }}：自评
          {{ Math.round(row.self * 100) / 100 }} → 实测
          {{ Math.round(row.actual * 100) / 100 }}
          （Δ {{ row.delta > 0 ? '+' : '' }}{{ row.delta.toFixed(1) }}）
        </div>
      </div>
      <div v-else class="warning">
        Work 1 尚未完成实测调研，先去 Work 1 完成调研后再起草反应机制。
        <W5UpstreamButton :work="1" step="survey" label="去调研与实测修改" />
      </div>
      <div class="ai-actions">
        <button
          type="button"
          class="primary small w5-btn w5-ai-btn"
          data-w5-ai="reaction"
          data-domino-loader="true"
          :disabled="!deltaRows.length"
          @click="draftReaction"
        >{{ mix.reactionMechanism ? '重新生成反应机制' : 'AI 起草反应机制' }}</button>
      </div>
      <W5Editable
        class="chapter-text ctl-inset"
        path="ch4_mix.reactionMechanism"
        aria-label="反应机制"
        placeholder="点击此处输入或点上方 AI 起草：针对认知断点给出监测与反应机制…"
        :model-value="mix.reactionMechanism || ''"
        @update:model-value="value => store.setReactionMechanism(value)"
      />
    </div>
  </section>
</template>
