<script setup>
import { computed, ref } from 'vue'
import { useWork1Store } from '../../stores/work1'
import W1RecommendationsAiDraft from './W1RecommendationsAiDraft.vue'

/* 1.8 策略建议 — complete Vue slice. Runtime state stays the persistence
   source: the three horizons go through Pinia actions; risk chips keep
   Interaction.removeItem (undo). */
const store = useWork1Store()
const root = ref(null)

const ITEMS = [
  {
    key: 'short',
    num: '01',
    time: '短期（0–6 个月）',
    title: '短期行动',
    ph: '例：新加坡 Tang Plaza 上架节气礼盒 + 茶具订阅；3 位 KOC 拍摄开盒与冲泡。',
  },
  {
    key: 'mid',
    num: '02',
    time: '中期（6–18 个月）',
    title: '中期行动',
    ph: '例：吉隆坡 Pavilion 快闪 + 雅加达清真认证产品线；上线小程序 AR 溯源。',
  },
  {
    key: 'long',
    num: '03',
    time: '长期（18 个月+）',
    title: '长期行动',
    ph: '例：建立东南亚茶师驻地项目，与本地陶艺师合作限定茶具，形成年度 IP。',
  },
]

const recommendations = computed(() => store.data.recommendations || {})
const risks = computed(() => recommendations.value.risks || [])

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function onField(key, event) {
  store.setRecommendationField(key, event.target.value)
}

/* Same tag semantics as the other slices: IME Enter only commits the
   composition; blur commits anything typed but not entered. */
function commitRisk(event) {
  if (event && event.isComposing) return false
  const input = event && event.target
  const ok = store.addRecommendationRisk(input ? input.value : '')
  if (ok) {
    if (input) input.value = ''
    notifyChange()
  }
  return ok
}

function onRiskEnter(event) {
  if (event && event.isComposing) return
  event.preventDefault()
  commitRisk(event)
}

async function removeRisk(index, risk, event) {
  const Interaction = window.Interaction
  if (!Interaction || typeof Interaction.removeItem !== 'function') return
  await Interaction.removeItem({
    list: () => store.recommendationRiskList(),
    index,
    type: '风险',
    name: risk,
    trigger: event.currentTarget,
    onChange: notifyChange,
  })
}
</script>

<template>
  <div ref="root" class="w1-recommendations-vue">
    <p class="rec-lead">
      把价值主轴与调研洞察转化为行动路线：短 / 中 / 长期三段 + 关键风险；Δ &gt;1.5 的认知断点优先在建议中处理。
    </p>

    <W1RecommendationsAiDraft />

    <div class="rec-list">
      <article v-for="item in ITEMS" :key="item.key" class="rec-item">
        <div class="hallmark-num">{{ item.num }}</div>
        <section class="sbu-card rec-card">
          <div class="sbu-card-head">
            <h3>{{ item.title }}</h3>
            <span class="sbu-card-meta">{{ item.time }}</span>
          </div>
          <textarea
            class="sbu-textarea rec-textarea ctl-inset"
            rows="4"
            :value="recommendations[item.key] || ''"
            :placeholder="item.ph"
            :aria-label="item.title"
            @input="onField(item.key, $event)"
          ></textarea>
        </section>
      </article>

      <article class="rec-item rec-item--risks">
        <div class="hallmark-num">04</div>
        <section class="sbu-card rec-card">
          <div class="sbu-card-head">
            <h3>关键风险 / 假设</h3>
          </div>
          <div class="chip-row rec-chip-row">
            <span v-for="(risk, index) in risks" :key="`risk-${index}-${risk}`" class="chip">
              {{ risk }}
              <button
                type="button"
                class="chip-remove"
                :aria-label="`删除风险：${risk}`"
                :title="`删除风险：${risk}`"
                @click="removeRisk(index, risk, $event)"
              >×</button>
            </span>
            <input
              class="values-tag-input"
              type="text"
              placeholder="输入后回车添加"
              aria-label="添加关键风险或假设"
              @keydown.enter="onRiskEnter($event)"
              @blur="commitRisk($event)"
            />
          </div>
        </section>
      </article>
    </div>
  </div>
</template>