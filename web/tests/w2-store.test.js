import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useWork2Store } from '../src/stores/work2'
import { pinia } from '../src/stores'

function defaultData() {
  return {
    candidates: [],
    screening: { criteria: [] },
    retained: [],
    attractiveness: {
      categories: [{
        id: 'cat-a',
        name: '经济',
        weight: 0.25,
        indicators: [{
          id: 'ind-a',
          name: '市场规模',
          weight: 0.5,
          rubric: { high: '大', mid: '中', low: '小' },
          source: 'template',
        }],
      }],
    },
    competitiveness: {
      categories: [{
        id: 'cat-c',
        name: '市场信息',
        weight: 0.25,
        indicators: [{
          id: 'ind-c',
          name: '数据可得性',
          weight: 0.5,
          rubric: { high: '高', mid: '中', low: '低' },
          source: 'template',
        }],
      }],
    },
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
    meta: { schemaVersion: 2, work1Linked: false },
    _pipeDone: [],
    _frameworkGenerated: false,
  }
}

function completedData(overrides = {}) {
  const data = defaultData()
  data.candidates = [
    { id: 'c1', name: '德国', reason: '需求稳定' },
    { id: 'c2', name: '荷兰', reason: '渠道成熟' },
    { id: 'c3', name: '瑞典', reason: '节能政策' },
  ]
  data.screening.criteria = [
    { id: 's1', name: '认证门槛', source: '官方', kind: 'user' },
    { id: 's2', name: '需求增长', source: '行业报告', kind: 'user' },
    { id: 's3', name: '渠道成本', source: '平台数据', kind: 'user' },
  ]
  data.retained = [
    { id: 'm1', name: '德国' },
    { id: 'm2', name: '荷兰' },
    { id: 'm3', name: '瑞典' },
  ]
  data.scoring = Object.fromEntries(data.retained.map(market => [market.id, {}]))
  return Object.assign(data, overrides)
}

function hydrateW2(slice) {
  const store = useWork2Store(pinia)
  store.hydrate(slice)
  return { store, slice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work2 = {
    defaultData,
    MAX_CATS: 4,
    MAX_INDS: 2,
  }
})

describe('Work2 store hydration', () => {
  it('heals missing containers while keeping writes on the live slice', () => {
    const slice = { candidates: [{ id: 'c1', name: '德国' }] }
    const { store } = hydrateW2(slice)

    store.setCandidateField(0, 'name', '德国市场')
    expect(slice.candidates[0].name).toBe('德国市场')
    expect(store.data.screening.criteria).toEqual([])
    expect(store.data.delphi.recruitment.perspectives).toEqual([])
    expect(store.data.decision.tier2.marketIds).toEqual([])
    expect(store.data.matrix.notes).toBe('')
  })

  it('repairs poisoned containers idempotently', () => {
    const slice = {
      candidates: {},
      screening: [],
      retained: '',
      attractiveness: { categories: {} },
      competitiveness: null,
      delphi: [],
      scoring: [],
      decision: { tier1: [], tier2: null, tier3: 'bad' },
    }
    const { store } = hydrateW2(slice)

    expect(Array.isArray(store.data.candidates)).toBe(true)
    expect(Array.isArray(store.data.screening.criteria)).toBe(true)
    expect(Array.isArray(store.data.retained)).toBe(true)
    expect(Array.isArray(store.data.attractiveness.categories)).toBe(true)
    expect(Array.isArray(store.data.competitiveness.categories)).toBe(true)
    expect(Array.isArray(store.data.delphi.personas)).toBe(true)
    expect(store.data.scoring).toEqual({})
    expect(Array.isArray(store.data.decision.tier1.milestones)).toBe(true)
    expect(Array.isArray(store.data.decision.tier2.marketIds)).toBe(true)
  })
})

describe('Work2 store actions', () => {
  it('writes candidate, criterion and retained fields through the live slice', () => {
    const { store, slice } = hydrateW2(completedData())

    store.setCandidateField(0, 'name', '德国市场')
    store.setCriterionField(1, 'source', 'Statista')
    store.setRetainedField(2, 'notes', '先做渠道测试')

    expect(slice.candidates[0].name).toBe('德国市场')
    expect(slice.screening.criteria[1].source).toBe('Statista')
    expect(slice.retained[2].notes).toBe('先做渠道测试')
    expect(window.autosave).toHaveBeenCalledTimes(3)
  })

  it('adds bounded categories and indicators with stable defaults', () => {
    const { store, slice } = hydrateW2(defaultData())

    expect(store.addAxisCategory('attractiveness')).toBe(1)
    expect(store.addIndicator('attractiveness', 1)).toBe(0)
    const category = slice.attractiveness.categories[1]
    const indicator = category.indicators[0]
    expect(category.name).toBe('')
    expect(category.weight).toBe(0.25)
    expect(indicator.name).toBe('')
    expect(indicator.weight).toBe(0.5)
    expect(indicator.rubric).toEqual({ high: '', mid: '', low: '' })
  })

  it('marks Delphi drift when a converged weight is edited', () => {
    const data = completedData()
    data.delphi.status = 'done'
    const { store, slice } = hydrateW2(data)

    store.setAxisCategoryField('attractiveness', 0, 'weight', '0.4')
    store.setIndicatorField('attractiveness', 0, 0, 'weight', '0.7')

    expect(slice.attractiveness.categories[0].weight).toBe(0.4)
    expect(slice.attractiveness.categories[0].indicators[0].weight).toBe(0.7)
    expect(slice.delphi.drifted).toBe(true)
  })

  it('clamps score edits and marks them as manual', () => {
    const { store, slice } = hydrateW2(completedData())

    expect(store.setScore('m1', 'ind-a', 'score', '99')).toBe(10)
    expect(slice.scoring.m1['ind-a']).toEqual({
      score: 10,
      evidence: '',
      url: '',
      source: 'user',
    })
    store.setScore('m1', 'ind-a', 'evidence', '公开市场报告')
    expect(slice.scoring.m1['ind-a'].evidence).toBe('公开市场报告')
  })

  it('updates matrix fields and tier decisions', () => {
    const { store, slice } = hydrateW2(completedData())

    store.setMatrixField('xCut', '5.5')
    store.setDecisionField('tier1', 'resourcesPct', '65')
    store.addMilestone()
    store.setMilestone(0, '完成渠道验证')
    store.toggleTierMarket('tier2', 'm2', true)
    store.toggleTierMarket('tier3', 'm3', true)

    expect(slice.matrix.xCut).toBe(5.5)
    expect(slice.decision.tier1.resourcesPct).toBe(65)
    expect(slice.decision.tier1.milestones).toEqual(['完成渠道验证'])
    expect(slice.decision.tier2.marketIds).toEqual(['m2'])
    expect(slice.decision.tier3.marketIds).toEqual(['m3'])
  })

  it('sets tier1 through the runtime sync contract', () => {
    const { store, slice } = hydrateW2(completedData())
    slice.decision.tier2.marketIds = ['m1']

    store.setTier1('m2')

    expect(slice.decision.tier1.marketId).toBe('m2')
    expect(slice.decision.tier2.marketIds).not.toContain('m2')
    expect(window.App.updateSummary).toHaveBeenCalled()
  })
})
