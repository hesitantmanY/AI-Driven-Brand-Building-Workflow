import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import W3MatrixStep from '../src/workshops/w3/W3MatrixStep.vue'
import W3MatrixScoreAi from '../src/workshops/w3/W3MatrixScoreAi.vue'
import W3MatrixMigrationAi from '../src/workshops/w3/W3MatrixMigrationAi.vue'
import W3PropositionStep from '../src/workshops/w3/W3PropositionStep.vue'
import W3PropositionAi from '../src/workshops/w3/W3PropositionAi.vue'
import W3IdentityStep from '../src/workshops/w3/W3IdentityStep.vue'
import W3IdentityAi from '../src/workshops/w3/W3IdentityAi.vue'
import { useWork3Store } from '../src/stores/work3'
import { pinia } from '../src/stores'

function work3Slice(overrides = {}) {
  return {
    candidates: [
      {
        id: 'c1', name: '恒温睡眠', pain: '', painId: '', description: '整夜恒温', evidence: '',
        source: 'ai', scenarioId: '', selected: true,
        desirabilityScores: {}, extraDims: {}, importance: 8, feasibility: 7,
      },
      {
        id: 'c2', name: '远程调温', pain: '', painId: '', description: '远程控制', evidence: '',
        source: 'user', scenarioId: '', selected: false,
        desirabilityScores: {}, extraDims: {}, importance: 6, feasibility: 5,
      },
    ],
    dimensions: {
      desirability: [{ key: 'importance', label: '重要性', definition: '对客户有多重要' }],
      implementability: [{ key: 'feasibility', label: '可行性', definition: '能否实现' }],
    },
    matrix: { showSector: true, sectorWidth: 1.5, xCut: null, yCut: null, manualSelected: [] },
    context: { hasSurvey: false, personas: [], tier1: { name: '德国' } },
    proposition: {
      coreValueIds: ['c1', 'c2'],
      alternatives: [{ id: 'a1', text: '为睡眠困难者提供整夜恒温' }],
      chosenValueText: '',
      positioning: { brand: '智能温度控制器', audience: '新晋父母', coreValue: '精准控温', category: '智能温控器' },
      positioningStatement: '',
    },
    identity: {
      mbti: 'INTJ',
      personalityTraits: ['严谨', '可靠'],
      sloganOptions: ['恒温之爱，守护宝宝', '每一度温暖，都是安心'],
      chosenSlogan: '',
    },
    migration: { analyses: [] },
    scenarios: [],
    mining: { painMap: [] },
    ...overrides,
  }
}

let currentSlice = null

function hydrate(overrides = {}) {
  const store = useWork3Store(pinia)
  currentSlice = work3Slice(overrides)
  store.hydrate(currentSlice)
  return { store, slice: currentSlice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.__gbw = { getState: vi.fn(() => ({ work1: { sbu: { name: '智能温度控制器' }, environment: {} } })) }
  window.Interaction = {
    deleteLabel: vi.fn((type, name, index) => '删除' + type + '：' + (name || `第 ${index + 1} 项`)),
  }
  window.AiContext = {
    mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })),
    buildPrompt: vi.fn(() => []),
  }
  window.API = {
    aiCtxBox: vi.fn(() => ({ box: document.createElement('div') })),
  }
  window.renderMatrix = vi.fn()
  window.Work3 = {
    computeMatrix: vi.fn(() => (currentSlice.candidates || []).map(candidate => ({
      ...candidate,
      x: candidate.feasibility ?? 5,
      y: candidate.importance ?? 5,
    }))),
    effectiveCuts: vi.fn(() => ({ xCut: 6, yCut: 7 })),
    isInSector: vi.fn(() => true),
    entrySuggestion: vi.fn(() => ({ text: '可实施性 5.0→6.0' })),
    scenarioName: vi.fn(() => ''),
    scoreValue: vi.fn(value => value == null || value === '' ? null : Number(value)),
    desirabilityDimensionValue: vi.fn(candidate => candidate.importance ?? null),
    syncMatrixSelection: vi.fn(() => currentSlice.candidates || []),
    selectedCoreCandidates: vi.fn(() => {
      const ids = currentSlice.proposition?.coreValueIds || []
      return (currentSlice.candidates || []).filter(candidate => ids.includes(candidate.id) || candidate.selected)
    }),
    removeDimension: vi.fn(),
    removeAlternative: vi.fn(),
    removeSlogan: vi.fn(),
    updatePositioning: vi.fn(),
    runDoubleScoring: vi.fn(),
    generateMigration: vi.fn(),
    runPropositionPipeline: vi.fn(),
    runIdentityPipeline: vi.fn(),
    rerender: vi.fn(),
  }
})

describe('W3 matrix / proposition / identity stores', () => {
  it('writes matrix fields, scores, selection and dimensions', () => {
    const { store, slice } = hydrate()
    store.setMatrixField('showSector', false)
    store.setMatrixField('sectorWidth', '2.2')
    store.setCandidateScore(0, 'importance', '9')
    store.toggleCandidateSelected(1, true)
    store.addDimension('desirability')
    store.setDimensionField('desirability', 1, 'label', '独特性')

    expect(slice.matrix.showSector).toBe(false)
    expect(slice.matrix.sectorWidth).toBe(2.2)
    expect(slice.candidates[0].importance).toBe(9)
    expect(slice.candidates[0].src_importance).toBe('user')
    expect(slice.candidates[1].selected).toBe(true)
    expect(slice.matrix.manualSelected).toContain('c2')
    expect(slice.dimensions.desirability[1].label).toBe('独特性')
  })

  it('syncs chosen proposition copy and core order', () => {
    const { store, slice } = hydrate()
    store.chooseProposition(0)
    expect(slice.proposition.chosenValueText).toBe('为睡眠困难者提供整夜恒温')
    store.setPropositionAlternative(0, '新的主张')
    expect(slice.proposition.chosenValueText).toBe('新的主张')
    store.moveCoreValue('c2', 'c1')
    expect(slice.proposition.coreValueIds[0]).toBe('c2')
    store.setPositioningField('audience', '新手父母')
    expect(slice.proposition.positioning.audience).toBe('新手父母')
    expect(window.Work3.updatePositioning).toHaveBeenCalled()
  })

  it('adds a manual proposition alternative after the group is emptied', () => {
    const { store, slice } = hydrate()
    store.chooseProposition(0)
    slice.proposition.alternatives.length = 0
    slice.proposition.chosenValueText = ''
    const index = store.addPropositionAlternative('为新手父母提供整夜恒温')
    expect(index).toBe(0)
    expect(slice.proposition.alternatives[0].id).toMatch(/^alt_/)
    expect(slice.proposition.alternatives[0].text).toBe('为新手父母提供整夜恒温')
  })

  it('writes identity mbti, traits and slogans', () => {
    const { store, slice } = hydrate()
    store.setIdentityMbti('ENFP')
    slice.identity.personalityTraits.push('温暖')
    store.save()
    store.setSloganOption(0, '新的 Slogan')
    store.chooseSlogan(1)
    expect(slice.identity.mbti).toBe('ENFP')
    expect(slice.identity.sloganOptions[0]).toBe('新的 Slogan')
    expect(slice.identity.chosenSlogan).toBe('每一度温暖，都是安心')
    expect(store.addSloganOption('手动补一条')).toBe(2)
    expect(slice.identity.sloganOptions[2]).toBe('手动补一条')
  })
})

describe('W3 matrix Vue slice', () => {
  it('renders scoring, dimensions, chart and ranking', async () => {
    hydrate()
    const wrapper = mount(W3MatrixStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('.w3-score-table tbody tr')).toHaveLength(2)
    expect(wrapper.findAll('.w3-dim-row')).toHaveLength(2)
    expect(wrapper.find('.w3-matrix-host').exists()).toBe(true)
    expect(window.renderMatrix).toHaveBeenCalled()
    expect(wrapper.findAll('.w3-ranking-table tbody tr')).toHaveLength(2)
    expect(wrapper.find('.w3-ranking-name').text()).toBe('恒温睡眠')
    wrapper.unmount()
  })

  it('toggles ranking selection through the store and syncs the matrix', async () => {
    const { slice } = hydrate()
    const wrapper = mount(W3MatrixStep, { global: { plugins: [pinia] } })
    await flushPromises()

    const checkbox = wrapper.find('.w3-ranking-table input[type="checkbox"]')
    await checkbox.setValue(false)
    expect(slice.candidates[0].selected).toBe(false)
    // 两个状态：取消勾选即解除手动钉选，交还扇面自动推导
    expect(slice.matrix.manualSelected).not.toContain('c1')
    expect(window.Work3.syncMatrixSelection).toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('W3 proposition Vue slice', () => {
  it('renders core candidates, alternatives and positioning preview', async () => {
    hydrate()
    const wrapper = mount(W3PropositionStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('.w3-core-card')).toHaveLength(2)
    expect(wrapper.findAll('.w3-alt-card')).toHaveLength(1)
    expect(wrapper.find('.w3-positioning-preview').text()).toContain('新晋父母')
    expect(wrapper.findAll('.field')).toHaveLength(4)
    expect(wrapper.find('.w3-alt-add').text()).toContain('添加备选主张')
    wrapper.unmount()
  })

  it('chooses an alternative and keeps the preview reactive', async () => {
    const { slice } = hydrate()
    const wrapper = mount(W3PropositionStep, { global: { plugins: [pinia] } })
    await flushPromises()

    await wrapper.find('.w3-alt-actions .primary').trigger('click')
    expect(slice.proposition.chosenValueText).toBe('为睡眠困难者提供整夜恒温')
    await wrapper.find('.field input').setValue('新品牌')
    expect(slice.proposition.positioning.brand).toBe('新品牌')
    wrapper.unmount()
  })

  it('labels the chosen alternative and switches the pointer', async () => {
    const { store, slice } = hydrate()
    const wrapper = mount(W3PropositionStep, { global: { plugins: [pinia] } })
    await flushPromises()

    await wrapper.find('.w3-alt-actions .primary').trigger('click')
    expect(wrapper.find('.w3-alt-choose').text()).toBe('已选定')
    expect(wrapper.find('.w3-alt-choose').attributes('disabled')).toBeDefined()

    store.addPropositionAlternative('第二主张')
    await flushPromises()
    const buttons = wrapper.findAll('.w3-alt-choose')
    expect(buttons).toHaveLength(2)
    expect(buttons[1].text()).toBe('选定')
    await buttons[1].trigger('click')
    expect(slice.proposition.chosenValueText).toBe('第二主张')
    expect(wrapper.findAll('.w3-alt-card')[1].classes()).toContain('selected')
    expect(wrapper.findAll('.w3-alt-choose')[0].text()).toBe('选定')
    expect(wrapper.findAll('.w3-alt-choose')[1].text()).toBe('已选定')
    wrapper.unmount()
  })

  it('adds an editable alternative when the list is empty', async () => {
    const { store, slice } = hydrate()
    store.data.proposition.alternatives.length = 0
    const wrapper = mount(W3PropositionStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('.w3-alt-card')).toHaveLength(0)
    await wrapper.find('.w3-alt-add').trigger('click')
    expect(wrapper.findAll('.w3-alt-card')).toHaveLength(1)
    await wrapper.find('.w3-alt-card textarea').setValue('手动补充的主张')
    expect(slice.proposition.alternatives[0].text).toBe('手动补充的主张')
    wrapper.unmount()
  })
})

describe('W3 identity Vue slice', () => {
  it('renders MBTI, traits and offers choose/delete for slogans', async () => {
    hydrate()
    const wrapper = mount(W3IdentityStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.find('.field input').element.value).toBe('INTJ')
    expect(wrapper.findAll('.w3-tag-editor .chip')).toHaveLength(2)
    expect(wrapper.findAll('.w3-slogan-card')).toHaveLength(2)
    expect(wrapper.findAll('.w3-slogan-card .bin-delete')).toHaveLength(2)
    await wrapper.find('.w3-slogan-card .primary').trigger('click')
    expect(useWork3Store(pinia).data.identity.chosenSlogan).toBe('恒温之爱，守护宝宝')
    expect(wrapper.findAll('.w3-alt-choose')[0].text()).toBe('已选定')
    expect(wrapper.findAll('.w3-alt-choose')[1].text()).toBe('选定')
    wrapper.unmount()
  })

  it('normalizes a pasted MBTI annotation to four letters on change', async () => {
    const { slice } = hydrate()
    window.Work3.normalizeMbti = vi.fn(() => 'ISFJ')
    const wrapper = mount(W3IdentityStep, { global: { plugins: [pinia] } })
    await flushPromises()

    const input = wrapper.find('.field input')
    await input.setValue('ISFJ (守护者型 — 偏温暖、专业、家人感)')
    await input.trigger('change')
    expect(window.Work3.normalizeMbti).toHaveBeenCalledWith('ISFJ (守护者型 — 偏温暖、专业、家人感)')
    expect(slice.identity.mbti).toBe('ISFJ')
    expect(input.element.value).toBe('ISFJ')
    wrapper.unmount()
  })

  it('adds a manual Slogan when the list is empty', async () => {
    const { store, slice } = hydrate()
    store.data.identity.sloganOptions.length = 0
    store.data.identity.chosenSlogan = ''
    const wrapper = mount(W3IdentityStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('.w3-slogan-card')).toHaveLength(0)
    await wrapper.find('.w3-alt-add').trigger('click')
    expect(wrapper.findAll('.w3-slogan-card')).toHaveLength(1)
    await wrapper.find('.w3-slogan-card input').setValue('手动补充的 Slogan')
    expect(slice.identity.sloganOptions[0]).toBe('手动补充的 Slogan')
    wrapper.unmount()
  })
})

describe('W3 step AI islands wiring', () => {
  it('wires the matrix scoring and migration buttons', async () => {
    hydrate()
    const score = mount(W3MatrixScoreAi, { global: { plugins: [pinia] } })
    await flushPromises()
    expect(score.find('button.primary').attributes('data-w2-loader')).toBe('true')
    expect(window.AiContext.mountSettings.mock.calls.at(-1)[1].needs).toEqual([
      'sbu', 'personas', 'painMap', 'scenarios',
    ])
    await score.find('button.primary').trigger('click')
    expect(window.Work3.runDoubleScoring).toHaveBeenCalledTimes(1)
    score.unmount()

    const migration = mount(W3MatrixMigrationAi, { props: { outside: [{ id: 'c1' }] }, global: { plugins: [pinia] } })
    await flushPromises()
    expect(migration.find('button.primary').attributes('data-cup-loader')).toBe('true')
    await migration.find('button.primary').trigger('click')
    expect(window.Work3.generateMigration).toHaveBeenCalledTimes(1)
    migration.unmount()
  })

  it('wires the proposition and identity buttons', async () => {
    hydrate()
    const proposition = mount(W3PropositionAi, { global: { plugins: [pinia] } })
    await flushPromises()
    expect(proposition.find('button.primary').attributes('data-cradle-loader')).toBe('true')
    await proposition.find('button.primary').trigger('click')
    expect(window.Work3.runPropositionPipeline).toHaveBeenCalledTimes(1)
    proposition.unmount()

    const identity = mount(W3IdentityAi, { global: { plugins: [pinia] } })
    await flushPromises()
    expect(identity.find('button.primary').attributes('data-w2-loader')).toBe('true')
    await identity.find('button.primary').trigger('click')
    expect(window.Work3.runIdentityPipeline).toHaveBeenCalledTimes(1)
    identity.unmount()
  })
})
