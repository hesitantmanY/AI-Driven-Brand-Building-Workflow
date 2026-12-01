import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pinia } from '../src/stores'
import { useWork4Store } from '../src/stores/work4'

function baseSlice(overrides = {}) {
  return {
    route: {
      scope: 'global',
      oemType: 'OBM',
      entryMode: 'export',
      light: ['single-point'],
      politicalPower: '',
    },
    product: {
      name: '旧缓存',
      description: '旧缓存',
      coreDifferentiators: ['稳定'],
      physicalFeatures: '',
      serviceOffering: '',
      technologyMoat: '',
      skus: [],
      aiResult: '',
      _aiGenerated: false,
      businessType: 'physical',
      certifications: '',
      localization: '',
      serviceLocalization: '',
      people: '',
      process: '',
      physicalEvidence: '',
      adoptedSegments: {},
    },
    price: {
      strategy: '',
      strategyNote: '',
      tiers: [],
      channelPricing: [],
      promotions: [],
      competitorPrices: '',
      aiResult: '',
      _aiGenerated: false,
      ppp: '',
      pricingNumbers: '',
      fxSensitivity: '',
      adoptedSegments: {},
    },
    place: {
      onlineSelf: [],
      onlineThird: [],
      onlineNotes: '',
      offlineDirect: [],
      offlineDistrib: [],
      offlineRetail: [],
      offlineNotes: '',
      keyPartners: [],
      channelIncentives: '',
      structure: [],
      aiResult: '',
      _aiGenerated: false,
      localChannelRelations: '',
      adoptedSegments: {},
    },
    promotion: {
      advertising: [],
      pr: [],
      salesPromotion: [],
      crm: {},
      contentStrategy: '',
      aiResult: '',
      _aiGenerated: false,
      theme: '',
      context: '',
      taboos: '',
      kolTiers: '',
      language: '',
      adoptedSegments: {},
    },
    ...overrides,
  }
}

function hydrate(overrides = {}) {
  const slice = baseSlice(overrides)
  const store = useWork4Store(pinia)
  store.hydrate(slice)
  return { store, slice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.__gbw = {
    getState: vi.fn(() => ({
      work1: {
        sbu: {
          name: '恒温品牌',
          summary: '智能温控产品',
          businessType: 'hybrid',
        },
        environment: {
          competitors: [{ name: '竞品A', price: '199 欧元', position: '中端' }],
        },
      },
      work2: {
        decision: {
          tier1: { name: '德国', marketId: 'm1' },
        },
      },
    })),
  }
  window.Work2 = {
    selectedTiers: vi.fn(() => ({ tier1: { name: '德国' } })),
  }
  window.Work4 = {
    caseLocked: vi.fn(() => false),
    stepSpecs: vi.fn(() => []),
    extractStepJsonObject: vi.fn(() => null),
    parseStructured: vi.fn(),
    segResult: vi.fn(text => [{ segId: 'seg-1', heading: '开场', body: text }]),
    _prettifyJsonBlocks: vi.fn(text => text),
    isScaffoldText: vi.fn((_key, value) => String(value || '').includes('【自动从 Work')),
  }
})

describe('W4 store normalization', () => {
  it('repairs every 4P container and normalizes partner/channel shapes in place', () => {
    const slice = {
      route: null,
      product: { coreDifferentiators: 'one,two' },
      price: { tiers: [{ name: '入门' }] },
      place: {
        keyPartners: ['天猫', { name: '区域代理', side: '线下' }, null],
        structure: [
          { name: '线下', children: [{ name: '经销', share: '40' }] },
          { name: '线上', children: [{ name: '自营', share: '60' }] },
        ],
      },
      promotion: null,
    }

    const store = useWork4Store(pinia)
    store.hydrate(slice)

    expect(slice.route.scope).toBe('global')
    expect(slice.product.coreDifferentiators).toEqual(['one', 'two'])
    expect(slice.price.tiers[0].id).toBeTruthy()
    expect(slice.place.keyPartners).toEqual([
      expect.objectContaining({ name: '天猫', side: '线上' }),
      expect.objectContaining({ name: '区域代理', side: '线下' }),
    ])
    expect(slice.place.structure.map(group => group.name)).toEqual(['线上', '线下'])
    expect(slice.place.structure[0].children[0].share).toBe(60)
    expect(slice.promotion.crm).toEqual({
      tool: '',
      membership: '',
      repurchase: '',
      notes: '',
    })
  })
})

describe('W4 store actions', () => {
  it('updates route cards, multi-select posture, and product tags through actions', () => {
    const { store, slice } = hydrate()
    store.setRouteField('scope', 'domestic')
    store.toggleRouteLight('borrow-boat')
    store.addProductTag('coreDifferentiators', '静音')

    expect(slice.route.scope).toBe('domestic')
    expect(slice.route.light).toContain('borrow-boat')
    expect(slice.product.coreDifferentiators).toContain('静音')
    expect(window.autosave).toHaveBeenCalledTimes(3)
  })

  it('adds and edits typed table rows', () => {
    const { store, slice } = hydrate()
    store.addPriceTableRow('tiers')
    store.setTableValue('price', 'tiers', 0, 'price', '199')
    store.setTableValue('price', 'tiers', 0, 'hero', true)

    expect(slice.price.tiers[0]).toEqual(expect.objectContaining({
      price: 199,
      hero: true,
    }))
  })

  it('normalizes partner sides and channel structure through actions', () => {
    const { store, slice } = hydrate()
    store.addPlacePartner('小红书')
    store.setPlacePartnerSide(0, '线上')
    store.addPlaceStructureChannel(0)
    store.setStructureField(0, 0, 'name', '品牌旗舰店')
    store.setStructureField(0, 0, 'share', '45')

    expect(slice.place.keyPartners[0]).toEqual(expect.objectContaining({
      name: '小红书',
      side: '线上',
    }))
    expect(slice.place.structure[0].children[0].name).toBe('品牌旗舰店')
    expect(slice.place.structure[0].children[0].share).toBe(45)
  })

  it('applies a step AI draft as one whole-group write and stores only narrative', () => {
    const { store, slice } = hydrate()
    window.Work4.stepSpecs.mockReturnValue([
      { key: 'strategy', kind: 'enum', values: ['value'] },
      { key: 'strategyNote', kind: 'text' },
      { key: 'tiers', kind: 'table', schema: 'tiers' },
      { key: 'ppp', kind: 'text' },
    ])
    window.Work4.extractStepJsonObject.mockReturnValue({
      strategy: 'value',
      strategyNote: '价值锚定',
      tiers: [{ name: '入门', price: 99 }],
      ppp: '按德国购买力校准',
    })
    window.Work4.parseStructured.mockReturnValue({
      ok: true,
      value: [{ id: 'tier_ai', name: '入门', price: 99 }],
      warnings: [],
    })
    window.Work4._prettifyJsonBlocks.mockImplementation(text => text)

    const result = store.applyDraftText('price', '## 定价\n\n按价值定价。\n```json\n{"strategy":"value"}\n```')

    expect(result.ok).toBe(true)
    expect(slice.price.strategy).toBe('value')
    expect(slice.price.strategyNote).toBe('价值锚定')
    expect(slice.price.tiers[0].name).toBe('入门')
    expect(slice.price.ppp).toBe('按德国购买力校准')
    expect(slice.price._aiGenerated).toBe(true)
    expect(slice.price.aiResult).toContain('## 定价')
    expect(slice.price.aiResult).not.toContain('```json')
    expect(slice.price.adoptedSegments['seg-1']).toBeTruthy()
    expect(window.App.updateSummary).toHaveBeenCalled()
  })

  it('does not auto-prefill price context and clears only runtime scaffolds', () => {
    const { store, slice } = hydrate()
    store.prefillPriceContexts()
    expect(slice.price.competitorPrices).toBe('')
    expect(slice.price.ppp).toBe('')

    slice.price.ppp = '【自动从 Work 2 · 德国 预填】\n旧脚手架'
    slice.price.competitorPrices = '手动内容'
    store.prefillPriceContexts()
    expect(slice.price.ppp).toBe('')
    expect(slice.price.competitorPrices).toBe('手动内容')
  })
})
