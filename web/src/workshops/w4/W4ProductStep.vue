<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import W4AiDraft from './W4AiDraft.vue'
import W4Narrative from './W4Narrative.vue'
import W4TagEditor from './W4TagEditor.vue'
import { useWork4Store } from '../../stores/work4'

const store = useWork4Store()
const router = useRouter()
const vueRoute = useRoute()
const root = ref(null)
const revision = computed(() => store.revision)
const product = computed(() => {
  if (revision.value < 0) return {}
  return store.data.product || {}
})
const sbu = computed(() => window.__gbw?.getState?.()?.work1?.sbu || {})
const businessLabel = computed(() => ({
  product: '产品型',
  service: '服务型',
  platform: '平台型',
  content: '内容型',
}[product.value.businessType] || '产品型'))
const showServiceFields = computed(() => ['service', 'platform', 'content'].includes(product.value.businessType))

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function addTag(value) {
  if (store.addProductTag('coreDifferentiators', value)) notifyChange()
}

function jumpToWork1() {
  const navigation = router?.push?.({
    query: { ...vueRoute.query, w: '1', s: 'sbu' },
  })
  if (navigation?.catch) navigation.catch(() => {})
}
</script>

<template>
  <div ref="root" class="w4-product">
    <W4AiDraft
      section="product"
      label="AI 起草产品卖点"
      short-label="产品卖点"
      loader="square"
    />
    <W4Narrative :section-data="product" />

    <section class="w4-upstream callout">
      <div class="w4-upstream-copy">
        <span class="w4-kicker">来自 Work 1 · SBU 步（只读）</span>
        <strong>{{ sbu.name || '— 尚未在 Work 1 填写 SBU 名称' }}</strong>
        <p>{{ sbu.summary || '— 尚未在 Work 1 填写业务概述' }}</p>
        <span class="w4-muted">业务类型：{{ businessLabel }}</span>
      </div>
      <button type="button" class="w4-btn w4-btn--small w4-upstream-jump" @click="jumpToWork1">
        在 Work 1 修改 →
      </button>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PRODUCT STORY</span>
          <h4>核心差异化</h4>
        </div>
      </div>
      <W4TagEditor
        :items="product.coreDifferentiators"
        placeholder="输入差异化后回车添加"
        type="核心差异化"
        input-class="w4-product-tag-input"
        :revision="store.revision"
        @add="addTag"
        @change="store.save(); notifyChange()"
      />
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">EVIDENCE</span>
          <h4>产品事实与支撑</h4>
        </div>
      </div>
      <div class="w4-field-grid">
        <label class="w4-field">
          <span>物理特征 / 技术规格</span>
          <textarea
            class="sbu-textarea"
            rows="3"
            placeholder="关键技术参数、性能指标、规格差异"
            :value="product.physicalFeatures"
            @input="store.setProductField('physicalFeatures', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>服务承诺</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="售后、保修、安装、培训承诺"
            :value="product.serviceOffering"
            @input="store.setProductField('serviceOffering', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>技术护城河</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="专利、独有工艺、供应链优势"
            :value="product.technologyMoat"
            @input="store.setProductField('technologyMoat', $event.target.value)"
          ></textarea>
        </label>
      </div>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">CROSS-CULTURE</span>
          <h4>跨文化产品调适</h4>
        </div>
      </div>
      <div class="w4-field-grid">
        <label class="w4-field">
          <span>市场准入认证</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="CE / FCC / FDA / CCC / halal 等"
            :value="product.certifications"
            @input="store.setProductField('certifications', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>本地化适配</span>
          <textarea
            class="sbu-textarea"
            rows="3"
            placeholder="功能、审美/颜色、包装规格"
            :value="product.localization"
            @input="store.setProductField('localization', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>服务本地化</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="售后网络、本地语言、安装培训"
            :value="product.serviceLocalization"
            @input="store.setProductField('serviceLocalization', $event.target.value)"
          ></textarea>
        </label>
      </div>
    </section>

    <section v-if="showServiceFields" class="w4-section w4-service-fields">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">SERVICE / 7P</span>
          <h4>服务业扩展</h4>
        </div>
      </div>
      <div class="w4-field-grid">
        <label class="w4-field">
          <span>People 人员</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="前台、客服、技师的形象与能力"
            :value="product.people"
            @input="store.setProductField('people', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>Process 服务流程</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="交付步骤、响应时效"
            :value="product.process"
            @input="store.setProductField('process', $event.target.value)"
          ></textarea>
        </label>
        <label class="w4-field">
          <span>Physical Evidence 有形展示</span>
          <textarea
            class="sbu-textarea"
            rows="2"
            placeholder="门店、物料、界面、评价"
            :value="product.physicalEvidence"
            @input="store.setProductField('physicalEvidence', $event.target.value)"
          ></textarea>
        </label>
      </div>
    </section>
  </div>
</template>
