import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { pinia } from '../src/stores'
import { useWork4Store } from '../src/stores/work4'
import W4PromotionStep from '../src/workshops/w4/W4PromotionStep.vue'
import W4AiDraft from '../src/workshops/w4/W4AiDraft.vue'

function slice() {
  return {
    route: { scope: 'global', oemType: 'OEM', entryMode: 'export', light: [], politicalPower: '' },
    product: {
      coreDifferentiators: [], skus: [], physicalFeatures: '', serviceOffering: '',
      technologyMoat: '', certifications: '', localization: '', serviceLocalization: '',
      people: '', process: '', physicalEvidence: '', aiResult: '', _aiGenerated: false,
      businessType: 'physical', adoptedSegments: {},
    },
    price: {
      strategy: '', strategyNote: '', tiers: [], channelPricing: [], promotions: [],
      competitorPrices: '', aiResult: '', _aiGenerated: false, ppp: '', pricingNumbers: '',
      fxSensitivity: '', adoptedSegments: {},
    },
    place: {
      onlineSelf: [], onlineThird: [], onlineNotes: '', offlineDirect: [], offlineDistrib: [],
      offlineRetail: [], offlineNotes: '', keyPartners: [], channelIncentives: '',
      structure: [{ name: '线上', children: [] }, { name: '线下', children: [] }],
      aiResult: '', _aiGenerated: false, localChannelRelations: '', adoptedSegments: {},
    },
    promotion: {
      advertising: [{ id: 'a1', media: 'KOL', budgetShare: 40, message: '恒温', kpi: '转化' }],
      pr: [],
      salesPromotion: [],
      crm: { tool: '', membership: '', repurchase: '', notes: '' },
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
  }
}

beforeEach(() => {
  delete window.AiContext
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work4 = {
    caseLocked: vi.fn(() => false),
    rerender: vi.fn(),
    buildStepPrompt: vi.fn(() => 'W4 price prompt'),
    segResult: vi.fn(text => [{ segId: 'seg-1', heading: '传播主题', body: text }]),
    renderMarkdown: vi.fn(text => `<p>${text}</p>`),
    stepSpecs: vi.fn(() => [{ key: 'theme', kind: 'text' }]),
    extractStepJsonObject: vi.fn(() => ({ theme: 'AI 主题' })),
    parseStructured: vi.fn(),
    _prettifyJsonBlocks: vi.fn(text => text),
    structureMismatches: vi.fn(() => []),
  }
  window.__gbw = {
    getState: vi.fn(() => ({
      work1: { sbu: { name: '品牌' }, environment: { competitors: [] } },
      work2: { decision: { tier1: { name: '德国' } } },
      work3: { proposition: { chosenValueText: '恒温' }, identity: { chosenSlogan: '更稳' } },
    })),
  }
  window.API = { aiButton: vi.fn() }
  window.Interaction = {
    removeItem: vi.fn(),
    deleteLabel: vi.fn((type, name) => `删除${type}：${name}`),
    confirm: vi.fn(() => true),
  }
  useWork4Store(pinia).hydrate(slice())
})

describe('W4 promotion Vue slice', () => {
  it('renders the OEM warning, budget visualization, tables, CRM and culture fields', async () => {
    const store = useWork4Store(pinia)
    const wrapper = mount(W4PromotionStep, { global: { plugins: [pinia] } })

    expect(wrapper.text()).toContain('OEM 模式提示')
    expect(wrapper.find('.w1-hundred').exists()).toBe(true)
    expect(wrapper.find('.w4-table--advertising').exists()).toBe(true)

    await wrapper.find('input[placeholder*="传播主题"]').setValue('整夜恒温')
    expect(store.data.promotion.theme).toBe('整夜恒温')
    await wrapper.find('input[placeholder*="CRM"]').setValue('企微')
    expect(store.data.promotion.crm.tool).toBe('企微')
    wrapper.unmount()
  })

  it('adds promotion rows and writes cross-cultural text through actions', async () => {
    const store = useWork4Store(pinia)
    const wrapper = mount(W4PromotionStep, { global: { plugins: [pinia] } })

    await wrapper.find('.w4-table--pr .w4-table-add').trigger('click')
    expect(store.data.promotion.pr).toHaveLength(1)
    await wrapper.find('textarea[placeholder*="宗教"]').setValue('避免猪元素')
    expect(store.data.promotion.taboos).toBe('避免猪元素')
    wrapper.unmount()
  })
})

describe('W4 AI draft island', () => {
  it('mounts the 4.5 message settings and uses the selected few-shot', async () => {
    const handle = {
      current: vi.fn(() => ({ sections: ['sbu', 'positioning'], fewShot: 'work4.promotion' })),
      reset: vi.fn(),
    }
    const mountSettings = vi.fn(() => handle)
    const buildPrompt = vi.fn(() => [
      { role: 'system', content: 'digest' },
      { role: 'system', content: 'few-shot' },
      { role: 'user', content: 'W4 price prompt' },
    ])
    window.AiContext = { mountSettings, buildPrompt }
    let config = null
    window.API.aiButton.mockImplementation(options => {
      config = options
    })

    const wrapper = mount(W4AiDraft, {
      props: {
        section: 'promotion',
        label: 'AI 起草传播方案',
        shortLabel: '传播方案',
        loader: 'bounce',
      },
      global: { plugins: [pinia] },
    })
    await flushPromises()

    expect(mountSettings).toHaveBeenCalledWith(
      wrapper.find('.w4-ai-settings-host').element,
      expect.objectContaining({
        workId: 'work4',
        fewShotKey: 'work4.promotion',
        needs: expect.arrayContaining(['route', 'sbu', 'positioning', 'place']),
      })
    )

    await wrapper.find('button.ai-draft-btn').trigger('click')
    expect(config.buildPrompt()).toHaveLength(3)
    expect(buildPrompt).toHaveBeenCalledWith(expect.objectContaining({
      workId: 'work4',
      fewShot: 'work4.promotion',
      sections: ['sbu', 'positioning'],
      instruction: 'W4 price prompt',
    }))
    expect(window.Work4.buildStepPrompt).toHaveBeenCalledWith('promotion', { includeRoute: false })
    wrapper.unmount()
  })

  it('uses the step prompt, applies narrative plus fields, and remounts the step', async () => {
    let config = null
    window.API.aiButton.mockImplementation(options => {
      config = options
    })
    const store = useWork4Store(pinia)
    const wrapper = mount(W4AiDraft, {
      props: {
        section: 'promotion',
        label: 'AI 起草传播方案',
        shortLabel: '传播方案',
        loader: 'bounce',
      },
      global: { plugins: [pinia] },
    })

    expect(wrapper.find('button.ai-draft-btn').attributes('data-bounce-loader')).toBe('true')
    await wrapper.find('button.ai-draft-btn').trigger('click')
    expect(config.label).toBe('AI 起草传播方案')
    expect(config.jsonMode).toBe(false)

    config.onResult('## 传播主题\n\n以恒温为核心。\n```json\n{"theme":"AI 主题"}\n```', null, 'api')
    await flushPromises()

    expect(store.data.promotion.theme).toBe('AI 主题')
    expect(store.data.promotion.aiResult).toContain('## 传播主题')
    expect(store.data.promotion.aiResult).not.toContain('```json')
    expect(window.Work4.rerender).toHaveBeenCalledWith('promotion')
    wrapper.unmount()
  })
})
