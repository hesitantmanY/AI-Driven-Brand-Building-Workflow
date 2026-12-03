import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import W3ScenariosStep from '../src/workshops/w3/W3ScenariosStep.vue'
import W3ScenariosAi from '../src/workshops/w3/W3ScenariosAi.vue'
import { useAppStore } from '../src/stores/app'
import { useWork3Store } from '../src/stores/work3'
import { pinia } from '../src/stores'

async function mountStep() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
  await router.push('/')
  await router.isReady()
  const push = vi.spyOn(router, 'push').mockResolvedValue()
  const wrapper = mount(W3ScenariosStep, { global: { plugins: [pinia, router] } })
  return { wrapper, router, push }
}

function work3Slice(overrides = {}) {
  return {
    _scenariosGenerated: true,
    context: {
      sbuName: '智能温度控制器',
      sbuOneLine: '面向中高端家庭的智能温控器',
      targetMarket: '德国',
      targetMarketReason: '当前无明星市场，取舍为：德国作为唯一 Tier1 补能力试点',
      tier1: { name: '德国' },
      tier2: [{ name: '瑞典' }, { name: '荷兰' }],
      personas: [
        { id: 'p1', name: 'P1' },
        { id: 'p2', name: 'P2' },
        { id: 'p3', name: 'P3' },
      ],
      personaIds: [],
      valueFramework: [],
      hasSurvey: true,
    },
    scenarios: [
      {
        id: 'sc1',
        name: '节能型家庭',
        description: '英国能源价格高企，家庭渴望减少能源浪费。',
        personaIds: ['p1'],
        needStrength: { pain: 8, willingness: 9, frequency: 6 },
        selected: true,
      },
    ],
    ...overrides,
  }
}

function hydrate(overrides = {}) {
  const store = useWork3Store(pinia)
  const slice = work3Slice(overrides)
  store.hydrate(slice)
  return { store, slice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { goWork: vi.fn(), updateSummary: vi.fn() }
  window.Work3 = {
    rerender: vi.fn(),
    removeScenario: vi.fn(),
  }
  window.Interaction = {
    deleteLabel: vi.fn((type, name, index) => '删除' + type + '：' + (name || `第 ${index + 1} 项`)),
  }
  window.API = {
    aiCtxBox: vi.fn(() => {
      const box = document.createElement('div')
      const button = document.createElement('button')
      button.className = 'primary'
      box.appendChild(button)
      return { box, btn: button }
    }),
  }
  window.AiContext = {
    mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })),
    buildPrompt: vi.fn(() => []),
  }
  window.__gbw = { getState: vi.fn(() => ({ work1: { sbu: {}, scenarios: [] }, work3: work3Slice() })) }
  useAppStore(pinia).hydrate({ meta: { isDemo: false, demoCase: null } })
  document.body.innerHTML = ''
})

describe('W3 work3 store (scenarios slice)', () => {
  it('repairs partial scenario/context containers in place', () => {
    const store = useWork3Store(pinia)
    const slice = { scenarios: [{ name: '旧场景' }], context: null }
    store.hydrate(slice)

    expect(slice.scenarios[0].id).toBeTruthy()
    expect(slice.scenarios[0].needStrength).toEqual({ pain: 5, willingness: 5, frequency: 5 })
    expect(slice.scenarios[0].personaIds).toEqual([])
    expect(slice.context.personas).toEqual([])
    expect(slice.context.tier1).toBeNull()
  })

  it('writes fields, needs, persona links and selection back to the runtime slice', () => {
    const { store, slice } = hydrate()
    store.setScenarioField(0, 'name', '有婴儿的家庭')
    store.setNeedStrength(0, 'pain', '11')
    store.togglePersona(0, 'p2')
    store.setScenarioSelected(0, false)

    expect(slice.scenarios[0].name).toBe('有婴儿的家庭')
    expect(slice.scenarios[0].needStrength.pain).toBe(10)
    expect(slice.scenarios[0].personaIds).toEqual(['p1', 'p2'])
    expect(slice.scenarios[0].selected).toBe(false)
    expect(window.autosave).toHaveBeenCalled()
  })

  it('replaces the whole scenario group from an AI draft', () => {
    const { store, slice } = hydrate()
    store.applyScenariosDraft({
      scenarios: [{
        name: '远程子女关怀',
        description: '子女远程监控父母家中温度。',
        personaIds: ['p3'],
        needStrength: { pain: 7, willingness: 6, frequency: 5 },
        selected: true,
      }],
    })

    expect(slice._scenariosGenerated).toBe(true)
    expect(slice.scenarios).toHaveLength(1)
    expect(slice.scenarios[0].name).toBe('远程子女关怀')
    expect(slice.scenarios[0].personaIds).toEqual(['p3'])
    expect(slice.scenarios[0].selected).toBe(true)
  })
})

describe('W3 scenarios Vue slice', () => {
  it('renders the upstream context card in macOS window chrome', async () => {
    hydrate()
    const { wrapper } = await mountStep()

    expect(wrapper.find('.w3-context-card.ctl-window').exists()).toBe(true)
    expect(wrapper.findAll('.w3-context-card .ctl-window-dots .ctl-window-dot')).toHaveLength(3)
    expect(wrapper.find('.w3-context-kicker').text()).toBe('UPSTREAM CONTEXT')
    expect(wrapper.text()).toContain('智能温度控制器')
    expect(wrapper.text()).toContain('瑞典、荷兰')
    expect(wrapper.findAll('.w3-context-cell .ghost.small')).toHaveLength(2)
    wrapper.unmount()
  })

  it('jumps to the upstream steps through the router query', async () => {
    hydrate()
    const { wrapper, push } = await mountStep()

    const buttons = wrapper.findAll('.w3-context-cell .ghost.small')
    await buttons[0].trigger('click')
    expect(push).toHaveBeenLastCalledWith({ query: { w: '1', s: 'personas' } })
    await buttons[1].trigger('click')
    expect(push).toHaveBeenLastCalledWith({ query: { w: '1', s: 'survey' } })
    expect(window.App.goWork).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('sends the missing-tier1 button to 2.3 decision', async () => {
    const slice = work3Slice()
    hydrate({
      context: { ...slice.context, tier1: null, targetMarket: '', targetMarketReason: '' },
    })
    const { wrapper, push } = await mountStep()

    expect(wrapper.find('.warning').exists()).toBe(true)
    await wrapper.findAll('.w3-context-cell .ghost.small')[0].trigger('click')
    expect(push).toHaveBeenLastCalledWith({ query: { w: '2', s: 'decision' } })
    wrapper.unmount()
  })

  it('hides the modify buttons and the missing-tier1 warning in demo cases', async () => {
    const slice = work3Slice()
    hydrate({
      context: { ...slice.context, tier1: null, targetMarket: '', targetMarketReason: '' },
    })
    useAppStore(pinia).hydrate({ meta: { isDemo: true, demoCase: 'douya-mama' } })
    const { wrapper } = await mountStep()

    expect(wrapper.findAll('.w3-context-cell .ghost.small')).toHaveLength(0)
    expect(wrapper.find('.warning').exists()).toBe(false)
    expect(wrapper.text()).toContain('— 未设置')
    wrapper.unmount()
  })

  it('keeps persona chips read-only in demo cases', async () => {
    const { slice } = hydrate()
    useAppStore(pinia).hydrate({ meta: { isDemo: true, demoCase: 'douya-mama' } })
    const { wrapper } = await mountStep()

    const chips = wrapper.findAll('.w3-scenario-personas .chip')
    expect(chips[1].attributes('aria-disabled')).toBe('true')
    await chips[1].trigger('click')
    expect(slice.scenarios[0].personaIds).toEqual(['p1'])
    wrapper.unmount()
  })

  it('renders scenario cards with bin delete and labeled persona chips', async () => {
    hydrate()
    const { wrapper } = await mountStep()

    expect(wrapper.findAll('.w3-scenario')).toHaveLength(1)
    expect(wrapper.find('.w3-scenario .bin-delete').exists()).toBe(true)
    expect(wrapper.find('.w3-scenario-persona-label').text()).toBe('关联画像（点击选择）')

    const chips = wrapper.findAll('.w3-scenario-personas .chip')
    expect(chips).toHaveLength(3)
    expect(chips[0].classes()).toContain('is-on')
    expect(chips[1].classes()).not.toContain('is-on')
    wrapper.unmount()
  })

  it('toggles a persona chip through the store', async () => {
    const { slice } = hydrate()
    const { wrapper } = await mountStep()

    await wrapper.findAll('.w3-scenario-personas .chip')[1].trigger('click')
    expect(slice.scenarios[0].personaIds).toEqual(['p1', 'p2'])
    await wrapper.findAll('.w3-scenario-personas .chip')[0].trigger('click')
    expect(slice.scenarios[0].personaIds).toEqual(['p2'])
    wrapper.unmount()
  })

  it('deletes through the runtime Work3 service with the bin trigger', async () => {
    hydrate()
    const { wrapper } = await mountStep()

    await wrapper.find('.w3-scenario .bin-delete').trigger('click')
    expect(window.Work3.removeScenario).toHaveBeenCalledTimes(1)
    expect(window.Work3.removeScenario.mock.calls[0][0]).toBe(0)
    expect(window.Work3.removeScenario.mock.calls[0][1]).toBeTruthy()
    wrapper.unmount()
  })
})

describe('W3 scenarios AI island', () => {
  it('opts into the square-snake loader and applies the draft', async () => {
    let config = null
    window.API.aiCtxBox.mockImplementation(cfg => {
      config = cfg
      const box = document.createElement('div')
      const button = document.createElement('button')
      button.className = 'primary'
      box.appendChild(button)
      return { box, btn: button }
    })
    const { slice } = hydrate()

    const wrapper = mount(W3ScenariosAi, { global: { plugins: [pinia] } })
    await flushPromises()

    const button = wrapper.find('button.primary')
    expect(button.attributes('data-square-loader')).toBe('true')
    expect(config.label).toBe('重新生成场景细分')

    config.onResult({
      scenarios: [{
        name: '远程子女关怀',
        description: '子女远程监控父母家中温度。',
        personaIds: ['p3'],
        needStrength: { pain: 7, willingness: 6, frequency: 5 },
        selected: true,
      }],
    })
    await flushPromises()

    expect(slice.scenarios[0].name).toBe('远程子女关怀')
    expect(window.Work3.rerender).toHaveBeenCalledWith('scenarios')
    wrapper.unmount()
  })
})
