<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

const dialog = ref(null)
const undos = ref([])
const notices = ref([])
const noticeTarget = document.querySelector('main') ? 'main' : 'body'
const tip = reactive({ visible: false, text: '', left: '12px', top: '12px', maxWidth: '320px' })
const toast = reactive({ message: '', visible: false })

let dialogSeq = 0
let dialogPanel = null
let dialogTrigger = null
let dialogSuspended = []
let dialogKeyHandler = null
let dialogFocusHandler = null
let toastTimer = null

function dialogButtons() {
  return Array.from(dialogPanel?.querySelectorAll('button') || []).filter(button => !button.disabled)
}

function cleanupDialog(restore = true) {
  document.removeEventListener('keydown', dialogKeyHandler, true)
  document.removeEventListener('focusin', dialogFocusHandler, true)
  dialogSuspended.forEach(([node, wasInert]) => { node.inert = wasInert })
  dialogSuspended = []
  dialogKeyHandler = null
  dialogFocusHandler = null
  dialogPanel = null
  if (restore && dialogTrigger?.isConnected !== false && typeof dialogTrigger?.focus === 'function') {
    dialogTrigger.focus()
  }
  dialogTrigger = null
}

function finishDialog(value) {
  if (!dialog.value) return
  const id = dialog.value.id
  cleanupDialog()
  dialog.value = null
  window.dispatchEvent(new CustomEvent('interaction:dialog-result', { detail: { id, value } }))
}

function onDialogOpen(event) {
  if (dialog.value) finishDialog(null)
  const detail = event.detail || {}
  dialogTrigger = detail.trigger || document.activeElement
  dialog.value = {
    id: detail.id || `interaction-dialog-${++dialogSeq}`,
    title: detail.title || '',
    message: detail.message || '',
    actions: Array.isArray(detail.actions) ? detail.actions : [],
  }
  nextTick(() => {
    const host = document.getElementById('interactionVueHost')
    dialogSuspended = Array.from(document.body.children)
      .filter(node => node !== host && node.tagName !== 'SCRIPT')
      .map(node => [node, !!node.inert])
    dialogSuspended.forEach(([node]) => { node.inert = true })
    requestAnimationFrame(() => {
      dialogPanel = document.getElementById(dialog.value?.id)
      const preferred = dialogPanel?.querySelector('[data-default-action="true"]')
      ;(preferred || dialogButtons()[0] || dialogPanel)?.focus?.()
    })
    dialogFocusHandler = event => {
      if (dialogPanel && !dialogPanel.contains(event.target)) {
        ;(dialogPanel.querySelector('[data-default-action="true"]') || dialogButtons()[0] || dialogPanel)?.focus?.()
      }
    }
    dialogKeyHandler = event => {
      if (!dialog.value) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        finishDialog(null)
        return
      }
      if (event.key !== 'Tab') return
      const nodes = dialogButtons()
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', dialogKeyHandler, true)
    document.addEventListener('focusin', dialogFocusHandler, true)
  })
}

function onUndoAdd(event) {
  const detail = event.detail || {}
  undos.value.push({
    id: detail.id,
    type: detail.type || '',
    name: detail.name || '',
    remaining: Number(detail.remaining) || 10,
  })
}

function onUndoUpdate(event) {
  const detail = event.detail || {}
  const item = undos.value.find(entry => entry.id === detail.id)
  if (item) item.remaining = Math.max(0, Number(detail.remaining) || 0)
}

function onUndoDrop(event) {
  const id = event.detail?.id
  undos.value = undos.value.filter(item => item.id !== id)
}

function undo(id) {
  window.Interaction?.undo?.(id)
}

function pauseUndo(id) {
  window.Interaction?.pauseUndo?.(id)
}

function resumeUndo(id) {
  window.Interaction?.resumeUndo?.(id)
}

function onUndoFocusOut(item, event) {
  if (!event.currentTarget.contains(event.relatedTarget)) resumeUndo(item.id)
}

function onNoticeUpsert(event) {
  const detail = event.detail || {}
  const existing = notices.value.find(item => item.key === detail.key)
  if (existing) {
    Object.assign(existing, {
      message: detail.message || '',
      actionLabel: detail.actionLabel || '',
      hasAction: !!detail.hasAction,
      busy: false,
    })
  } else {
    notices.value.push({
      key: detail.key,
      message: detail.message || '',
      actionLabel: detail.actionLabel || '',
      hasAction: !!detail.hasAction,
      busy: false,
    })
  }
}

function onNoticeClear(event) {
  const key = event.detail?.key
  notices.value = notices.value.filter(item => item.key !== key)
}

async function runNoticeAction(item) {
  if (item.busy) return
  item.busy = true
  try {
    await window.Interaction?.runNoticeAction?.(item.key)
  } finally {
    const stillVisible = notices.value.find(entry => entry.key === item.key)
    if (stillVisible) stillVisible.busy = false
  }
}

function showTip(event) {
  const detail = event.detail || {}
  tip.text = detail.text || ''
  tip.left = detail.left || '12px'
  tip.top = detail.top || '12px'
  tip.maxWidth = detail.maxWidth || '320px'
  tip.visible = !!detail.text
}

function hideTip() {
  tip.visible = false
}

function showToast(event) {
  const detail = event.detail || {}
  toast.message = String(detail.message || '')
  toast.visible = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.visible = false }, Math.max(0, Number(detail.ms) || 1800))
}

function onGlobalPointer(event) {
  const target = event.target?.closest?.('[data-tooltip]')
  if (!target || target.disabled) {
    hideTip()
    return
  }
  const rect = target.getBoundingClientRect()
  const maxWidth = Math.max(120, document.documentElement.clientWidth - 24)
  const text = target.getAttribute('data-tooltip') || ''
  const probe = document.getElementById('interactionTargetTip')
  const height = probe?.offsetHeight || 0
  window.dispatchEvent(new CustomEvent('interaction:tip-show', {
    detail: {
      text,
      maxWidth: `${maxWidth}px`,
      left: `${Math.max(12, Math.min(rect.left, document.documentElement.clientWidth - maxWidth - 12))}px`,
      top: `${rect.bottom + height + 12 < window.innerHeight ? rect.bottom + 6 : Math.max(8, rect.top - height - 6)}px`,
    },
  }))
}

function onFocusIn(event) {
  if (event.target?.closest?.('[data-tooltip]')) onGlobalPointer(event)
}

function onTipShow(event) {
  showTip(event)
}

onMounted(() => {
  window.addEventListener('interaction:dialog-open', onDialogOpen)
  window.addEventListener('interaction:undo-add', onUndoAdd)
  window.addEventListener('interaction:undo-update', onUndoUpdate)
  window.addEventListener('interaction:undo-drop', onUndoDrop)
  window.addEventListener('interaction:notice-upsert', onNoticeUpsert)
  window.addEventListener('interaction:notice-clear', onNoticeClear)
  window.addEventListener('interaction:tip-show', onTipShow)
  window.addEventListener('interaction:tip-hide', hideTip)
  window.addEventListener('gbw:toast', showToast)
  document.addEventListener('pointerover', onGlobalPointer, true)
  document.addEventListener('pointerout', hideTip, true)
  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('focusout', hideTip, true)
  document.addEventListener('scroll', hideTip, true)
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hideTip() }, true)
})

onBeforeUnmount(() => {
  cleanupDialog(false)
  if (toastTimer) clearTimeout(toastTimer)
  window.removeEventListener('interaction:dialog-open', onDialogOpen)
  window.removeEventListener('interaction:undo-add', onUndoAdd)
  window.removeEventListener('interaction:undo-update', onUndoUpdate)
  window.removeEventListener('interaction:undo-drop', onUndoDrop)
  window.removeEventListener('interaction:notice-upsert', onNoticeUpsert)
  window.removeEventListener('interaction:notice-clear', onNoticeClear)
  window.removeEventListener('interaction:tip-show', onTipShow)
  window.removeEventListener('interaction:tip-hide', hideTip)
  window.removeEventListener('gbw:toast', showToast)
  document.removeEventListener('pointerover', onGlobalPointer, true)
  document.removeEventListener('pointerout', hideTip, true)
  document.removeEventListener('focusin', onFocusIn, true)
  document.removeEventListener('focusout', hideTip, true)
  document.removeEventListener('scroll', hideTip, true)
})
</script>

<template>
  <div
    v-if="dialog"
    class="modal-backdrop open interaction-dialog"
    @click.self="finishDialog(null)"
  >
    <div
      :id="dialog.id"
      class="modal"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="`${dialog.id}-title`"
      :aria-describedby="`${dialog.id}-message`"
      tabindex="-1"
    >
      <button
        type="button"
        class="modal-close"
        :aria-label="`关闭${dialog.title}`"
        :title="`关闭${dialog.title}`"
        @click="finishDialog(null)"
      >
        ×
      </button>
      <h2 :id="`${dialog.id}-title`">{{ dialog.title }}</h2>
      <p :id="`${dialog.id}-message`" class="interaction-message">{{ dialog.message }}</p>
      <div class="actions">
        <button
          v-for="action in dialog.actions"
          :key="String(action.value)"
          type="button"
          class="small"
          :class="action.danger ? 'danger' : 'ghost'"
          :data-default-action="action.value == null ? 'true' : 'false'"
          @click="finishDialog(action.value)"
        >
          {{ action.label }}
        </button>
      </div>
    </div>
  </div>

  <aside v-if="undos.length" id="undoNotices" class="undo-notices" aria-label="删除撤销">
    <div
      v-for="item in undos"
      :key="item.id"
      class="undo-notice"
      :data-undo-id="item.id"
      @pointerenter="pauseUndo(item.id)"
      @pointerleave="resumeUndo(item.id)"
      @focusin="pauseUndo(item.id)"
      @focusout="onUndoFocusOut(item, $event)"
    >
      <span role="status">已删除{{ item.type }}：{{ item.name }} · </span>
      <button
        type="button"
        class="ghost small"
        :aria-label="`撤销删除${item.type}：${item.name}`"
        @click="undo(item.id)"
      >
        撤销
      </button>
      <span class="undo-countdown" aria-hidden="true">{{ Math.max(0, Math.ceil(item.remaining)) }} 秒</span>
    </div>
  </aside>

  <Teleport :to="noticeTarget">
    <aside id="interactionNotices" class="interaction-notices" aria-live="polite">
      <div v-for="item in notices" :key="item.key" class="interaction-notice" :data-notice-key="item.key">
        <span role="status">{{ item.message }}</span>
        <button
          v-if="item.hasAction"
          type="button"
          class="ghost small"
          :disabled="item.busy"
          @click="runNoticeAction(item)"
        >
          {{ item.actionLabel }}
        </button>
      </div>
    </aside>
  </Teleport>

  <div
    id="interactionTargetTip"
    class="interaction-target-tip"
    role="tooltip"
    :hidden="!tip.visible"
    :style="{ left: tip.left, top: tip.top, maxWidth: tip.maxWidth }"
  >
    {{ tip.text }}
  </div>

  <div id="toast" class="toast" :class="{ show: toast.visible }" role="status" aria-live="polite">
    {{ toast.message }}
  </div>
</template>
