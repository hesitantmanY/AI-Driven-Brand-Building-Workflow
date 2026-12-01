import { beforeEach, describe, expect, it, vi } from 'vitest'
import { installW2Bridge } from '../src/bridges/w2-bridge'
import { pinia } from '../src/stores'
import { useWork2Store } from '../src/stores/work2'

function work2Slice() {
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
  }
}

function section(step) {
  const sec = document.createElement('section')
  sec.dataset.step = step
  const plate = document.createElement('div')
  plate.className = 'plate'
  sec.appendChild(plate)
  document.body.appendChild(sec)
  return sec
}

beforeEach(() => {
  document.body.innerHTML = ''
  const runtime = {
    render: {
      framework: vi.fn(),
      evaluate: vi.fn(),
      decision: vi.fn(),
    },
    MAX_CATS: 4,
    MAX_INDS: 2,
    defaultData: work2Slice,
    missingTemplateCats: vi.fn(() => []),
    computeMatrix: vi.fn(() => []),
    matrixCuts: vi.fn(() => ({ xCut: null, yCut: null })),
    quadrant: vi.fn(() => '—'),
    effectiveWeights: vi.fn(() => ({ attractiveness: {}, competitiveness: {} })),
  }
  window.Work2 = runtime
  window.__gbw = { getState: vi.fn(() => ({ work2: work2Slice() })) }
  window.API = { aiCtxBox: vi.fn(() => ({ box: document.createElement('div') })) }
  window.AiContext = {
    mountSettings: vi.fn(() => ({ current: () => ({ sections: [] }) })),
    buildPrompt: vi.fn(() => []),
  }
  window.renderMatrix = vi.fn()
  window.App = { updateSummary: vi.fn() }
  useWork2Store(pinia).hydrate(work2Slice())
})

describe('W2 Vue bridge', () => {
  it('replaces all three render functions once', () => {
    const originals = { ...window.Work2.render }
    installW2Bridge()
    installW2Bridge()

    for (const step of ['framework', 'evaluate', 'decision']) {
      expect(window.Work2.render[step]).not.toBe(originals[step])
      expect(typeof window.Work2.render[step]).toBe('function')
    }
    expect(window.Work2.__w2Vue).toBe(true)
  })

  it('mounts one Vue host per step render and replaces it on rerender', () => {
    installW2Bridge()
    const sec = section('framework')

    window.Work2.render.framework(sec)
    expect(sec.querySelectorAll('.w2-vue-host')).toHaveLength(1)
    expect(sec.querySelector('.w2-framework')).not.toBeNull()

    window.Work2.render.framework(sec)
    expect(sec.querySelectorAll('.w2-vue-host')).toHaveLength(1)
  })

  it('hydrates the live work2 store before mounting evaluate and decision', () => {
    installW2Bridge()
    const evaluate = section('evaluate')
    const decision = section('decision')

    window.Work2.render.evaluate(evaluate)
    window.Work2.render.decision(decision)

    expect(evaluate.querySelector('.w2-evaluate')).not.toBeNull()
    expect(decision.querySelector('.w2-decision')).not.toBeNull()
    expect(window.__gbw.getState).toHaveBeenCalled()
  })
})
