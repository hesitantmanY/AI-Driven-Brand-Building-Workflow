import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ShellWorkshopTabs from '../src/components/shell/ShellWorkshopTabs.vue'
import ShellSubtabs from '../src/components/shell/ShellSubtabs.vue'
import { installShellNavigationBridge } from '../src/bridges/shell-navigation-bridge'
import { pinia } from '../src/stores'
import { useAppStore } from '../src/stores/app'

let cleanupBridge = null

function resetAppStore() {
  const store = useAppStore(pinia)
  store.setPosition({ w: 1, s: null, case: null })
  store.hydrate({
    meta: { currentWork: 1, currentStep: null, demoCase: null },
    work1: { metrics: { dimensions: [] } },
    work2: {},
    work3: {},
    work4: {},
    work5: {},
  })
  return store
}

describe('shell navigation Vue slices', () => {
  beforeEach(() => {
    resetAppStore()
    document.body.innerHTML = ''
    window.Work1 = undefined
    window.Work2 = undefined
    window.Work3 = undefined
    window.Work4 = undefined
    window.Work5 = undefined
  })

  afterEach(() => {
    cleanupBridge?.()
    cleanupBridge = null
    document.body.innerHTML = ''
    delete window.App
  })

  it('renders five workshops, marks the active one, and delegates navigation', async () => {
    const store = useAppStore(pinia)
    store.setPosition({ w: 2, s: 'framework' })
    window.App = { goWork: vi.fn() }

    const wrapper = mount(ShellWorkshopTabs, { global: { plugins: [pinia] } })
    const tabs = wrapper.findAll('.tab')

    expect(tabs).toHaveLength(5)
    expect(wrapper.find('.tab.active').attributes('data-work')).toBe('2')
    expect(wrapper.find('.tab.active').attributes('aria-current')).toBe('page')

    await tabs[3].trigger('click')
    expect(window.App.goWork).toHaveBeenCalledWith(4)
    wrapper.unmount()
  })

  it('renders the active workshop steps, badge, and step navigation', async () => {
    window.Work1 = {
      steps: [
        { id: 'sbu', label: '1. SBU' },
        { id: 'metrics', label: '1.4 指标体系' },
      ],
    }
    window.App = { goStep: vi.fn() }
    const store = useAppStore(pinia)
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
    store.setPosition({ w: 1, s: 'metrics' })

    const wrapper = mount(ShellSubtabs, { global: { plugins: [pinia] } })
    expect(wrapper.findAll('.subtab')).toHaveLength(2)
    expect(wrapper.find('.subtab.active').attributes('data-target')).toBe('metrics')
    expect(wrapper.find('.subtab-badge').text()).toBe('回填 2')

    await wrapper.findAll('.subtab')[0].trigger('click')
    expect(window.App.goStep).toHaveBeenCalledWith('sbu')
    wrapper.unmount()
  })

  it('keeps Vue-owned subtabs instead of rebuilding them through runtime innerHTML', async () => {
    document.body.innerHTML = `
      <nav class="tabs" id="workTabs"></nav>
      <nav class="subtabs" id="subtabsBar"></nav>
    `
    window.Work1 = {
      steps: [
        { id: 'sbu', label: '1. SBU' },
        { id: 'survey', label: '1.5 合成调研' },
      ],
    }
    const runtimeRender = vi.fn()
    window.App = { renderSubtabs: runtimeRender, goWork: vi.fn(), goStep: vi.fn() }

    cleanupBridge = installShellNavigationBridge()
    await nextTick()

    expect(document.querySelectorAll('#workTabs .tab')).toHaveLength(5)
    expect(document.querySelectorAll('#subtabsBar .subtab')).toHaveLength(2)

    window.App.renderSubtabs(1)
    expect(runtimeRender).not.toHaveBeenCalled()
    expect(document.querySelectorAll('#subtabsBar .subtab')).toHaveLength(2)
  })

  it('hides the Vue-owned subtab host for a single-step workshop', async () => {
    document.body.innerHTML = `
      <nav class="tabs" id="workTabs"></nav>
      <nav class="subtabs" id="subtabsBar"></nav>
    `
    window.Work1 = {
      steps: [
        { id: 'sbu', label: '1. SBU' },
        { id: 'survey', label: '1.5 合成调研' },
      ],
    }
    window.Work5 = { steps: [{ id: 'plan', label: '1. 策划书' }] }
    window.App = { renderSubtabs: vi.fn(), goWork: vi.fn(), goStep: vi.fn() }

    cleanupBridge = installShellNavigationBridge()
    await nextTick()
    expect(document.getElementById('subtabsBar').style.display).not.toBe('none')

    window.App.renderSubtabs(5)
    await nextTick()
    await nextTick()

    expect(document.getElementById('subtabsBar').style.display).toBe('none')
  })
})
