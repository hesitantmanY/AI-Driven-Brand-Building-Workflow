import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { installW4Bridge } from '../src/bridges/w4-bridge'
import { pinia } from '../src/stores'
import { useWork4Store } from '../src/stores/work4'

function work4Slice() {
  return {
    route: { scope: 'global', oemType: 'OBM', entryMode: 'export', light: [], politicalPower: '' },
    product: {
      coreDifferentiators: [], skus: [], physicalFeatures: '', serviceOffering: '',
      technologyMoat: '', certifications: '', localization: '', serviceLocalization: '',
      people: '', process: '', physicalEvidence: '', aiResult: '', _aiGenerated: false,
      businessType: 'physical', adoptedSegments: {},
    },
    price: {
      strategy: '', strategyNote: '', tiers: [], channelPricing: [], promotions: [],
      competitorPrices: '已有', aiResult: '', _aiGenerated: false, ppp: '', pricingNumbers: '',
      fxSensitivity: '', adoptedSegments: {},
    },
    place: {
      onlineSelf: [], onlineThird: [], onlineNotes: '', offlineDirect: [], offlineDistrib: [],
      offlineRetail: [], offlineNotes: '', keyPartners: [], channelIncentives: '',
      structure: [{ name: '线上', children: [] }, { name: '线下', children: [] }],
      aiResult: '', _aiGenerated: false, localChannelRelations: '', adoptedSegments: {},
    },
    promotion: {
      advertising: [], pr: [], salesPromotion: [], crm: {},
      contentStrategy: '', aiResult: '', _aiGenerated: false, theme: '',
      context: '', taboos: '', kolTiers: '', language: '', adoptedSegments: {},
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
  window.Work4 = {
    render: {
      route: vi.fn(),
      product: vi.fn(),
      price: vi.fn(),
      place: vi.fn(),
      promotion: vi.fn(),
    },
    caseLocked: vi.fn(() => false),
    buildStepPrompt: vi.fn(() => 'prompt'),
    segResult: vi.fn(() => []),
    renderMarkdown: vi.fn(text => text),
    stepSpecs: vi.fn(() => []),
    extractStepJsonObject: vi.fn(() => null),
    parseStructured: vi.fn(),
    _prettifyJsonBlocks: vi.fn(text => text),
    structureMismatches: vi.fn(() => []),
    rerender: vi.fn(),
  }
  window.__gbw = {
    getState: vi.fn(() => ({
      work1: { sbu: { name: '品牌', summary: '概述', businessType: 'physical' }, environment: { competitors: [] } },
      work2: { decision: { tier1: { name: '德国' } } },
      work3: { proposition: {}, identity: {} },
      work4: work4Slice(),
    })),
  }
  window.Work2 = { selectedTiers: vi.fn(() => ({ tier1: { name: '德国' } })) }
  window.API = { aiButton: vi.fn() }
  window.Interaction = { removeItem: vi.fn(), deleteLabel: vi.fn(() => 'delete'), confirm: vi.fn(() => true) }
  window.App = { updateSummary: vi.fn() }
  window.autosave = vi.fn()
  useWork4Store(pinia).hydrate(work4Slice())
})

describe('W4 Vue bridge', () => {
  it('replaces all five step renderers once', () => {
    const originals = { ...window.Work4.render }
    installW4Bridge()
    installW4Bridge()

    for (const step of ['route', 'product', 'price', 'place', 'promotion']) {
      expect(window.Work4.render[step]).not.toBe(originals[step])
    }
    expect(window.Work4.__w4Vue).toBe(true)
  })

  it('mounts one Vue host and replaces it on rerender', async () => {
    installW4Bridge()
    const sec = section()

    window.Work4.render.route(sec)
    await flushPromises()
    expect(sec.querySelectorAll('.w4-vue-host')).toHaveLength(1)
    expect(sec.querySelector('.w4-route')).not.toBeNull()

    window.Work4.render.route(sec)
    await flushPromises()
    expect(sec.querySelectorAll('.w4-vue-host')).toHaveLength(1)
  })

  it('hydrates the live store before mounting a step', async () => {
    installW4Bridge()
    const sec = section()

    window.Work4.render.price(sec)
    await flushPromises()

    expect(sec.querySelector('.w4-price')).not.toBeNull()
    expect(window.__gbw.getState).toHaveBeenCalled()
  })
})
