<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useWork1Store } from '../../stores/work1'
import DeleteBinButton from '../../components/DeleteBinButton.vue'
import W1EnvironmentAiDraft from './W1EnvironmentAiDraft.vue'
import W1SmileCurve from './W1SmileCurve.vue'

const store = useWork1Store()
const root = ref(null)
const aiDraft = ref(null)
const env = computed(() => store.data.environment)

const PEST = [
  { key: 'political', letter: 'P', label: '政治 / 政策 / 法规', ph: '例：东南亚华人对中国传统文化接受度高…' },
  { key: 'economic', letter: 'E', label: '经济 / 汇率 / 购买力', ph: '例：新加坡 2023 年人均 GDP 约 USD 84,000…' },
  { key: 'social', letter: 'S', label: '社会 / 文化 / 人口', ph: '例：华人 25–40 岁群体对节气、慢生活感兴趣…' },
  { key: 'technological', letter: 'T', label: '技术 / 基础设施 / 渠道', ph: '例：Shopee、Lazada、跨境电商渗透率高…' },
]

const BASICS = [
  { key: 'scale', label: '规模与员工', phA: '例：2019 年成立 · 120 人 · 深圳+东莞', phT: '例：500 人 · 东南亚 3 国' },
  { key: 'scope', label: '业务范围', phA: '例：ODM 代工 + 自有品牌出海', phT: '例：自有品牌占比 60%' },
  { key: 'products', label: '产品 / 业务线', phA: '例：3 条线 · 均价 $30-80 · 主销欧美', phT: '例：8 条线 · SKU 破百' },
  { key: 'customers', label: '客户', phA: '例：Amazon 卖家 + 区域经销商', phT: '例：DTC 占比 40%' },
  { key: 'supply', label: '供应链', phA: '例：华南代工厂 · 模具自研', phT: '例：海外仓 + 本地组装' },
  { key: 'performance.share', label: '最近业绩 · 市场份额', phA: '例：2024 营收 ¥8,000w · 市占 3%', phT: '例：市占 8%' },
  { key: 'performance.roi', label: '最近业绩 · ROI', phA: '例：营销 ROI 2.5', phT: '例：ROI 4+' },
  { key: 'performance.growth', label: '最近业绩 · 年增长率', phA: '例：+35% YoY', phT: '例：+50% YoY' },
]

const CAP_LAYERS = [
  {
    num: '1',
    tag: '第 1 层 · 事实',
    title: '5 维能力',
    question: '我们有什么？客观描述家底清单，不需要下结论。',
    fields: [
      { key: 'delivery', label: '交付', hint: '产品或服务？我们能交付什么？' },
      { key: 'core', label: '核心', hint: '别人没有的？能力/资源/关系？' },
      { key: 'brand', label: '品牌', hint: '资产？知名度？溢价？' },
      { key: 'customer', label: '客户', hint: '怎么找到？触达/渠道/关系？' },
      { key: 'compliance', label: '合规', hint: '监管/资质/准入门槛？' },
    ],
  },
  {
    num: '2',
    tag: '第 2 层 · 提炼（依赖第 1 层）',
    title: '3 段判断',
    question: '什么是真本事、什么是软肋？不能空想，必须从第 1 层 5 维里"找出来"。',
    fields: [
      { key: 'defensive', label: '防御性优势', hint: '对手短期难复制的 1-2 点（最值钱）' },
      { key: 'critical', label: '关键劣势', hint: '客户能直接感知的致命短板' },
      { key: 'structural', label: '结构性劣势', hint: '受资源/位置限制、宜绕开而非硬拼' },
    ],
    derive: '3 段判断必须从第 1 层 5 维里提炼（如"制造"+ "技术" → 防御性优势）',
  },
  { num: '3', tag: '第 3 层 · 收敛（依赖第 2 层）', title: '微笑曲线收口', question: '优势/劣势落在价值链哪一端？这一句决定后续定位方向。', smile: true },
  {
    num: '4',
    tag: '第 4 层 · 变量（独立观察）',
    title: '关键趋势',
    question: '未来 12-24 个月要盯什么？与第 3 层定位方向关联。',
    fields: [{ key: 'trends', label: '3 个值得追踪的方向', hint: '例：节气营销、可追溯供应链、KOC 内容种草、私域订阅', rows: 3 }],
    note: 'AI 起草请用本步顶部「起草环境与竞争分析」；必须先填第 1 层 5 维，AI 才有素材生成第 2/3/4 层。',
  },
]

const capabilities = computed(() => env.value.ourCapabilities || {})
const layerFilled = computed(() => {
  const cap = capabilities.value
  return [
    true,
    ['delivery', 'core', 'brand', 'customer', 'compliance'].every(k => (cap[k] || '').trim().length > 5),
    ['defensive', 'critical', 'structural'].every(k => (cap[k] || '').trim().length > 0),
    true,
  ]
})
const openLayers = ref(layerFilled.value.slice())

watch(layerFilled, (now, previous) => {
  if (now[1] && !previous[1]) openLayers.value[1] = true
  if (now[2] && !previous[2]) openLayers.value[2] = true
})

const competitors = computed(() => env.value.competitors || [])

function basicRow(key) {
  const basics = env.value.basics || {}
  if (key.startsWith('performance.')) return basics.performance?.[key.split('.')[1]] || {}
  return basics[key] || {}
}

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function triggerDraft() {
  aiDraft.value?.trigger()
}

function toggleLayer(index) {
  openLayers.value[index] = !openLayers.value[index]
}

function autosize(el) {
  if (!el || !el.style) return
  el.style.height = 'auto'
  el.style.height = el.scrollHeight + 'px'
}

function autosizeAll() {
  root.value?.querySelectorAll('textarea.cell-grow').forEach(autosize)
}

function onCellInput(event, index, key) {
  store.setCompetitorField(index, key, event.target.value)
  autosize(event.target)
}

function addCompetitor() {
  store.addCompetitor()
  notifyChange()
  nextTick(autosizeAll)
}

function deleteLabel(competitor, index) {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('竞品', competitor.name, index, store.competitorList())
  }
  const name = String(competitor.name || '').trim()
  return '删除竞品：' + (name || `未命名竞品，第 ${index + 1} 项`)
}

async function removeCompetitor(competitor, index, event) {
  const Interaction = window.Interaction
  if (!Interaction || typeof Interaction.removeItem !== 'function') return
  await Interaction.removeItem({
    list: () => store.competitorList(),
    index,
    type: '竞品',
    name: () => competitor.name,
    trigger: event.currentTarget,
    onChange: () => {
      store.afterEnvironmentRemoval()
      notifyChange()
    },
  })
}

watch(() => env.value.competitors, () => nextTick(autosizeAll), { deep: true })

onMounted(() => {
  nextTick(autosizeAll)
})
</script>

<template>
  <div ref="root" class="w1-env-vue">
    <W1EnvironmentAiDraft ref="aiDraft" />

    <div class="sbu-cards">
      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">01</span>
          <h3>PEST 宏观扫描</h3>
          <span class="sbu-card-meta">4 QUADRANTS</span>
        </div>
        <div class="env-pest-grid">
          <div v-for="item in PEST" :key="item.key" class="env-pest-item">
            <span class="env-pest-letter">{{ item.letter }}</span>
            <span class="sbu-label">{{ item.label }}</span>
            <textarea
              class="sbu-textarea"
              rows="5"
              :value="env[item.key] || ''"
              :placeholder="item.ph"
              @input="store.setEnvField(item.key, $event.target.value)"
            ></textarea>
          </div>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">02</span>
          <h3>业务基本情况（实况 / 目标）</h3>
        </div>
        <p class="sbu-sub-lead">用六维表把业务现状结构化。实况（当下或历史数据）是 AI 起草的依据，尽量填；目标（3-5 年期望值）定不下可以留空，不阻塞流程。</p>
        <div class="env-basics-head">
          <span>维度</span>
          <span>实况 · 当下/历史 · 建议填</span>
          <span>目标 · 3-5 年期望 · 可空</span>
        </div>
        <div v-for="row in BASICS" :key="row.key" class="env-basics-row">
          <span class="env-basics-label">{{ row.label }}</span>
          <input
            class="sbu-input"
            type="text"
            :value="basicRow(row.key).actual || ''"
            :placeholder="row.phA"
            @input="store.setBasicsValue(row.key, 'actual', $event.target.value)"
          />
          <input
            class="sbu-input"
            type="text"
            :value="basicRow(row.key).target || ''"
            :placeholder="row.phT"
            @input="store.setBasicsValue(row.key, 'target', $event.target.value)"
          />
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">03</span>
          <h3>市场格局摘要</h3>
        </div>
        <div class="env-field">
          <textarea
            class="sbu-textarea"
            rows="4"
            :value="env.industry || ''"
            placeholder="这个市场由谁主导（活跃品牌数 / 头部）？渗透到什么程度（增量/替换）？区域与价格带怎么分布？是否存在未被占领的垂直定位空白？"
            @input="store.setEnvField('industry', $event.target.value)"
          ></textarea>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">04</span>
          <h3>竞品对标</h3>
          <span class="sbu-card-meta">5–7 家同价位同场景</span>
        </div>
        <div class="env-table-wrap">
          <table class="env-table competitor-table">
            <colgroup>
              <col class="c-name" />
              <col class="c-price" />
              <col class="c-str" />
              <col class="c-weak" />
              <col class="c-pos" />
              <col class="c-del" />
            </colgroup>
            <thead>
              <tr>
                <th>竞品</th>
                <th>价位</th>
                <th>优势</th>
                <th>劣势</th>
                <th>我们的相对位置</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(competitor, index) in competitors" :key="competitor.id || index">
                <td>
                  <textarea
                    class="cell-grow cell-name"
                    rows="1"
                    :value="competitor.name || ''"
                    placeholder="竞品名称"
                    @input="onCellInput($event, index, 'name')"
                  ></textarea>
                </td>
                <td>
                  <input
                    class="sbu-input"
                    type="text"
                    :value="competitor.price || ''"
                    placeholder="价位"
                    @input="store.setCompetitorField(index, 'price', $event.target.value)"
                  />
                </td>
                <td>
                  <textarea
                    class="cell-grow"
                    rows="1"
                    :value="competitor.strengths || ''"
                    placeholder="优势"
                    @input="onCellInput($event, index, 'strengths')"
                  ></textarea>
                </td>
                <td>
                  <textarea
                    class="cell-grow"
                    rows="1"
                    :value="competitor.weaknesses || ''"
                    placeholder="劣势"
                    @input="onCellInput($event, index, 'weaknesses')"
                  ></textarea>
                </td>
                <td>
                  <textarea
                    class="cell-grow"
                    rows="1"
                    :value="competitor.position || ''"
                    placeholder="相对位置"
                    @input="onCellInput($event, index, 'position')"
                  ></textarea>
                </td>
                <td>
                  <DeleteBinButton
                    :label="deleteLabel(competitor, index)"
                    @trigger="removeCompetitor(competitor, index, $event)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="env-table-actions">
          <button type="button" class="ghost" @click="addCompetitor">+ 添加竞品</button>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">05</span>
          <h3>资源盘点</h3>
          <span class="sbu-card-meta">4 LAYERS · 内 → 外</span>
        </div>
        <div class="env-layers">
          <article
            v-for="(layer, index) in CAP_LAYERS"
            :key="layer.num"
            class="env-layer"
            :class="{ open: openLayers[index] }"
          >
            <div class="env-layer-head" @click="toggleLayer(index)">
              <div class="env-layer-num">{{ layer.num }}</div>
              <div class="env-layer-title-block">
                <span class="env-layer-tag">{{ layer.tag }}</span>
                <span class="env-layer-title">{{ layer.title }}</span>
                <span class="env-layer-question">{{ layer.question }}</span>
              </div>
              <div class="env-layer-arrow">›</div>
            </div>
            <div class="env-layer-body">
              <template v-if="layer.smile">
                <W1SmileCurve @draft="triggerDraft" />
              </template>
              <template v-else>
                <div v-for="field in layer.fields" :key="field.key" class="env-field">
                  <span class="env-field-label">
                    {{ field.label }}
                    <span class="zh">{{ field.hint }}</span>
                  </span>
                  <textarea
                    class="sbu-textarea"
                    :rows="field.rows || 2"
                    :value="capabilities[field.key] || ''"
                    @input="store.setCapability(field.key, $event.target.value)"
                  ></textarea>
                </div>
                <div v-if="layer.derive" class="env-derive">← 来自第 1 层 · {{ layer.derive }}</div>
                <p v-if="layer.note" class="env-ai-hint">{{ layer.note }}</p>
              </template>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>