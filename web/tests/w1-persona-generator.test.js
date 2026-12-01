import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import W1PersonaGenerator from '../src/workshops/w1/W1PersonaGenerator.vue'
import { pinia } from '../src/stores'
import { useWork1Store } from '../src/stores/work1'

function hydrateGenerator() {
  const store = useWork1Store(pinia)
  store.hydrate({
    sbu: {
      name: '豆芽妈妈',
      category: '母婴',
      stage: '',
      scope: '国内',
      countries: [],
      summary: '面向新手妈妈的成分透明洗护',
      threeQuestions: { customer: false, channel: false, brand: false },
      boundary: '',
      businessType: 'physical',
    },
    environment: { competitors: [], industry: '母婴洗护' },
    personas: [],
    scenarios: [],
  })
  return store
}

describe('W1PersonaGenerator Vue slice', () => {
  beforeEach(() => {
    sessionStorage.clear()
    document.body.innerHTML = ''
    window.autosave = vi.fn()
    window.showToast = vi.fn()
    window.Interaction = {
      deleteLabel: (_type, name) => `删除画像：${name || ''}`,
    }
    window.Work1 = {
      _ctx: (_container, _needs, buildPrompt) => buildPrompt,
      rerender: vi.fn(),
      clearAdoptedPersonas: vi.fn(async () => true),
    }
  })

  it('runs generation, previews editable results, and adopts the version into Pinia', async () => {
    const store = hydrateGenerator()
    const wrapper = mount(W1PersonaGenerator, { global: { plugins: [pinia] }, attachTo: document.body })
    const result = {
      personas: [{
        name: 'P1',
        gender: '女',
        age: '28-35',
        occupation: '品牌经理',
        values: ['品质'],
        painPoints: '怕成分不透明',
        channels: ['小红书'],
        quote: '我想看得懂成分',
      }],
      scenarios: [{
        name: '自用',
        personaNames: ['P1'],
        benefits: { usage: '温和清洁' },
        costs: { monetary: '中端价格' },
        anchor: '成分可信',
        decisiveGap: '信任——看不懂配方',
      }],
    }
    window.API = {
      aiButton: vi.fn(options => options.onResult(result, '', 'api')),
    }

    window.dispatchEvent(new CustomEvent('gbw:w1-persona-generator-open'))
    await nextTick()
    expect(wrapper.find('.pd-modal').exists()).toBe(true)
    expect(wrapper.find('.pd-input').element.value).toContain('成分透明')

    await wrapper.find('.pd-actions .primary').trigger('click')
    await nextTick()
    await nextTick()
    expect(window.API.aiButton).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.pd-title').text()).toContain('生成结果预览')

    await wrapper.find('.pd-name').setValue('P1 新手妈妈')
    await wrapper.find('.pd-modal--wide .pd-actions .primary').trigger('click')
    await nextTick()

    expect(store.data.personas).toHaveLength(1)
    expect(store.data.personas[0].name).toBe('P1 新手妈妈')
    expect(store.data.scenarios[0].personaIds).toEqual([store.data.personas[0].id])
    expect(store.data.scenarios[0].benefits.usage).toBe('温和清洁')
    expect(window.Work1.rerender).toHaveBeenCalledWith('personas')
    expect(wrapper.find('.pd-drawer').exists()).toBe(true)
    expect(wrapper.find('.pd-drawer').text()).toContain('P1 新手妈妈')
    wrapper.unmount()
  })

  it('restores an unadopted session draft directly into preview', async () => {
    hydrateGenerator()
    sessionStorage.setItem('w1.personaDraft', JSON.stringify({
      product: '留存的草稿',
      audience: '新手妈妈',
      lastResult: {
        personas: [{ name: 'P1', values: [], channels: [] }],
        scenarios: [{ name: '复购', personaNames: ['P1'], benefits: {}, costs: {} }],
        source: 'api',
      },
    }))
    const wrapper = mount(W1PersonaGenerator, { global: { plugins: [pinia] }, attachTo: document.body })

    window.dispatchEvent(new CustomEvent('gbw:w1-persona-generator-open'))
    await nextTick()
    expect(wrapper.find('.pd-title').text()).toContain('生成结果预览')
    expect(wrapper.find('.pd-scenario-name').element.value).toBe('复购')
    wrapper.unmount()
  })
})
