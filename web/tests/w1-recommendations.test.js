import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W1RecommendationsStep from '../src/workshops/w1/W1RecommendationsStep.vue'
import W1RecommendationsAiDraft from '../src/workshops/w1/W1RecommendationsAiDraft.vue'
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

const recSlice = overrides => ({
  short: '', mid: '', long: '', risks: [], _aiGenerated: false,
  ...overrides,
})

function hydrateRecommendations(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas: [],
    metrics: { dimensions: [] },
    survey: { questions: [], responses: [], n: 2 },
    analysis: { likertStats: {}, openThemes: [], indicatorMeans: [], insights: '' },
    values: { functional: [], emotional: [], social: [], epistemic: [], conditional: '', chosenFunctional: 'A' },
    recommendations: overrides.recommendations || recSlice(),
  }
  store.hydrate(slice)
  return { store, slice }
}

function mountStep() {
  return mount(W1RecommendationsStep, { global: { plugins: [pinia] }, attachTo: document.body })
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.Interaction = undefined
  window.Work1 = { rerender: vi.fn() }
  delete window.API
  document.body.innerHTML = ''
})

describe('W1 recommendations store slice', () => {
  it('heals a partial slice and normalizes risks', () => {
    const store = useWork1Store(pinia)
    store.hydrate({ sbu: emptySbu(), environment: emptyEnvironment(), personas: [] })
    expect(store.data.recommendations.short).toBe('')
    expect(store.data.recommendations.risks).toEqual([])
    expect(store.data.recommendations._aiGenerated).toBe(false)

    const { slice } = hydrateRecommendations({
      recommendations: recSlice({ short: 3, risks: ['风险A', '', 5] }),
    })
    store.hydrate(slice)
    expect(store.data.recommendations.short).toBe('')
    expect(store.data.recommendations.risks).toEqual(['风险A', '5'])
  })

  it('writes the three horizons and risks through the store', () => {
    const { store, slice } = hydrateRecommendations()

    expect(store.setRecommendationField('short', '短期动作')).toBe(true)
    expect(store.setRecommendationField('mid', '中期动作')).toBe(true)
    expect(store.setRecommendationField('long', '长期动作')).toBe(true)
    expect(store.setRecommendationField('risks', 'x')).toBe(false)
    expect(slice.recommendations.short).toBe('短期动作')

    expect(store.addRecommendationRisk('  供应链  ')).toBe(true)
    expect(store.addRecommendationRisk('   ')).toBe(false)
    expect(slice.recommendations.risks).toEqual(['供应链'])
    expect(window.autosave).toHaveBeenCalled()
  })

  it('returns a stable risk proxy whose splice persists and can undo', () => {
    const { store } = hydrateRecommendations({ recommendations: recSlice({ risks: ['供应链', '汇率'] }) })
    const first = store.recommendationRiskList()
    expect(first).toBe(store.recommendationRiskList())
    expect(first).toEqual(['供应链', '汇率'])

    window.autosave.mockClear()
    first.splice(0, 1)
    expect(store.data.recommendations.risks).toEqual(['汇率'])
    expect(window.autosave).toHaveBeenCalled()

    first.splice(0, 0, '供应链')
    expect(store.data.recommendations.risks).toEqual(['供应链', '汇率'])
  })

  it('applies an AI draft as a full replacement and marks it generated', () => {
    const { store, slice } = hydrateRecommendations({ recommendations: recSlice({ short: '旧', risks: ['旧风险'] }) })

    expect(store.applyRecommendationsDraft({
      short: '新短期',
      risks: ['新风险', ''],
    })).toBe(true)

    expect(slice.recommendations.short).toBe('新短期')
    expect(slice.recommendations.mid).toBe('')
    expect(slice.recommendations.long).toBe('')
    expect(slice.recommendations.risks).toEqual(['新风险'])
    expect(slice.recommendations._aiGenerated).toBe(true)
    expect(window.autosave).toHaveBeenCalled()
  })
})

describe('W1 recommendations step (Vue)', () => {
  it('renders the three horizons and the risks block', () => {
    hydrateRecommendations({
      recommendations: recSlice({
        short: '短期动作', mid: '中期动作', long: '长期动作', risks: ['供应链', '汇率'],
      }),
    })
    const wrapper = mountStep()

    expect(wrapper.findAll('.rec-item')).toHaveLength(4)
    const areas = wrapper.findAll('.rec-textarea')
    expect(areas).toHaveLength(3)
    expect(areas.map(node => node.element.value)).toEqual(['短期动作', '中期动作', '长期动作'])
    expect(wrapper.findAll('.chip')).toHaveLength(2)
    expect(wrapper.find('.rec-item--risks').text()).toContain('关键风险')
    wrapper.unmount()
  })

  it('writes horizon edits through the store', async () => {
    const { store } = hydrateRecommendations()
    const wrapper = mountStep()
    const areas = wrapper.findAll('.rec-textarea')
    await areas[0].setValue('短期动作')
    await areas[1].setValue('中期动作')
    await areas[2].setValue('长期动作')

    expect(store.data.recommendations.short).toBe('短期动作')
    expect(store.data.recommendations.mid).toBe('中期动作')
    expect(store.data.recommendations.long).toBe('长期动作')
    wrapper.unmount()
  })

  it('adds risks on Enter / blur and bubbles change', async () => {
    const { store } = hydrateRecommendations()
    const wrapper = mountStep()
    const changes = []
    wrapper.element.addEventListener('change', event => {
      if (event.target === wrapper.element) changes.push(event)
    })

    const input = wrapper.find('.values-tag-input')
    await input.setValue('供应链')
    await input.trigger('keydown.enter')
    expect(store.data.recommendations.risks).toEqual(['供应链'])
    expect(input.element.value).toBe('')
    expect(changes).toHaveLength(1)

    await input.setValue('汇率')
    await input.trigger('blur')
    expect(store.data.recommendations.risks).toEqual(['供应链', '汇率'])
    expect(changes).toHaveLength(2)
    wrapper.unmount()
  })

  it('does not commit during IME composition', async () => {
    const { store } = hydrateRecommendations()
    const wrapper = mountStep()
    const input = wrapper.find('.values-tag-input')
    await input.setValue('人力')

    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    Object.defineProperty(enter, 'isComposing', { value: true })
    input.element.dispatchEvent(enter)
    expect(store.data.recommendations.risks).toEqual([])

    await input.trigger('blur')
    expect(store.data.recommendations.risks).toEqual(['人力'])
    wrapper.unmount()
  })

  it('removes a risk through Interaction.removeItem and supports undo', async () => {
    const { store } = hydrateRecommendations({ recommendations: recSlice({ risks: ['供应链', '汇率'] }) })
    const calls = []
    window.Interaction = {
      removeItem: vi.fn(async payload => {
        calls.push(payload)
        payload.list().splice(payload.index, 1)
        payload.onChange()
        return true
      }),
    }
    const wrapper = mountStep()
    const button = wrapper.findAll('.chip-remove')[0]
    await button.trigger('click')

    expect(calls[0].type).toBe('风险')
    expect(calls[0].name).toBe('供应链')
    expect(store.data.recommendations.risks).toEqual(['汇率'])

    calls[0].list().splice(0, 0, '供应链')
    calls[0].onChange()
    expect(store.data.recommendations.risks).toEqual(['供应链', '汇率'])
    wrapper.unmount()
  })
})

describe('W1 recommendations AI draft island', () => {
  it('calls the AI helper, uses the bounce loader and replaces all fields', async () => {
    const { store } = hydrateRecommendations()
    const calls = []
    window.API = { aiButton: opts => calls.push(opts) }

    const wrapper = mount(W1RecommendationsAiDraft, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('用 AI 起草建议')
    expect(wrapper.find('.ai-draft-btn').attributes('data-bounce-loader')).toBe('true')

    await wrapper.find('.ai-draft-btn').trigger('click')
    expect(calls).toHaveLength(1)

    calls[0].onResult({ short: '短期', risks: ['风险'] })
    expect(store.data.recommendations.short).toBe('短期')
    expect(store.data.recommendations.mid).toBe('')
    expect(store.data.recommendations.risks).toEqual(['风险'])
    expect(store.data.recommendations._aiGenerated).toBe(true)
    expect(window.Work1.rerender).toHaveBeenCalledWith('recommendations')

    wrapper.unmount()
    delete window.API
  })

  it('uses the regenerate label once AI generated', () => {
    hydrateRecommendations({ recommendations: recSlice({ _aiGenerated: true, short: '短期' }) })
    const wrapper = mount(W1RecommendationsAiDraft, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('重新生成建议')
    wrapper.unmount()
  })

  it('heads each horizon card with the project card head, not window chrome', () => {
    hydrateRecommendations()
    const wrapper = mountStep()

    expect(wrapper.findAll('.rec-list .sbu-card.rec-card')).toHaveLength(4)
    expect(wrapper.findAll('.ctl-window')).toHaveLength(0)
    expect(wrapper.findAll('.sbu-card-head h3').map(n => n.text())).toEqual([
      '短期行动', '中期行动', '长期行动', '关键风险 / 假设',
    ])
    expect(wrapper.findAll('.sbu-card-meta').map(n => n.text())).toEqual([
      '短期（0–6 个月）', '中期（6–18 个月）', '长期（18 个月+）',
    ])
    // 卡片头已经承载标题与时间范围，正文上方不再重复一行
    expect(wrapper.find('.rec-head').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps every horizon field a named multi-line textarea with the inset skin', () => {
    hydrateRecommendations({ recommendations: recSlice({ short: '页面突出成分表和检测报告' }) })
    const wrapper = mountStep()

    const areas = wrapper.findAll('textarea.ctl-inset')
    expect(areas).toHaveLength(3)
    // 内凹变体必须落在 textarea 上（多行、可折行），不是单行 input
    expect(wrapper.findAll('input.ctl-inset')).toHaveLength(0)
    expect(areas[0].attributes('aria-label')).toBe('短期行动')
    expect(areas[0].element.value).toBe('页面突出成分表和检测报告')
    wrapper.unmount()
  })
})