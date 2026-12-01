import { beforeEach, describe, expect, it, vi } from 'vitest'
import { installW3Bridge } from '../src/bridges/w3-bridge'
import { pinia } from '../src/stores'
import { useWork3Store } from '../src/stores/work3'

function work3Slice() {
  return {
    _scenariosGenerated: false,
    context: {
      sbuName: '智能温度控制器',
      sbuOneLine: '',
      targetMarket: '德国',
      targetMarketReason: '',
      tier1: { name: '德国' },
      tier2: [],
      personas: [],
      valueFramework: [],
      hasSurvey: false,
    },
    scenarios: [{
      id: 'sc1',
      name: '节能型家庭',
      description: '',
      personaIds: [],
      needStrength: { pain: 8, willingness: 9, frequency: 6 },
      selected: true,
    }],
    candidates: [{
      id: 'c1',
      name: '恒温睡眠',
      pain: '夜间温度波动',
      painId: 'pa1',
      description: '',
      evidence: '',
      source: 'ai',
      scenarioId: 'sc1',
      selected: false,
      desirabilityScores: {},
      extraDims: {},
    }],
    mining: {
      painMap: [{ id: 'pa1', pain: '夜间温度波动', evidence: '证据', type: '痛点' }],
    },
  }
}

function section() {
  const sec = document.createElement('section')
  const plate = document.createElement('div')
  plate.className = 'plate'
  sec.appendChild(plate)
  document.body.appendChild(sec)
  return sec
}

beforeEach(() => {
  document.body.innerHTML = ''
  window.Work3 = {
    render: { scenarios: vi.fn(), mining: vi.fn(), candidates: vi.fn(), matrix: vi.fn(), proposition: vi.fn(), identity: vi.fn() },
    healCandidatesPain: vi.fn(),
    ensureLdaEngine: vi.fn(),
    candidatePainValue: vi.fn(candidate => candidate.painId || ''),
    painById: vi.fn(() => null),
    removeCandidate: vi.fn(),
    removeAlternative: vi.fn(),
    removeSlogan: vi.fn(),
    rerender: vi.fn(),
    selectedCoreCandidates: vi.fn(() => []),
    syncMatrixSelection: vi.fn(() => []),
    computeMatrix: vi.fn(() => []),
    effectiveCuts: vi.fn(() => ({ xCut: 0, yCut: 0 })),
    isInSector: vi.fn(() => false),
    entrySuggestion: vi.fn(() => ({ text: '' })),
    scenarioName: vi.fn(() => ''),
    scoreValue: vi.fn(value => value == null ? null : Number(value)),
    desirabilityDimensionValue: vi.fn(() => null),
    removeDimension: vi.fn(),
    runDoubleScoring: vi.fn(),
    generateMigration: vi.fn(),
    runPropositionPipeline: vi.fn(),
    runIdentityPipeline: vi.fn(),
    updatePositioning: vi.fn(),
  }
  window.renderMatrix = vi.fn()
  window.__gbw = { getState: vi.fn(() => ({ work3: work3Slice() })) }
  window.API = { aiCtxBox: vi.fn(() => ({ box: document.createElement('div') })) }
  window.AiContext = { mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })), buildPrompt: vi.fn(() => []) }
  window.App = { goWork: vi.fn(), updateSummary: vi.fn() }
  window.autosave = vi.fn()
  useWork3Store(pinia).hydrate(work3Slice())
})

describe('W3 Vue bridge', () => {
  it('replaces all W3 step renderers once', () => {
    const originals = { ...window.Work3.render }
    installW3Bridge()
    installW3Bridge()

    for (const step of ['scenarios', 'mining', 'candidates', 'matrix', 'proposition', 'identity']) {
      expect(window.Work3.render[step]).not.toBe(originals[step])
      expect(typeof window.Work3.render[step]).toBe('function')
    }
    expect(window.Work3.__w3Vue).toBe(true)
  })

  it('mounts one Vue host and replaces it on rerender', () => {
    installW3Bridge()
    const sec = section()

    window.Work3.render.scenarios(sec)
    expect(sec.querySelectorAll('.w3-vue-host')).toHaveLength(1)
    expect(sec.querySelector('.w3-scenarios')).not.toBeNull()

    window.Work3.render.scenarios(sec)
    expect(sec.querySelectorAll('.w3-vue-host')).toHaveLength(1)
  })

  it('hydrates the live work3 store before mounting', () => {
    installW3Bridge()
    const sec = section()

    window.Work3.render.scenarios(sec)

    expect(sec.querySelector('.w3-scenarios')).not.toBeNull()
    expect(window.__gbw.getState).toHaveBeenCalled()
  })

  it('mounts the candidates slice and runs the runtime pain heal first', () => {
    installW3Bridge()
    const sec = section()

    window.Work3.render.candidates(sec)

    expect(sec.querySelector('.w3-candidates')).not.toBeNull()
    expect(window.Work3.healCandidatesPain).toHaveBeenCalled()
  })
})
