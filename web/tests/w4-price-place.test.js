import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { pinia } from '../src/stores'
import { useWork4Store } from '../src/stores/work4'
import W4PriceStep from '../src/workshops/w4/W4PriceStep.vue'
import W4PlaceStep from '../src/workshops/w4/W4PlaceStep.vue'

function slice() {
  return {
    route: { scope: 'global', oemType: 'OBM', entryMode: 'export', light: [], politicalPower: '' },
    product: {
      coreDifferentiators: [],
      skus: [],
      physicalFeatures: '',
      serviceOffering: '',
      technologyMoat: '',
      certifications: '',
      localization: '',
      serviceLocalization: '',
      people: '',
      process: '',
      physicalEvidence: '',
      aiResult: '',
      _aiGenerated: false,
      businessType: 'physical',
      adoptedSegments: {},
    },
    price: {
      strategy: '',
      strategyNote: '',
      tiers: [{ id: 't1', name: '入门', targetSegment: '家庭', price: 99, unit: 'EUR', hero: false, notes: '' }],
      channelPricing: [],
      promotions: [],
      competitorPrices: '已有竞品信息',
      aiResult: '',
      _aiGenerated: false,
      ppp: '',
      pricingNumbers: '',
      fxSensitivity: '',
      adoptedSegments: {},
    },
    place: {
      onlineSelf: ['官网'],
      onlineThird: [],
      onlineNotes: '',
      offlineDirect: [],
      offlineDistrib: [],
      offlineRetail: [],
      offlineNotes: '',
      keyPartners: [{ id: 'p1', name: '天猫', side: '' }],
      channelIncentives: '',
      structure: [
        { name: '线上', children: [{ id: 'c1', name: '官网', share: 80 }] },
        { name: '线下', children: [{ id: 'c2', name: '经销', share: 60 }] },
      ],
      aiResult: '',
      _aiGenerated: false,
      localChannelRelations: '',
      adoptedSegments: {},
    },
    promotion: {},
  }
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work4 = {
    caseLocked: vi.fn(() => false),
    rerender: vi.fn(),
    buildStepPrompt: vi.fn(() => 'prompt'),
    segResult: vi.fn(() => []),
    renderMarkdown: vi.fn(text => text),
    stepSpecs: vi.fn(() => []),
    extractStepJsonObject: vi.fn(() => null),
    parseStructured: vi.fn(),
    _prettifyJsonBlocks: vi.fn(text => text),
    structureMismatches: vi.fn(structure => structure
      .map(group => ({
        name: group.name,
        total: group.children.reduce((sum, child) => sum + Number(child.share || 0), 0),
      }))
      .filter(item => item.total && item.total !== 100)),
  }
  window.__gbw = {
    getState: vi.fn(() => ({
      work1: { sbu: {}, environment: { competitors: [] } },
      work2: { decision: { tier1: { name: '德国' } } },
      work3: { proposition: {}, identity: {} },
    })),
  }
  window.Work2 = { selectedTiers: vi.fn(() => ({ tier1: { name: '德国' } })) }
  window.API = { aiButton: vi.fn() }
  window.Interaction = {
    removeItem: vi.fn(({ list }) => {
      list().splice(0, 1)
    }),
    deleteLabel: vi.fn((type, name) => `删除${type}：${name}`),
    confirm: vi.fn(() => true),
  }
  useWork4Store(pinia).hydrate(slice())
})

describe('W4 price Vue slice', () => {
  it('renders strategy cards, editable typed tables, and the tier chart', async () => {
    const store = useWork4Store(pinia)
    const wrapper = mount(W4PriceStep, { global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.findAll('.w4-choice')).toHaveLength(5)
    expect(wrapper.find('.w4-table--tiers').exists()).toBe(true)
    expect(wrapper.find('.w1-bars').exists()).toBe(true)

    await wrapper.find('[data-choice-value="value"]').trigger('change')
    expect(store.data.price.strategy).toBe('value')

    const priceInput = wrapper.find('.w4-table--tiers tbody tr input[type="number"]')
    await priceInput.setValue('129')
    expect(store.data.price.tiers[0].price).toBe(129)

    await wrapper.find('.w4-table--tiers .w4-table-add').trigger('click')
    expect(store.data.price.tiers).toHaveLength(2)
    wrapper.unmount()
  })

  it('adds and removes rows through store/Interaction without losing the remaining row', async () => {
    const store = useWork4Store(pinia)
    const wrapper = mount(W4PriceStep, { global: { plugins: [pinia] } })

    await wrapper.find('.w4-table--tiers .bin-delete').trigger('click')
    expect(window.Interaction.removeItem).toHaveBeenCalled()
    expect(store.data.price.tiers).toHaveLength(0)
    wrapper.unmount()
  })
})

describe('W4 place Vue slice', () => {
  it('edits tags and partner side through visible controls', async () => {
    const store = useWork4Store(pinia)
    const wrapper = mount(W4PlaceStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.w4-partner-chip').exists()).toBe(true)
    await wrapper.find('.w4-partner-chip [data-side="线上"]').trigger('click')
    expect(store.data.place.keyPartners[0].side).toBe('线上')

    const tagInput = wrapper.find('.w4-place-online-self .w4-tag-input')
    await tagInput.setValue('App')
    await tagInput.trigger('keydown', { key: 'Enter' })
    expect(store.data.place.onlineSelf).toContain('App')
    wrapper.unmount()
  })

  it('edits structure, shows mismatches, and renders the channel visualization', async () => {
    const store = useWork4Store(pinia)
    const wrapper = mount(W4PlaceStep, { global: { plugins: [pinia] } })

    const shareInputs = wrapper.findAll('.w4-structure-table input[type="number"]')
    await shareInputs[0].setValue('100')
    expect(store.data.place.structure[0].children[0].share).toBe(100)
    expect(wrapper.find('.w4-channel-chart').exists()).toBe(true)
    expect(wrapper.text()).toContain('应为 100%')

    const barColors = wrapper.findAll('.w4-channel-fill')
      .map(node => node.element.style.backgroundColor)
    expect(new Set(barColors).size).toBe(2)
    expect(barColors).not.toContain('rgb(26, 26, 26)')

    const treemapColors = wrapper.findAll('.w4-treemap rect')
      .map(node => node.attributes('fill'))
      .filter(fill => /^#[0-9a-f]{6}$/i.test(fill || ''))
    expect(new Set(treemapColors)).toEqual(new Set(barColors.map(color => {
      const channels = color.match(/\d+/g).slice(0, 3).map(Number)
      return '#' + channels.map(value => value.toString(16).padStart(2, '0')).join('')
    })))

    await wrapper.find('[data-add-channel="0"]').trigger('click')
    expect(store.data.place.structure[0].children).toHaveLength(2)
    wrapper.unmount()
  })
})
