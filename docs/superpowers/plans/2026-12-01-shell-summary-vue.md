# Shell Summary Vue Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the masthead summary bar to a Vue component while keeping `App.updateSummary()` and runtime save-status writers as the behavior source.

**Architecture:** `ShellSummary.vue` owns the summary DOM and listens to shell-chrome events. `App` emits typed events and only falls back to direct DOM writes when `#summaryBar` is not Vue-owned.

**Tech Stack:** Vue 3 SFC, Vitest, @vue/test-utils, jsdom.

## Global Constraints

- Preserve `#sumSbu`, `#sumMarket`, `#sumValue`, `#saveStatus`, `#buildTag`, and `#sumBackend`.
- `App` remains the public facade; no second URL state.
- Clicking 目标市场 / 价值主张 calls `App.goWork(2)` / `App.goWork(3)`.
- Save/history/export behavior is unchanged.
- Do not commit.

---

### Task 1: Summary Component

**Files:**
- Create: `web/src/components/shell/ShellSummary.vue`
- Create: `web/src/bridges/shell-summary-bridge.js`
- Test: `web/tests/shell-summary.test.js`

**Interfaces:**
- Consumes events `gbw:summary-changed` (`{sbu,market,value,backendOnline}`), `gbw:save-status-changed` (`string`), and `gbw:build-tag-changed` (`string`).
- Produces `installShellSummaryBridge(): () => void`.

- [ ] **Step 1: Write the failing component test**

```js
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ShellSummary from '../src/components/shell/ShellSummary.vue'

describe('ShellSummary', () => {
  beforeEach(() => {
    window.App = { goWork: vi.fn() }
  })

  it('renders chrome events and delegates summary navigation', async () => {
    const wrapper = mount(ShellSummary)
    window.dispatchEvent(new CustomEvent('gbw:summary-changed', {
      detail: { sbu: '豆芽妈妈', market: '新加坡', value: '成分透明', backendOnline: true },
    }))
    window.dispatchEvent(new CustomEvent('gbw:save-status-changed', { detail: '已保存 · 10:30' }))
    window.dispatchEvent(new CustomEvent('gbw:build-tag-changed', { detail: 'b:0912G' }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('#sumSbu').text()).toBe('豆芽妈妈')
    expect(wrapper.find('#sumBackend').text()).toBe('已连接')
    expect(wrapper.find('#saveStatus').text()).toBe('已保存 · 10:30')
    expect(wrapper.find('#buildTag').text()).toBe('b:0912G')

    await wrapper.findAll('.clickable')[0].trigger('click')
    expect(window.App.goWork).toHaveBeenCalledWith(2)
    wrapper.unmount()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run tests/shell-summary.test.js`

Expected: FAIL because the component does not exist.

- [ ] **Step 3: Implement the component and bridge**

```vue
<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const sbu = ref('— 未填写')
const market = ref('— 未填写')
const value = ref('— 未填写')
const backendOnline = ref(false)
const saveStatus = ref('— 未保存')
const buildTag = ref('—')

const backendStyle = computed(() => ({
  color: backendOnline.value ? 'var(--color-accent)' : 'var(--color-warn)',
}))

function onSummary(event) {
  const detail = event.detail || {}
  sbu.value = detail.sbu || '— 未填写'
  market.value = detail.market || '— 未填写'
  value.value = detail.value || '— 未填写'
  backendOnline.value = !!detail.backendOnline
}
function onSaveStatus(event) { saveStatus.value = String(event.detail || '— 未保存') }
function onBuildTag(event) { buildTag.value = String(event.detail || '—') }
function goWork(n) { window.App?.goWork?.(n) }

onMounted(() => {
  window.addEventListener('gbw:summary-changed', onSummary)
  window.addEventListener('gbw:save-status-changed', onSaveStatus)
  window.addEventListener('gbw:build-tag-changed', onBuildTag)
})
onBeforeUnmount(() => {
  window.removeEventListener('gbw:summary-changed', onSummary)
  window.removeEventListener('gbw:save-status-changed', onSaveStatus)
  window.removeEventListener('gbw:build-tag-changed', onBuildTag)
})
</script>

<template>
  <span>SBU: <strong id="sumSbu">{{ sbu }}</strong></span>
  <span class="clickable" role="link" tabindex="0" @click="goWork(2)" @keydown.enter="goWork(2)">
    目标市场: <strong id="sumMarket">{{ market }}</strong>
  </span>
  <span class="clickable" role="link" tabindex="0" @click="goWork(3)" @keydown.enter="goWork(3)">
    价值主张: <strong id="sumValue">{{ value }}</strong>
  </span>
  <span id="saveStatus">{{ saveStatus }}</span>
  <span id="buildTag" class="build-tag" title="前端构建戳：刷新后仍显示旧值说明浏览器在用缓存 JS，请 Cmd+Shift+R 硬刷新">{{ buildTag }}</span>
  <span>本地服务: <strong id="sumBackend" :style="backendStyle">{{ backendOnline ? '已连接' : '未连接' }}</strong></span>
</template>
```

```js
import { createApp } from 'vue'
import ShellSummary from '../components/shell/ShellSummary.vue'

let teardown = null

export function installShellSummaryBridge() {
  if (teardown) return teardown
  const host = document.getElementById('summaryBar')
  if (host) {
    host.innerHTML = ''
    host.dataset.vueOwned = 'true'
    const app = createApp(ShellSummary)
    app.mount(host)
    teardown = () => {
      try { app.unmount() } catch (_) { /* host detached */ }
      if (host) {
        host.innerHTML = ''
        delete host.dataset.vueOwned
      }
      teardown = null
    }
  }
  return teardown || (() => {})
}
```

- [ ] **Step 4: Run focused test**

Run: `cd web && npx vitest run tests/shell-summary.test.js`

Expected: PASS.

### Task 2: App Event Boundary

**Files:**
- Modify: `web/src/services/app.js`
- Modify: `web/src/views/ShellView.vue`
- Modify: `docs/lib/store.js`
- Modify: `docs/lib/history.js`
- Test: `web/tests/shell-summary.test.js`

**Interfaces:**
- Produces `App.setSaveStatus(text)` and `App.setBuildTag(text)`.
- `App.updateSummary()` emits `gbw:summary-changed`.

- [ ] **Step 5: Add a failing facade test**

```js
import { App } from '../src/services/app'

it('emits summary data without requiring direct summary DOM writes', async () => {
  document.body.innerHTML = '<div id="summaryBar" data-vue-owned="true"></div>'
  window.__gbw = {
    getState: () => ({ work1: { sbu: { name: '品牌 A' } }, work3: {} }),
    isBackendOnline: () => true,
    $: selector => document.querySelector(selector),
  }
  window.Work2 = { selectedTiers: () => ({ tier1: { name: '市场 B' } }) }
  const seen = []
  window.addEventListener('gbw:summary-changed', event => seen.push(event.detail), { once: true })
  App.updateSummary()
  expect(seen[0]).toEqual({
    sbu: '品牌 A',
    market: '市场 B',
    value: '',
    backendOnline: true,
  })
})
```

- [ ] **Step 6: Run test to verify it fails**

Run: `cd web && npx vitest run tests/shell-summary.test.js`

Expected: FAIL because no summary event is emitted.

- [ ] **Step 7: Add the event helpers and wire the bridge**

```js
function emitChrome(name, detail) {
  if (typeof window.CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(name, { detail }))
  }
}

setSaveStatus(text) {
  const value = String(text || '— 未保存')
  const node = $('#saveStatus')
  if (node && !node.closest('#summaryBar')?.dataset.vueOwned) node.textContent = value
  emitChrome('gbw:save-status-changed', value)
},

setBuildTag(text) {
  const value = String(text || '—')
  const node = $('#buildTag')
  if (node && !node.closest('#summaryBar')?.dataset.vueOwned) node.textContent = value
  emitChrome('gbw:build-tag-changed', value)
}
```

In `updateSummary()`, build the four-value payload and emit it after computing `backendOnline`. When the summary bar is not Vue-owned, retain the old DOM writes as fallback.

In `ShellView.vue`, install `installShellSummaryBridge()` immediately after `installShellNavigationBridge()` and call `window.App.setBuildTag(...)` instead of writing `buildTag.textContent`.

In `docs/lib/store.js` and `docs/lib/history.js`, route save-status writes through:

```js
if (typeof window !== 'undefined' && window.App?.setSaveStatus) {
  window.App.setSaveStatus(text)
} else {
  const node = $('#saveStatus')
  if (node) node.textContent = text
}
```

- [ ] **Step 8: Run focused and shell tests**

Run: `cd web && npx vitest run tests/shell-summary.test.js tests/shell-navigation.test.js tests/smoke.test.js`

Expected: PASS.

- [ ] **Step 9: Run full regression and build**

Run: `cd web && npm test -- --run`

Run: `cd web && npm run build && npm run verify:build`

Run: `node scripts/run-tests.js`

Expected: all pass.
