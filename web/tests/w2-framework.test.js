import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import W2FrameworkStep from '../src/workshops/w2/W2FrameworkStep.vue'
import W2DelphiPanel from '../src/workshops/w2/W2DelphiPanel.vue'
import { useWork2Store } from '../src/stores/work2'
import { pinia } from '../src/stores'

const categories = axis => Array.from({ length: 4 }, (_, ci) => ({
  id: `${axis}-cat-${ci}`,
  name: [`经济`, `政治`, `社会`, `风险`][ci],
  weight: 0.25,
  indicators: Array.from({ length: 2 }, (_, ii) => ({
    id: `${axis}-ind-${ci}-${ii}`,
    name: `指标 ${ci + 1}-${ii + 1}`,
    weight: 0.5,
    rubric: { high: '高分', mid: '中分', low: '低分' },
    source: 'template',
  })),
}))

function defaultData(overrides = {}) {
  return {
    candidates: [
      { id: 'c1', name: '德国', reason: '需求稳定' },
      { id: 'c2', name: '荷兰', reason: '渠道成熟' },
      { id: 'c3', name: '瑞典', reason: '政策支持' },
    ],
    screening: {
      criteria: [
        { id: 's1', name: '认证门槛', source: '官方', kind: 'user' },
        { id: 's2', name: '需求增长', source: '报告', kind: 'user' },
        { id: 's3', name: '渠道成本', source: '平台', kind: 'user' },
      ],
    },
    retained: [
      { id: 'm1', name: '德国', region: '欧洲', population: '8300 万', gdpPerCapita: '5 万美元', reason: '需求稳定', notes: '' },
      { id: 'm2', name: '荷兰', region: '欧洲', population: '1700 万', gdpPerCapita: '6 万美元', reason: '渠道成熟', notes: '' },
      { id: 'm3', name: '瑞典', region: '欧洲', population: '1000 万', gdpPerCapita: '5.6 万美元', reason: '政策支持', notes: '' },
    ],
    attractiveness: { categories: categories('a') },
    competitiveness: { categories: categories('c') },
    delphi: {
      recruitment: { perspectives: [] },
      personas: [],
      userHosted: true,
      finalWeights: null,
      summary: '',
      status: 'idle',
      phase: null,
      drifted: false,
      panel: [],
      round1: null,
      round2: null,
      synthesis: null,
      finalSynthesis: null,
      weights: null,
    },
    scoring: {},
    matrix: { xCut: null, yCut: null, notes: '' },
    decision: {
      explanations: {},
      tier1: { marketId: null, rationale: '', resourcesPct: 80, milestones: [], reEvalTrigger: '' },
      tier2: { marketIds: [], observationMetrics: [], reEvalTrigger: '' },
      tier3: { marketIds: [], reEvalTrigger: '' },
    },
    meta: { schemaVersion: 2 },
    _pipeDone: [],
    _frameworkGenerated: false,
    ...overrides,
  }
}

function hydrate(overrides = {}) {
  const store = useWork2Store(pinia)
  const slice = defaultData(overrides)
  store.hydrate(slice)
  return { store, slice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.Work2 = {
    MAX_CATS: 4,
    MAX_INDS: 2,
    defaultData,
    missingTemplateCats: vi.fn(() => []),
    categoriesMatchTemplate: vi.fn(() => false),
    fillMissingCats: vi.fn(),
    restoreAxisTemplate: vi.fn(),
    removeCriterion: vi.fn(),
    removeRetained: vi.fn(),
    removeCategory: vi.fn(),
    removeIndicator: vi.fn(),
    removePerspective: vi.fn(),
    restartRecruitment: vi.fn(),
    runPersonas: vi.fn(),
    converge: vi.fn(),
    rerender: vi.fn(),
    allIndicators: vi.fn(() => [
      ...categories('a').flatMap(cat => cat.indicators.map(ind => ({ ...ind, axis: 'attractiveness', catId: cat.id, catName: cat.name, catWeight: cat.weight }))),
      ...categories('c').flatMap(cat => cat.indicators.map(ind => ({ ...ind, axis: 'competitiveness', catId: cat.id, catName: cat.name, catWeight: cat.weight }))),
    ]),
    effectiveWeights: vi.fn(() => ({ attractiveness: {}, competitiveness: {} })),
  }
  window.Interaction = {
    removeItem: vi.fn(() => Promise.resolve(true)),
    deleteLabel: vi.fn((type, name) => `删除${type}：${name || '未命名'}`),
  }
  window.AiContext = { mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })) }
  window.API = { aiCtxBox: vi.fn(() => ({ box: document.createElement('div') })) }
})

describe('W2 framework Vue slice', () => {
  it('renders candidate, screening, retained and 8×2 indicator controls', () => {
    hydrate()
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    expect(wrapper.findAll('[data-w2="candidate"]')).toHaveLength(3)
    expect(wrapper.findAll('[data-w2="criterion"]')).toHaveLength(3)
    expect(wrapper.findAll('[data-w2="retained-market"]')).toHaveLength(3)
    expect(wrapper.findAll('[data-w2="category"]')).toHaveLength(8)
    expect(wrapper.findAll('[data-w2="indicator"]')).toHaveLength(16)
    expect(wrapper.findAll('.bin-delete').length).toBeGreaterThanOrEqual(30)
    wrapper.unmount()
  })

  it('edits candidate, retained and rubric fields through the store', async () => {
    const { store, slice } = hydrate()
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    await wrapper.find('[data-w2="candidate-name"]').setValue('德国市场')
    await wrapper.find('[data-w2="retained-reason"]').setValue('产业链完整')
    await wrapper.find('[data-w2="rubric-high"]').setValue('大于 10%')

    expect(slice.candidates[0].name).toBe('德国市场')
    expect(slice.retained[0].reason).toBe('产业链完整')
    expect(slice.attractiveness.categories[0].indicators[0].rubric.high).toBe('大于 10%')
    expect(store.data.candidates[0].name).toBe('德国市场')
    wrapper.unmount()
  })

  it('adds rows and categories while bubbling change for rail/CTA refresh', async () => {
    const partialAxes = categories('a').slice(0, 3)
    partialAxes[0] = { ...partialAxes[0], indicators: partialAxes[0].indicators.slice(0, 1) }
    const { store, slice } = hydrate({ attractiveness: { categories: partialAxes } })
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })
    const changes = []
    wrapper.element.addEventListener('change', event => changes.push(event))

    await wrapper.find('[data-w2="add-candidate"]').trigger('click')
    await wrapper.find('[data-w2="add-criterion"]').trigger('click')
    await wrapper.findAll('[data-w2="add-category"]')[0].trigger('click')
    await wrapper.findAll('[data-w2="add-indicator"]')[0].trigger('click')

    expect(slice.candidates).toHaveLength(4)
    expect(slice.screening.criteria).toHaveLength(4)
    expect(slice.attractiveness.categories).toHaveLength(4)
    expect(store.data.attractiveness.categories[3].indicators).toHaveLength(0)
    expect(slice.attractiveness.categories[0].indicators).toHaveLength(2)
    expect(changes.length).toBeGreaterThanOrEqual(3)
    wrapper.unmount()
  })

  it('removes a newly added candidate from the rendered table immediately', async () => {
    const { slice } = hydrate()
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    await wrapper.find('[data-w2="add-candidate"]').trigger('click')
    expect(wrapper.findAll('[data-w2="candidate"]')).toHaveLength(4)

    window.Interaction.removeItem.mockImplementation(async ({ list, index, onChange }) => {
      list().splice(index, 1)
      onChange?.()
      return true
    })
    await wrapper.findAll('[data-delete="candidate"] .bin-delete')[3].trigger('click')
    await flushPromises()

    expect(slice.candidates).toHaveLength(3)
    expect(wrapper.findAll('[data-w2="candidate"]')).toHaveLength(3)
    wrapper.unmount()
  })

  it('delegates structural deletes to the runtime services', async () => {
    hydrate()
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    await wrapper.find('[data-delete="candidate"] .bin-delete').trigger('click')
    expect(window.Interaction.removeItem).toHaveBeenCalled()

    await wrapper.find('[data-delete="criterion"] .bin-delete').trigger('click')
    expect(window.Work2.removeCriterion).toHaveBeenCalledWith(0, expect.any(HTMLButtonElement))

    await wrapper.find('[data-delete="category"] .bin-delete').trigger('click')
    expect(window.Work2.removeCategory).toHaveBeenCalledWith('attractiveness', 0, expect.any(HTMLButtonElement))

    await wrapper.find('[data-delete="indicator"] .bin-delete').trigger('click')
    expect(window.Work2.removeIndicator).toHaveBeenCalledWith('attractiveness', 'a-cat-0', 0, expect.any(HTMLButtonElement))
    wrapper.unmount()
  })

  it('delegates AI fill and template restore with the clicked button', async () => {
    hydrate()
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    const fill = wrapper.findAll('[data-w2="fill-axis"]')[0]
    await fill.trigger('click')
    expect(window.Work2.fillMissingCats).toHaveBeenCalledWith(
      'attractiveness',
      fill.element,
      expect.any(HTMLElement),
    )

    const restore = wrapper.findAll('[data-w2="restore-axis"]')[0]
    await restore.trigger('click')
    expect(window.Work2.restoreAxisTemplate).toHaveBeenCalledWith('attractiveness', restore.element)
    wrapper.unmount()
  })

  it('disables axis restore while the axis is already the default 4×2 template', async () => {
    hydrate()
    window.Work2.categoriesMatchTemplate = vi.fn(() => true)
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    const restore = wrapper.findAll('[data-w2="restore-axis"]')
    expect(restore).toHaveLength(2)
    restore.forEach(button => {
      expect(button.attributes('disabled')).toBeDefined()
      expect(button.attributes('title')).toContain('已经是默认 4×2 模板')
    })
    wrapper.unmount()
  })

  it('checks the template against the reactive categories so a rename re-enables restore', async () => {
    const { store } = hydrate()
    // 只模拟「是否仍是模板」这个结论：比对逻辑本身在 legacy 侧已有 95 项断言覆盖
    window.Work2.categoriesMatchTemplate = vi.fn(
      (axis, cats) => String(cats?.[0]?.name || '').trim() === '经济',
    )
    const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })

    expect(window.Work2.categoriesMatchTemplate).toHaveBeenCalledWith(
      'attractiveness',
      store.data.attractiveness.categories,
    )
    expect(wrapper.findAll('[data-w2="restore-axis"]')[0].attributes('disabled')).toBeDefined()

    const callsBefore = window.Work2.categoriesMatchTemplate.mock.calls.length
    store.data.attractiveness.categories[0].name = '宏观经济与支付力'
    await flushPromises()
    await wrapper.vm.$nextTick()

    expect(window.Work2.categoriesMatchTemplate.mock.calls.length).toBeGreaterThan(callsBefore)
    expect(wrapper.findAll('[data-w2="restore-axis"]')[0].attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('W2 Delphi Vue panel', () => {
  it('renders recruitment, persona weights and convergence from the live slice', async () => {
    const delphi = defaultData().delphi
    delphi.recruitment.perspectives = [
      { name: '财务视角', rationale: '关注回本', keySignals: ['回收期'] },
      { name: '合规视角', rationale: '关注准入', keySignals: ['认证'] },
    ]
    delphi.personas = [
      {
        id: 'p1', perspectiveName: '财务视角', reasoning: '短期回本',
        ratings: { attractiveness: { 'a-ind-0-0': 0.5 }, competitiveness: {} },
        userOverride: false,
      },
      {
        id: 'p2', perspectiveName: '合规视角', reasoning: '先过认证',
        ratings: { attractiveness: {}, competitiveness: {} },
        userOverride: false,
      },
    ]
    delphi.status = 'done'
    hydrate({ delphi })

    const wrapper = mount(W2DelphiPanel, { global: { plugins: [pinia] } })
    expect(wrapper.findAll('[data-w2="perspective-chip"]')).toHaveLength(2)
    expect(wrapper.findAll('[data-w2="delphi-persona"]')).toHaveLength(2)
    const converge = wrapper.find('[data-w2="converge"]')
    expect(converge.text()).toContain('AI 收敛')
    expect(converge.classes()).toContain('primary')
    expect(converge.attributes('data-w2-loader')).toBe('true')

    const firstWeight = wrapper.find('[data-w2="persona-weight"]')
    await firstWeight.setValue('0.7')
    expect(window.autosave).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('calls persona run, restart and convergence services', async () => {
    const delphi = defaultData().delphi
    delphi.recruitment.perspectives = [{ name: '财务视角', rationale: '', keySignals: [] }]
    delphi.personas = [{
      id: 'p1', perspectiveName: '财务视角', ratings: { attractiveness: {}, competitiveness: {} },
    }]
    delphi.status = 'hosted'
    hydrate({ delphi })

    const wrapper = mount(W2DelphiPanel, { global: { plugins: [pinia] } })
    const converge = wrapper.find('[data-w2="converge"]')
    await converge.trigger('click')
    expect(window.Work2.converge).toHaveBeenCalledWith(converge.element, expect.any(HTMLElement))

    const restart = wrapper.find('[data-w2="restart-recruitment"]')
    await restart.trigger('click')
    expect(window.Work2.restartRecruitment).toHaveBeenCalledWith(restart.element)
    wrapper.unmount()
  })
})
