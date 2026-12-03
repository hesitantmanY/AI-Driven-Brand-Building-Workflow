<script setup>
import { computed, ref } from 'vue'
import { SelectMenu } from '../../components/controls'
import { ToggleSwitch } from '../../components/controls'
import { useAppStore } from '../../stores/app'
import { useWork1Store } from '../../stores/work1'

const store = useWork1Store()
const appStore = useAppStore()
const root = ref(null)
const sbu = computed(() => store.data.sbu)
// Demo cases are read-only: card/chip selectors are bare divs/spans, so the
// global case lock (native controls only) does not cover them.
const inDemo = computed(() => {
  const meta = appStore.root?.meta
  return !!(meta?.isDemo || meta?.demoCase)
})

const stageOptions = [
  { value: '', label: '请选择阶段' },
  ...['初创期', '成长期', '成熟期', '转型期', '海外扩张期'].map(v => ({ value: v, label: v })),
]
const regions = window.Work1?.REGIONS || []
const regionCountries = window.Work1?.REGION_COUNTRIES || {}
const scopeOptions = [
  { value: '', label: '请选择地区' },
  ...regions.map(v => ({ value: v, label: v })),
]
const businessTypes = [
  { value: 'product', name: '产品型', desc: '主交付物是有形商品，收入来自商品差价（消费品 / 工业品 / 硬件），看 SKU、渠道与供应链' },
  { value: 'service', name: '服务型', desc: '主交付物是人的时间与专业能力，收入按客单 / 工时 / 疗程 / 学期计（餐饮 / 医疗 / 教育培训 / 咨询 / 运维）' },
  { value: 'platform', name: '平台型', desc: '自己不持有商品，连接供需两侧，收入来自抽成 / 会员费 / 广告（交易平台 / SaaS / 渠道平台）' },
  { value: 'content', name: '内容型', desc: '主交付物是内容与 IP，一次生产多次分发，收入来自版权 / 授权 / 流量（媒体 / 出版 / 影视 / 课程 IP）' },
]
const questions = [
  { key: 'customer', dim: '客户', head: '客户是否不同？', hint: 'B 端 / C 端、整机厂 / 经销商、自有用户 / 客户配套……' },
  { key: 'channel', dim: '渠道', head: '渠道是否不同？', hint: 'ODM 配套 / Amazon 零售 / 经销批销 / 自建 DTC……' },
  { key: 'brand', dim: '品牌', head: '品牌是否独立露出？', hint: '贴客户 logo / 自有 logo、 母品牌子品牌关系……' },
]

const showCountries = computed(() => {
  const scope = sbu.value.scope
  return !!(scope && regionCountries[scope] && scope !== '全球' && scope !== '国内')
})
const countryList = computed(() => regionCountries[sbu.value.scope] || [])
const countriesHint = computed(() => {
  const list = sbu.value.countries || []
  return list.length ? `已选 ${list.length} 国 · ${list.join('、')}` : '未选 — 点击上面 CHIP 切换'
})
const summaryLen = computed(() => (sbu.value.summary || '').trim().length)
const summaryMet = computed(() => summaryLen.value >= 20)
const boundaryLen = computed(() => (sbu.value.boundary || '').trim().length)
const boundaryMet = computed(() => boundaryLen.value >= 30)
const rows = computed(() => questions.map(q => ({
  ...q,
  yes: !!sbu.value.threeQuestions?.[q.key],
})))
const verdict = computed(() => {
  const dims = questions.filter(q => sbu.value.threeQuestions?.[q.key]).map(q => q.dim)
  return {
    state: dims.length ? 'independent' : 'extension',
    text: dims.length ? '独立 SBU · ' + dims.join(' / ') : '可能只是现有业务延伸',
    pill: dims.length ? 'Independent' : 'Extension',
  }
})

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function toggleCountry(country) {
  if (inDemo.value) return
  store.toggleCountry(country)
}

function chooseBusinessType(value) {
  if (inDemo.value) return
  store.setBusinessType(value)
}
function setField(key, value) {
  store.setField(key, value)
}
function setStage(value) {
  store.setStage(value)
  notifyChange()
}
function setScope(value) {
  store.setScope(value)
  notifyChange()
}
function setQuestion(key, value) {
  store.setQuestion(key, value)
  notifyChange()
}
</script>

<template>
  <div ref="root" class="w1-sbu-vue">
    <div class="sbu-cards">
      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">01</span>
          <h3>SBU 定义</h3>
        </div>
        <div class="sbu-grid">
          <div class="sbu-cell-8 sbu-field">
            <span class="sbu-label">SBU 名称</span>
            <input
              class="sbu-input"
              type="text"
              :value="sbu.name"
              placeholder="例：豆芽妈妈母婴洗护 / 问渠书院素质培训"
              @input="setField('name', $event.target.value)"
            />
            <div class="sbu-value-echo"><span class="dot"></span>必填 · 1 行</div>
          </div>
          <div class="sbu-cell-4 sbu-field">
            <span class="sbu-label">所属品类 / 行业</span>
            <input
              class="sbu-input"
              type="text"
              :value="sbu.category"
              placeholder="例：消费电子 / 智能家居 / 美妆个护"
              @input="setField('category', $event.target.value)"
            />
          </div>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">02</span>
          <h3>阶段与地理范围</h3>
        </div>
        <div class="sbu-grid">
          <div class="sbu-cell-4 sbu-field">
            <span class="sbu-label">所处阶段</span>
            <SelectMenu
              :options="stageOptions"
              :initial-value="sbu.stage || ''"
              placeholder="请选择阶段"
              aria-label="所处阶段"
              :on-select="setStage"
            />
          </div>
          <div class="sbu-cell-8 sbu-field">
            <span class="sbu-label">地理范围</span>
            <SelectMenu
              :options="scopeOptions"
              :initial-value="sbu.scope || ''"
              placeholder="请选择地区"
              aria-label="地理范围"
              :on-select="setScope"
            />
          </div>
          <div v-if="showCountries" class="sbu-cell-12 sbu-field">
            <span class="sbu-label">
              具体国家
              <span class="muted" style="text-transform:none;letter-spacing:0;font-size:11px">— 多选</span>
            </span>
            <div class="sbu-chips">
              <span
                v-for="country in countryList"
                :key="country"
                class="sbu-chip"
                :class="{ on: (sbu.countries || []).includes(country) }"
                :aria-disabled="inDemo ? 'true' : undefined"
                @click="toggleCountry(country)"
              >{{ country }}</span>
            </div>
            <div class="sbu-countries-hint"><span class="dot"></span>{{ countriesHint }}</div>
          </div>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">03</span>
          <h3>业务概述</h3>
        </div>
        <div class="sbu-grid">
          <div class="sbu-cell-12 sbu-field">
            <span class="sbu-label">一句话业务概述（SBU 声明）</span>
            <textarea
              class="sbu-textarea"
              rows="2"
              :value="sbu.summary"
              placeholder="用一句话讲清「为谁、解决什么问题、和竞品有何不同」。如：智能温控器 × 美国 C 端 × 中高端品牌"
              @input="setField('summary', $event.target.value)"
            ></textarea>
            <div class="sbu-count-hint" :class="{ 'is-met': summaryMet }">
              <span v-if="summaryMet" class="count-check" aria-hidden="true"></span>
              <template v-if="summaryMet">{{ summaryLen }} 字</template>
              <template v-else>至少 20 字（当前 {{ summaryLen }}）</template>
            </div>
          </div>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">04</span>
          <h3>业务类型</h3>
        </div>
        <div class="sbu-grid">
          <div class="sbu-cell-12 sbu-field">
            <div class="sbu-biz-type" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px">
              <div
                v-for="type in businessTypes"
                :key="type.value"
                class="card"
                :class="{ selected: sbu.businessType === type.value }"
                style="flex:1 1 200px"
                :style="{ cursor: inDemo ? 'default' : 'pointer' }"
                :aria-disabled="inDemo ? 'true' : undefined"
                @click="chooseBusinessType(type.value)"
              >
                <div style="font-family:var(--font-display);font-size:15px;text-transform:none;letter-spacing:0;color:var(--color-ink)">{{ type.name }}</div>
                <p class="muted" style="font-size:12px;margin:4px 0 0">{{ type.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">05</span>
          <h3>业务三问</h3>
          <span class="sbu-card-meta">3 QUESTIONS · 任一为"是"即独立</span>
        </div>
        <p class="sbu-sub-lead">三问中任一答"是"，即构成独立 SBU，须在客户/渠道/品牌/损益四维至少一项独立核算。</p>
        <div class="hallmark-list">
          <article
            v-for="(row, index) in rows"
            :key="row.key"
            class="hallmark-item"
          >
            <div class="hallmark-num">{{ String(index + 1).padStart(2, '0') }}</div>
            <div class="hallmark-mid">
              <h4 class="hallmark-headline">{{ row.head }}</h4>
              <p class="hallmark-hint">{{ row.hint }}</p>
            </div>
            <div class="hallmark-right">
              <div class="sbu-seg-block">
                <ToggleSwitch
                  :initial-value="row.yes"
                  :aria-label="row.head"
                  :on-change="value => setQuestion(row.key, value)"
                />
                <span class="sbu-seg-status">{{ row.yes ? '独立 · ' + row.dim : '不独立' }}</span>
              </div>
            </div>
          </article>
        </div>
        <div class="sbu-verdict" :data-state="verdict.state">
          <span class="v-label">→ 结论</span>
          <div class="v-body"><span class="v-text">{{ verdict.text }}</span></div>
          <span class="v-pill">{{ verdict.pill }}</span>
        </div>
      </section>

      <section class="sbu-card">
        <div class="sbu-card-head">
          <span class="sbu-card-num">06</span>
          <h3>边界声明</h3>
        </div>
        <p class="c-hint">说明与母公司其他业务在客户、渠道、品牌、损益四维上的隔离点，以及复用/共享的资源（供应链、研发、资质等）。</p>
        <textarea
          class="sbu-textarea"
          rows="4"
          :value="sbu.boundary"
          placeholder="例：与集团共享华南工厂与模具开发资源，但客户全部为美国 DTC、独立亚马逊店铺、自有品牌 HOTO；损益独立核算，由海外事业部单列 P&L。"
          @input="setField('boundary', $event.target.value)"
        ></textarea>
        <div class="sbu-count-hint" :class="{ 'is-met': boundaryMet }">
          <span v-if="boundaryMet" class="count-check" aria-hidden="true"></span>
          <template v-if="boundaryMet">{{ boundaryLen }} 字</template>
          <template v-else>至少 30 字（当前 {{ boundaryLen }}）</template>
        </div>
      </section>
    </div>
  </div>
</template>
