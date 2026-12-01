import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W1EnvironmentStep from '../src/workshops/w1/W1EnvironmentStep.vue'
import W1EnvironmentAiDraft from '../src/workshops/w1/W1EnvironmentAiDraft.vue'
import W1SmileCurve from '../src/workshops/w1/W1SmileCurve.vue'
import { useWork1Store } from '../src/stores/work1'
import { pinia } from '../src/stores'

const emptyEnvironment = () => ({
  political: '', economic: '', social: '', technological: '',
  industry: '',
  basics: {
    scale: { actual: '', target: '', source: '' },
    scope: { actual: '', target: '', source: '' },
    products: { actual: '', target: '', source: '' },
    customers: { actual: '', target: '', source: '' },
    supply: { actual: '', target: '', source: '' },
    performance: {
      share: { actual: '', target: '', source: '' },
      roi: { actual: '', target: '', source: '' },
      growth: { actual: '', target: '', source: '' },
    },
  },
  competitors: [],
  ourCapabilities: {
    delivery: '', core: '', brand: '', customer: '', compliance: '',
    defensive: '', critical: '', structural: '',
    smileCurve: '', _vcSig: '', trends: '',
  },
})

function hydrate(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: {
      name: '', category: '', stage: '', scope: '', countries: [], summary: '',
      threeQuestions: { customer: false, channel: false, brand: false },
      boundary: '', businessType: 'physical',
    },
    environment: { ...emptyEnvironment(), ...overrides },
  }
  store.hydrate(slice)
  return { store, slice }
}

describe('W1 environment step (Vue)', () => {
  beforeEach(() => {
    window.autosave = vi.fn()
    window.App = { updateSummary: vi.fn() }
    window.Interaction = undefined
    delete window.API
  })

  it('AI draft island calls the runtime helper on direct click', async () => {
    const calls = []
    window.API = { aiButton: opts => calls.push(opts) }
    const wrapper = mount(W1EnvironmentAiDraft, { global: { plugins: [pinia] } })

    await wrapper.find('.ai-draft-btn').trigger('click')
    expect(calls).toHaveLength(1)
    wrapper.unmount()
    delete window.API
  })

  it('mounts 消息设置 before the first click and reuses the prompt handle', async () => {
    const containers = []
    const mockBuild = () => [{ role: 'user', content: 'mock' }]
    window.Work1 = {
      _ctx: vi.fn(container => {
        containers.push(container)
        if (container) {
          const settings = document.createElement('div')
          settings.className = 'ai-settings'
          container.appendChild(settings)
        }
        return mockBuild
      }),
    }
    const aiCalls = []
    window.API = { aiButton: opts => aiCalls.push(opts) }

    const wrapper = mount(W1EnvironmentAiDraft, { global: { plugins: [pinia] } })

    expect(window.Work1._ctx).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.ai-settings').exists()).toBe(true)
    expect(containers[0]).toBe(wrapper.find('.ai-draft').element)

    await wrapper.find('.ai-draft-btn').trigger('click')
    expect(window.Work1._ctx).toHaveBeenCalledTimes(1)
    expect(aiCalls).toHaveLength(1)
    expect(aiCalls[0].buildPrompt).toBe(mockBuild)

    wrapper.unmount()
    delete window.Work1
    delete window.API
  })

  it('the smile-curve gate reaches the runtime AI helper (global const API)', async () => {
    const env = emptyEnvironment()
    env.ourCapabilities = { ...env.ourCapabilities, defensive: 'a', critical: 'b', structural: 'c' }
    hydrate(env)

    const calls = []
    window.API = { aiButton: opts => calls.push(opts) }

    // trigger() checks isConnected: VTU mounts detached by default.
    const wrapper = mount(W1EnvironmentStep, {
      global: { plugins: [pinia] },
      attachTo: document.body,
    })
    expect(wrapper.find('.env-gate').exists()).toBe(true)

    await wrapper.find('.env-gate button').trigger('click')

    expect(calls).toHaveLength(1)
    expect(typeof calls[0].buildPrompt).toBe('function')
    expect(calls[0].label).toBe('起草环境与竞争分析')
    wrapper.unmount()
    delete window.API
  })

  it('renders five sectioned cards and the four PEST quadrants', () => {
    hydrate()
    const wrapper = mount(W1EnvironmentStep, { global: { plugins: [pinia] } })
    expect(wrapper.findAll('.sbu-card')).toHaveLength(5)
    expect(wrapper.findAll('.env-pest-item')).toHaveLength(4)
    expect(wrapper.findAll('.env-pest-letter').map(n => n.text())).toEqual(['P', 'E', 'S', 'T'])
    wrapper.unmount()
  })

  it('writes PEST text through the store and autosaves', async () => {
    const { store } = hydrate()
    const wrapper = mount(W1EnvironmentStep, { global: { plugins: [pinia] } })

    const pest = wrapper.findAll('.env-pest-item textarea')
    await pest[0].setValue('政策鼓励跨境电商')
    expect(store.data.environment.political).toBe('政策鼓励跨境电商')
    expect(window.autosave).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('writes basics actual/target values', async () => {
    const { store } = hydrate()
    const wrapper = mount(W1EnvironmentStep, { global: { plugins: [pinia] } })

    const inputs = wrapper.findAll('.env-basics-row input')
    await inputs[0].setValue('120 人')
    await inputs[1].setValue('500 人')
    expect(store.data.environment.basics.scale.actual).toBe('120 人')
    expect(store.data.environment.basics.scale.target).toBe('500 人')
    wrapper.unmount()
  })

  it('writes capability fields in the resource layers', async () => {
    const { store } = hydrate()
    const wrapper = mount(W1EnvironmentStep, { global: { plugins: [pinia] } })

    const delivery = wrapper.findAll('.env-layer')[0].findAll('textarea')[0]
    await delivery.setValue('自有工厂 + OEM 交付')
    expect(store.data.environment.ourCapabilities.delivery).toBe('自有工厂 + OEM 交付')
    wrapper.unmount()
  })

  it('adds and removes competitors through the store + Interaction', async () => {
    const { store } = hydrate()
    const removed = []
    window.Interaction = {
      deleteLabel: (_type, name) => `删除竞品：${name}`,
      removeItem: async ({ list, index, onChange }) => {
        removed.push(list()[index]?.name)
        list().splice(index, 1)
        onChange()
        return true
      },
    }
    const wrapper = mount(W1EnvironmentStep, { global: { plugins: [pinia] } })

    await wrapper.find('.env-table-actions button').trigger('click')
    expect(store.data.environment.competitors).toHaveLength(1)

    const nameCell = wrapper.find('textarea.cell-name')
    await nameCell.setValue('竞品 A')
    expect(store.data.environment.competitors[0].name).toBe('竞品 A')

    const del = wrapper.find('.env-table td:last-child button')
    expect(del.attributes('aria-label')).toBe('删除竞品：竞品 A')
    await del.trigger('click')
    await Promise.resolve()
    expect(removed).toEqual(['竞品 A'])
    expect(store.data.environment.competitors).toHaveLength(0)
    wrapper.unmount()
  })

  it('normalizes runtime capability keys during hydrate', () => {
    const { store } = hydrate({
      ourCapabilities: {
        manufacturing: '代工能力', technology: '算法壁垒', channel: '经销商网络',
        brand: '', customer: '', compliance: '',
        defensive: '', critical: '', structural: '',
        smileCurve: '', _vcSig: '', trends: '',
      },
    })
    const cap = store.data.environment.ourCapabilities
    expect(cap.delivery).toBe('代工能力')
    expect(cap.core).toBe('算法壁垒')
    expect(cap.customer).toBe('经销商网络')
    expect(cap.manufacturing).toBeUndefined()
    expect(cap.technology).toBeUndefined()
    expect(cap.channel).toBeUndefined()
  })

  it('AI draft fills blanks only and installs competitors/valueChain once', () => {
    const { store } = hydrate({ political: '既有政策段' })
    const env = store.data.environment

    store.applyEnvironmentDraft({
      political: 'AI 政策段',
      economic: 'AI 经济段',
      competitors: [{ name: 'A', price: '低', strengths: '', weaknesses: '', position: '' }],
      ourCapabilities: { delivery: 'AI 交付', manufacturing: 'AI 制造' },
      valueChain: [{ label: '研发', v: 8, reason: '壁垒' }],
    })

    expect(env.political).toBe('既有政策段')
    expect(env.economic).toBe('AI 经济段')
    expect(env.competitors).toHaveLength(1)
    expect(env.ourCapabilities.delivery).toBe('AI 交付')
    expect(env.valueChain[0].label).toBe('研发')

    store.applyEnvironmentDraft({
      economic: '第二次',
      competitors: [{ name: 'B' }],
      valueChain: [{ label: '渠道', v: 3 }],
    })
    expect(env.economic).toBe('AI 经济段')
    expect(env.competitors).toHaveLength(1)
    expect(env.valueChain).toHaveLength(1)
  })
})

describe('W1 smile curve (Vue)', () => {
  it('shows the AI gate placeholder before a value chain exists', async () => {
    hydrate()
    const draft = vi.fn()
    const wrapper = mount(W1SmileCurve, {
      global: { plugins: [pinia] },
      attrs: { onDraft: draft },
    })

    expect(wrapper.find('.env-gate').exists()).toBe(true)
    await wrapper.find('.env-gate button').trigger('click')
    expect(draft).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('renders nodes and derives the conclusion from the value chain', async () => {
    const { store } = hydrate({
      valueChain: [
        { label: '研发', v: 8, reason: '技术壁垒' },
        { label: '生产', v: 3, reason: '代工' },
        { label: '品牌', v: 9, reason: '溢价' },
      ],
    })
    const wrapper = mount(W1SmileCurve, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.env-gate').exists()).toBe(false)
    expect(wrapper.findAll('circle.smile-node')).toHaveLength(3)
    expect(store.data.environment.ourCapabilities.smileCurve).toContain('生产')
    expect(wrapper.find('.smile-conclusion').element.textContent).toContain('全链最低')
    wrapper.unmount()
  })

  it('has no SVG title tooltips, so hover shows no native white box', () => {
    hydrate({
      valueChain: [
        { label: '研发', v: 8, reason: '技术壁垒' },
        { label: '生产', v: 3, reason: '代工' },
      ],
    })
    const wrapper = mount(W1SmileCurve, { global: { plugins: [pinia] } })

    expect(wrapper.findAll('svg title')).toHaveLength(0)
    expect(wrapper.findAll('.smile-curve-wrap [title]')).toHaveLength(0)
    const node = wrapper.find('circle.smile-node')
    expect(node.attributes('aria-label')).toContain('研发')
    wrapper.unmount()
  })

  it('hand-editing the conclusion card writes back to the store', async () => {
    const { store } = hydrate({
      valueChain: [
        { label: '研发', v: 8, reason: '技术壁垒' },
        { label: '生产', v: 3, reason: '代工' },
      ],
    })
    const wrapper = mount(W1SmileCurve, { global: { plugins: [pinia] } })
    await wrapper.vm.$nextTick()

    const el = wrapper.find('.smile-conclusion')
    el.element.textContent = '手改后的收口结论'
    await el.trigger('input')

    expect(store.data.environment.ourCapabilities.smileCurve).toBe('手改后的收口结论')
    expect(window.autosave).toHaveBeenCalled()
    wrapper.unmount()
  })
})