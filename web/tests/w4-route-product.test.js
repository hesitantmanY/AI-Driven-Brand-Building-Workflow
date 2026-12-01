import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { pinia } from '../src/stores'
import { useWork4Store } from '../src/stores/work4'
import W4RouteStep from '../src/workshops/w4/W4RouteStep.vue'
import W4ProductStep from '../src/workshops/w4/W4ProductStep.vue'

function slice() {
  return {
    _meta: {},
    route: {
      scope: 'global',
      oemType: '',
      entryMode: '',
      light: [],
      politicalPower: '',
    },
    product: {
      name: '',
      description: '',
      coreDifferentiators: [],
      physicalFeatures: '',
      serviceOffering: '',
      technologyMoat: '',
      skus: [],
      aiResult: '',
      _aiGenerated: false,
      businessType: 'hybrid',
      certifications: '',
      localization: '',
      serviceLocalization: '',
      people: '',
      process: '',
      physicalEvidence: '',
      adoptedSegments: {},
    },
    price: {},
    place: {},
    promotion: {},
  }
}

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
}

beforeEach(async () => {
  delete window.AiContext
  window.autosave = vi.fn()
  window.showToast = vi.fn()
  window.App = { updateSummary: vi.fn() }
  window.Work4 = {
    caseLocked: vi.fn(() => false),
    rerender: vi.fn(),
    buildStepPrompt: vi.fn(() => 'prompt'),
    buildPoliticalPowerPrompt: vi.fn(() => 'policy prompt'),
    segResult: vi.fn(() => []),
    renderMarkdown: vi.fn(text => text),
    stepSpecs: vi.fn(() => []),
    extractStepJsonObject: vi.fn(() => null),
    parseStructured: vi.fn(),
    _prettifyJsonBlocks: vi.fn(text => text),
    structureMismatches: vi.fn(() => []),
  }
  window.__gbw = {
    getState: vi.fn(() => ({
      work1: {
        sbu: {
          name: '恒温品牌',
          summary: '智能温控产品',
          businessType: 'hybrid',
        },
        environment: { competitors: [], political: '监管规则清晰', industry: '智能家居' },
      },
      work2: { decision: { tier1: { name: '德国', marketId: 'm1' } } },
      work3: {
        proposition: { chosenValueText: '整夜恒温', positioningStatement: '高端温控' },
        identity: { chosenSlogan: '睡得更稳', mbti: 'INTJ' },
      },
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

describe('W4 route Vue slice', () => {
  it('renders card choices, writes route state, and reveals conditional fields', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const wrapper = mount(W4RouteStep, { global: { plugins: [pinia, router] } })

    expect(wrapper.findAll('.w4-choice')).toHaveLength(16)
    await wrapper.find('[data-choice-value="domestic"]').trigger('change')
    expect(useWork4Store(pinia).data.route.scope).toBe('domestic')
    await flushPromises()
    expect(wrapper.find('.w4-domestic-note').exists()).toBe(true)

    await wrapper.find('[data-choice-value="OBM"]').trigger('change')
    expect(useWork4Store(pinia).data.route.oemType).toBe('OBM')

    await wrapper.find('[data-choice-value="global"]').trigger('change')
    await flushPromises()
    await wrapper.find('[data-choice-value="borrow-boat"]').setValue(true)
    expect(useWork4Store(pinia).data.route.light).toContain('borrow-boat')

    await wrapper.find('[data-choice-value="greenfield"]').trigger('change')
    await flushPromises()
    expect(wrapper.find('textarea[placeholder*="政企关系"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('generates the political draft, protects manual text, and tracks AI provenance', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const store = useWork4Store(pinia)
    store.data.route.entryMode = 'greenfield'

    const handle = {
      current: vi.fn(() => ({
        sections: ['route', 'sbu', 'markets', 'environment'],
        fewShot: 'work4.politicalPower',
      })),
      reset: vi.fn(),
    }
    const mountSettings = vi.fn(() => handle)
    const buildPrompt = vi.fn(() => [{ role: 'user', content: 'policy messages' }])
    window.AiContext = { mountSettings, buildPrompt }

    let config = null
    window.API.aiButton.mockImplementation(options => {
      config = options
    })

    const wrapper = mount(W4RouteStep, { global: { plugins: [pinia, router] } })
    await flushPromises()

    const button = wrapper.find('.w4-policy-ai__button')
    expect(button.attributes('data-square-loader')).toBe('true')
    expect(button.text()).toBe('AI 起草政企关系')
    expect(mountSettings).toHaveBeenCalledWith(
      wrapper.find('.w4-policy-ai__settings').element,
      expect.objectContaining({
        workId: 'work4',
        fewShotKey: 'work4.politicalPower',
        needs: ['route', 'sbu', 'markets', 'environment'],
      })
    )

    await button.trigger('click')
    expect(window.Interaction.confirm).not.toHaveBeenCalled()
    expect(config.label).toBe('AI 起草政企关系')
    expect(config.jsonMode).toBe(false)
    expect(config.buildPrompt()).toEqual([{ role: 'user', content: 'policy messages' }])
    expect(buildPrompt).toHaveBeenCalledWith(expect.objectContaining({
      workId: 'work4',
      sections: ['route', 'sbu', 'markets', 'environment'],
      fewShot: 'work4.politicalPower',
      instruction: 'policy prompt',
    }))

    config.onResult('政府 / 监管沟通\n· 待官方核验\n\n准入许可 / 备案\n· 待官方核验\n\n持续合规\n· 待官方核验', null, 'api')
    await flushPromises()
    expect(store.data.route.politicalPower).toContain('准入许可 / 备案')
    expect(store.data.route.politicalPowerAi).toBe(true)
    expect(button.text()).toBe('重新生成政企关系')

    await button.trigger('click')
    expect(window.Interaction.confirm).not.toHaveBeenCalled()

    await wrapper.find('textarea[placeholder*="政企关系"]').setValue('人工修订后的合规要点')
    expect(store.data.route.politicalPower).toBe('人工修订后的合规要点')
    expect(store.data.route.politicalPowerAi).toBe(false)
    expect(button.text()).toBe('AI 起草政企关系')

    await button.trigger('click')
    expect(window.Interaction.confirm).toHaveBeenCalledOnce()
    wrapper.unmount()
    delete window.AiContext
  })
})

describe('W4 product Vue slice', () => {
  it('keeps SBU read-only, exposes service fields, and jumps with the router query', async () => {
    const router = makeRouter()
    await router.push('/?w=4&s=product')
    await router.isReady()
    const push = vi.spyOn(router, 'push')
    const replace = vi.spyOn(router, 'replace')
    const wrapper = mount(W4ProductStep, { global: { plugins: [pinia, router] } })

    expect(wrapper.text()).toContain('恒温品牌')
    expect(wrapper.find('.w4-service-fields').exists()).toBe(true)
    expect(wrapper.find('.w4-product-tag-input').exists()).toBe(true)
    expect(wrapper.find('.w4-ai-draft').exists()).toBe(true)

    await wrapper.find('.w4-upstream-jump').trigger('click')
    await flushPromises()
    expect(push).toHaveBeenCalledWith({ query: { w: '1', s: 'sbu' } })
    expect(replace).not.toHaveBeenCalled()
    expect(router.currentRoute.value.query.w).toBe('1')
    expect(router.currentRoute.value.query.s).toBe('sbu')
    wrapper.unmount()
  })

  it('adds tags through the store and writes textareas through actions', async () => {
    const router = makeRouter()
    await router.push('/')
    await router.isReady()
    const store = useWork4Store(pinia)
    const wrapper = mount(W4ProductStep, { global: { plugins: [pinia, router] } })

    const tagInput = wrapper.find('.w4-product-tag-input')
    await tagInput.setValue('静音')
    await tagInput.trigger('keydown', { key: 'Enter' })
    expect(store.data.product.coreDifferentiators).toContain('静音')
    expect(wrapper.text()).toContain('静音')

    await wrapper.find('textarea[placeholder*="专利"]').setValue('自研压缩机')
    expect(store.data.product.technologyMoat).toBe('自研压缩机')
    wrapper.unmount()
  })
})
