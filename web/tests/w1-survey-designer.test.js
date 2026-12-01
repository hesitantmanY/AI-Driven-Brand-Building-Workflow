import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import W1SurveyStep from '../src/workshops/w1/W1SurveyStep.vue'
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

const question = (id, text, sourceIndicatorId = null) => ({
  id, type: 'likert', text, options: [],
  anchors: ['非常不同意', '不同意', '一般', '同意', '非常同意'],
  sourceIndicatorId,
})

const surveySlice = overrides => ({
  questions: [], responses: [], n: 2, status: 'idle', mode: 'api',
  useFewShot: true, useRag: false, ragContext: '', progress: { done: 0, total: 0 },
  error: null, _doneKeys: [],
  ...overrides,
})

function hydrateSurvey(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas: overrides.personas || [{ id: 'p1' }, { id: 'p2' }],
    metrics: { dimensions: [] },
    analysis: { likertStats: {}, openThemes: [], indicatorMeans: [], insights: '' },
    values: { functional: [], emotional: [], social: [], epistemic: [], conditional: '', chosenFunctional: '' },
    recommendations: { short: '', mid: '', long: '', risks: [], _aiGenerated: false },
    survey: surveySlice(overrides.survey || {}),
  }
  store.hydrate(slice)
  return { store, slice }
}

function mountStep() {
  return mount(W1SurveyStep, { global: { plugins: [pinia] }, attachTo: document.body })
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.Interaction = undefined
  window.Work1 = {
    removeQuestion: vi.fn(),
    generateMissingQuestions: vi.fn(),
    rebuildQuestionsFromMetrics: vi.fn(),
    rerender: vi.fn(),
  }
  delete window.API
  document.body.innerHTML = ''
})

describe('W1 survey designer store actions', () => {
  it('adds a blank likert question with the default anchors', () => {
    const { store, slice } = hydrateSurvey()
    expect(store.addSurveyQuestion()).toBe(0)
    const added = slice.survey.questions[0]
    expect(added.type).toBe('likert')
    expect(added.text).toBe('')
    expect(added.anchors).toEqual(['非常不同意', '不同意', '一般', '同意', '非常同意'])
    expect(added.sourceIndicatorId).toBeNull()
    expect(added.id).toMatch(/^q_/)
    expect(window.autosave).toHaveBeenCalled()
  })

  it('sets the statement and anchors through bounds-checked actions', () => {
    const { store, slice } = hydrateSurvey({ survey: { questions: [question('q1', '')] } })

    expect(store.setSurveyQuestionText(0, '新陈述')).toBe(true)
    expect(slice.survey.questions[0].text).toBe('新陈述')

    expect(store.setSurveyAnchor(0, 2, '中立')).toBe(true)
    expect(slice.survey.questions[0].anchors[2]).toBe('中立')
    expect(store.setSurveyAnchor(0, 9, 'x')).toBe(false)
    expect(store.setSurveyQuestionText(9, 'x')).toBe(false)
  })

  it('moves questions and rejects invalid indices', () => {
    const { store, slice } = hydrateSurvey({
      survey: { questions: [question('a', 'A'), question('b', 'B'), question('c', 'C')] },
    })

    expect(store.moveSurveyQuestion(0, 2)).toBe(true)
    expect(slice.survey.questions.map(q => q.id)).toEqual(['b', 'c', 'a'])
    expect(store.moveSurveyQuestion(1, 1)).toBe(false)
    expect(store.moveSurveyQuestion(-1, 0)).toBe(false)
    expect(store.moveSurveyQuestion(0, 9)).toBe(false)
  })
})

describe('W1 survey step (Vue designer)', () => {
  it('warns when no personas exist', () => {
    hydrateSurvey({ personas: [] })
    const wrapper = mountStep()
    expect(wrapper.find('.warning').text()).toContain('客户画像')
    expect(wrapper.find('.q-design-head').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders the designer head, question cards and the run module', () => {
    hydrateSurvey({
      survey: {
        questions: [question('q1', 'Q1 陈述', 's1'), question('q2', 'Q2 陈述'), question('q3', 'Q3 陈述')],
      },
    })
    const wrapper = mountStep()

    expect(wrapper.find('.q-design-head h3').text()).toBe('问卷设计')
    expect(wrapper.findAll('.q-design-actions button')).toHaveLength(3)
    expect(wrapper.findAll('.q-card')).toHaveLength(3)
    expect(wrapper.findAll('.q-num').map(node => node.text())).toEqual(['Q01', 'Q02', 'Q03'])
    expect(wrapper.findAll('.survey-question-text')).toHaveLength(3)
    expect(wrapper.findAll('.q-card')[0].findAll('.q-anchors input')).toHaveLength(5)
    expect(wrapper.find('.survey-run').exists()).toBe(true)
    wrapper.unmount()
  })

  it('writes statement and anchor edits through the store', async () => {
    const { store } = hydrateSurvey({ survey: { questions: [question('q1', '')] } })
    const wrapper = mountStep()

    await wrapper.find('.survey-question-text').setValue('该品牌值得信赖')
    expect(store.data.survey.questions[0].text).toBe('该品牌值得信赖')

    const anchors = wrapper.findAll('.q-anchors input')
    await anchors[4].setValue('非常赞同')
    expect(store.data.survey.questions[0].anchors[4]).toBe('非常赞同')
    wrapper.unmount()
  })

  it('adds a question and bubbles change', async () => {
    const { store } = hydrateSurvey({ survey: { questions: [question('q1', 'Q1')] } })
    const wrapper = mountStep()
    const changes = []
    wrapper.element.addEventListener('change', event => changes.push(event))

    const add = wrapper.findAll('.q-design-actions button').find(node => node.text() === '添加题目')
    await add.trigger('click')

    expect(store.data.survey.questions).toHaveLength(2)
    expect(wrapper.findAll('.q-card')).toHaveLength(2)
    expect(changes).toHaveLength(1)
    wrapper.unmount()
  })

  it('reorders questions through native drag and drop', async () => {
    const { store } = hydrateSurvey({
      survey: { questions: [question('a', 'A'), question('b', 'B'), question('c', 'C')] },
    })
    const wrapper = mountStep()
    const cards = wrapper.findAll('.q-card')

    await cards[0].trigger('dragstart', { dataTransfer: { effectAllowed: '' } })
    await cards[2].trigger('drop')

    expect(store.data.survey.questions.map(q => q.id)).toEqual(['b', 'c', 'a'])
    expect(wrapper.findAll('.survey-question-text').map(node => node.element.value)).toEqual(['B', 'C', 'A'])
    wrapper.unmount()
  })

  it('deletes through the runtime cascade service (Work1.removeQuestion)', async () => {
    hydrateSurvey({ survey: { questions: [question('q1', 'Q1')] } })
    const wrapper = mountStep()
    const bin = wrapper.find('.q-card header .bin-delete')

    expect(bin.attributes('aria-label')).toContain('删除问卷题目')
    await bin.trigger('click')
    expect(window.Work1.removeQuestion).toHaveBeenCalledWith(0, bin.element)
    wrapper.unmount()
  })

  it('delegates generate/rebuild to the runtime services', async () => {
    hydrateSurvey({ survey: { questions: [question('q1', 'Q1')] } })
    const wrapper = mountStep()
    const buttons = wrapper.findAll('.q-design-actions button')

    await buttons[0].trigger('click')
    expect(window.Work1.generateMissingQuestions).toHaveBeenCalled()

    await buttons[1].trigger('click')
    expect(window.Work1.rebuildQuestionsFromMetrics).toHaveBeenCalledWith(buttons[1].element)
    wrapper.unmount()
  })

  it('shows the empty hint when there are no questions', () => {
    hydrateSurvey()
    const wrapper = mountStep()
    expect(wrapper.find('.survey-designer-empty').text()).toContain('还没有题目')
    wrapper.unmount()
  })
})