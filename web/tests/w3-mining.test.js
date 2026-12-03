import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import W3MiningStep from '../src/workshops/w3/W3MiningStep.vue'
import W3MiningSimAi from '../src/workshops/w3/W3MiningSimAi.vue'
import W3MiningPainAi from '../src/workshops/w3/W3MiningPainAi.vue'
import { useWork3Store } from '../src/stores/work3'
import { pinia } from '../src/stores'

function work3Slice(overrides = {}) {
  return {
    _painMapGenerated: true,
    scenarios: [{ id: 'sc1', name: '节能型家庭' }],
    context: { personas: [], hasSurvey: false, tier1: { name: '德国' } },
    candidates: [],
    mining: {
      documents: [],
      simulatedDocuments: ['模拟语料 A', '模拟语料 B', '模拟语料 C'],
      includeSimulated: true,
      includeNegative: true,
      includeWork1Open: true,
      includeWork1Themes: true,
      ldaParams: { k: 2, passes: 15, iterations: 100, no_below: 1, no_above: 1.0 },
      stats: { raw_count: 3, valid_count: 3, total_words: 12, vocab_size: 6, coherence: 0.4 },
      topics: [{
        id: 0,
        label: '恒温体验',
        share: 100,
        keywords: [{ word: '温控器', weight: 0.2 }, { word: '温度', weight: 0.1 }],
        representative_docs: ['原文 A', '原文 B'],
      }],
      wordFreqTop: [{ word: '温控器', count: 3 }],
      corpusComposition: { real: 0, simulated: 3, total: 3 },
      _simulated: false,
      ldaEngine: 'pos-v1',
      ldaStale: false,
      ldaError: null,
      painMap: [
        { id: 'pa1', pain: '夜间温度波动', evidence: '证据A', frequency: '高', type: '痛点', linkedNeeds: ['恒温'], linkedTopicId: 0, scenarioId: 'sc1' },
      ],
    },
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
  window.__gbw = { getState: vi.fn(() => ({ work1: { sbu: { name: 'SBU' } } })) }
  window.Interaction = {
    deleteLabel: vi.fn((type, name, index) => '删除' + type + '：' + (name || `第 ${index + 1} 项`)),
    removeItem: vi.fn(),
  }
  window.AiContext = {
    mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })),
    buildPrompt: vi.fn(() => []),
  }
  window.renderBarChart = vi.fn()
  window.Work3 = {
    corpusCounts: vi.fn(() => {
      const mining = currentSlice?.mining || {}
      const simulated = (mining.simulatedDocuments || []).length
      return {
        localReal: (mining.documents || []).length,
        simulated,
        realUsed: (mining.documents || []).length,
        simulatedUsed: mining.includeSimulated === false ? 0 : simulated,
        total: (mining.documents || []).length + (mining.includeSimulated === false ? 0 : simulated),
        openAvailable: 0, openUsed: 0, themesAvailable: 0, themesUsed: 0,
      }
    }),
    simulatedStatus: vi.fn(() => '模拟语料仍参与建模'),
    collectDocsLabeled: vi.fn(() => []),
    markEvidenceSources: vi.fn(topics => topics),
    invalidateLda: vi.fn(),
    removeDocument: vi.fn(),
    clearCorpus: vi.fn(),
    removePain: vi.fn(),
    generateSimulatedDocs: vi.fn(),
    runPainPipeline: vi.fn(),
    runLDA: vi.fn(async () => true),
    rerender: vi.fn(),
  }
})

function mountStep() {
  return mount(W3MiningStep, { global: { plugins: [pinia] } })
}

describe('W3 mining store', () => {
  it('repairs partial mining/pain rows in place', () => {
    const store = useWork3Store(pinia)
    currentSlice = { mining: { painMap: [{ pain: '旧痛点' }] } }
    store.hydrate(currentSlice)
    const mining = currentSlice.mining
    expect(mining.documents).toEqual([])
    expect(mining.simulatedDocuments).toEqual([])
    expect(mining.includeSimulated).toBe(true)
    expect(mining.ldaParams).toEqual({})
    expect(mining.painMap[0].id).toBeTruthy()
    expect(mining.painMap[0].frequency).toBe('中')
    expect(mining.painMap[0].type).toBe('痛点')
    expect(mining.painMap[0].linkedNeeds).toEqual([])
  })

  it('invalidates LDA on param changes only, never on inclusion flags', () => {
    const { store } = hydrate()
    // 纳入勾选只影响下一次建模，不得清空已生成主题（2026-12-02 修复）。
    store.setMiningFlag('includeSimulated', false)
    store.setMiningFlag('includeNegative', false)
    store.setMiningFlag('includeWork1Open', false)
    store.setMiningFlag('includeWork1Themes', false)
    expect(window.Work3.invalidateLda).not.toHaveBeenCalled()
    store.setLdaParam('k', '3')
    expect(window.Work3.invalidateLda).toHaveBeenCalledTimes(1)
    expect(currentSlice.mining.ldaParams.k).toBe(3)
  })

  it('adds and edits pain rows through actions', () => {
    const { store, slice } = hydrate()
    store.addPain()
    expect(slice.mining.painMap).toHaveLength(2)
    store.setPainField(1, 'pain', '新痛点')
    store.setPainNeeds(1, ['节能'])
    expect(slice.mining.painMap[1].pain).toBe('新痛点')
    expect(slice.mining.painMap[1].linkedNeeds).toEqual(['节能'])
  })
})

describe('W3 mining Vue slice', () => {
  it('renders composition, simulated corpus, LDA results and pain map', async () => {
    hydrate()
    const wrapper = mountStep()
    await flushPromises()

    expect(wrapper.text()).toContain('语料构成 · 本地真实 0 条 + 模拟 3 条')
    expect(wrapper.find('.w3-sim-card').exists()).toBe(true)
    expect(wrapper.findAll('.w3-sim-row')).toHaveLength(3)
    expect(wrapper.findAll('.w3-topic-card')).toHaveLength(1)
    expect(wrapper.find('.w3-topic-label').element.value).toBe('恒温体验')
    expect(wrapper.find('.w3-docs-toggle').exists()).toBe(true)
    expect(wrapper.findAll('.w3-mining-pain-table tbody tr')).toHaveLength(1)
    expect(window.renderBarChart).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('edits pain fields and the topic label through the store', async () => {
    const { slice } = hydrate()
    const wrapper = mountStep()
    await flushPromises()

    const painInput = wrapper.find('.w3-mining-pain-table tbody tr td input')
    await painInput.setValue('新的痛点')
    expect(slice.mining.painMap[0].pain).toBe('新的痛点')

    await wrapper.find('.w3-topic-label').setValue('新的主题')
    expect(slice.mining.topics[0].label).toBe('新的主题')
    wrapper.unmount()
  })

  it('adds a pain row and deletes through the runtime service', async () => {
    const { slice } = hydrate()
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('.w3-pain-add').trigger('click')
    expect(slice.mining.painMap).toHaveLength(2)

    await wrapper.find('.w3-mining-pain-table .bin-delete').trigger('click')
    expect(window.Work3.removePain).toHaveBeenCalledTimes(1)
    expect(window.Work3.removePain.mock.calls[0][0]).toBe(0)
    wrapper.unmount()
  })

  it('toggles the simulated-corpus inclusion through the store', async () => {
    const { slice } = hydrate()
    const wrapper = mountStep()
    await flushPromises()

    const checkbox = wrapper.find('.w3-sim-card input[type="checkbox"]')
    await checkbox.setValue(false)
    expect(slice.mining.includeSimulated).toBe(false)
    expect(window.Work3.invalidateLda).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})

describe('W3 stale LDA repair', () => {
  it('offers a topic-only rebuild that keeps the pain map', async () => {
    const { slice } = hydrate({ mining: { ...work3Slice().mining, topics: [], stats: null, ldaStale: true } })
    const wrapper = mountStep()
    await flushPromises()

    expect(wrapper.find('.w3-lda-stale').exists()).toBe(true)
    const button = wrapper.find('.w3-lda-rerun')
    expect(button.attributes('data-square-loader')).toBe('true')
    expect(wrapper.text()).toContain('不会覆盖你已整理的痛点')

    await button.trigger('click')
    await flushPromises()
    expect(window.Work3.runLDA).toHaveBeenCalledTimes(1)
    expect(window.Work3.runLDA.mock.calls[0][0].className).toContain('w3-lda-rerun')
    expect(window.Work3.rerender).toHaveBeenCalledWith('mining')
    expect(slice.mining.painMap).toHaveLength(1)
    wrapper.unmount()
  })
})

describe('W3 mining AI islands', () => {
  it('wires the simulated-corpus button to the runtime generator', async () => {
    hydrate()
    const wrapper = mount(W3MiningSimAi, { global: { plugins: [pinia] } })
    await flushPromises()

    const button = wrapper.find('button.w3-sim-btn')
    expect(button.attributes('data-bounce-loader')).toBe('true')
    await button.trigger('click')
    expect(window.Work3.generateSimulatedDocs).toHaveBeenCalledTimes(1)
    expect(window.Work3.generateSimulatedDocs.mock.calls[0][0].className).toContain('w3-sim-btn')
    wrapper.unmount()
  })

  it('wires the pain-map button to the runtime pipeline with the domino loader', async () => {
    hydrate()
    const wrapper = mount(W3MiningPainAi, { global: { plugins: [pinia] } })
    await flushPromises()

    const button = wrapper.find('button.w3-pain-btn')
    expect(button.attributes('data-domino-loader')).toBe('true')
    await button.trigger('click')
    expect(window.Work3.runPainPipeline).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})
