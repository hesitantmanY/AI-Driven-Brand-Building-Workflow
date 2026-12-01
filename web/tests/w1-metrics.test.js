import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W1MetricsStep from '../src/workshops/w1/W1MetricsStep.vue'
import W1MetricsAiDraft from '../src/workshops/w1/W1MetricsAiDraft.vue'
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

const metricsSlice = () => ({
  dimensions: [],
  disclaimerAcknowledged: false,
  _aiGenerated: false,
})

function hydrateMetrics(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas: [],
    metrics: { ...metricsSlice(), ...(overrides.metrics || {}) },
    survey: { questions: overrides.questions || [] },
    ...(overrides.extra || {}),
  }
  store.hydrate(slice)
  return { store, slice }
}

function dimension(overrides = {}) {
  return {
    id: 'm1',
    name: '品牌显著性',
    secondaries: [
      { id: 's1', name: '行业知名度', measure: '无提示提及率', selfScore: 6, actual: null },
      { id: 's2', name: '渠道曝光', measure: '主流渠道可见度', selfScore: 5, actual: 8, actualN: 40 },
    ],
    ...overrides,
  }
}

const templates = [
  { name: '品牌显著性', secondaries: [{ name: '行业知名度', measure: '无提示提及率 (%)' }] },
  { name: '品牌功效', secondaries: [{ name: '产品性能', measure: '核心功能达标率' }] },
]

beforeEach(() => {
  window.autosave = vi.fn()
  window.Interaction = undefined
  window.Work1 = undefined
  delete window.API
})

describe('W1 metrics store slice', () => {
  it('heals a partial slice to an empty metrics object', () => {
    const store = useWork1Store(pinia)
    store.hydrate({ sbu: emptySbu(), environment: emptyEnvironment(), personas: [] })
    expect(store.data.metrics.dimensions).toEqual([])
    expect(store.data.metrics._aiGenerated).toBe(false)
  })

  it('normalizes runtime string secondaries and forecast→selfScore in place', () => {
    const { slice } = hydrateMetrics({
      metrics: {
        dimensions: [
          { id: 'd1', name: '显著性', secondaries: ['纯字符串', { id: 's', name: '曝光', forecast: 7, target: 9 }] },
        ],
      },
    })
    const secondaries = slice.metrics.dimensions[0].secondaries
    expect(secondaries[0].name).toBe('纯字符串')
    expect(secondaries[0].selfScore).toBeNull()
    expect(secondaries[0].id).toMatch(/^s_/)
    expect(secondaries[1].selfScore).toBe(7)
    expect('target' in secondaries[1]).toBe(false)
    expect('forecast' in secondaries[1]).toBe(false)
    expect(secondaries[1].measure).toBe('')
  })

  it('writes dimension names and secondary fields through to the runtime slice', () => {
    const { store, slice } = hydrateMetrics({ metrics: { dimensions: [dimension()] } })

    store.setMetricDimensionName(0, '品牌功效')
    expect(slice.metrics.dimensions[0].name).toBe('品牌功效')

    store.setMetricSecondaryField(0, 0, 'name', '产地可信度')
    store.setMetricSecondaryField(0, 1, 'measure', 'NPS')
    expect(slice.metrics.dimensions[0].secondaries[0].name).toBe('产地可信度')
    expect(slice.metrics.dimensions[0].secondaries[1].measure).toBe('NPS')
    expect(store.setMetricSecondaryField(0, 0, 'selfScore', 99)).toBe(false)

    expect(window.autosave).toHaveBeenCalled()
  })

  it('clamps self scores like the runtime number input', () => {
    const { store, slice } = hydrateMetrics({ metrics: { dimensions: [dimension()] } })

    expect(store.setMetricSelfScore(0, 0, '')).toBeNull()
    expect(slice.metrics.dimensions[0].secondaries[0].selfScore).toBeNull()
    expect(store.setMetricSelfScore(0, 0, '0')).toBe(1)
    expect(store.setMetricSelfScore(0, 0, '99')).toBe(10)
    expect(store.setMetricSelfScore(0, 0, '7.9')).toBe(7)
    expect(slice.metrics.dimensions[0].secondaries[0].selfScore).toBe(7)
  })

  it('adds dimensions/secondaries and applies templates with fresh ids', () => {
    const { store } = hydrateMetrics()

    expect(store.addMetricDimension()).toBe(0)
    expect(store.addMetricSecondary(0)).toBe(0)
    const dim = store.data.metrics.dimensions[0]
    expect(dim.id).toMatch(/^m_/)
    expect(dim.secondaries[0].id).toMatch(/^s_/)
    expect(dim.secondaries[0].selfScore).toBeNull()

    store.applyMetricTemplate(templates[0])
    expect(store.data.metrics.dimensions[1].name).toBe('品牌显著性')
    expect(store.data.metrics.dimensions[1].secondaries[0].measure).toBe('无提示提及率 (%)')
  })

  it('applies an AI draft as a full replacement and drops measured scores', () => {
    const { store, slice } = hydrateMetrics({
      metrics: { dimensions: [dimension()], _aiGenerated: false },
    })

    expect(store.applyMetricsDraft([
      { name: '品牌显著性', secondaries: [{ name: 'a', measure: 'm', selfScore: 12 }, { name: 'b', measure: '', selfScore: null }] },
    ])).toBe(true)
    expect(slice.metrics.dimensions).toHaveLength(1)
    expect(slice.metrics.dimensions[0].secondaries[0].selfScore).toBe(10)
    expect(slice.metrics.dimensions[0].secondaries[0].actual).toBeNull()
    expect(slice.metrics._aiGenerated).toBe(true)
    expect(window.autosave).toHaveBeenCalled()
  })
})

describe('W1 metrics step (Vue)', () => {
  beforeEach(() => {
    window.Work1 = { METRIC_TEMPLATES: templates, removeMetric: vi.fn() }
  })

  it('renders dimensions, rows, deltas and the summary from the store', () => {
    hydrateMetrics({ metrics: { dimensions: [dimension()] } })
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })

    expect(wrapper.findAll('.metrics-dim')).toHaveLength(1)
    expect(wrapper.findAll('.metrics-table tbody tr')).toHaveLength(2)
    expect(wrapper.find('.metrics-dim-name').element.value).toBe('品牌显著性')

    const deltas = wrapper.findAll('.metrics-delta').map(node => node.text())
    expect(deltas).toEqual(['—', '+3.0'])
    expect(wrapper.findAll('.metrics-delta.is-focus')).toHaveLength(1)

    expect(wrapper.find('.metrics-summary-avg').text()).toBe('5.5')
    expect(wrapper.find('.metrics-summary-n').text()).toBe('2 个自评分')
    wrapper.unmount()
  })

  it('edits fields through the store and clamps the score input', async () => {
    const { store } = hydrateMetrics({ metrics: { dimensions: [dimension()] } })
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })

    const inputs = wrapper.findAll('.metrics-cell-input')
    await inputs[0].setValue('产地可信度')
    await inputs[1].setValue('NPS')
    expect(store.data.metrics.dimensions[0].secondaries[0].name).toBe('产地可信度')
    expect(store.data.metrics.dimensions[0].secondaries[0].measure).toBe('NPS')

    const score = wrapper.findAll('.metrics-score')[0]
    await score.setValue('99')
    expect(store.data.metrics.dimensions[0].secondaries[0].selfScore).toBe(10)
    expect(score.element.value).toBe('10')
    wrapper.unmount()
  })

  it('adds dimensions and secondaries and bubbles a change for the rail/CTA', async () => {
    const { store } = hydrateMetrics({ metrics: { dimensions: [dimension()] } })
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })
    const changes = []
    wrapper.element.addEventListener('change', event => changes.push(event))

    await wrapper.find('.metrics-btn--add').trigger('click')
    expect(store.data.metrics.dimensions).toHaveLength(2)
    expect(changes).toHaveLength(1)

    await wrapper.findAll('.metrics-dim-actions .metrics-btn')[0].trigger('click')
    expect(store.data.metrics.dimensions[0].secondaries).toHaveLength(3)
    expect(changes).toHaveLength(2)
    wrapper.unmount()
  })

  it('applies a template from the empty state', async () => {
    const { store } = hydrateMetrics()
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })

    const chips = wrapper.findAll('.metrics-chip')
    expect(chips).toHaveLength(2)
    await chips[1].trigger('click')
    expect(store.data.metrics.dimensions[0].name).toBe('品牌功效')
    wrapper.unmount()
  })

  it('deletes through the runtime cascade service (Work1.removeMetric)', async () => {
    hydrateMetrics({ metrics: { dimensions: [dimension()] } })
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })

    const bins = wrapper.findAll('.bin-delete')
    expect(bins).toHaveLength(3)
    expect(bins[0].classes()).not.toContain('bin-delete--sm')
    expect(bins[1].classes()).toContain('bin-delete--sm')

    await bins[1].trigger('click')
    expect(window.Work1.removeMetric).toHaveBeenLastCalledWith(0, 0, bins[1].element)

    await bins[0].trigger('click')
    expect(window.Work1.removeMetric).toHaveBeenLastCalledWith(0, null, bins[0].element)
    wrapper.unmount()
  })

  it('renders no health card when the structure is complete', () => {
    const dims = []
    for (let d = 0; d < 4; d++) {
      dims.push({
        id: 'd' + d,
        name: '维度' + d,
        secondaries: [0, 1, 2].map(i => ({ id: `d${d}s${i}`, name: '点', measure: '口径', selfScore: 6, actual: null })),
      })
    }
    const questions = dims.flatMap(dim => dim.secondaries.map(s => ({ id: 'q_' + s.id, sourceIndicatorId: s.id })))
    hydrateMetrics({ metrics: { dimensions: dims }, questions })
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.metrics-health').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('指标体系结构完整')
    wrapper.unmount()
  })

  it('reports structural gaps in the health panel', () => {
    hydrateMetrics({
      metrics: { dimensions: [dimension({ secondaries: [{ id: 's1', name: '行业知名度', measure: '', selfScore: null }] })] },
    })
    const wrapper = mount(W1MetricsStep, { global: { plugins: [pinia] } })

    const issues = wrapper.findAll('.metrics-health li').map(node => node.text())
    expect(issues.some(text => text.includes('一级指标只有 1 个'))).toBe(true)
    expect(issues.some(text => text.includes('测评点少于 3 个'))).toBe(true)
    expect(issues.some(text => text.includes('缺量化口径'))).toBe(true)
    expect(issues.some(text => text.includes('没有对应调研题'))).toBe(true)
    expect(wrapper.find('.metrics-btn--small').exists() || wrapper.text().includes('一键生成缺题')).toBe(true)
    wrapper.unmount()
  })
})

describe('W1 metrics AI draft island', () => {
  it('calls the AI helper on click and applies the normalized draft', async () => {
    const { store } = hydrateMetrics({ metrics: { dimensions: [] } })
    const calls = []
    window.API = { aiButton: opts => calls.push(opts) }
    window.Work1 = {
      METRIC_TEMPLATES: templates,
      _ctx: vi.fn(() => () => [{ role: 'user', content: 'mock' }]),
      normalizeMetricDims: vi.fn(raw => ({ dimensions: raw, patched: 1 })),
      rerender: vi.fn(),
      removeMetric: vi.fn(),
    }
    window.showToast = vi.fn()

    const wrapper = mount(W1MetricsAiDraft, { global: { plugins: [pinia] } })
    await wrapper.find('.ai-draft-btn').trigger('click')

    expect(calls).toHaveLength(1)
    expect(wrapper.find('.ai-draft-title').text()).toBe('一键生成指标体系')
    expect(window.Work1._ctx).toHaveBeenCalledTimes(1)

    calls[0].onResult({ dimensions: [{ name: '品牌共鸣', secondaries: [{ name: '复购率', measure: '复购率', selfScore: 7 }] }] })
    expect(store.data.metrics.dimensions[0].name).toBe('品牌共鸣')
    expect(store.data.metrics._aiGenerated).toBe(true)
    expect(window.Work1.rerender).toHaveBeenCalledWith('metrics')
    expect(window.showToast).toHaveBeenCalled()

    wrapper.unmount()
    delete window.API
    delete window.showToast
  })
})