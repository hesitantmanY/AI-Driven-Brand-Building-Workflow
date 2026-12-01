# Shell Navigation Vue Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the imperative top workshop tabs and step subtabs with reactive Vue components while preserving the existing App facade, Router ownership, CSS hooks, and runtime fallback behavior.

**Architecture:** Mount two Vue "chrome islands" into the existing shell markup from `installShellNavigationBridge()`. Both components read the shared app-store position; `App.renderSubtabs()` is wrapped so the Vue-owned bar refreshes by event instead of being rebuilt with `innerHTML`.

**Tech Stack:** Vue 3 SFC, Pinia, Vitest, @vue/test-utils, jsdom.

## Global Constraints

- Vue Router remains the only owner of `?w=&s=&case=`.
- Do not call `App.goWork()` or `App.goStep()` from Vue Router lifecycle code.
- Preserve `#workTabs`, `#subtabsBar`, `.tabs`, `.tab`, `.subtab`, `.sub-num`, `.subtab-badge`, `.tabs-slidebar`, and `.subtabs-slidebar` DOM/CSS hooks.
- Preserve the W1 metrics badge text format `回填 N`.
- Do not change any popup, modal, save/history/export service, summary bar, Runner, or workshop renderer in this phase.
- `docs/lib/app.js` remains the old-test copy; production changes go in `web/src/`.
- Do not commit: the checkout contains the user's large uncommitted migration work.

---

### Task 1: Workshop Tabs Component

**Files:**
- Create: `web/src/components/shell/ShellWorkshopTabs.vue`
- Test: `web/tests/shell-navigation.test.js`

**Interfaces:**
- Consumes: `useAppStore(pinia).currentWork`.
- Produces: `ShellWorkshopTabs.vue`, whose `.tab` buttons call `window.App.goWork(number)`.

- [x] **Step 1: Write the failing test**

```js
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { pinia } from '../src/stores'
import { useAppStore } from '../src/stores/app'
import ShellWorkshopTabs from '../src/components/shell/ShellWorkshopTabs.vue'

describe('ShellWorkshopTabs', () => {
  beforeEach(() => {
    useAppStore(pinia).setPosition({ w: 2, s: 'framework' })
    window.App = { goWork: vi.fn() }
  })

  it('renders five workshops, marks the active one, and delegates navigation', async () => {
    const wrapper = mount(ShellWorkshopTabs, { global: { plugins: [pinia] } })
    const tabs = wrapper.findAll('.tab')

    expect(tabs).toHaveLength(5)
    expect(wrapper.find('.tab.active').attributes('data-work')).toBe('2')
    expect(wrapper.find('.tab.active').attributes('aria-current')).toBe('page')

    await tabs[3].trigger('click')
    expect(window.App.goWork).toHaveBeenCalledWith(4)
    wrapper.unmount()
  })
})
```

- [x] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run tests/shell-navigation.test.js`

Expected: FAIL because `ShellWorkshopTabs.vue` does not exist.

- [x] **Step 3: Implement the component**

```vue
<script setup>
import { computed } from 'vue'
import { useAppStore } from '../../stores/app'

const store = useAppStore()
const tabs = [
  { work: 1, num: 'I.', label: '业务价值体系' },
  { work: 2, num: 'II.', label: '目标市场' },
  { work: 3, num: 'III.', label: '价值主张' },
  { work: 4, num: 'IV.', label: '营销组合' },
  { work: 5, num: 'V.', label: '策划书' },
]
const activeWork = computed(() => store.currentWork)

function goWork(work) {
  if (typeof window.App?.goWork === 'function') window.App.goWork(work)
}
</script>

<template>
  <button
    v-for="tab in tabs"
    :key="tab.work"
    type="button"
    class="tab"
    :class="{ active: activeWork === tab.work }"
    :data-work="tab.work"
    :aria-current="activeWork === tab.work ? 'page' : 'false'"
    @click="goWork(tab.work)"
  >
    <span class="tab-num">{{ tab.num }}</span>{{ tab.label }}
  </button>
  <span class="tabs-slidebar" aria-hidden="true"></span>
</template>
```

- [x] **Step 4: Run the focused test**

Run: `cd web && npx vitest run tests/shell-navigation.test.js`

Expected: PASS for `ShellWorkshopTabs`.

### Task 2: Step Subtabs Component

**Files:**
- Create: `web/src/components/shell/ShellSubtabs.vue`
- Test: `web/tests/shell-navigation.test.js`

**Interfaces:**
- Consumes: `window.Work1`…`window.Work5` step descriptors and `useAppStore(pinia)`.
- Produces: the children mounted inside `#subtabsBar`; `.subtab` clicks call `window.App.goStep(stepId)`.
- Produces: event `gbw:subtabs-refresh` with `{ work: number }`, consumed by `ShellSubtabs.vue`.

- [x] **Step 5: Add failing subtab behavior tests**

```js
it('renders the active workshop steps, badge, and step navigation', async () => {
  window.Work1 = {
    steps: [
      { id: 'sbu', label: '1. SBU' },
      { id: 'metrics', label: '1.4 指标体系' },
    ],
  }
  window.App = { goStep: vi.fn() }
  const store = useAppStore(pinia)
  store.setPosition({ w: 1, s: 'metrics' })
  store.hydrate({
    meta: { currentWork: 1, currentStep: 'metrics' },
    work1: {
      metrics: {
        dimensions: [
          { secondaries: [{ actual: 7 }, { actual: null }] },
          { secondaries: [{ actual: 4 }] },
        ],
      },
    },
  })

  const wrapper = mount(ShellSubtabs, { global: { plugins: [pinia] } })
  expect(wrapper.findAll('.subtab')).toHaveLength(2)
  expect(wrapper.find('.subtab.active').attributes('data-target')).toBe('metrics')
  expect(wrapper.find('.subtab-badge').text()).toBe('回填 2')

  await wrapper.findAll('.subtab')[0].trigger('click')
  expect(window.App.goStep).toHaveBeenCalledWith('sbu')
  wrapper.unmount()
})
```

- [x] **Step 6: Run test to verify it fails**

Run: `cd web && npx vitest run tests/shell-navigation.test.js`

Expected: FAIL because `ShellSubtabs.vue` does not exist.

- [x] **Step 7: Implement the subtab component**

```vue
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAppStore } from '../../stores/app'

const store = useAppStore()
const visibleWork = ref(store.currentWork)
const revision = ref(0)

const workModule = computed(() => window[`Work${visibleWork.value}`] || null)
const steps = computed(() => workModule.value?.steps || [])
const slidebarStyle = computed(() => ({
  '--subtab-count': String(Math.max(steps.value.length, 1)),
}))

function parseStep(step) {
  const match = String(step.label || '').match(/^(\S+)\s+(.+)$/)
  return {
    num: match ? match[1] : '',
    text: match ? match[2] : String(step.label || ''),
  }
}

function metricsBadge() {
  revision.value
  if (visibleWork.value !== 1) return ''
  const dimensions = store.root?.work1?.metrics?.dimensions || []
  const count = dimensions.reduce((sum, dim) =>
    sum + (dim.secondaries || []).reduce((n, item) => n + (item.actual != null ? 1 : 0), 0), 0)
  return count > 0 ? `回填 ${count}` : ''
}

function syncHost() {
  const host = document.getElementById('subtabsBar')
  if (host) host.style.display = steps.value.length <= 1 ? 'none' : ''
}

function refresh(event) {
  const work = Number(event?.detail?.work)
  if ([1, 2, 3, 4, 5].includes(work)) visibleWork.value = work
  revision.value++
  void nextTick(syncHost)
}

function goStep(id) {
  if (typeof window.App?.goStep === 'function') window.App.goStep(id)
}

watch(() => store.currentWork, work => {
  if ([1, 2, 3, 4, 5].includes(Number(work))) visibleWork.value = Number(work)
  void nextTick(syncHost)
})

onMounted(() => {
  window.addEventListener('gbw:subtabs-refresh', refresh)
  void nextTick(syncHost)
})
onBeforeUnmount(() => {
  window.removeEventListener('gbw:subtabs-refresh', refresh)
})
</script>

<template>
  <button
    v-for="step in steps"
    :key="step.id"
    type="button"
    class="subtab"
    :class="{ active: store.currentStep === step.id }"
    :data-target="step.id"
    :aria-current="store.currentStep === step.id ? 'step' : 'false'"
    @click="goStep(step.id)"
  >
    <span v-if="parseStep(step).num" class="sub-num">{{ parseStep(step).num }}</span>
    {{ parseStep(step).text }}
    <span v-if="step.id === 'metrics' && metricsBadge()" class="subtab-badge">
      {{ metricsBadge() }}
    </span>
  </button>
  <span class="subtabs-slidebar" aria-hidden="true" :style="slidebarStyle"></span>
</template>
```

- [x] **Step 8: Update the slidebar width rule**

Modify `web/src/styles/tabs.css` so the Vue-owned bar no longer depends on `runtime/subtab-bridge.js`:

```css
.subtabs-slidebar {
  width: calc((100% - 16px) / var(--subtab-count, 1));
}
```

- [x] **Step 9: Run the focused test**

Run: `cd web && npx vitest run tests/shell-navigation.test.js`

Expected: PASS for both navigation components.

### Task 3: Shell Bridge and Integration

**Files:**
- Create: `web/src/bridges/shell-navigation-bridge.js`
- Modify: `web/src/views/ShellView.vue`
- Modify: `web/src/shell/shell-markup.html`
- Modify: `web/src/styles/tabs.css`
- Test: `web/tests/shell-navigation.test.js`
- Test: `web/tests/smoke.test.js`

**Interfaces:**
- Consumes: `window.App.renderSubtabs(number)`, `#workTabs`, and `#subtabsBar`.
- Produces: `installShellNavigationBridge(): () => void`.
- Produces: Vue-owned `#workTabs` and `#subtabsBar`; `App.renderSubtabs()` dispatches `gbw:subtabs-refresh` while the Vue bar is mounted.

- [x] **Step 10: Add a failing bridge test**

```js
it('keeps Vue-owned subtabs instead of rebuilding them through runtime innerHTML', async () => {
  document.body.innerHTML = `
    <nav class="tabs" id="workTabs"></nav>
    <nav class="subtabs" id="subtabsBar"></nav>
  `
  window.Work1 = { steps: [{ id: 'sbu', label: '1. SBU' }, { id: 'survey', label: '1.5 合成调研' }] }
  const runtimeRender = vi.fn()
  window.App = { renderSubtabs: runtimeRender, goWork: vi.fn(), goStep: vi.fn() }

  const cleanup = installShellNavigationBridge()
  await nextTick()

  expect(document.querySelectorAll('#workTabs .tab')).toHaveLength(5)
  expect(document.querySelectorAll('#subtabsBar .subtab')).toHaveLength(2)

  window.App.renderSubtabs(1)
  expect(runtimeRender).not.toHaveBeenCalled()
  expect(document.querySelectorAll('#subtabsBar .subtab')).toHaveLength(2)

  cleanup()
})
```

- [x] **Step 11: Run test to verify it fails**

Run: `cd web && npx vitest run tests/shell-navigation.test.js`

Expected: FAIL because `installShellNavigationBridge` does not exist.

- [x] **Step 12: Implement the bridge**

```js
import { createApp } from 'vue'
import ShellWorkshopTabs from '../components/shell/ShellWorkshopTabs.vue'
import ShellSubtabs from '../components/shell/ShellSubtabs.vue'
import { pinia } from '../stores'

let mountedApps = []

function mountInto(selector, component) {
  const host = document.querySelector(selector)
  if (!host) return null
  host.innerHTML = ''
  host.dataset.vueOwned = 'true'
  const app = createApp(component)
  app.use(pinia)
  app.mount(host)
  mountedApps.push(app)
  return app
}

export function installShellNavigationBridge() {
  if (mountedApps.length) return () => {}

  mountInto('#workTabs', ShellWorkshopTabs)
  mountInto('#subtabsBar', ShellSubtabs)

  const App = window.App
  if (App && !App.__shellNavigationBridge) {
    App.__shellNavigationBridge = true
    const runtimeRenderSubtabs = App.renderSubtabs
    App.renderSubtabs = function renderSubtabsVue(n) {
      const bar = document.getElementById('subtabsBar')
      if (bar?.dataset.vueOwned === 'true') {
        window.dispatchEvent(new CustomEvent('gbw:subtabs-refresh', { detail: { work: Number(n) } }))
        return
      }
      return runtimeRenderSubtabs?.call(this, n)
    }
  }

  return () => {
    mountedApps.forEach(app => {
      try { app.unmount() } catch (_) { /* host already detached */ }
    })
    mountedApps = []
  }
}
```

- [x] **Step 13: Replace the static tab children and wire the bridge**

In `web/src/shell/shell-markup.html`, replace the five static `.tab` buttons and `.tabs-slidebar` with:

```html
<nav class="tabs no-print" id="workTabs"></nav>
```

In `web/src/views/ShellView.vue`, remove the `installSubtabBridge` import and call, import `installShellNavigationBridge`, then install navigation before `installStepperBridge()`:

```js
import { installShellNavigationBridge } from '../bridges/shell-navigation-bridge'
// ...
installShellNavigationBridge()
const updateStepperOffset = installStepperBridge()
```

- [x] **Step 14: Run focused and shell tests**

Run: `cd web && npx vitest run tests/shell-navigation.test.js tests/smoke.test.js`

Expected: all tests PASS and `ShellView` still renders `.masthead`, `#workArea`, `#steps1`, and `#settingsModal`.

- [x] **Step 15: Run the full Web regression**

Run: `cd web && npm test -- --run`

Expected: all existing Vitest files and new shell-navigation tests PASS.

- [x] **Step 16: Build and verify**

Run: `cd web && npm run build && npm run verify:build`

Expected: both commands exit 0.

- [x] **Step 17: Browser verification**

Run the FastAPI service, open `/app/`, and verify:

```text
- I–V tabs render, active state follows clicks, and an extra browser-history entry appears.
- W1 shows 8 subtabs; W2 shows 3; W3 shows 6; W4 shows 5; W5 hides the subtab bar.
- Clicking a subtab changes both the active step and `?w=&s=`.
- W1 metrics still shows `回填 N` after scores are present.
- The tab hover indicator previews the destination.
```

## Self-Review

- Spec coverage: top workshop tabs and subtabs are both moved to Vue; popups and summary explicitly remain out of scope.
- Placeholder scan: no deferred implementation markers are present.
- Type consistency: both components consume the shared app store; the bridge calls the existing `App.goWork`, `App.goStep`, and `App.renderSubtabs` contracts.
