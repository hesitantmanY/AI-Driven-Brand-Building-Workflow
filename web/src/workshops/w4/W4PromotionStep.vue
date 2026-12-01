<script setup>
import { computed, ref } from 'vue'
import W1HundredField from '../w1/W1HundredField.vue'
import W4AiDraft from './W4AiDraft.vue'
import W4DataTable from './W4DataTable.vue'
import W4Narrative from './W4Narrative.vue'
import { useWork4Store } from '../../stores/work4'

const store = useWork4Store()
const root = ref(null)
const revision = computed(() => store.revision)
const promotion = computed(() => {
  if (revision.value < 0) return {}
  return store.data.promotion || {}
})
const route = computed(() => {
  if (revision.value < 0) return {}
  return store.data.route || {}
})

const advertisingColumns = [
  { key: 'media', label: '媒介' },
  { key: 'budgetShare', label: '预算占比%', type: 'number', width: '120px' },
  { key: 'message', label: '核心信息' },
  { key: 'kpi', label: 'KPI' },
]

const prColumns = [
  { key: 'event', label: '事件' },
  { key: 'timing', label: '时机' },
  { key: 'expectedReach', label: '预期触达' },
]

const salesColumns = [
  { key: 'tactic', label: '手段' },
  { key: 'mechanic', label: '机制' },
  { key: 'period', label: '时段' },
]

const budgetSegments = computed(() => {
  if (revision.value < 0) return []
  const rows = (promotion.value.advertising || []).filter(row => Number(row.budgetShare) > 0)
  const total = rows.reduce((sum, row) => sum + Number(row.budgetShare || 0), 0)
  if (!total) return []
  const colors = ['#1a1a1a', '#3a3a3a', '#5a5a5a', '#7a7a7a', '#9a9a9a', '#bababa']
  return rows.map((row, index) => ({
    label: row.media || `媒介 ${index + 1}`,
    count: Math.round((Number(row.budgetShare) / total) * 100),
    color: colors[index % colors.length],
  }))
})

function setTable(key, index, column, value) {
  store.setTableValue('promotion', key, index, column, value)
}

function addTable(key) {
  store.addPromotionTableRow(key)
  notifyChange()
}

function saveAfterDelete() {
  store.save()
  notifyChange()
}

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}
</script>

<template>
  <div ref="root" class="w4-promotion">
    <div v-if="route.oemType && route.oemType !== 'OBM'" class="warning w4-oem-warning">
      <strong>{{ route.oemType }} 模式提示：</strong>
      <span>此模式下面向 C 端的品牌广告/PR 主要由委托方负责；下表可用于企业级 B2B 传播，消费者品牌资产不会沉淀到本企业。</span>
    </div>

    <W4AiDraft
      section="promotion"
      label="AI 起草传播方案"
      short-label="传播方案"
      loader="bounce"
    />
    <W4Narrative :section-data="promotion" />

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">CAMPAIGN IDEA</span>
          <h4>传播主题</h4>
        </div>
      </div>
      <label class="w4-field">
        <span>传播主题（一句话）</span>
        <input
          class="sbu-input"
          placeholder="传播主题，与价值主张 / Slogan 一致"
          :value="promotion.theme"
          @input="store.setPromotionField('theme', $event.target.value)"
        />
      </label>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PAID MEDIA</span>
          <h4>广告 / 媒介投放</h4>
        </div>
      </div>
      <W4DataTable
        :rows="promotion.advertising"
        :columns="advertisingColumns"
        noun="媒介"
        add-label="+ 添加媒介"
        table-class="w4-table--advertising"
        :revision="store.revision"
        @set="(index, key, value) => setTable('advertising', index, key, value)"
        @add="addTable('advertising')"
        @change="saveAfterDelete"
      />
      <div v-if="budgetSegments.length" class="w4-chart">
        <div class="w4-chart-head">
          <span class="w4-kicker">BUDGET FIELD</span>
          <span>媒介预算</span>
        </div>
        <W1HundredField :segments="budgetSegments" />
      </div>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PUBLIC RELATIONS</span>
          <h4>公关事件</h4>
        </div>
      </div>
      <W4DataTable
        :rows="promotion.pr"
        :columns="prColumns"
        noun="公关事件"
        add-label="+ 添加公关事件"
        table-class="w4-table--pr"
        :revision="store.revision"
        @set="(index, key, value) => setTable('pr', index, key, value)"
        @add="addTable('pr')"
        @change="saveAfterDelete"
      />
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">SALES PROMOTION</span>
          <h4>销售促进</h4>
        </div>
      </div>
      <W4DataTable
        :rows="promotion.salesPromotion"
        :columns="salesColumns"
        noun="促销手段"
        add-label="+ 添加促销手段"
        table-class="w4-table--sales-promotion"
        :revision="store.revision"
        @set="(index, key, value) => setTable('salesPromotion', index, key, value)"
        @add="addTable('salesPromotion')"
        @change="saveAfterDelete"
      />
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">CRM & RETENTION</span>
          <h4>CRM 与复购</h4>
        </div>
      </div>
      <div class="w4-field-grid">
        <label class="w4-field">
          <span>CRM 工具</span>
          <input
            class="sbu-input"
            placeholder="CRM 工具"
            :value="promotion.crm.tool"
            @input="store.setCrmField('tool', $event.target.value)"
          />
        </label>
        <label class="w4-field">
          <span>会员体系</span>
          <input
            class="sbu-input"
            placeholder="会员体系"
            :value="promotion.crm.membership"
            @input="store.setCrmField('membership', $event.target.value)"
          />
        </label>
      </div>
      <label class="w4-field">
        <span>复购激励</span>
        <input
          class="sbu-input"
          placeholder="复购激励"
          :value="promotion.crm.repurchase"
          @input="store.setCrmField('repurchase', $event.target.value)"
        />
      </label>
      <label class="w4-field">
        <span>CRM 备注</span>
        <textarea
          class="sbu-textarea"
          rows="2"
          placeholder="会员分层、触达节奏、数据回流"
          :value="promotion.crm.notes"
          @input="store.setCrmField('notes', $event.target.value)"
        ></textarea>
      </label>
      <label class="w4-field">
        <span>内容策略（KOL/KOC、UGC、品牌叙事节奏）</span>
        <textarea
          class="sbu-textarea"
          rows="3"
          placeholder="KOL/KOC 矩阵、UGC 引导、品牌叙事节奏"
          :value="promotion.contentStrategy"
          @input="store.setPromotionField('contentStrategy', $event.target.value)"
        ></textarea>
      </label>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">CROSS-CULTURAL COMMUNICATION</span>
          <h4>跨文化传播</h4>
        </div>
      </div>
      <div class="w4-field-grid">
        <label class="w4-field">
          <span>高 / 低语境</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="高语境重隐喻关系画面，低语境重直白事实"
            :value="promotion.context"
            @input="store.setPromotionField('context', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>禁忌与本地节日</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="宗教、颜色、符号、性别表达、营销节点禁忌"
            :value="promotion.taboos"
            @input="store.setPromotionField('taboos', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>KOL/KOC 分层</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="头部 / 腰部 / 素人及平台选择"
            :value="promotion.kolTiers"
            @input="store.setPromotionField('kolTiers', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>语言 / 翻译 / 本地代言</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="语言策略、翻译要求、本地代言建议"
            :value="promotion.language"
            @input="store.setPromotionField('language', $event.target.value)"
          ></textarea>
        </label>
      </div>
    </section>
  </div>
</template>
