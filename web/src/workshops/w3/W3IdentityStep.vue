<script setup>
import { computed, ref } from 'vue'
import { DeleteBinButton } from '../../components/controls'
import { useWork3Store } from '../../stores/work3'
import W3IdentityAi from './W3IdentityAi.vue'
import W3TagEditor from './W3TagEditor.vue'

const store = useWork3Store()
const root = ref(null)
const identity = computed(() => store.data.identity || {})
const slogans = computed(() => identity.value.sloganOptions || [])

function notifyChange() {
  root.value?.dispatchEvent(new Event('change', { bubbles: true }))
}

function normalizeMbti() {
  const raw = String(identity.value.mbti || '')
  const normalized = window.Work3?.normalizeMbti?.(raw) || ''
  if (normalized && normalized !== raw) store.setIdentityMbti(normalized)
}

function removeSlogan(index, event) {
  window.Work3?.removeSlogan?.(index, event?.currentTarget)
}

function addSlogan() {
  store.addSloganOption('')
  notifyChange()
}

function isChosen(slogan) {
  const text = String(slogan || '')
  return text.trim() !== '' && text === String(identity.value.chosenSlogan || '')
}

function chooseSloganOption(index) {
  if (!String(slogans.value[index] || '').trim()) {
    window.showToast?.('请先填写 Slogan')
    return
  }
  store.chooseSlogan(index)
  notifyChange()
}

function deleteSloganLabel(slogan, index) {
  const Interaction = window.Interaction
  if (Interaction && typeof Interaction.deleteLabel === 'function') {
    return Interaction.deleteLabel('Slogan', slogan, index, slogans.value, item => item)
  }
  return '删除 Slogan：' + (String(slogan || '').trim() || `第 ${index + 1} 项`)
}
</script>

<template>
  <div ref="root" class="w3-identity">
    <W3IdentityAi />

    <h4>品牌人格</h4>
    <label class="field">
      <span>MBTI 类型</span>
      <input :value="identity.mbti || ''" @input="store.setIdentityMbti($event.target.value)" @change="normalizeMbti" />
    </label>
    <div class="field">
      <span>人格特质关键词</span>
      <W3TagEditor
        :items="identity.personalityTraits || []"
        type="人格特质"
        :on-change="() => store.save()"
      />
    </div>

    <h4>Slogan</h4>
    <p class="hint">
      由上方「AI 起草人格与 Slogan」生成，示例案例中为预置演示数据；可直接逐条改写，删光后仍可手动添加。
    </p>
    <div>
      <div
        v-for="(slogan, index) in slogans"
        :key="index"
        class="card w3-slogan-card"
        :class="{ selected: isChosen(slogan) }"
      >
        <div class="w3-slogan-row">
          <input
            class="sbu-input"
            placeholder="写一句 Slogan"
            :value="slogan"
            @input="store.setSloganOption(index, $event.target.value)"
          />
          <div class="w3-alt-actions">
            <button
              type="button"
              class="small primary w3-alt-choose"
              :class="{ 'is-chosen': isChosen(slogan) }"
              :disabled="isChosen(slogan)"
              :aria-pressed="isChosen(slogan)"
              @click="chooseSloganOption(index)"
            >{{ isChosen(slogan) ? '已选定' : '选定' }}</button>
            <DeleteBinButton
              small
              :label="deleteSloganLabel(slogan, index)"
              @trigger="removeSlogan(index, $event)"
            />
          </div>
        </div>
      </div>
    </div>
    <button type="button" class="w3-alt-add" @click="addSlogan">+ 添加 Slogan</button>

    <div class="callout w3-identity-boundary">
      <span class="callout-title">边界</span>
      <p>不做：logo 设计 / 视觉识别系统 / 色彩规范 / 汇报 PPT。本工具只输出文字方向，供 Midjourney / 设计师使用。</p>
    </div>
  </div>
</template>
