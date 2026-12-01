import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W2EvaluateStep from '../src/workshops/w2/W2EvaluateStep.vue'
import { useWork2Store } from '../src/stores/work2'
import { pinia } from '../src/stores'

function indicator(axis, index) {
  return {
    id: `${axis}-ind-${index}`,
    name: `${axis === 'attractiveness' ? '吸引力' : '竞争力'}指标 ${index + 1}`,
    weight: 0.5,
    rubric: { high: '高', mid: '中', low: '低' },
  }
}

function category(axis) {
  return {
    id: `${axis}-cat`,
    name: axis === 'attractiveness' ? '经济' : '市场信息',
    weight: 0.25,
    indicators: Array.from({ length: 8 }, (_, index) => indicator(axis, index)),
  }
}

function defaultData(overrides = {}) {
  return {
    candidates: [],
    screening: { criteria: [] },
    retained: [
      { id: 'm1', name: '德国' },
      { id: 'm2', name: '荷兰' },
      { id: 'm3', name: '瑞典' },
    ],
    attractiveness: { categories: [category('attractiveness')] },
    competitiveness: { categories: [category('competitiveness')] },
    delphi: { recruitment: { perspectives: [] }, personas: [], status: 'idle', drifted: false },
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
  window.AiContext = {
    mountSettings: vi.fn(() => ({
      current: () => ({ sections: ['sbu', 'competitors'], fewShot: 'work2.scores' }),
    })),
  }
  window.Work2 = {
    MAX_CATS: 4,
    MAX_INDS: 2,
    defaultData,
    aiScore: vi.fn(),
    effectiveWeights: vi.fn(() => ({
      attractiveness: Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`attractiveness-ind-${index}`, 1 / 8])),
      competitiveness: Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`competitiveness-ind-${index}`, 1 / 8])),
    })),
    allIndicators: vi.fn(() => [
      ...category('attractiveness').indicators.map(item => ({ ...item, axis: 'attractiveness', catName: '经济' })),
      ...category('competitiveness').indicators.map(item => ({ ...item, axis: 'competitiveness', catName: '市场信息' })),
    ]),
    hasAnyScore: vi.fn(() => false),
  }
})

describe('W2 evaluate Vue slice', () => {
  it('renders all market × indicator scoring cells and the scope SelectMenu', () => {
    hydrate()
    const wrapper = mount(W2EvaluateStep, { global: { plugins: [pinia] } })

    expect(wrapper.findAll('[data-w2="score-cell"]')).toHaveLength(48)
    expect(wrapper.findAll('.select-menu')).toHaveLength(1)
    expect(wrapper.find('.w2-ai-score').text()).toBe('AI 评分')
    wrapper.unmount()
  })

  it('opts into the inline cradle loader for the score button', () => {
    hydrate()
    const wrapper = mount(W2EvaluateStep, { global: { plugins: [pinia] } })

    const button = wrapper.find('.w2-ai-score')
    expect(button.classes()).toContain('primary')
    expect(button.attributes('data-cradle-loader')).toBe('true')
    wrapper.unmount()
  })

  it('writes score, evidence and URL through store actions', async () => {
    const { store, slice } = hydrate()
    const wrapper = mount(W2EvaluateStep, { global: { plugins: [pinia] } })

    const first = wrapper.find('[data-w2="score-cell"]')
    await first.find('[data-w2="score"]').setValue('99')
    await first.find('[data-w2="evidence"]').setValue('公开市场报告')
    await first.find('[data-w2="url"]').setValue('https://example.test')

    expect(slice.scoring.m1['attractiveness-ind-0'].score).toBe(10)
    expect(slice.scoring.m1['attractiveness-ind-0'].evidence).toBe('公开市场报告')
    expect(slice.scoring.m1['attractiveness-ind-0'].url).toBe('https://example.test')
    expect(store.hasAnyScore()).toBe(true)
    wrapper.unmount()
  })

  it('shows regenerate copy and invokes aiScore with the selected scope and config', async () => {
    hydrate({
      scoring: {
        m1: { 'attractiveness-ind-0': { score: 8, evidence: '已有', url: '', source: 'user' } },
      },
    })
    const wrapper = mount(W2EvaluateStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.w2-ai-score').text()).toBe('重新生成')
    await wrapper.find('.w2-ai-score').trigger('click')
    expect(window.Work2.aiScore).toHaveBeenCalledWith(
      wrapper.find('.w2-ai-score').element,
      wrapper.find('.w2-ai-settings').element,
      'all',
      { sections: ['sbu', 'competitors'], fewShot: 'work2.scores' },
    )
    wrapper.unmount()
  })
})
