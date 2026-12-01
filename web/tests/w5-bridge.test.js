import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import router from '../src/router'
import { installW5Bridge } from '../src/bridges/w5-bridge'
import { pinia } from '../src/stores'
import { useWork5Store } from '../src/stores/work5'

function slice() {
  return {
    ch1_business: '业务',
    ch2_environment: {
      political: '', economic: '', social: '', technological: '',
      strengths: [], weaknesses: [], opportunities: [], threats: [],
    },
    ch3_strategy: { segmentation: '', targeting: '', positioning: '' },
    ch4_mix: {
      route: '', product: '', price: '', place: '', promotion: '',
      customerValue: '', customerCost: '', convenience: '', communication: '',
      reactionMechanism: '', pTable: {},
    },
    ch5_outlook: '',
    lastAggregated: null,
    syncedValues: {},
  }
}

function section() {
  const steps = document.createElement('div')
  steps.id = 'steps5'
  const sec = document.createElement('section')
  sec.className = 'step'
  sec.dataset.step = 'plan'
  steps.appendChild(sec)
  document.body.appendChild(steps)
  return sec
}

beforeEach(() => {
  document.body.innerHTML = ''
  const currentSlice = slice()
  window.Work5 = {
    steps: [{ id: 'plan', label: '策划书' }],
    renderStep: vi.fn(),
    autoSync: vi.fn(async () => true),
    mvo: vi.fn(() => ({ checks: [], note: '' })),
    upstreamStatus: vi.fn(() => []),
    caseLocked: vi.fn(() => false),
    valueChainLine: vi.fn(() => ''),
    w1DeltaRows: vi.fn(() => []),
    valueSummaryBlock: vi.fn(host => host.appendChild(document.createElement('div'))),
    decisionCardBlock: vi.fn(host => host.appendChild(document.createElement('div'))),
    weightsBlock: vi.fn(host => host.appendChild(document.createElement('details'))),
    marketMatrixBlock: vi.fn(host => host.appendChild(document.createElement('div'))),
    painMapBlock: vi.fn(host => host.appendChild(document.createElement('div'))),
    topicsBlock: vi.fn(host => host.appendChild(document.createElement('details'))),
    sellingPointBlock: vi.fn(host => host.appendChild(document.createElement('div'))),
    channelBlock: vi.fn(host => {
      const tree = document.createElement('div')
      tree.innerHTML = '<svg class="channel-tree-svg"></svg>'
      host.appendChild(tree)
    }),
    budgetBarBlock: vi.fn(host => host.appendChild(document.createElement('div'))),
    aggregateAll: vi.fn(),
    aiPolishAll: vi.fn(),
    aggregateCh1: vi.fn(),
    aiPolish: vi.fn(),
    importPestFromWork1: vi.fn(),
    aiSwot: vi.fn(),
    importTargeting: vi.fn(),
    importPositioning: vi.fn(),
    import4P: vi.fn(),
    aiPolish4P: vi.fn(),
    aiSummary4P: vi.fn(),
    convert4C: vi.fn(),
    aiReaction: vi.fn(),
    aiOutlook: vi.fn(),
  }
  window.__gbw = {
    getState: vi.fn(() => ({ work5: currentSlice })),
    el: vi.fn((tag, attrs = {}, ...children) => {
      const el = document.createElement(tag)
      for (const [key, value] of Object.entries(attrs)) {
        if (key === 'class') el.className = value
        else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value)
        else if (value != null) el.setAttribute(key, value)
      }
      for (const child of children.flat()) {
        if (child == null) continue
        el.appendChild(typeof child === 'string' ? document.createTextNode(child) : child)
      }
      return el
    }),
  }
  window.UI = {
    mountMark: vi.fn(),
    mvoCard: vi.fn(() => document.createElement('div')),
  }
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { goWork: vi.fn(), goStep: vi.fn() }
  useWork5Store(pinia).hydrate(currentSlice)
})

describe('W5 Vue bridge', () => {
  it('replaces the single long-document renderer once', () => {
    const original = window.Work5.renderStep
    installW5Bridge()
    installW5Bridge()

    expect(window.Work5.renderStep).not.toBe(original)
    expect(window.Work5.__w5Vue).toBe(true)
  })

  it('mounts one Vue host, marks the step rendered, and replaces it on rerender', async () => {
    installW5Bridge()
    const sec = section()

    window.Work5.renderStep('plan')
    await flushPromises()

    expect(sec.querySelectorAll('.w5-vue-host')).toHaveLength(1)
    expect(sec.querySelector('.w5-plan')).not.toBeNull()
    expect(window.UI.mountMark).toHaveBeenCalledWith(sec, window.Work5)

    window.Work5.renderStep('plan')
    await flushPromises()
    expect(sec.querySelectorAll('.w5-vue-host')).toHaveLength(1)
  })

  it('hydrates the live work5 store and routes upstream links with Vue Router', async () => {
    installW5Bridge()
    await router.replace({ query: { w: '5', s: 'plan' } })
    const sec = section()
    window.Work5.renderStep('plan')
    await flushPromises()

    expect(window.__gbw.getState).toHaveBeenCalled()
    const link = window.Work5.upstreamLink(2, 'decision', '去 Work 2 修改')
    const push = vi.spyOn(router, 'push')
    link.click()
    await flushPromises()
    expect(push).toHaveBeenCalledWith({ query: { w: '2', s: 'decision' } })
    expect(router.currentRoute.value.query.w).toBe('2')
    expect(router.currentRoute.value.query.s).toBe('decision')
  })

  it('routes autoSync through the store action boundary', async () => {
    const runtimeAutoSync = vi.fn(async () => {
      window.__gbw.getState().work5.ch1_business = '自动同步结果'
      return true
    })
    window.Work5.autoSync = runtimeAutoSync
    installW5Bridge()

    const result = await window.Work5.autoSync()

    expect(result).toBe(true)
    expect(runtimeAutoSync).toHaveBeenCalledTimes(1)
    expect(useWork5Store(pinia).data.ch1_business).toBe('自动同步结果')
  })
})
