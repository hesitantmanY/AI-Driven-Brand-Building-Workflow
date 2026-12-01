import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pinia } from '../src/stores'
import { useWork5Store } from '../src/stores/work5'

function baseSlice(overrides = {}) {
  return {
    ch1_business: '',
    ch2_environment: {
      political: '',
      economic: '',
      social: '',
      technological: '',
      strengths: [],
      weaknesses: [],
      opportunities: [],
      threats: [],
    },
    ch3_strategy: {
      segmentation: '',
      targeting: '',
      positioning: '',
    },
    ch4_mix: {
      route: '',
      product: '',
      price: '',
      place: '',
      promotion: '',
      customerValue: '',
      customerCost: '',
      convenience: '',
      communication: '',
      reactionMechanism: '',
      pTable: {},
    },
    ch5_outlook: '',
    lastAggregated: null,
    syncedValues: {},
    ...overrides,
  }
}

function hydrate(overrides = {}) {
  const slice = baseSlice(overrides)
  const store = useWork5Store(pinia)
  store.hydrate(slice)
  return { store, slice }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work5 = {
    caseLocked: vi.fn(() => false),
    _stripBold: vi.fn(text => String(text || '').replace(/(\*\*|__)(.+?)\1/g, '$2')),
    _swotGarbage: vi.fn(item => {
      const text = String(item ?? '')
      const stripped = text.replace(/[＋+\s]/g, '').replace(/添加/g, '')
      return !text.trim() || (stripped.length <= 1 && /[＋+]|添加/.test(text))
    }),
  }
})

describe('W5 store normalization', () => {
  it('repairs nested document containers and the 4P summary table in place', () => {
    const slice = {
      ch1_business: '**旧正文**',
      ch2_environment: {
        political: null,
        strengths: ['＋添加', '真实优势'],
      },
      ch3_strategy: null,
      ch4_mix: {
        product: '__产品事实__',
        pTable: {
          product: { core: '核心', actions: null },
        },
      },
      ch5_outlook: null,
    }
    const store = useWork5Store(pinia)
    store.hydrate(slice)

    expect(slice.ch1_business).toBe('旧正文')
    expect(slice.ch2_environment.political).toBe('')
    expect(slice.ch2_environment.strengths).toEqual(['真实优势'])
    expect(slice.ch3_strategy).toEqual({
      segmentation: '',
      targeting: '',
      positioning: '',
    })
    expect(slice.ch4_mix.product).toBe('产品事实')
    expect(slice.ch4_mix.pTable.product).toEqual({
      core: '核心',
      actions: '',
      nums: '',
    })
    expect(slice.ch5_outlook).toBe('')
  })
})

describe('W5 store writes', () => {
  it('updates long-form chapter, PEST, STP, mix and outlook fields through actions', () => {
    const { store, slice } = hydrate()
    store.setChapterField('ch1_business', '业务概况')
    store.setPestField('economic', '经济环境')
    store.setStpField('targeting', '目标市场')
    store.setMixField('product', '产品正文')
    store.setReactionMechanism('反应机制')
    store.setChapterField('ch5_outlook', '长期展望')

    expect(slice.ch1_business).toBe('业务概况')
    expect(slice.ch2_environment.economic).toBe('经济环境')
    expect(slice.ch3_strategy.targeting).toBe('目标市场')
    expect(slice.ch4_mix.product).toBe('产品正文')
    expect(slice.ch4_mix.reactionMechanism).toBe('反应机制')
    expect(slice.ch5_outlook).toBe('长期展望')
    expect(window.autosave).toHaveBeenCalled()
  })

  it('adds and edits SWOT items without turning placeholder text into data', () => {
    const { store, slice } = hydrate()
    store.addSwotItem('strengths', '供应链稳定')
    store.setSwotItem('strengths', 0, '供应链更稳定')
    store.addSwotItem('weaknesses', '＋添加')

    expect(slice.ch2_environment.strengths).toEqual(['供应链更稳定'])
    expect(slice.ch2_environment.weaknesses).toEqual([])
  })

  it('edits the 4P summary table through nested actions', () => {
    const { store, slice } = hydrate()
    store.setPTableField('product', 'core', '成分透明')
    store.setPTableField('product', 'actions', '· 公开配方')
    store.setPTableField('price', 'nums', '99 欧元')

    expect(slice.ch4_mix.pTable.product.core).toBe('成分透明')
    expect(slice.ch4_mix.pTable.product.actions).toBe('· 公开配方')
    expect(slice.ch4_mix.pTable.price.nums).toBe('99 欧元')
  })

  it('runs a runtime service as an action and rehydrates the live slice afterwards', async () => {
    const { store, slice } = hydrate()
    window.Work5.aggregateCh1 = vi.fn(async force => {
      slice.ch1_business = force ? '强制汇总' : '汇总'
      window.autosave()
      return true
    })

    const result = await store.runRuntimeTask('aggregateCh1', true)

    expect(result).toBe(true)
    expect(slice.ch1_business).toBe('强制汇总')
    expect(store.data.ch1_business).toBe('强制汇总')
    expect(store.revision).toBeGreaterThan(0)
  })
})
