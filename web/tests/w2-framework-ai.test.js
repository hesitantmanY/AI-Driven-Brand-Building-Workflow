import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import W2FrameworkAi from '../src/workshops/w2/W2FrameworkAi.vue'
import W2RecruitmentAi from '../src/workshops/w2/W2RecruitmentAi.vue'
import { useWork2Store } from '../src/stores/work2'
import { pinia } from '../src/stores'

function work2Slice(overrides = {}) {
  return {
    candidates: [],
    screening: { criteria: [] },
    retained: [],
    attractiveness: { categories: [] },
    competitiveness: { categories: [] },
    delphi: {
      recruitment: { perspectives: [] },
      personas: [],
      status: 'idle',
      finalWeights: null,
      summary: '',
      drifted: false,
    },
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
  const slice = work2Slice(overrides)
  store.hydrate(slice)
  return { store, slice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.Work2 = {
    MAX_CATS: 4,
    MAX_INDS: 2,
    defaultData: () => work2Slice(),
    runFrameworkPipeline: vi.fn(),
    rerender: vi.fn(),
  }
  window.AiContext = {
    mountSettings: vi.fn(() => ({
      current: () => ({ sections: ['sbu', 'environment'], fewShot: 'work2.framework' }),
    })),
  }
  window.API = {
    aiCtxBox: vi.fn(() => ({
      box: Object.assign(document.createElement('div'), { className: 'ai-box' }),
    })),
  }
})

describe('W2 framework AI island', () => {
  it('opts the 2.1 generate button into the W2 loader', () => {
    hydrate()
    const wrapper = mount(W2FrameworkAi, { global: { plugins: [pinia] } })
    expect(wrapper.find('.w2-ai-generate').attributes('data-w2-loader')).toBe('true')
    expect(wrapper.find('.ai-draft-title').text()).toBe('从 work1 推导评估体系')
    wrapper.unmount()
  })

  it('mounts settings once and reuses the current config', async () => {
    hydrate()
    const wrapper = mount(W2FrameworkAi, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(window.AiContext.mountSettings).toHaveBeenCalledTimes(1)
    await wrapper.find('.w2-ai-generate').trigger('click')
    expect(window.Work2.runFrameworkPipeline).toHaveBeenCalledWith(
      wrapper.find('.w2-ai-generate').element,
      wrapper.find('.w2-ai-settings').element,
      { sections: ['sbu', 'environment'], fewShot: 'work2.framework' },
    )
    wrapper.unmount()
  })

  it('uses regenerate copy after an AI pipeline run', () => {
    hydrate({ _pipeDone: ['fw:candidates'] })
    const wrapper = mount(W2FrameworkAi, { global: { plugins: [pinia] } })
    expect(wrapper.find('.ai-draft-title').text()).toBe('重新推导评估体系')
    wrapper.unmount()
  })
})

describe('W2 recruitment AI island', () => {
  it('applies perspectives and resets derived Delphi state', async () => {
    const { store, slice } = hydrate()
    window.API.aiCtxBox.mockImplementation(config => {
      expect(config.workId).toBe('work2')
      config.onResult({
        perspectives: [
          { name: '财务视角', rationale: '关注回本', keySignals: ['回收期'] },
          { name: '合规视角', rationale: '关注准入', keySignals: ['认证'] },
        ],
      })
      return { box: document.createElement('div') }
    })

    const wrapper = mount(W2RecruitmentAi, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(window.API.aiCtxBox).toHaveBeenCalledTimes(1)
    expect(slice.delphi.recruitment.perspectives).toHaveLength(2)
    expect(slice.delphi.status).toBe('recruiting')
    expect(slice.delphi.personas).toEqual([])
    expect(store.data.delphi.recruitment.perspectives[0].name).toBe('财务视角')
    expect(window.Work2.rerender).toHaveBeenCalledWith('framework')
    wrapper.unmount()
  })
})
