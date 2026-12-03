import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { pinia } from '../src/stores'
import { useWork5Store } from '../src/stores/work5'
import W5Plan from '../src/workshops/w5/W5Plan.vue'

function slice() {
  return {
    ch1_business: '豆芽妈妈业务概况',
    ch2_environment: {
      political: '政策稳定',
      economic: '',
      social: '',
      technological: '',
      strengths: ['供应链稳定'],
      weaknesses: [],
      opportunities: [],
      threats: [],
    },
    ch3_strategy: {
      segmentation: '新手妈妈',
      targeting: '印尼',
      positioning: '成分透明',
    },
    ch4_mix: {
      route: '跨境电商',
      product: '产品正文',
      price: '价格正文',
      place: '渠道正文',
      promotion: '推广正文',
      customerValue: '客户价值',
      customerCost: '',
      convenience: '',
      communication: '',
      reactionMechanism: '监测 Δ',
      pTable: {
        product: { core: '成分透明', actions: '· 公开配方', nums: '99 欧元' },
        price: { core: '', actions: '', nums: '' },
        place: { core: '', actions: '', nums: '' },
        promotion: { core: '', actions: '', nums: '' },
      },
    },
    ch5_outlook: '长期展望',
    lastAggregated: null,
    syncedValues: {},
  }
}

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work5 = {
    caseLocked: vi.fn(() => false),
    upstreamStatus: vi.fn(() => [
      {
        n: 1, key: 'I 业务价值体系', done: false, passed: 7, total: 8,
        firstStep: 'analysis', missing: [{ step: 'analysis', label: '写了综合洞察（至少 3 条）' }],
      },
      {
        n: 2, key: 'II 目标市场', done: false, passed: 2, total: 3,
        firstStep: 'evaluate',
        missing: [
          { step: 'evaluate', label: '48 格评分已全部完成' },
          { step: 'decision', label: '已选定 TIER1' },
        ],
      },
      { n: 3, key: 'III 价值主张', done: true, passed: 6, total: 6, firstStep: '', missing: [] },
      { n: 4, key: 'IV 营销组合', done: false, passed: 3, total: 5, firstStep: '', missing: [] },
    ]),
    mvo: vi.fn(() => ({
      checks: [{ label: '第一章', test: () => true }],
      note: '说明',
    })),
    valueChainLine: vi.fn(() => '优势在研发端'),
    w1DeltaRows: vi.fn(() => []),
    valueSummaryBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'runtime-value-summary'
      host.appendChild(el)
    }),
    decisionCardBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'runtime-decision'
      host.appendChild(el)
    }),
    weightsBlock: vi.fn(host => {
      const el = document.createElement('details')
      el.className = 'detail-layer'
      host.appendChild(el)
    }),
    marketMatrixBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'runtime-market-matrix'
      host.appendChild(el)
    }),
    painMapBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'runtime-pain-map'
      host.appendChild(el)
    }),
    topicsBlock: vi.fn(host => {
      const el = document.createElement('details')
      el.className = 'detail-layer'
      host.appendChild(el)
    }),
    sellingPointBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'runtime-selling-point'
      host.appendChild(el)
    }),
    channelBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'channel-tree'
      el.innerHTML = '<svg class="channel-tree-svg"></svg>'
      host.appendChild(el)
    }),
    budgetBarBlock: vi.fn(host => {
      const el = document.createElement('div')
      el.className = 'budget-row'
      host.appendChild(el)
    }),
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
  window.UI = {
    mvoCard: vi.fn(() => {
      const card = document.createElement('div')
      card.className = 'mvo-card'
      return card
    }),
  }
  window.__gbw = {
    getState: vi.fn(() => ({
      work1: { environment: { ourCapabilities: { smileCurve: '研发端' } } },
      work5: slice(),
    })),
  }
  useWork5Store(pinia).hydrate(slice())
})

describe('W5 Vue plan shell', () => {
  it('applies the inset skin only to the long-form body blocks', async () => {
    const router = makeRouter()
    await router.push('/?w=5&s=plan')
    await router.isReady()
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    // 内凹只允许落在四类正文块上（four-text 等在 v-for 里会展开，不硬编码总数）
    const inset = wrapper.findAll('.ctl-inset')
    expect(inset.length).toBeGreaterThan(0)
    expect(inset.every(n => {
      const cls = n.classes().join(' ')
      return /(chapter-text|four-text|stp-text|pest-text)/.test(cls) || /(^|\s)items(\s|$)/.test(cls)
    })).toBe(true)
    // 表格单元格与 SWOT 单行不套内凹（尺寸小，会碎）
    expect(wrapper.findAll('.w5-cell-edit').length).toBeGreaterThan(0)
    expect(wrapper.findAll('.w5-cell-edit.ctl-inset')).toHaveLength(0)
    expect(wrapper.findAll('.swot-cell .item.ctl-inset')).toHaveLength(0)
    // SWOT 与 PEST 同一方案：四个象限各一块内凹面（套在容纳条目的 .items 上）
    expect(wrapper.findAll('.swot-cell .items.ctl-inset')).toHaveLength(4)
    wrapper.unmount()
  })

  it('renders five chapters, toolbar, readiness, old MVO card, and PDF-compatible blocks', async () => {
    const router = makeRouter()
    await router.push('/?w=5&s=plan')
    await router.isReady()
    const push = vi.spyOn(router, 'push')
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    expect(wrapper.find('.w5-plan').exists()).toBe(true)
    expect(wrapper.findAll('.chapter')).toHaveLength(5)
    expect(wrapper.text()).toContain('1 业务与市场')
    expect(wrapper.text()).toContain('5 总结与展望')
    expect(wrapper.find('.w5-toolbar').exists()).toBe(true)
    expect(wrapper.findAll('.w5-readiness-row')).toHaveLength(4)
    expect(wrapper.find('.mvo-card').exists()).toBe(true)
    expect(wrapper.find('.fourp-table').exists()).toBe(true)
    expect(wrapper.find('.channel-tree-svg').exists()).toBe(true)
    expect(wrapper.find('.budget-row').exists()).toBe(true)
    expect(wrapper.find('[data-w5-ai="4p-summary"]').text()).toContain('重新生成 4P 表')
    expect(wrapper.find('[data-w5-ai="4c"]').text()).toContain('重新生成 4C')
    wrapper.unmount()
  })

  it('writes chapter text through the store and dispatches a DOM change signal', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const store = useWork5Store(pinia)
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    const editor = wrapper.find('[data-w5-path="ch1_business"]')
    editor.element.textContent = '新的业务概况'
    await editor.trigger('input')

    expect(store.data.ch1_business).toBe('新的业务概况')
    expect(window.autosave).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('commits a new SWOT row on blur and clears the add editor', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const store = useWork5Store(pinia)
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    const addEditor = wrapper.find('[data-w5-path="ch2_environment.strengths.__add"]')
    addEditor.element.textContent = '新优势'
    await addEditor.trigger('input')
    expect(store.data.ch2_environment.strengths).toEqual(['供应链稳定'])

    await addEditor.trigger('blur')
    expect(store.data.ch2_environment.strengths).toEqual(['供应链稳定', '新优势'])
    expect(addEditor.element.textContent).toBe('')
    wrapper.unmount()
  })

  it('adds on Enter in the SWOT add editor and deletes on Enter after clearing an item', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const store = useWork5Store(pinia)
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    const addEditor = wrapper.find('[data-w5-path="ch2_environment.strengths.__add"]')
    addEditor.element.textContent = '新优势'
    await addEditor.trigger('keydown', { key: 'Enter' })
    expect(store.data.ch2_environment.strengths).toEqual(['供应链稳定', '新优势'])
    expect(addEditor.element.textContent).toBe('')

    // 已有条目：清空后回车 = 删除（不再依赖失焦）
    const first = wrapper.find('[data-w5-path="ch2_environment.strengths.0"]')
    first.element.textContent = ''
    await first.trigger('keydown', { key: 'Enter' })
    expect(store.data.ch2_environment.strengths).toEqual(['新优势'])
    wrapper.unmount()
  })

  it('uses Router for readiness jumps instead of App.goWork/goStep', async () => {
    const router = makeRouter()
    await router.push('/?w=5&s=plan')
    await router.isReady()
    const push = vi.spyOn(router, 'push')
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    await wrapper.find('[data-jump-work="2"]').trigger('click')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({ query: { w: '2', s: 'evaluate' } })
    expect(router.currentRoute.value.query.w).toBe('2')
    expect(router.currentRoute.value.query.s).toBe('evaluate')
    wrapper.unmount()
  })

  it('jumps to the failing step and names what is missing', async () => {
    const router = makeRouter()
    await router.push('/?w=5&s=plan')
    await router.isReady()
    const push = vi.spyOn(router, 'push')
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    const button = wrapper.find('[data-jump-work="1"]')
    expect(button.attributes('data-jump-step')).toBe('analysis')
    expect(button.attributes('title')).toContain('写了综合洞察（至少 3 条）')
    expect(wrapper.find('.w5-readiness-why').text()).toContain('缺少：写了综合洞察（至少 3 条）')

    await button.trigger('click')
    await flushPromises()
    expect(push).toHaveBeenCalledWith({ query: { w: '1', s: 'analysis' } })
    expect(router.currentRoute.value.query.w).toBe('1')
    expect(router.currentRoute.value.query.s).toBe('analysis')
    wrapper.unmount()
  })

  it('exposes W5 AI actions with the approved polish task-bar opt-in', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const wrapper = mount(W5Plan, { global: { plugins: [pinia, router] } })
    await flushPromises()

    expect(wrapper.find('[data-w5-ai="polish-all"]').attributes('data-hamster-loader')).toBe('true')
    expect(wrapper.find('[data-w5-ai="polish-4p"]').attributes('data-hamster-loader')).toBe('true')
    expect(wrapper.find('[data-w5-ai="polish-ch1"]').attributes('data-hamster-loader')).toBe('true')
    expect(wrapper.find('[data-w5-ai="swot"]').attributes('data-bounce-loader')).toBe('true')
    expect(wrapper.find('[data-w5-ai="4p-summary"]').attributes('data-square-loader')).toBe('true')
    expect(wrapper.find('[data-w5-ai="reaction"]').attributes('data-domino-loader')).toBe('true')
    wrapper.unmount()
  })
})
