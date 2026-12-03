<script setup>
import { computed, onMounted, ref } from 'vue'
import W1BarChart from '../w1/W1BarChart.vue'
import W4AiDraft from './W4AiDraft.vue'
import { ChoiceGrid as W4ChoiceGrid } from '../../components/controls'
import W4DataTable from './W4DataTable.vue'
import W4Narrative from './W4Narrative.vue'
import { useWork4Store } from '../../stores/work4'

const store = useWork4Store()
const root = ref(null)
const revision = computed(() => store.revision)
const price = computed(() => {
  if (revision.value < 0) return {}
  return store.data.price || {}
})

const strategyOptions = [
  { value: 'cost-plus', label: '成本加成', description: '成本加固定比例，适合成熟品类与价格敏感客户。' },
  { value: 'value', label: '价值定价', description: '基于客户感知价值，适合差异化与情感价值强的品牌。' },
  { value: 'competitive', label: '竞争定价', description: '紧贴主要竞品，适合同质化、竞争激烈的市场。' },
  { value: 'penetration', label: '渗透定价', description: '低价快速抢占份额，适合网络效应强的品类。' },
  { value: 'skimming', label: '撇脂定价', description: '高价收割早期用户，适合创新强、稀缺供给。' },
]

const tierColumns = [
  { key: 'name', label: '档位名' },
  { key: 'targetSegment', label: '目标客群' },
  { key: 'price', label: '价格', type: 'number' },
  { key: 'unit', label: '单位/币种', width: '110px' },
  { key: 'hero', label: '主力款', type: 'check', width: '72px' },
  { key: 'notes', label: '备注' },
]

const channelColumns = [
  { key: 'channel', label: '渠道' },
  { key: 'priceAdjustment', label: '价格调整' },
  { key: 'rationale', label: '理由' },
]

const promotionColumns = [
  { key: 'occasion', label: '节点' },
  { key: 'discount', label: '折扣/机制' },
  { key: 'period', label: '时段' },
]

const tierChartItems = computed(() => {
  if (revision.value < 0) return []
  return (store.data.price?.tiers || [])
    .filter(row => row.price != null && row.price !== '')
    .map(row => ({
      label: row.name + (row.hero ? ' · HERO' : ''),
      value: Number(row.price) || 0,
    }))
})

function setStrategy(value) {
  store.setPriceField('strategy', value)
}

function setTable(key, index, column, value) {
  store.setTableValue('price', key, index, column, value)
}

function addTable(key) {
  store.addPriceTableRow(key)
  notifyChange()
}

function saveAfterDelete() {
  store.save()
  notifyChange()
}

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

onMounted(() => {
  store.prefillPriceContexts(false)
})
</script>

<template>
  <div ref="root" class="w4-price">
    <W4AiDraft
      section="price"
      label="AI 起草定价建议"
      short-label="定价建议"
      loader="cradle"
    />
    <W4Narrative :section-data="price" />

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PRICING STRATEGY</span>
          <h4>定价策略</h4>
        </div>
      </div>
      <W4ChoiceGrid
        :options="strategyOptions"
        :model-value="price.strategy"
        :columns="3"
        :revision="store.revision"
        aria-label="定价策略"
        @change="setStrategy"
      />
      <label class="w4-field">
        <span>选择理由</span>
        <textarea
          class="sbu-textarea"
          rows="2"
          placeholder="为什么选择这套定价逻辑"
          :value="price.strategyNote"
          @input="store.setPriceField('strategyNote', $event.target.value)"
        ></textarea>
      </label>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PRICE ARCHITECTURE</span>
          <h4>价格档位</h4>
        </div>
      </div>
      <W4DataTable
        :rows="price.tiers"
        :columns="tierColumns"
        noun="价格档位"
        add-label="+ 添加价格档位"
        table-class="w4-table--tiers"
        :revision="store.revision"
        @set="(index, key, value) => setTable('tiers', index, key, value)"
        @add="addTable('tiers')"
        @change="saveAfterDelete"
      />
      <div v-if="tierChartItems.length" class="w4-chart">
        <div class="w4-chart-head">
          <span class="w4-kicker">PRICE MAP</span>
          <span>价格档位图</span>
        </div>
        <W1BarChart :items="tierChartItems" :decimals="0" />
      </div>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">CHANNEL DIFFERENTIATION</span>
          <h4>渠道差异化定价</h4>
        </div>
      </div>
      <W4DataTable
        :rows="price.channelPricing"
        :columns="channelColumns"
        noun="渠道定价"
        add-label="+ 添加渠道定价"
        table-class="w4-table--channel-pricing"
        :revision="store.revision"
        @set="(index, key, value) => setTable('channelPricing', index, key, value)"
        @add="addTable('channelPricing')"
        @change="saveAfterDelete"
      />
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PROMOTION RHYTHM</span>
          <h4>促销节奏</h4>
        </div>
      </div>
      <W4DataTable
        :rows="price.promotions"
        :columns="promotionColumns"
        noun="促销节奏"
        add-label="+ 添加促销节奏"
        table-class="w4-table--promotions"
        :revision="store.revision"
        @set="(index, key, value) => setTable('promotions', index, key, value)"
        @add="addTable('promotions')"
        @change="saveAfterDelete"
      />
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">MARKET CONTEXT</span>
          <h4>竞品与跨文化校准</h4>
        </div>
      </div>
      <label class="w4-field">
        <span>竞品价格信息</span>
        <textarea
          class="sbu-textarea"
          rows="4"
          placeholder="目标竞品的价格 / 定价档位 / 促销价（自动从 Work 1 预填）"
          :value="price.competitorPrices"
          @input="store.setPriceField('competitorPrices', $event.target.value)"
        ></textarea>
      </label>
      <div class="w4-field-grid">
        <label class="w4-field">
          <span>购买力 / PPP 校准</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="目标市场可支配收入、价格敏感度、与母国市场的价差"
            :value="price.ppp"
            @input="store.setPriceField('ppp', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>数字 / 尾数 / 税</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="吉庆数字、.99/.95 习惯、是否含税、增值税惯例"
            :value="price.pricingNumbers"
            @input="store.setPriceField('pricingNumbers', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>汇率敏感度 / 本币结算</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="本币稳定性、汇损风险、对冲策略"
            :value="price.fxSensitivity"
            @input="store.setPriceField('fxSensitivity', $event.target.value)"
          ></textarea>
        </label>
      </div>
    </section>
  </div>
</template>
