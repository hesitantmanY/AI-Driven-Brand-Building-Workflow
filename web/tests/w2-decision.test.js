import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import W2DecisionStep from '../src/workshops/w2/W2DecisionStep.vue'
import W2DecisionAi from '../src/workshops/w2/W2DecisionAi.vue'
import { useWork2Store } from '../src/stores/work2'
import { pinia } from '../src/stores'

function defaultData(overrides = {}) {
  return {
    candidates: [],
    screening: { criteria: [] },
    retained: [
      { id: 'm1', name: '德国' },
      { id: 'm2', name: '荷兰' },
      { id: 'm3', name: '瑞典' },
    ],
    attractiveness: { categories: [] },
    competitiveness: { categories: [] },
    delphi: { recruitment: { perspectives: [] }, personas: [], status: 'idle', drifted: false },
    scoring: {},
    matrix: { xCut: null, yCut: null, notes: '' },
    decision: {
      explanations: { 德国: '吸引力最高' },
      tier1: { marketId: 'm1', rationale: '德国需求与渠道最匹配。', resourcesPct: 70, milestones: ['完成渠道验证'], reEvalTrigger: '认证失败' },
      tier2: { marketIds: ['m2'], observationMetrics: ['复购率'], reEvalTrigger: '观察 6 个月' },
      tier3: { marketIds: ['m3'], reEvalTrigger: '政策变化' },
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

const points = [
  { id: 'm1', name: '德国', x: 8, y: 9 },
  { id: 'm2', name: '荷兰', x: 7, y: 8 },
  { id: 'm3', name: '瑞典', x: 5, y: 6 },
]

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work2 = {
    MAX_CATS: 4,
    MAX_INDS: 2,
    defaultData,
    computeMatrix: vi.fn(() => points),
    matrixCuts: vi.fn(() => ({ xCut: 6.5, yCut: 7.5 })),
    quadrant: vi.fn((x, y) => x >= 6.5 && y >= 7.5 ? '明星' : x >= 6.5 ? '产能' : '潜力'),
    sanitizeTiers: vi.fn((decision, ids) => {
      if (!ids.includes(decision.tier1.marketId)) decision.tier1.marketId = null
      return decision
    }),
    syncTiers: vi.fn(),
    rerender: vi.fn(),
  }
  window.renderMatrix = vi.fn()
  window.AiContext = { buildPrompt: vi.fn(() => [{ role: 'user', content: 'matrix' }]) }
  window.API = {
    aiCtxBox: vi.fn(() => ({ box: document.createElement('div') })),
  }
})

describe('W2 decision Vue slice', () => {
  it('renders ranking, matrix and tier controls from the live state', async () => {
    hydrate()
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('[data-w2="ranking-row"]')).toHaveLength(3)
    expect(wrapper.findAll('.select-menu').length).toBeGreaterThanOrEqual(1)
    expect(wrapper.findAll('.w2-check input[type="checkbox"]')).toHaveLength(4)
    expect(wrapper.find('.w2-matrix-host canvas, .w2-matrix-host svg, .w2-matrix-host').exists()).toBe(true)
    expect(window.renderMatrix).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('renders the matrix verdict card with the star markets named', () => {
    hydrate()
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.w2-verdict-card.ctl-window').exists()).toBe(true)
    expect(wrapper.findAll('.w2-verdict-card .ctl-window-dots .ctl-window-dot')).toHaveLength(3)
    expect(wrapper.find('.w2-verdict-card .ctl-window-meta').text()).toBe('自动推导 · 随切分线更新')
    expect(wrapper.find('.w2-verdict').text()).toContain('明星市场：德国、荷兰')
    wrapper.unmount()
  })

  it('keeps the strategic trade-off verdict when no market is a star', () => {
    hydrate()
    window.Work2.quadrant = vi.fn(() => '潜力')
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.w2-verdict').text()).toContain('当前无明星市场')
    wrapper.unmount()
  })

  it('stacks tier 1 above the tier 2/3 subgrid', () => {
    hydrate()
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.w2-tier-stack > .w2-tier-card--primary').exists()).toBe(true)
    expect(wrapper.findAll('.w2-tier-subgrid > .w2-tier-card')).toHaveLength(2)
    expect(wrapper.find('.w2-tier-top [data-w2="tier1-select"]').exists()).toBe(true)
    expect(wrapper.find('.w2-tier-top [data-w2="tier1-resources"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('writes tier rationale, resources and matrix fields through store actions', async () => {
    const { slice } = hydrate()
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })

    await wrapper.find('[data-w2="tier1-rationale"]').setValue('新的取舍理由')
    await wrapper.find('[data-w2="tier1-resources"]').setValue('65')
    await wrapper.find('[data-w2="matrix-x"]').setValue('6.8')
    await wrapper.find('[data-w2="matrix-notes"]').setValue('优先看渠道')

    expect(slice.decision.tier1.rationale).toBe('新的取舍理由')
    expect(slice.decision.tier1.resourcesPct).toBe(65)
    expect(slice.matrix.xCut).toBe(6.8)
    expect(slice.matrix.notes).toBe('优先看渠道')
    wrapper.unmount()
  })

  it('keeps the tier SelectMenu label in sync when the matrix changes tier1', async () => {
    const { store } = hydrate()
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })

    store.setTier1('m2')
    await nextTick()
    expect(wrapper.find('[data-w2="tier1-select"] .select-label').text()).toBe('荷兰')
    wrapper.unmount()
  })

  it('adds milestones and observation metrics and toggles tier ownership', async () => {
    const { slice } = hydrate()
    const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })

    await wrapper.find('[data-w2="add-milestone"]').trigger('click')
    expect(slice.decision.tier1.milestones).toHaveLength(2)
    await wrapper.find('[data-w2="add-observation"]').trigger('click')
    expect(slice.decision.tier2.observationMetrics).toHaveLength(2)

    const checks = wrapper.findAll('.w2-check input[type="checkbox"]')
    await checks[0].setValue(false)
    expect(slice.decision.tier2.marketIds).not.toContain('m2')
    wrapper.unmount()
  })
})

describe('W2 decision AI island', () => {
  it('applies AI output, sanitizes ids and updates the summary', async () => {
    const { store, slice } = hydrate()
    window.API.aiCtxBox.mockImplementation(config => {
      config.onResult({
        explanations: { 德国: 'AI 解释' },
        tier1: { marketId: 'm1', rationale: 'AI 取舍' },
        tier2: { marketIds: ['m2', 'bad'], observationMetrics: ['NPS'] },
        tier3: { marketIds: ['m3'] },
      })
      const box = document.createElement('div')
      const button = document.createElement('button')
      button.className = 'primary'
      box.appendChild(button)
      return { box }
    })

    const wrapper = mount(W2DecisionAi, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(window.API.aiCtxBox).toHaveBeenCalledTimes(1)
    expect(wrapper.find('button.primary').attributes('data-domino-loader')).toBe('true')
    expect(slice.decision.explanations['德国']).toBe('AI 解释')
    expect(slice.decision.tier2.marketIds).toContain('m2')
    expect(window.Work2.rerender).toHaveBeenCalledWith('decision')
    expect(window.App.updateSummary).toHaveBeenCalled()
    expect(store.data.decision.tier1.rationale).toBe('AI 取舍')
    wrapper.unmount()
  })
})
