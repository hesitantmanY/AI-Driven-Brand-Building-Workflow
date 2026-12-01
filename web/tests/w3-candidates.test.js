import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import W3CandidatesStep from '../src/workshops/w3/W3CandidatesStep.vue'
import W3CandidatesAi from '../src/workshops/w3/W3CandidatesAi.vue'
import { useWork3Store } from '../src/stores/work3'
import { pinia } from '../src/stores'

function work3Slice(overrides = {}) {
  return {
    candidates: [
      {
        id: 'c1',
        name: '恒温睡眠',
        pain: '夜间温度波动导致睡眠质量差',
        painId: 'pa1',
        description: '±0.5°C精准控温，整夜温度平稳',
        evidence: '语料：夜间热醒',
        source: 'ai',
        scenarioId: 'sc1',
        selected: false,
        desirabilityScores: {},
        extraDims: {},
      },
      {
        id: 'c2',
        name: '远程调温',
        pain: '',
        painId: '',
        description: '手机远程控制',
        evidence: '',
        source: 'user',
        scenarioId: '',
        selected: false,
        desirabilityScores: {},
        extraDims: {},
      },
    ],
    mining: {
      painMap: [
        { id: 'pa1', pain: '夜间温度波动导致睡眠质量差', evidence: '证据A', type: '痛点' },
        { id: 'pa2', pain: '手机远程调温不准', evidence: '证据B', type: '痛点' },
      ],
    },
    scenarios: [{ id: 'sc1', name: '节能型家庭' }],
    context: {},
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
  window.__gbw = { getState: vi.fn(() => ({ work1: { sbu: {} } })) }
  window.Interaction = {
    deleteLabel: vi.fn((type, name, index) => '删除' + type + '：' + (name || `第 ${index + 1} 项`)),
  }
  window.API = {
    aiCtxBox: vi.fn(() => {
      const box = document.createElement('div')
      const button = document.createElement('button')
      button.className = 'primary'
      box.appendChild(button)
      return { box }
    }),
  }
  window.AiContext = {
    mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })),
    buildPrompt: vi.fn(() => []),
  }
  window.Work3 = {
    candidatePainValue: vi.fn(candidate => {
      const pains = currentSlice?.mining?.painMap || []
      if (candidate.painId && pains.some(pain => pain.id === candidate.painId)) return candidate.painId
      const text = String(candidate.pain || '').trim()
      if (!text) return ''
      const hit = pains.find(pain => pain.pain === text)
      return hit ? hit.id : '__custom'
    }),
    painById: vi.fn(id => (currentSlice?.mining?.painMap || []).find(pain => pain.id === id) || null),
    resolvePainBinding: vi.fn(candidate => {
      const pains = currentSlice?.mining?.painMap || []
      const hit = pains.find(pain => pain.id === candidate.painId)
      return {
        painId: hit ? hit.id : '',
        pain: hit ? hit.pain : (candidate.pain || ''),
        evidence: candidate.evidence || (hit?.evidence || ''),
      }
    }),
    removeCandidate: vi.fn(),
    rerender: vi.fn(),
    healCandidatesPain: vi.fn(),
  }
})

function mountStep() {
  return mount(W3CandidatesStep, { global: { plugins: [pinia] } })
}

describe('W3 candidates store', () => {
  it('repairs partial candidate rows in place', () => {
    const store = useWork3Store(pinia)
    currentSlice = { candidates: [{ name: '旧卖点' }] }
    store.hydrate(currentSlice)
    const row = currentSlice.candidates[0]
    expect(row.id).toBeTruthy()
    expect(row.pain).toBe('')
    expect(row.painId).toBe('')
    expect(row.evidence).toBe('')
    expect(row.selected).toBe(false)
    expect(row.desirabilityScores).toEqual({})
  })

  it('binds a pain id, copies its text and fills empty evidence', () => {
    const { store, slice } = hydrate()
    store.setCandidatePain(1, 'pa2')
    expect(slice.candidates[1].painId).toBe('pa2')
    expect(slice.candidates[1].pain).toBe('手机远程调温不准')
    expect(slice.candidates[1].evidence).toBe('证据B')
  })

  it('enters custom mode without losing the current pain text', () => {
    const { store, slice } = hydrate()
    store.setCandidateCustomPain(1, '自定义痛点')
    expect(slice.candidates[1].painId).toBe('')
    expect(slice.candidates[1].pain).toBe('自定义痛点')
    store.setCandidatePain(1, '__custom')
    expect(slice.candidates[1].pain).toBe('自定义痛点')
  })

  it('replaces the whole group from an AI draft with valid scenario ids only', () => {
    const { store, slice } = hydrate()
    store.applyCandidatesDraft({
      candidates: [
        { name: '睡眠定制', painId: 'pa1', pain: '夜间温度波动导致睡眠质量差', description: '整夜恒温', evidence: '', scenarioId: 'sc1' },
        { name: '远程控制', painId: 'pa2', pain: '手机远程调温不准', description: '远程调温', evidence: '', scenarioId: 'missing' },
      ],
    })
    expect(slice.candidates).toHaveLength(2)
    expect(slice.candidates[0].name).toBe('睡眠定制')
    expect(slice.candidates[0].painId).toBe('pa1')
    expect(slice.candidates[0].scenarioId).toBe('sc1')
    expect(slice.candidates[1].scenarioId).toBe('')
    expect(slice.candidates[0].source).toBe('ai')
  })
})

describe('W3 candidates Vue slice', () => {
  it('renders the table with readable soft inputs and all columns', async () => {
    hydrate()
    const wrapper = mountStep()
    await flushPromises()

    const table = wrapper.find('table.w3-candidates-table')
    expect(table.exists()).toBe(true)
    expect(table.findAll('colgroup col')).toHaveLength(6)
    expect(wrapper.findAll('.w3-candidates-table tbody tr')).toHaveLength(2)
    expect(wrapper.find('.w3-candidate-name').element.value).toBe('恒温睡眠')
    expect(wrapper.find('.w3-candidate-desc').element.value).toContain('精准控温')
    expect(wrapper.find('.w3-candidate .bin-delete, .w3-candidates-table .bin-delete').exists()).toBe(true)
    wrapper.unmount()
  })

  it('writes name, description and evidence through the store', async () => {
    const { slice } = hydrate()
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('.w3-candidate-name').setValue('恒温整夜')
    await wrapper.find('.w3-candidate-desc').setValue('新的方案描述')
    await wrapper.find('.w3-candidate-evidence').setValue('新的证据')

    expect(slice.candidates[0].name).toBe('恒温整夜')
    expect(slice.candidates[0].description).toBe('新的方案描述')
    expect(slice.candidates[0].evidence).toBe('新的证据')
    wrapper.unmount()
  })

  it('shows the custom pain input only in custom mode', async () => {
    const { store } = hydrate()
    const wrapper = mountStep()
    await flushPromises()

    expect(wrapper.findAll('.w3-candidate-custom-pain')).toHaveLength(0)
    store.setCandidateCustomPain(1, '自定义痛点')
    await flushPromises()
    expect(wrapper.findAll('.w3-candidate-custom-pain')).toHaveLength(1)
    expect(wrapper.find('.w3-candidate-custom-pain').element.value).toBe('自定义痛点')
    wrapper.unmount()
  })

  it('adds and deletes through the runtime Work3 service', async () => {
    const { slice } = hydrate()
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('.w3-candidate-add').trigger('click')
    expect(slice.candidates).toHaveLength(3)
    expect(slice.candidates[2].name).toBe('')

    await wrapper.find('.w3-candidates-table .bin-delete').trigger('click')
    expect(window.Work3.removeCandidate).toHaveBeenCalledTimes(1)
    expect(window.Work3.removeCandidate.mock.calls[0][0]).toBe(0)
    expect(window.Work3.removeCandidate.mock.calls[0][1]).toBeTruthy()
    wrapper.unmount()
  })
})

describe('W3 candidates AI island', () => {
  it('opts into the runtime prompt and applies the draft', async () => {
    let config = null
    window.API.aiCtxBox.mockImplementation(cfg => {
      config = cfg
      const box = document.createElement('div')
      const button = document.createElement('button')
      button.className = 'primary'
      box.appendChild(button)
      return { box }
    })
    const { slice } = hydrate()

    const wrapper = mount(W3CandidatesAi, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(config.label).toBe('重新生成备选卖点')
    expect(wrapper.find('button.primary').attributes('data-cradle-loader')).toBe('true')
    config.onResult({
      candidates: [
        { name: '睡眠定制', painId: 'pa1', pain: '夜间温度波动导致睡眠质量差', description: '整夜恒温', evidence: '', scenarioId: 'sc1' },
      ],
    })
    await flushPromises()

    expect(slice.candidates[0].name).toBe('睡眠定制')
    expect(window.Work3.rerender).toHaveBeenCalledWith('candidates')
    wrapper.unmount()
  })
})
