import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import W1PersonasStep from '../src/workshops/w1/W1PersonasStep.vue'
import { installW1PersonasBridge } from '../src/bridges/w1-personas-bridge'
import { pinia } from '../src/stores'
import { useWork1Store } from '../src/stores/work1'

const persona = (id, name = '') => ({
  id,
  name,
  gender: '',
  age: '',
  occupation: '',
  income: '',
  region: '',
  values: [],
  painPoints: '',
  channels: [],
  quote: '',
  traits: '',
})

const scenario = (id, name = '') => ({
  id,
  name,
  personaIds: [],
  benefits: { usage: '', service: '', staff: '', image: '' },
  costs: { monetary: '', time: '', energy: '', psychic: '' },
  anchor: '',
  decisiveGap: '',
})

function hydrate(slice = {}) {
  const store = useWork1Store(pinia)
  store.hydrate({
    sbu: {
      name: '品牌 A',
      category: '消费品',
      stage: '',
      scope: '',
      countries: [],
      summary: '',
      threeQuestions: { customer: false, channel: false, brand: false },
      boundary: '',
      businessType: 'physical',
    },
    environment: { competitors: [] },
    personas: [persona('p1'), persona('p2')],
    scenarios: [scenario('s1', '自用')],
    ...slice,
  })
  return store
}

describe('W1PersonasStep Vue slice', () => {
  beforeEach(() => {
    window.autosave = vi.fn()
    window.Interaction = {
      deleteLabel: (_type, name) => `删除场景：${name || '未命名'}`,
    }
    window.Work1 = {
      openPersonaGenerator: vi.fn(),
      removeScenario: vi.fn(),
      removePersona: vi.fn(),
    }
  })

  it('renders scenarios, association checks, and persona cards from the store', () => {
    hydrate()
    const wrapper = mount(W1PersonasStep, { global: { plugins: [pinia] } })

    expect(wrapper.find('.persona-generate-btn').text()).toContain('一键生成使用场景和用户画像')
    expect(wrapper.findAll('.scenario-card')).toHaveLength(1)
    expect(wrapper.findAll('#personaList .w1-persona-cell')).toHaveLength(2)
    expect(wrapper.findAll('.scenario-personas input[type="checkbox"]')).toHaveLength(2)
    wrapper.unmount()
  })

  it('writes scenario fields and persona associations through store actions', async () => {
    const store = hydrate()
    const wrapper = mount(W1PersonasStep, { global: { plugins: [pinia] } })
    const rootChange = vi.fn()
    wrapper.element.addEventListener('change', rootChange)

    await wrapper.find('.scenario-name').setValue('送礼')
    expect(store.data.scenarios[0].name).toBe('送礼')
    expect(window.autosave).toHaveBeenCalled()

    await wrapper.find('.scenario-benefits textarea').setValue('送礼体面')
    expect(store.data.scenarios[0].benefits.usage).toBe('送礼体面')

    await wrapper.findAll('.scenario-personas input')[1].setValue(true)
    expect(store.data.scenarios[0].personaIds).toEqual(['p2'])
    expect(rootChange).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('adds scenes and personas and delegates AI and deletion services', async () => {
    const store = hydrate()
    const wrapper = mount(W1PersonasStep, { global: { plugins: [pinia] } })
    const rootChange = vi.fn()
    wrapper.element.addEventListener('change', rootChange)

    await wrapper.find('.scenario-add').trigger('click')
    expect(store.data.scenarios).toHaveLength(2)
    expect(rootChange).toHaveBeenCalled()

    await wrapper.find('.persona-add-btn').trigger('click')
    expect(store.data.personas).toHaveLength(3)
    expect(rootChange).toHaveBeenCalled()

    // The newly created persona card opens by default so the user can start
    // filling it without an extra expand click.
    const cells = wrapper.findAll('#personaList .w1-persona-cell')
    expect(cells[2].classes()).toContain('is-open')
    expect(wrapper.findAll('.persona-card-toggle')[2].text()).toBe('收起详情')
    expect(cells[2].find('.persona-card-editor').isVisible()).toBe(true)

    await wrapper.find('.persona-generate-btn').trigger('click')
    expect(window.Work1.openPersonaGenerator).toHaveBeenCalledTimes(1)

    await wrapper.find('.scenario-remove').trigger('click')
    expect(window.Work1.removeScenario).toHaveBeenCalledWith(0, expect.any(HTMLElement))
    wrapper.unmount()
  })

  it('bridge replaces the runtime personas render and appends one Vue root to the plate', async () => {
    const state = {
      work1: {
        sbu: { name: '', category: '', stage: '', scope: '', countries: [], summary: '', threeQuestions: {}, boundary: '', businessType: 'physical' },
        environment: { competitors: [] },
        personas: [persona('p1')],
        scenarios: [scenario('s1', '自用')],
      },
    }
    window.__gbw = { getState: () => state }
    const sec = document.createElement('div')
    sec.innerHTML = '<div class="plate"></div>'
    window.Work1.render = { personas: vi.fn() }

    installW1PersonasBridge()
    window.Work1.render.personas(sec)
    await flushPromises()

    expect(window.Work1.render.__runtimePersonas).toBeTypeOf('function')
    expect(window.Work1.render.__runtimePersonas).not.toHaveBeenCalled()
    expect(sec.querySelector('.plate .w1-personas-step')).not.toBeNull()
    expect(sec.querySelectorAll('.scenario-card')).toHaveLength(1)
  })
})
