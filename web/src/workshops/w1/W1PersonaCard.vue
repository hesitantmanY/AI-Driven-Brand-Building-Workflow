<script setup>
import { computed, nextTick, ref } from 'vue'
import { SelectMenu } from '../../components/controls'
import { DeleteBinButton } from '../../components/controls'
import { useWork1Store } from '../../stores/work1'

/* One W1 customer-persona card. Mounted per persona by the w1-personas bridge
   into a direct child of the runtime #personaList (the mosaic cell). Runtime
   state stays the persistence source: every edit goes through the Pinia
   work1 actions, while delete and tag undo keep their runtime services
   (Work1.removePersona / Interaction.removeItem). Setup is side-effect free
   so cards can be mounted inside App.renderAll's hidden steps and print. */
const props = defineProps({
  personaId: { type: String, default: '' },
  index: { type: Number, default: 0 },
  defaultOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])

const store = useWork1Store()
const root = ref(null)
const open = ref(Boolean(props.defaultOpen))

const persona = computed(() => store.findPersona(props.personaId, props.index) || {})
const values = computed(() => (Array.isArray(persona.value.values) ? persona.value.values : []))
const channels = computed(() => (Array.isArray(persona.value.channels) ? persona.value.channels : []))

const displayName = computed(() => String(persona.value.name || '').trim() || `P${props.index + 1}`)
const role = computed(() => String(persona.value.occupation || '').trim() || '客户画像')
const paddedIndex = computed(() => String(props.index + 1).padStart(2, '0'))
const quoteText = computed(() => String(persona.value.quote || '').trim())

const editorId = computed(() => `persona-editor-${props.personaId || 'idx'}-${props.index}`)

const genderOptions = [
  { value: '', label: '性别' },
  { value: '女', label: '女' },
  { value: '男', label: '男' },
  { value: '其他', label: '其他' },
  { value: '不透露', label: '不透露' },
]

const deleteLabel = computed(() => {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('画像', displayName.value, props.index, store.data.personas || [])
  }
  return `删除画像：${displayName.value}`
})

const editorMeta = computed(() =>
  `${values.value.length} 个价值观 · ${channels.value.length} 个渠道`,
)

/* Mirror Work1.mvo.personas 的「每个画像有痛点与价值观」判据（painPoints.trim >5
   且 values 非空），把缺什么直接标在卡上——否则闸门不过时用户只能盲猜是哪张
   画像、哪个字段挡住了「下一步」。 */
const missingFields = computed(() => {
  const p = persona.value
  const missing = []
  if (!(String(p.painPoints || '').trim().length > 5)) missing.push('痛点')
  if (!((p.values || []).length > 0)) missing.push('价值观')
  return missing
})

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function toggle(event) {
  open.value = !open.value
  emit('toggle', open.value)
  if (open.value && event && event.detail === 0) {
    nextTick(() => {
      root.value
        ?.querySelector('.persona-card-editor input, .persona-card-editor .select-trigger')
        ?.focus()
    })
  }
}

function onField(key, event) {
  store.setPersonaField(props.personaId, key, event.target.value, props.index)
}

function setGender(value) {
  store.setPersonaField(props.personaId, 'gender', value, props.index)
  notifyChange()
}

/* 2026-11-29：中文输入法下，第一次回车是在「上屏」，keydown 带
   isComposing=true——旧实现直接 return，输入框里留着文字却没有 chip，
   MVO「每个画像有痛点与价值观」永远不通过（1.3 加新画像后无法进 1.4）。
   现在：IME 回车不拦截（让输入法正常上屏）；非 IME 回车提交；
   失焦时也提交输入框里未成 chip 的文本。 */
function commitTag(key, event) {
  if (event && event.isComposing) return false
  const input = event && event.target
  const text = input ? input.value : ''
  if (!store.addPersonaTag(props.personaId, key, text, props.index)) return false
  if (input) input.value = ''
  notifyChange()
  return true
}

function onTagEnter(key, event) {
  if (event && event.isComposing) return
  event.preventDefault()
  commitTag(key, event)
}

async function removeTag(key, tagIndex, tag, event) {
  const Interaction = window.Interaction
  if (!Interaction || typeof Interaction.removeItem !== 'function') return
  const input = root.value?.querySelector(`[data-tag-key="${key}"] input`)
  await Interaction.removeItem({
    list: () => store.personaTagList(props.personaId, key, props.index),
    index: tagIndex,
    type: key === 'values' ? '价值观' : '渠道',
    name: tag,
    trigger: event.currentTarget,
    onChange: notifyChange,
  })
  // Vue updates the chip row on the next microtask; Interaction restored focus
  // synchronously (possibly to the just-removed chip button), so refocus the
  // tag input once the DOM has caught up.
  await nextTick()
  if (document.activeElement === document.body) input?.focus()
}

function removePersona(event) {
  window.Work1?.removePersona(props.index, event.currentTarget)
}
</script>

<template>
  <div ref="root" class="persona-card" :class="{ 'is-open': open }" :data-index="index">
    <div class="persona-card-head">
      <span class="persona-card-index">画像 #{{ paddedIndex }}</span>
      <h3 class="persona-card-name">{{ displayName }}</h3>
      <p class="persona-card-role">{{ role }}</p>
      <span
        v-if="missingFields.length"
        class="persona-card-todo"
      >待补全：{{ missingFields.join('、') }}</span>
    </div>

    <blockquote
      v-if="!open"
      class="persona-card-quote"
      :class="{ 'is-empty': !quoteText }"
    >
      {{ quoteText || '还没有代表性引言 — 展开详情补充' }}
    </blockquote>

    <div class="persona-card-actions">
      <button
        type="button"
        class="persona-action persona-card-toggle"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="editorId"
        @click="toggle"
      >
        {{ open ? '收起详情' : '展开详情' }}
      </button>
      <DeleteBinButton :label="deleteLabel" @trigger="removePersona" />
    </div>

    <div :id="editorId" class="persona-card-editor" v-show="open">
      <label class="persona-field">
        <span class="persona-field-label">姓名</span>
        <input
          class="sbu-input"
          type="text"
          data-field="name"
          :value="persona.name || ''"
          placeholder="画像姓名（留空自动编号 P1）"
          @input="onField('name', $event)"
        />
      </label>
      <div class="persona-field">
        <span class="persona-field-label">性别</span>
        <SelectMenu
          :options="genderOptions"
          :initial-value="persona.gender || ''"
          placeholder="性别"
          aria-label="性别"
          :on-select="setGender"
        />
        <span class="persona-gender-print">{{ persona.gender || '' }}</span>
      </div>
      <label class="persona-field">
        <span class="persona-field-label">年龄</span>
        <input
          class="sbu-input"
          type="text"
          data-field="age"
          :value="persona.age || ''"
          placeholder="年龄段 28"
          @input="onField('age', $event)"
        />
      </label>
      <label class="persona-field">
        <span class="persona-field-label">职业</span>
        <input
          class="sbu-input"
          type="text"
          data-field="occupation"
          :value="persona.occupation || ''"
          placeholder="职业 品牌经理"
          @input="onField('occupation', $event)"
        />
      </label>
      <label class="persona-field">
        <span class="persona-field-label">收入</span>
        <input
          class="sbu-input"
          type="text"
          data-field="income"
          :value="persona.income || ''"
          placeholder="收入 SGD 75k/年"
          @input="onField('income', $event)"
        />
      </label>
      <label class="persona-field">
        <span class="persona-field-label">地区</span>
        <input
          class="sbu-input"
          type="text"
          data-field="region"
          :value="persona.region || ''"
          placeholder="地区 新加坡"
          @input="onField('region', $event)"
        />
      </label>

      <label class="persona-field persona-field--full">
        <span class="persona-field-label">痛点 / 未被满足需求</span>
        <textarea
          class="sbu-textarea"
          rows="2"
          data-field="painPoints"
          :value="persona.painPoints || ''"
          placeholder="例：买茶不懂产地、害怕过度包装、送礼怕撞款"
          @input="onField('painPoints', $event)"
        ></textarea>
      </label>

      <label class="persona-field persona-field--full persona-field--quote">
        <span class="persona-field-label">代表性引言</span>
        <textarea
          class="sbu-textarea persona-quote-input"
          rows="2"
          data-field="quote"
          :value="persona.quote || ''"
          placeholder="一句代表性引言（不带引号）"
          @input="onField('quote', $event)"
        ></textarea>
      </label>

      <div class="persona-field persona-field--full">
        <span class="persona-field-label">核心价值观</span>
        <div class="chip-row" data-tag-key="values">
          <span v-for="(tag, tagIndex) in values" :key="`values-${tagIndex}-${tag}`" class="chip">
            {{ tag }}
            <button
              type="button"
              class="chip-remove"
              :aria-label="`删除价值观：${tag}`"
              :title="`删除价值观：${tag}`"
              @click="removeTag('values', tagIndex, tag, $event)"
            >×</button>
          </span>
          <input
            class="persona-tag-input"
            type="text"
            placeholder="输入后回车添加"
            @keydown.enter="onTagEnter('values', $event)"
            @blur="commitTag('values', $event)"
          />
        </div>
      </div>

      <div class="persona-field persona-field--full">
        <span class="persona-field-label">常用渠道</span>
        <div class="chip-row" data-tag-key="channels">
          <span v-for="(tag, tagIndex) in channels" :key="`channels-${tagIndex}-${tag}`" class="chip">
            {{ tag }}
            <button
              type="button"
              class="chip-remove"
              :aria-label="`删除渠道：${tag}`"
              :title="`删除渠道：${tag}`"
              @click="removeTag('channels', tagIndex, tag, $event)"
            >×</button>
          </span>
          <input
            class="persona-tag-input"
            type="text"
            placeholder="输入后回车添加"
            @keydown.enter="onTagEnter('channels', $event)"
            @blur="commitTag('channels', $event)"
          />
        </div>
      </div>

      <div class="persona-editor-meta">{{ editorMeta }}</div>
    </div>
  </div>
</template>
