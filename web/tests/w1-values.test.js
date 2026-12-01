import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W1ValuesStep from '../src/workshops/w1/W1ValuesStep.vue'
import W1ValuesAiDraft from '../src/workshops/w1/W1ValuesAiDraft.vue'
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

const valuesSlice = overrides => ({
  functional: [], emotional: [], social: [], epistemic: [], conditional: [],
  chosenFunctional: '', chosenEmotional: '', chosenSocial: '', rationale: '',
  ...overrides,
})

function hydrateValues(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas: [],
    metrics: { dimensions: [] },
    survey: { questions: [], responses: [], n: 2 },
    analysis: { likertStats: {}, openThemes: [], indicatorMeans: [], insights: '' },
    values: overrides.values || valuesSlice(),
  }
  store.hydrate(slice)
  return { store, slice }
}

function mountValues() {
  return mount(W1ValuesStep, { global: { plugins: [pinia] }, attachTo: document.body })
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.Interaction = undefined
  window.Work1 = { rerender: vi.fn(), _ctx: undefined }
  delete window.API
  document.body.innerHTML = ''
})

describe('W1 values store slice', () => {
  it('heals a partial slice and normalizes draft shapes', () => {
    const store = useWork1Store(pinia)
    store.hydrate({ sbu: emptySbu(), environment: emptyEnvironment(), personas: [] })
    expect(store.data.values.functional).toEqual([])
    expect(store.data.values.chosenFunctional).toBe('')

    const { slice } = hydrateValues({
      values: valuesSlice({ functional: ['可追溯', { value: '节气限定' }, ''], chosenFunctional: 3 }),
    })
    store.hydrate(slice)
    expect(store.data.values.functional).toEqual(['可追溯', '节气限定'])
    expect(store.data.values.chosenFunctional).toBe('')
  })

  it('writes axes and tags through to the runtime slice', () => {
    const { store, slice } = hydrateValues()

    expect(store.setValuesField('chosenFunctional', '可追溯产地')).toBe(true)
    expect(store.setValuesField('chosenEmotional', '慢生活仪式感')).toBe(true)
    expect(slice.values.chosenFunctional).toBe('可追溯产地')
    expect(slice.values.chosenEmotional).toBe('慢生活仪式感')
    expect(store.setValuesField('functional', 'x')).toBe(false)

    expect(store.addValuesTag('functional', '  省心  ')).toBe(true)
    expect(store.addValuesTag('functional', '   ')).toBe(false)
    expect(slice.values.functional).toEqual(['省心'])
    expect(window.autosave).toHaveBeenCalled()
  })

  it('returns a stable tag proxy whose splice persists and can undo', () => {
    const { store } = hydrateValues({ values: valuesSlice({ functional: ['省心', '耐用'] }) })
    const first = store.valuesTagList('functional')
    expect(first).toBe(store.valuesTagList('functional'))
    expect(first).toEqual(['省心', '耐用'])

    window.autosave.mockClear()
    first.splice(0, 1)
    expect(store.data.values.functional).toEqual(['耐用'])
    expect(window.autosave).toHaveBeenCalled()

    first.splice(0, 0, '省心')
    expect(store.data.values.functional).toEqual(['省心', '耐用'])
    expect(window.autosave).toHaveBeenCalled()
  })

  it('applies an AI draft as a full replacement with coercion', () => {
    const { store, slice } = hydrateValues({ values: valuesSlice({ functional: ['旧值'], rationale: '旧理由' }) })

    expect(store.applyValuesDraft({
      functional: [{ value: '新功能' }, '新功能2', ''],
      emotional: ['温暖'],
      chosenFunctional: '新功能',
      rationale: '',
    })).toBe(true)

    expect(slice.values.functional).toEqual(['新功能', '新功能2'])
    expect(slice.values.social).toEqual([])
    expect(slice.values.chosenFunctional).toBe('新功能')
    expect(slice.values.rationale).toBe('')
    expect(window.autosave).toHaveBeenCalled()
  })
})

describe('W1 values step (Vue)', () => {
  it('renders the five dimensions, chips and counts', () => {
    hydrateValues({
      values: valuesSlice({
        functional: ['可追溯', '节气限定'],
        chosenFunctional: '可追溯',
      }),
    })
    const wrapper = mountValues()

    expect(wrapper.findAll('.hallmark-item')).toHaveLength(5)
    expect(wrapper.findAll('.hallmark-headline').map(node => node.text())).toEqual([
      '功能性价值', '情感性价值', '社会性价值', '认知性价值', '条件性价值',
    ])
    expect(wrapper.findAll('.chip')).toHaveLength(2)
    expect(wrapper.find('.hallmark-count-num').text()).toBe('2')
    expect(wrapper.find('.values-axis .sbu-input').element.value).toBe('可追溯')
    wrapper.unmount()
  })

  it('adds a tag on Enter / blur and bubbles change', async () => {
    const { store } = hydrateValues()
    const wrapper = mountValues()
    const changes = []
    // Only the proxy change dispatched from the card root counts; setValue may
    // also emit a native change from the input itself.
    wrapper.element.addEventListener('change', event => {
      if (event.target === wrapper.element) changes.push(event)
    })

    const input = wrapper.find('.values-tag-input')
    await input.setValue('省心')
    await input.trigger('keydown.enter')
    expect(store.data.values.functional).toEqual(['省心'])
    expect(input.element.value).toBe('')
    expect(changes).toHaveLength(1)

    await input.setValue('耐用')
    await input.trigger('blur')
    expect(store.data.values.functional).toEqual(['省心', '耐用'])
    expect(changes).toHaveLength(2)
    wrapper.unmount()
  })

  it('does not commit during IME composition (composition commit stays)', async () => {
    const { store } = hydrateValues()
    const wrapper = mountValues()
    const input = wrapper.find('.values-tag-input')
    await input.setValue('品质')

    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    Object.defineProperty(enter, 'isComposing', { value: true })
    input.element.dispatchEvent(enter)
    expect(store.data.values.functional).toEqual([])
    expect(input.element.value).toBe('品质')

    await input.trigger('blur')
    expect(store.data.values.functional).toEqual(['品质'])
    wrapper.unmount()
  })

  it('removes a chip through Interaction.removeItem and supports undo', async () => {
    const { store } = hydrateValues({ values: valuesSlice({ functional: ['省心', '耐用'] }) })
    const calls = []
    window.Interaction = {
      removeItem: vi.fn(async payload => {
        calls.push(payload)
        payload.list().splice(payload.index, 1)
        payload.onChange()
        return true
      }),
    }
    const wrapper = mountValues()
    const button = wrapper.findAll('.chip-remove')[0]
    await button.trigger('click')

    expect(calls).toHaveLength(1)
    expect(calls[0].type).toBe('价值要素')
    expect(calls[0].name).toBe('省心')
    expect(store.data.values.functional).toEqual(['耐用'])

    calls[0].list().splice(0, 0, '省心')
    calls[0].onChange()
    expect(store.data.values.functional).toEqual(['省心', '耐用'])
    wrapper.unmount()
  })

  it('writes the chosen axes and rationale through the store', async () => {
    const { store } = hydrateValues()
    const wrapper = mountValues()
    const inputs = wrapper.findAll('.values-axis .sbu-input')
    await inputs[0].setValue('可追溯产地')
    await inputs[1].setValue('慢生活仪式感')
    await inputs[2].setValue('文化身份认同')
    await wrapper.find('.values-axis textarea').setValue('因为调研显示……')

    expect(store.data.values.chosenFunctional).toBe('可追溯产地')
    expect(store.data.values.chosenEmotional).toBe('慢生活仪式感')
    expect(store.data.values.chosenSocial).toBe('文化身份认同')
    expect(store.data.values.rationale).toBe('因为调研显示……')
    wrapper.unmount()
  })
})

describe('W1 values AI draft island', () => {
  it('calls the AI helper and overwrites the whole framework', async () => {
    const { store } = hydrateValues()
    const calls = []
    window.API = { aiButton: opts => calls.push(opts) }

    const wrapper = mount(W1ValuesAiDraft, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('一键生成价值框架')

    await wrapper.find('.ai-draft-btn').trigger('click')
    expect(calls).toHaveLength(1)
    expect(wrapper.find('.ai-draft-btn').attributes('data-square-loader')).toBe('true')

    calls[0].onResult({
      functional: [{ value: '省心' }],
      emotional: ['温暖'],
      chosenFunctional: '省心',
    })
    expect(store.data.values.functional).toEqual(['省心'])
    expect(store.data.values.emotional).toEqual(['温暖'])
    expect(store.data.values.social).toEqual([])
    expect(store.data.values.chosenFunctional).toBe('省心')
    expect(window.Work1.rerender).toHaveBeenCalledWith('values')

    wrapper.unmount()
    delete window.API
  })

  it('uses the regenerate label once the framework has content', () => {
    hydrateValues({ values: valuesSlice({ functional: ['省心'] }) })
    const wrapper = mount(W1ValuesAiDraft, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('重新生成价值框架')
    wrapper.unmount()
  })
})