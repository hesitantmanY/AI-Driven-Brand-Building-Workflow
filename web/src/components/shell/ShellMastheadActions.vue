<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

const demoLabel = ref('演示案例')
const showDemoChevron = computed(() => demoLabel.value !== '退出案例')
const archive = reactive({ visible: false, text: '', canRename: false, loadedFromId: null, loadedFrom: '' })
const mode = reactive({ active: 'api', apiDisabled: false, apiTitle: '' })
const exportState = reactive({ disabled: false, title: '' })

function onDemoState(event) {
  demoLabel.value = event.detail?.buttonLabel || (event.detail?.active ? '退出案例' : '载入案例')
}

function onArchiveState(event) {
  const detail = event.detail || {}
  archive.visible = !!detail.visible
  archive.text = detail.text || ''
  archive.canRename = !!detail.canRename
  archive.loadedFromId = detail.loadedFromId || null
  archive.loadedFrom = detail.loadedFrom || ''
}

function onModeState(event) {
  const detail = event.detail || {}
  mode.active = detail.active || 'api'
  mode.apiDisabled = !!detail.apiDisabled
  mode.apiTitle = detail.apiTitle || ''
}

function onExportState(event) {
  const detail = event.detail || {}
  exportState.disabled = !!detail.disabled
  exportState.title = detail.title || ''
}

function invoke(service, method, ...args) {
  const target = window[service]
  if (typeof target?.[method] === 'function') return target[method](...args)
}

function importMd() { invoke('App', 'importMd') }
function resetWorkspace() { invoke('App', 'reset') }
function openHistory() { invoke('History', 'open') }
function openSave() { invoke('SavePanel', 'open') }
function cancelSave() { invoke('SavePanel', 'cancel') }
function commitSave() { invoke('SavePanel', 'commit') }
function openSettings() { invoke('Settings', 'open') }
function setMode(mode) { invoke('Settings', 'setMode', mode) }
function exportMarkdown() { invoke('ExportMenu', 'md') }
function openPrint() { invoke('ExportMenu', 'openPrint') }

function renameArchive() {
  if (archive.loadedFromId) invoke('History', 'rename', archive.loadedFromId)
}

const archiveTitle = computed(() => archive.loadedFrom
  ? `重命名当前档案：${archive.loadedFrom}`
  : '重命名此档案')

onMounted(() => {
  window.addEventListener('gbw:demo-state-changed', onDemoState)
  window.addEventListener('gbw:archive-state-changed', onArchiveState)
  window.addEventListener('gbw:mode-state-changed', onModeState)
  window.addEventListener('gbw:export-state-changed', onExportState)
})

onBeforeUnmount(() => {
  window.removeEventListener('gbw:demo-state-changed', onDemoState)
  window.removeEventListener('gbw:archive-state-changed', onArchiveState)
  window.removeEventListener('gbw:mode-state-changed', onModeState)
  window.removeEventListener('gbw:export-state-changed', onExportState)
})
</script>

<template>
  <div class="demo-menu-wrap">
    <button class="ghost" id="demoBtn" type="button">
      <span>{{ demoLabel }}</span>
      <svg v-if="showDemoChevron" class="masthead-chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 5.5 8 10l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
      </svg>
    </button>
    <div class="demo-menu-popup" id="demoMenuPopup">
      <div class="demo-menu-title">选择一个演示案例</div>
      <div class="demo-menu-list" id="demoMenuList"></div>
    </div>
  </div>

  <span class="archive-label" id="archiveLabel" :hidden="!archive.visible">
    <span id="archiveLabelText">{{ archive.text }}</span>
    <button
      class="archive-rename"
      id="archiveRenameBtn"
      type="button"
      :hidden="!archive.canRename"
      :title="archiveTitle"
      :aria-label="archiveTitle"
      @click="renameArchive"
    >✎</button>
  </span>

  <button class="ghost masthead-import" type="button" @click="importMd">导入 .md</button>

  <div class="export-wrap">
    <button
      class="ghost"
      id="exportBtn"
      type="button"
      :disabled="exportState.disabled"
      :title="exportState.title"
      :aria-disabled="exportState.disabled ? 'true' : 'false'"
    >
      <span>导出</span>
      <svg class="masthead-chevron" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 5.5 8 10l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
      </svg>
    </button>
    <div class="export-menu-popup" id="exportMenuPopup">
      <button class="export-menu-item" type="button" @click="exportMarkdown">导出 Markdown</button>
      <button class="export-menu-item" type="button" @click="openPrint">导出 PDF</button>
    </div>
  </div>

  <button class="ghost masthead-history" type="button" @click="openHistory">历史记录</button>

  <div class="save-wrap">
    <button class="ghost" id="saveBtn" type="button" @click="openSave">保存</button>
    <div class="save-popup" id="savePopup">
      <label for="saveName">版本名（留空 = 只保存，不建版本）</label>
      <input
        type="text"
        id="saveName"
        placeholder="如：初稿、给老板看的版本"
        autocomplete="off"
        @keydown.enter.prevent="commitSave"
      >
      <div class="save-popup-actions">
        <button class="small" type="button" @click="cancelSave">取消</button>
        <button class="small primary" type="button" @click="commitSave">保存</button>
      </div>
    </div>
  </div>

  <button class="ghost danger masthead-reset" type="button" @click="resetWorkspace">重置工作区</button>

  <div class="mode-switch" id="modeSwitch" title="切换 AI 调用模式">
    <button
      type="button"
      data-mode="api"
      :class="{ active: mode.active === 'api' }"
      :aria-pressed="mode.active === 'api' ? 'true' : 'false'"
      :disabled="mode.apiDisabled"
      :title="mode.apiTitle"
      @click="setMode('api')"
    >自动模式</button>
    <button
      type="button"
      data-mode="manual"
      :class="{ active: mode.active === 'manual' }"
      :aria-pressed="mode.active === 'manual' ? 'true' : 'false'"
      @click="setMode('manual')"
    >手动模式</button>
    <span class="mode-slidebar" aria-hidden="true"></span>
  </div>

  <button
    class="ghost icon-btn"
    id="settingsGear"
    type="button"
    title="API 设定"
    aria-label="API 设定"
    @click="openSettings"
  >
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.16.38.5.66.9.74.13.03.27.04.4.04H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  </button>
</template>

<style scoped>
#demoBtn,
#exportBtn {
  gap: 7px;
}

.masthead-chevron {
  width: 12px;
  height: 12px;
  flex: 0 0 12px;
  transition: transform 160ms var(--ease-out);
}

.demo-menu-wrap:has(.demo-menu-popup.open) .masthead-chevron,
.export-wrap:has(.export-menu-popup.open) .masthead-chevron {
  transform: rotate(180deg);
}
</style>
