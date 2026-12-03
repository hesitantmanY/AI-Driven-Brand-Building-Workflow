<script setup>
import { computed } from 'vue'
import { ChoiceGrid as W4ChoiceGrid } from '../../components/controls'
import W4PolicyAi from './W4PolicyAi.vue'
import { useWork4Store } from '../../stores/work4'

const store = useWork4Store()
const revision = computed(() => store.revision)
const route = computed(() => {
  if (revision.value < 0) return {}
  return store.data.route || {}
})

const scopeOptions = [
  { value: 'global', label: '出海 / 跨国经营', description: '进入海外市场，后续显示跨文化与准入字段。' },
  { value: 'domestic', label: '本阶段聚焦国内市场', description: '先跑通国内 4P，切换回出海可恢复全部字段。' },
]

const oemOptions = [
  { value: 'OEM', label: 'OEM 代工生产', description: '按委托方规格制造，没有自有品牌，位于微笑曲线底部。' },
  { value: 'ODM', label: 'ODM 设计+制造', description: '具备设计能力，但产品仍贴委托方品牌。' },
  { value: 'OBM', label: 'OBM 自有品牌', description: '研发、品牌与营销全链条掌握在自己手里。' },
  { value: 'EMS', label: 'EMS 代工服务', description: '电子/精密制造服务，规模与供应链是核心能力。' },
]

const entryOptions = [
  { value: 'export', label: '直接出口', description: '最低控制：用贸易商或经销商卖货，最快但看不到终端。' },
  { value: 'licensing', label: '授权许可', description: '把品牌、技术或配方授权给当地伙伴，收取特许费。' },
  { value: 'franchise', label: '特许加盟', description: '标准化门店开放加盟，收加盟费与持续分成。' },
  { value: 'contract-mfg', label: '合同制造', description: '委托当地工厂代工，零重资产但有品控风险。' },
  { value: 'jv', label: '合资', description: '与当地伙伴股权合作，分担投入与风险。' },
  { value: 'acquisition', label: '并购', description: '买下当地公司，快速获得品牌、渠道和团队。' },
  { value: 'greenfield', label: '绿地自建', description: '从零搭建团队、工厂与品牌，最重但控制最完整。' },
]

const postureOptions = [
  { value: 'single-point', label: '单点突破', description: '集中资源打一个市场、品类或客群。' },
  { value: 'borrow-boat', label: '借船出海', description: '借跨境平台或已有合作伙伴快速进入。' },
  { value: 'philosophy', label: '长期主义', description: '品牌、渠道、本地化全栈投入，接受长期 ROI。' },
]

const needsPolitical = computed(() =>
  ['jv', 'acquisition', 'greenfield'].includes(route.value.entryMode))

function setScope(value) {
  store.setRouteField('scope', value)
}

function setOem(value) {
  store.setRouteField('oemType', value)
}

function setEntry(value) {
  store.setRouteField('entryMode', value)
}

function setPosture(value, checked) {
  const current = (route.value.light || []).includes(value)
  if (current !== checked) store.toggleRouteLight(value)
}

function setPoliticalPower(event) {
  store.setPoliticalPower(event.target.value, false)
}
</script>

<template>
  <div class="w4-route">
    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">01 / MARKET SCOPE</span>
          <h4>市场范围</h4>
        </div>
        <span class="w4-status-dot" :class="{ 'is-domestic': route.scope === 'domestic' }">
          {{ route.scope === 'domestic' ? '国内' : '出海' }}
        </span>
      </div>
      <W4ChoiceGrid
        :options="scopeOptions"
        :model-value="route.scope"
        :columns="2"
        :revision="store.revision"
        aria-label="市场范围"
        @change="setScope"
      />
      <div v-if="route.scope === 'domestic'" class="callout w4-domestic-note">
        <span class="callout-title">国内模式</span>
        <p class="muted">跨文化调适字段会在后续步骤中隐藏；业务转回出海时，回到本页切换即可恢复。</p>
      </div>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">02 / VALUE-CURVE POSITION</span>
          <h4>业务在微笑曲线上的位置</h4>
        </div>
      </div>
      <W4ChoiceGrid
        :options="oemOptions"
        :model-value="route.oemType"
        :columns="2"
        :revision="store.revision"
        aria-label="微笑曲线位置"
        @change="setOem"
      />
    </section>

    <template v-if="route.scope === 'global'">
      <section class="w4-section">
        <div class="w4-section-head">
          <div>
            <span class="w4-kicker">03 / ENTRY MODE</span>
            <h4>进入模式</h4>
          </div>
        </div>
        <W4ChoiceGrid
          :options="entryOptions"
          :model-value="route.entryMode"
          :columns="3"
          :revision="store.revision"
          aria-label="进入模式"
          @change="setEntry"
        />
      </section>

      <section class="w4-section">
        <div class="w4-section-head">
          <div>
            <span class="w4-kicker">04 / POSTURE</span>
            <h4>出海姿态（可多选）</h4>
          </div>
        </div>
        <W4ChoiceGrid
          :options="postureOptions"
          :model-value="route.light"
          multiple
          :columns="3"
          :revision="store.revision"
          aria-label="出海姿态"
          @change="setPosture"
        />
      </section>

      <section v-if="needsPolitical" class="w4-section w4-enter">
        <div class="w4-section-head">
          <div>
            <span class="w4-kicker">05 / POLICY RELATIONSHIP</span>
            <h4>政企关系</h4>
          </div>
          <W4PolicyAi />
        </div>
        <p class="w4-muted">
          合资、并购或绿地自建会直接面对当地监管与政策环境。记录政府关系、准入许可与合规要点。
        </p>
        <label class="w4-field">
          <span>政企关系 / 合规要点</span>
          <textarea
            class="sbu-textarea"
            rows="3"
            placeholder="政企关系、准入许可、合规要点"
            :value="route.politicalPower || ''"
            @input="setPoliticalPower"
          ></textarea>
        </label>
      </section>
    </template>
  </div>
</template>
