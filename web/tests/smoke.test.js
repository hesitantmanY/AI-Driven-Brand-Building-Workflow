import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

// ShellView delegates startup to one service; stub it in jsdom.
vi.mock('../src/services/shell-bootstrap', () => ({
  startShell: vi.fn(() => window.App?.init?.()),
}))
import { createPinia, setActivePinia } from 'pinia'
import ShellView from '../src/views/ShellView.vue'
import { StepperRail, SelectMenu, ToggleSwitch } from '../src/components/controls'
import { installCtaBridge } from '../src/bridges/cta-bridge'
import W1SbuStep from '../src/workshops/w1/W1SbuStep.vue'
import { useWork1Store } from '../src/stores/work1'
import { pinia } from '../src/stores'
import { useAppStore } from '../src/stores/app'
import { startShell } from '../src/services/shell-bootstrap'
import router from '../src/router'

describe('M1 shell bridge', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    window.App = { init: vi.fn(() => Promise.resolve()) }
  })

  it('app store records the URL position', () => {
    const store = useAppStore()
    store.setPosition({ w: 2, s: 'framework', case: 'douya' })
    expect(store.currentWork).toBe(2)
    expect(store.currentStep).toBe('framework')
    expect(store.caseName).toBe('douya')
  })

  it('app store falls back to the first workshop for invalid w', () => {
    const store = useAppStore()
    store.setPosition({ w: 9, s: 'nope' })
    expect(store.currentWork).toBe(1)
    expect(store.currentStep).toBe('nope')
  })

  it('renders the shell markup and delegates boot to startShell', async () => {
    const wrapper = mount(ShellView, {
      attachTo: document.body,
      global: { plugins: [router] },
    })
    await flushPromises()

    expect(wrapper.find('.masthead').exists()).toBe(true)
    expect(wrapper.find('#workArea').exists()).toBe(true)
    expect(wrapper.find('#settingsModal').exists()).toBe(true)
    expect(startShell).toHaveBeenCalledTimes(1)
    expect(window.App.init).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('StepperRail shows completed / active / pending states', () => {
    const checks = [
      { label: '已填名称', test: () => true },
      { label: '已选阶段', test: () => false },
      { label: '已写概述', test: () => false },
    ]
    const wrapper = mount(StepperRail, { props: { checks, revision: 0 } })

    expect(wrapper.findAll('.stepper-step')).toHaveLength(3)
    expect(wrapper.find('.stepper-completed').text()).toContain('已填名称')
    expect(wrapper.find('.stepper-completed').text()).toContain('已完成')
    expect(wrapper.find('.stepper-active').text()).toContain('已选阶段')
    expect(wrapper.find('.stepper-active').text()).toContain('下一步')
    expect(wrapper.find('.stepper-pending').text()).toContain('已写概述')
    expect(wrapper.find('.stepper-pending').text()).toContain('待完成')
  })

  it('StepperRail marks the analysis warning row and offers a jump link', () => {
    const checks = [
      { label: '已生成李克特统计与回填', test: () => true },
      { label: '写了综合洞察（至少 3 条）', test: () => false },
    ]
    const wrapper = mount(StepperRail, {
      props: { checks, revision: 0, alertLabel: '写了综合洞察', jumpHref: '#sec-insights' },
    })

    expect(wrapper.find('.stepper-warning').exists()).toBe(true)
    expect(wrapper.find('.stepper-warning').text()).toContain('去填')
  })

  it('SelectMenu opens, selects an option, and reports the value', async () => {
    const picked = []
    const wrapper = mount(SelectMenu, {
      props: {
        options: [
          { value: '', label: '请选择阶段' },
          { value: 'startup', label: '初创期' },
          { value: 'growth', label: '成长期' },
        ],
        initialValue: '',
        placeholder: '请选择阶段',
        ariaLabel: '所处阶段',
        onSelect: value => picked.push(value),
      },
    })

    expect(wrapper.find('.select-label').text()).toBe('请选择阶段')
    await wrapper.find('.select-trigger').trigger('click')
    expect(wrapper.findAll('.select-option')).toHaveLength(3)

    await wrapper.findAll('.select-option')[2].trigger('click')
    expect(wrapper.find('.select-label').text()).toBe('成长期')
    expect(picked).toEqual(['growth'])
    wrapper.unmount()
  })

  it('SelectMenu supports keyboard opening and selection', async () => {
    const picked = []
    const wrapper = mount(SelectMenu, {
      props: {
        options: [
          { value: '', label: '请选择阶段' },
          { value: 'startup', label: '初创期' },
        ],
        initialValue: '',
        placeholder: '请选择阶段',
        onSelect: value => picked.push(value),
      },
    })

    const trigger = wrapper.find('.select-trigger')
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.find('.select-list').exists()).toBe(true)
    await trigger.trigger('keydown', { key: 'ArrowDown' })
    await trigger.trigger('keydown', { key: 'Enter' })
    expect(picked).toEqual(['startup'])
    expect(wrapper.find('.select-label').text()).toBe('初创期')
    wrapper.unmount()
  })

  it('ToggleSwitch flips state, label, and reports the value', async () => {
    const picked = []
    const wrapper = mount(ToggleSwitch, {
      props: { initialValue: false, onChange: value => picked.push(value) },
    })

    expect(wrapper.find('.toggle-knob').text()).toBe('不')
    expect(wrapper.find('.toggle-track').classes()).not.toContain('is-on')

    await wrapper.find('input').setValue(true)
    expect(wrapper.find('.toggle-knob').text()).toBe('是')
    expect(wrapper.find('.toggle-track').classes()).toContain('is-on')
    expect(picked).toEqual([true])

    await wrapper.find('input').setValue(false)
    expect(wrapper.find('.toggle-knob').text()).toBe('不')
    expect(picked).toEqual([true, false])
    wrapper.unmount()
  })

  it('CTA bridge wraps the runtime step CTA with label + arrow badge', () => {
    const cta = document.createElement('div')
    cta.className = 'metric-next'
    const btn = document.createElement('button')
    btn.className = 'primary small'
    btn.textContent = '下一步：业务基本情况与竞争 →'
    cta.appendChild(btn)

    window.UI = { stepNextCta: () => cta, nextWorkCta: () => null }
    installCtaBridge()
    const out = window.UI.stepNextCta(1, 'sbu')

    expect(out.querySelector('.cta-label').textContent).toBe('下一步：业务基本情况与竞争')
    expect(out.querySelector('.cta-icon')).not.toBeNull()
    expect(btn.classList.contains('cta-template')).toBe(true)
    delete window.UI
  })

  it('CTA bridge gives the previous-step CTA a left icon and paper slider', () => {
    const cta = document.createElement('div')
    cta.className = 'metric-prev'
    const btn = document.createElement('button')
    btn.className = 'ghost small'
    btn.textContent = '上一步'
    cta.appendChild(btn)

    window.UI = {
      stepPrevCta: () => cta,
      stepNextCta: () => null,
      nextWorkCta: () => null,
    }
    installCtaBridge()
    const out = window.UI.stepPrevCta(1, 'environment')

    expect(out.querySelector('.cta-label').textContent).toBe('上一步')
    expect(out.querySelector('.cta-icon')).not.toBeNull()
    expect(btn.firstElementChild.classList.contains('cta-icon')).toBe(true)
    expect(btn.classList.contains('cta-template--back')).toBe(true)
    delete window.UI
  })

  it('W1SbuStep renders six cards and writes through the W1 store', async () => {
    window.Work1 = {
      REGIONS: ['国内', '北美'],
      REGION_COUNTRIES: { '国内': [], '北美': ['美国', '加拿大'] },
    }
    window.autosave = vi.fn()
    window.App = { updateSummary: vi.fn() }

    const store = useWork1Store(pinia)
    store.hydrate({
      sbu: {
        name: '', category: '', stage: '', scope: '', countries: [], summary: '',
        threeQuestions: { customer: false, channel: false, brand: false },
        boundary: '', businessType: 'physical',
      },
    })

    const wrapper = mount(W1SbuStep, { global: { plugins: [pinia] } })
    expect(wrapper.findAll('.sbu-card')).toHaveLength(6)
    expect(wrapper.findAll('.sbu-input')).toHaveLength(2)

    await wrapper.find('.sbu-input').setValue('测试 SBU')
    expect(store.data.sbu.name).toBe('测试 SBU')
    expect(window.autosave).toHaveBeenCalled()
    expect(window.App.updateSummary).toHaveBeenCalled()

    await wrapper.findAll('.select-trigger')[0].trigger('click')
    const growth = wrapper.findAll('.select-option').find(o => o.text().includes('成长期'))
    await growth.trigger('click')
    expect(store.data.sbu.stage).toBe('成长期')

    await wrapper.findAll('.toggle-input')[0].setValue(true)
    expect(store.data.sbu.threeQuestions.customer).toBe(true)
    expect(wrapper.find('.sbu-verdict .v-text').text()).toContain('独立 SBU · 客户')

    const summary = wrapper.findAll('.sbu-textarea')[0]
    await summary.setValue('这是一个超过二十个字的业务概述，用来验证计数与状态同步。')
    expect(store.data.sbu.summary).not.toBe('')
    expect(wrapper.find('.sbu-count-hint .count-check').exists()).toBe(true)
    wrapper.unmount()
  })

  it('W1SbuStep keeps business type and country chips read-only in demo cases', async () => {
    window.Work1 = {
      REGIONS: ['国内', '北美'],
      REGION_COUNTRIES: { '国内': [], '北美': ['美国', '加拿大'] },
    }
    window.autosave = vi.fn()
    const store = useWork1Store(pinia)
    store.hydrate({
      sbu: {
        name: '演示品牌', category: '演示品类', stage: '成长期', scope: '北美',
        countries: ['美国'], summary: '演示案例的 SBU 概述，至少二十个字，用于只读锁回归测试。',
        threeQuestions: { customer: true, channel: false, brand: false },
        boundary: '演示案例边界说明，至少三十个字，用于只读锁回归测试，不允许被修改。',
        businessType: 'service',
      },
    })
    useAppStore(pinia).hydrate({ meta: { isDemo: true, demoCase: 'xiaohuo-ji' } })
    const wrapper = mount(W1SbuStep, { global: { plugins: [pinia] } })

    const cards = wrapper.findAll('.sbu-biz-type .card')
    expect(cards[0].attributes('aria-disabled')).toBe('true')
    await cards[0].trigger('click')
    expect(store.data.sbu.businessType).toBe('service')
    expect(cards[0].classes()).not.toContain('selected')
    expect(cards[1].classes()).toContain('selected')

    const canada = wrapper.findAll('.sbu-chip').find(node => node.text() === '加拿大')
    await canada.trigger('click')
    expect(store.data.sbu.countries).toEqual(['美国'])

    wrapper.unmount()
    useAppStore(pinia).hydrate({ meta: { isDemo: false, demoCase: null } })
  })

  it('normalizes legacy business types on hydrate and rejects unknown values', () => {
    const store = useWork1Store(pinia)
    store.hydrate({ sbu: { businessType: 'hybrid' } })
    expect(store.data.sbu.businessType).toBe('service')
    store.hydrate({ sbu: { businessType: 'physical' } })
    expect(store.data.sbu.businessType).toBe('product')
    store.setBusinessType('content')
    expect(store.data.sbu.businessType).toBe('content')
    store.setBusinessType('legacy-unknown')
    expect(store.data.sbu.businessType).toBe('product')
  })

  it('W1 store filters countries and updates questions', () => {
    window.Work1 = {
      REGION_COUNTRIES: { '北美': ['美国', '加拿大'], '欧洲': ['德国', '法国'] },
    }
    const store = useWork1Store(pinia)
    store.hydrate({
      sbu: {
        name: '', category: '', stage: '', scope: '北美',
        countries: ['美国', '德国'], summary: '',
        threeQuestions: { customer: false, channel: false, brand: false },
        boundary: '', businessType: 'physical',
      },
    })

    store.setScope('欧洲')
    expect(store.data.sbu.countries).toEqual(['德国'])
    store.toggleCountry('法国')
    expect(store.data.sbu.countries).toEqual(['德国', '法国'])
    store.setQuestion('customer', true)
    expect(store.data.sbu.threeQuestions.customer).toBe(true)
  })

})
