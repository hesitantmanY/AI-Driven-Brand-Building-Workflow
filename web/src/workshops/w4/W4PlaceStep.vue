<script setup>
import { computed, ref } from 'vue'
import { DeleteBinButton } from '../../components/controls'
import W4AiDraft from './W4AiDraft.vue'
import W4ChannelChart from './W4ChannelChart.vue'
import W4Narrative from './W4Narrative.vue'
import W4PartnerEditor from './W4PartnerEditor.vue'
import W4TagEditor from './W4TagEditor.vue'
import { useWork4Store } from '../../stores/work4'

const store = useWork4Store()
const root = ref(null)
const revision = computed(() => store.revision)
const place = computed(() => {
  if (revision.value < 0) return {}
  return store.data.place || {}
})
const structure = computed(() => place.value.structure || [])

const onlineFields = [
  { key: 'onlineSelf', label: '自营（官网、独立站、App、小程序等）', className: 'w4-place-online-self' },
  { key: 'onlineThird', label: '第三方平台（Amazon、TikTok Shop、Shopee、Lazada 等）', className: 'w4-place-online-third' },
]

const offlineFields = [
  { key: 'offlineDirect', label: '直营门店 / 专柜', className: 'w4-place-offline-direct' },
  { key: 'offlineDistrib', label: '经销商 / 代理商', className: 'w4-place-offline-distrib' },
  { key: 'offlineRetail', label: '超市 / KA / 零售', className: 'w4-place-offline-retail' },
]

const mismatches = computed(() => {
  if (revision.value < 0) return []
  try {
    return window.Work4?.structureMismatches?.(structure.value) || []
  } catch (_) {
    return []
  }
})

function addTag(key, value) {
  store.addPlaceTag(key, value)
  notifyChange()
}

function saveAfterDelete() {
  store.save()
  notifyChange()
}

function addPartner(value) {
  store.addPlacePartner(value)
  notifyChange()
}

function setPartnerSide(index, side) {
  store.setPlacePartnerSide(index, side)
  notifyChange()
}

function addStructureChannel(groupIndex) {
  store.addPlaceStructureChannel(groupIndex)
  notifyChange()
}

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function removeChannel(groupIndex, childIndex, event) {
  const group = structure.value[groupIndex]
  if (!group) return
  const child = group.children?.[childIndex]
  const Interaction = window.Interaction
  if (Interaction?.removeItem) {
    return Interaction.removeItem({
      list: () => structure.value[groupIndex]?.children || [],
      index: childIndex,
      type: '二级渠道',
      name: child?.name || '',
      trigger: event?.currentTarget,
      onChange: saveAfterDelete,
    })
  }
  group.children.splice(childIndex, 1)
  saveAfterDelete()
}
</script>

<template>
  <div ref="root" class="w4-place">
    <W4AiDraft
      section="place"
      label="AI 起草渠道策略"
      short-label="渠道策略"
      loader="cup"
    />
    <W4Narrative :section-data="place" />

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">ONLINE CHANNELS</span>
          <h4>线上渠道</h4>
        </div>
      </div>
      <div class="w4-field-grid w4-field-grid--stack">
        <label
          v-for="field in onlineFields"
          :key="field.key"
          class="w4-field w4-tag-field"
          :class="field.className"
        >
          <span>{{ field.label }}</span>
          <W4TagEditor
            :items="place[field.key]"
            placeholder="添加渠道…"
            type="线上渠道"
            :revision="store.revision"
            @add="value => addTag(field.key, value)"
            @change="saveAfterDelete"
          />
        </label>
      </div>
      <label class="w4-field">
        <span>线上备注</span>
        <textarea
          class="sbu-textarea"
          rows="2"
          placeholder="各平台角色分工、运营主体、与线下的关系"
          :value="place.onlineNotes"
          @input="store.setPlaceText('onlineNotes', $event.target.value)"
        ></textarea>
      </label>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">OFFLINE CHANNELS</span>
          <h4>线下渠道</h4>
        </div>
      </div>
      <div class="w4-field-grid w4-field-grid--stack">
        <label
          v-for="field in offlineFields"
          :key="field.key"
          class="w4-field w4-tag-field"
          :class="field.className"
        >
          <span>{{ field.label }}</span>
          <W4TagEditor
            :items="place[field.key]"
            placeholder="添加渠道…"
            type="线下渠道"
            :revision="store.revision"
            @add="value => addTag(field.key, value)"
            @change="saveAfterDelete"
          />
        </label>
      </div>
      <label class="w4-field">
        <span>线下备注</span>
        <textarea
          class="sbu-textarea"
          rows="2"
          placeholder="业态组合、覆盖区域、与线上的协作"
          :value="place.offlineNotes"
          @input="store.setPlaceText('offlineNotes', $event.target.value)"
        ></textarea>
      </label>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">PARTNERS & INCENTIVES</span>
          <h4>关键合作伙伴</h4>
        </div>
      </div>
      <W4PartnerEditor
        :partners="place.keyPartners"
        :revision="store.revision"
        @add="addPartner"
        @side="setPartnerSide"
        @change="saveAfterDelete"
      />
      <label class="w4-field">
        <span>渠道激励机制</span>
        <textarea
          class="sbu-textarea"
          rows="3"
          placeholder="返点、账期、进场费与支持政策"
          :value="place.channelIncentives"
          @input="store.setPlaceText('channelIncentives', $event.target.value)"
        ></textarea>
      </label>
      <label class="w4-field">
        <span>本地渠道关系</span>
        <textarea
          class="sbu-textarea"
          rows="3"
          placeholder="本地经销商/代理合作模式、账期、返点与关系维护"
          :value="place.localChannelRelations"
          @input="store.setPlaceText('localChannelRelations', $event.target.value)"
        ></textarea>
      </label>
    </section>

    <section class="w4-section">
      <div class="w4-section-head">
        <div>
          <span class="w4-kicker">CHANNEL MIX</span>
          <h4>渠道结构（销售占比）</h4>
        </div>
      </div>

      <div class="table-wrap w4-structure-table">
        <table class="data">
          <thead>
            <tr>
              <th>一级渠道</th>
              <th>二级渠道</th>
              <th>占比 %</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <template v-for="(group, groupIndex) in structure" :key="group.id || group.name">
              <tr v-for="(child, childIndex) in group.children" :key="child.id || childIndex">
                <td v-if="childIndex === 0" :rowspan="group.children.length" class="w4-structure-group-cell">
                  <input
                    class="w4-cell-input"
                    :value="group.name"
                    @input="store.setStructureGroupName(groupIndex, $event.target.value)"
                  />
                </td>
                <td>
                  <input
                    class="w4-cell-input"
                    :value="child.name"
                    placeholder="二级渠道"
                    @input="store.setStructureField(groupIndex, childIndex, 'name', $event.target.value)"
                  />
                </td>
                <td>
                  <input
                    class="w4-cell-input"
                    type="number"
                    min="0"
                    max="100"
                    :value="child.share"
                    @input="store.setStructureField(groupIndex, childIndex, 'share', $event.target.value)"
                  />
                </td>
                <td>
                  <DeleteBinButton
                    small
                    :label="`删除二级渠道：${child.name || `第 ${childIndex + 1} 项`}`"
                    @trigger="removeChannel(groupIndex, childIndex, $event)"
                  />
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <div class="w4-structure-actions">
        <button
          v-for="(group, groupIndex) in structure"
          :key="group.id || group.name"
          type="button"
          class="w4-btn w4-btn--small"
          :data-add-channel="groupIndex"
          @click="addStructureChannel(groupIndex)"
        >+ {{ group.name || `第 ${groupIndex + 1} 组` }}二级</button>
      </div>

      <div v-if="mismatches.length" class="callout w4-mismatch">
        <span class="callout-title">合计提示</span>
        <p v-for="item in mismatches" :key="item.name">
          渠道结构“{{ item.name || '未命名' }}”当前合计 {{ item.total }}%，应为 100%。
        </p>
      </div>

      <W4ChannelChart
        :structure="structure"
        :partners="place.keyPartners"
        :revision="store.revision"
      />
    </section>
  </div>
</template>
