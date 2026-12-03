import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W1AnalysisStep from '../src/workshops/w1/W1AnalysisStep.vue'
import W1AnalysisAiDraft from '../src/workshops/w1/W1AnalysisAiDraft.vue'
import { useWork1Store } from '../src/stores/work1'
import { pinia } from '../src/stores'

const emptySbu = () => ({
  name: '', category: '', stage: '', scope: '', countries: [], summary: '',
  threeQuestions: { customer: false, channel: false, brand: false },
  boundary: '', businessType: 'physical',
})

const emptyEnvironment = () => ({
  political: '', economic: '', social: '', technological: '', industry: '',
  competitors: [], ourCapabilities: {},
})

const likertQuestion = (id, text, sourceIndicatorId) => ({
  id, type: 'likert', text, options: [],
  anchors: ['非常不同意', '不同意', '一般', '同意', '非常同意'],
  sourceIndicatorId,
})

function analysisSlice(overrides = {}) {
  return {
    likertStats: {},
    openThemes: [],
    indicatorMeans: [],
    insights: '',
    ...overrides,
  }
}

function hydrateAnalysis(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas: [],
    metrics: overrides.metrics || { dimensions: [] },
    survey: {
      responses: overrides.responses || [{ personaId: 'p1', answers: [] }],
      questions: overrides.questions || [],
      n: 2,
    },
    analysis: analysisSlice(overrides.analysis || {}),
  }
  store.hydrate(slice)
  return { store, slice }
}

function mountAnalysis() {
  return mount(W1AnalysisStep, { global: { plugins: [pinia] }, attachTo: document.body })
}

const statsFixture = () => ({
  q1: { mean: 4.2, sd: 0.8, dist: [1, 2, 3, 4, 10], n: 20 },
  q2: { mean: 3.1, sd: 1.1, dist: [2, 4, 6, 5, 3], n: 20 },
})

const metricsFixture = () => ({
  dimensions: [{
    id: 'd1',
    name: '品牌显著性',
    secondaries: [
      { id: 's1', name: '行业知名度', measure: '提及率', selfScore: 6, actual: 8, actualN: 40 },
      { id: 's2', name: '渠道曝光', measure: '可见度', selfScore: 7, actual: 5, actualN: 5 },
    ],
  }],
})

beforeEach(() => {
  window.autosave = vi.fn()
  window.Work1 = {
    surveyDigest: () => 'digest',
    rerender: vi.fn(),
  }
  window.Interaction = undefined
  delete window.API
  document.body.innerHTML = ''
})

describe('W1 analysis store slice', () => {
  it('heals a partial analysis object and writes insights through', () => {
    const store = useWork1Store(pinia)
    store.hydrate({ sbu: emptySbu(), environment: emptyEnvironment(), personas: [] })
    expect(store.data.analysis.likertStats).toEqual({})
    expect(store.data.analysis.insights).toBe('')

    const { slice } = hydrateAnalysis()
    store.hydrate(slice)
    expect(store.setAnalysisInsights('新洞察')).toBe(true)
    expect(slice.analysis.insights).toBe('新洞察')
    expect(window.autosave).toHaveBeenCalled()
  })
})

describe('W1 analysis step (Vue)', () => {
  it('shows the run-first warning without responses', () => {
    hydrateAnalysis({ responses: [] })
    const wrapper = mountAnalysis()
    expect(wrapper.find('.warning').text()).toContain('尚无调研数据')
    wrapper.unmount()
  })

  it('renders the insights editor, distribution rows and mean bars without section jump links', () => {
    hydrateAnalysis({
      questions: [likertQuestion('q1', 'Q1 文本', 's1'), likertQuestion('q2', 'Q2 文本', 's2')],
      analysis: { likertStats: statsFixture(), insights: '已有洞察', indicatorMeans: [{ label: '低点', value: 3.2 }, { label: '高点', value: 4.6 }] },
    })
    const wrapper = mountAnalysis()

    expect(wrapper.find('.analysis-nav').exists()).toBe(false)
    expect(wrapper.find('.analysis-jump').exists()).toBe(false)
    expect(wrapper.find('.analysis-insights').element.value).toBe('已有洞察')

    expect(wrapper.findAll('.analysis-q')).toHaveLength(2)
    const q1 = wrapper.findAll('.analysis-q')[0]
    expect(q1.find('.analysis-q-meta .mono').text()).toBe('n=20 · 均值 4.20 · SD 0.80')
    // dist [1,2,3,4,10]/20 → 5+10+15+20+50 = 100 dots
    expect(q1.findAll('.w1-hundred-svg rect')).toHaveLength(100)

    const bars = wrapper.findAll('.w1-bar-row')
    expect(bars).toHaveLength(2)
    // The mean chart is derived from the live likert stats (not the stored
    // indicatorMeans): Q1 (4.2) sorts above Q2 (3.1).
    expect(bars[0].text()).toContain('Q1 文本')
    expect(bars[0].text()).toContain('4.2')
    wrapper.unmount()
  })

  it('skips blank statements from the charts entirely', () => {
    hydrateAnalysis({
      questions: [likertQuestion('q1', '', 's1'), likertQuestion('q2', 'Q2 文本', 's2')],
      analysis: { likertStats: statsFixture() },
    })
    const wrapper = mountAnalysis()

    expect(wrapper.findAll('.analysis-q')).toHaveLength(1)
    expect(wrapper.findAll('.w1-bar-row')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('未命名')
    wrapper.unmount()
  })

  it('writes insight edits through the store', async () => {
    const { store } = hydrateAnalysis()
    const wrapper = mountAnalysis()
    await wrapper.find('.analysis-insights').setValue('新的综合洞察')
    expect(store.data.analysis.insights).toBe('新的综合洞察')
    wrapper.unmount()
  })

  it('sorts the backfill table by |Δ| and colours the breakpoints', () => {
    hydrateAnalysis({
      questions: [likertQuestion('q1', 'Q1 文本', 's1')],
      analysis: { likertStats: statsFixture() },
      metrics: metricsFixture(),
    })
    const wrapper = mountAnalysis()

    const rows = wrapper.findAll('.analysis-table tbody tr')
    expect(rows).toHaveLength(2)
    const deltas = rows.map(row => row.find('.analysis-delta').text())
    expect(deltas).toEqual(['+2.0', '-2.0'])
    expect(rows[0].find('.analysis-delta').classes()).toContain('is-focus')
    expect(rows[1].find('.analysis-delta').classes()).toContain('is-warn')
    // n<10 rounds the actual to an integer
    expect(rows[1].findAll('.mono')[1].text()).toBe('5')
    expect(rows[0].findAll('.mono')[1].text()).toBe('8.0')
    wrapper.unmount()
  })

  it('renders open themes and writes AI theme drafts through the store', async () => {
    hydrateAnalysis({
      analysis: {
        likertStats: statsFixture(),
        openThemes: [{ questionId: 'o1', question: '为什么喜欢？', texts: ['好喝', '便宜'], themes: [], quotes: [] }],
      },
    })
    const aiButton = vi.fn(options => options.onResult({
      themes: [{ label: '口感', count: 6 }],
      quotes: ['好喝'],
    }))
    window.API = { aiButton }
    const wrapper = mountAnalysis()

    const item = wrapper.find('.hallmark-item')
    expect(item.text()).toContain('共 2 条文本')
    const button = item.find('.analysis-btn')
    await button.trigger('click')
    expect(aiButton).toHaveBeenCalledTimes(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.hallmark-theme-label').text()).toBe('口感')
    expect(wrapper.find('.hallmark-theme-count').text()).toBe('×6')
    wrapper.unmount()
  })

  it('renders themes and quotes when extraction already ran', () => {
    hydrateAnalysis({
      analysis: {
        likertStats: statsFixture(),
        openThemes: [{ questionId: 'o1', question: '为什么喜欢？', texts: ['好喝'], themes: [{ label: '口感', count: 6 }], quotes: ['好喝'] }],
      },
    })
    const wrapper = mountAnalysis()
    expect(wrapper.find('.hallmark-theme-label').text()).toBe('口感')
    expect(wrapper.find('.hallmark-theme-count').text()).toBe('×6')
    expect(wrapper.find('.hallmark-quote').text()).toBe('好喝')
    expect(wrapper.find('.analysis-btn').exists()).toBe(false)
    wrapper.unmount()
  })
})

describe('W1 analysis AI draft island', () => {
  it('calls the AI helper and overwrites the insights on result', async () => {
    const { store } = hydrateAnalysis()
    const calls = []
    window.API = { aiButton: opts => calls.push(opts) }

    const wrapper = mount(W1AnalysisAiDraft, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('用 AI 综合洞察')

    await wrapper.find('.ai-draft-btn').trigger('click')
    expect(calls).toHaveLength(1)

    calls[0].onResult({ insights: 'AI 洞察' })
    expect(store.data.analysis.insights).toBe('AI 洞察')
    expect(window.Work1.rerender).toHaveBeenCalledWith('analysis')

    wrapper.unmount()
    delete window.API
  })

  it('uses the regenerate label when insights already exist', () => {
    hydrateAnalysis({ analysis: { insights: '已有洞察' } })
    const wrapper = mount(W1AnalysisAiDraft, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('重新生成综合洞察')
    wrapper.unmount()
  })
})
