import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import W1PersonaCard from '../src/workshops/w1/W1PersonaCard.vue'
import { installW1PersonasBridge } from '../src/bridges/w1-personas-bridge'
import { useWork1Store } from '../src/stores/work1'
import { pinia } from '../src/stores'

const emptySbu = () => ({
  name: '', category: '', stage: '', scope: '', countries: [], summary: '',
  threeQuestions: { customer: false, channel: false, brand: false },
  boundary: '', businessType: 'physical',
})

const emptyEnvironment = () => ({
  political: '', economic: '', social: '', technological: '', industry: '',
  competitors: [],
})

const persona = (overrides = {}) => ({
  id: 'p1', name: '', gender: '', age: '', occupation: '', income: '', region: '',
  values: [], painPoints: '', channels: [], quote: '', traits: '',
  ...overrides,
})

function hydratePersonas(personas, extra = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas,
    ...extra,
  }
  store.hydrate(slice)
  return { store, slice }
}

function mountCard(props = {}) {
  return mount(W1PersonaCard, {
    global: { plugins: [pinia] },
    props: { personaId: 'p1', index: 0, ...props },
  })
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.Interaction = undefined
  window.Work1 = undefined
  window.__gbw = undefined
})

describe('W1 persona store slice', () => {
  it('hydrates personas and writes through to the runtime array', () => {
    const { store, slice } = hydratePersonas([persona({ id: 'a' })])
    expect(store.data.personas).toHaveLength(1)

    store.setPersonaField('a', 'occupation', '品牌经理', 0)
    expect(slice.personas[0].occupation).toBe('品牌经理')

    slice.personas[0].region = '新加坡'
    expect(store.data.personas[0].region).toBe('新加坡')
  })

  it('heals a partial slice to an empty personas array', () => {
    const store = useWork1Store(pinia)
    store.hydrate({ sbu: emptySbu(), environment: emptyEnvironment() })
    expect(Array.isArray(store.data.personas)).toBe(true)
    expect(store.data.personas).toEqual([])
  })

  it('finds a persona by unique id, by index, and falls back on duplicates', () => {
    const { store } = hydratePersonas([
      persona({ id: 'a', name: 'P1' }),
      persona({ id: 'b', name: 'P2' }),
      persona({ id: 'd', name: 'P3' }),
      persona({ id: 'd', name: 'P4' }),
    ])

    expect(store.findPersona('b', 0).name).toBe('P2')
    expect(store.findPersona('', 1).name).toBe('P2')
    expect(store.findPersona('d', 3).name).toBe('P4')
    expect(store.findPersona('', 9)).toBe(null)
    expect(store.findPersona('missing')).toBe(null)
  })

  it('sets fields and tags through actions with autosave', () => {
    const { store } = hydratePersonas([persona({ id: 'a' })])

    expect(store.setPersonaField('a', 'age', '28-35', 0)).toBe(true)
    expect(store.data.personas[0].age).toBe('28-35')
    expect(window.autosave).toHaveBeenCalled()

    window.autosave.mockClear()
    expect(store.addPersonaTag('a', 'values', '  品质  ', 0)).toBe(true)
    expect(store.data.personas[0].values).toEqual(['品质'])
    expect(window.autosave).toHaveBeenCalled()

    window.autosave.mockClear()
    expect(store.addPersonaTag('a', 'values', '   ', 0)).toBe(false)
    expect(store.data.personas[0].values).toEqual(['品质'])
    expect(window.autosave).not.toHaveBeenCalled()
  })

  it('returns a stable tag proxy whose splice persists removal and undo', () => {
    const { store } = hydratePersonas([persona({ id: 'a', values: ['品质', '克制'] })])

    const first = store.personaTagList('a', 'values', 0)
    const second = store.personaTagList('a', 'values', 0)
    expect(first).toBe(second)
    expect(Array.isArray(first)).toBe(true)
    expect(first).toEqual(['品质', '克制'])

    window.autosave.mockClear()
    const removed = first.splice(0, 1)
    expect(removed).toEqual(['品质'])
    expect(store.data.personas[0].values).toEqual(['克制'])
    expect(window.autosave).toHaveBeenCalled()

    window.autosave.mockClear()
    first.splice(0, 0, '品质')
    expect(store.data.personas[0].values).toEqual(['品质', '克制'])
    expect(window.autosave).toHaveBeenCalled()
  })
})

describe('W1 persona card (Vue)', () => {
  it('renders the collapsed header, quote and actions', () => {
    hydratePersonas([
      persona({
        id: 'p1', name: 'P1', gender: '女', age: '28-35', occupation: '品牌经理',
        income: 'SGD 75k/年', region: '新加坡', painPoints: '送礼怕撞款',
        quote: '我想送一份不撞款的礼物', values: ['品质'], channels: ['小红书'],
      }),
    ])
    const wrapper = mountCard()

    expect(wrapper.find('.persona-card-name').text()).toBe('P1')
    expect(wrapper.find('.persona-card-role').text()).toBe('品牌经理')
    expect(wrapper.find('.persona-card-index').text()).toBe('画像 #01')
    expect(wrapper.find('.persona-card-quote').text()).toBe('我想送一份不撞款的礼物')

    const editor = wrapper.find('.persona-card-editor')
    expect(editor.isVisible()).toBe(false)

    expect(wrapper.findAll('.persona-action').map(button => button.text())).toEqual([
      '展开详情',
    ])
    expect(wrapper.find('.bin-delete').exists()).toBe(true)
    wrapper.unmount()
  })

  it('falls back to the neutral role and an empty-quote hint', () => {
    hydratePersonas([persona({ id: 'p1', occupation: '', quote: '' })])
    const wrapper = mountCard()

    expect(wrapper.find('.persona-card-role').text()).toBe('客户画像')
    const quote = wrapper.find('.persona-card-quote')
    expect(quote.classes()).toContain('is-empty')
    expect(quote.text()).toContain('展开详情补充')
    wrapper.unmount()
  })

  it('flags the missing MVO fields on the card and clears them live', async () => {
    hydratePersonas([persona({ id: 'p1' })])
    const wrapper = mountCard()
    expect(wrapper.find('.persona-card-todo').text()).toBe('待补全：痛点、价值观')

    // Adding a values tag clears the values half of the badge immediately.
    const tag = wrapper.find('[data-tag-key="values"] input')
    await tag.setValue('品质')
    await tag.trigger('keydown.enter')
    expect(wrapper.find('.persona-card-todo').text()).toBe('待补全：痛点')

    // A short pain text (<6 chars) still does not satisfy Work1.mvo.personas.
    await wrapper.find('[data-field="painPoints"]').setValue('大声发')
    expect(wrapper.find('.persona-card-todo').text()).toBe('待补全：痛点')

    await wrapper.find('[data-field="painPoints"]').setValue('说话大声影响睡眠质量')
    expect(wrapper.find('.persona-card-todo').exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows no todo badge for a complete persona', () => {
    hydratePersonas([persona({ id: 'p1', painPoints: '送礼怕撞款又怕太贵', values: ['品质'] })])
    const wrapper = mountCard()
    expect(wrapper.find('.persona-card-todo').exists()).toBe(false)
    wrapper.unmount()
  })

  it('expands and collapses the inline editor through the toggle', async () => {
    hydratePersonas([persona({ id: 'p1', occupation: '品牌经理' })])
    const wrapper = mountCard()
    const toggle = wrapper.find('.persona-card-toggle')

    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[true]])
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(toggle.text()).toBe('收起详情')
    expect(wrapper.find('.persona-card-editor').isVisible()).toBe(true)

    await toggle.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([[true], [false]])
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.text()).toBe('展开详情')
    wrapper.unmount()
  })

  it('writes a field edit through the store and bubbles input for the rail', async () => {
    const { store } = hydratePersonas([persona({ id: 'p1' })])
    const wrapper = mountCard()
    const seen = []
    wrapper.element.addEventListener('input', event => seen.push(event.target))

    const input = wrapper.find('[data-field="occupation"]')
    await input.setValue('产品经理')

    expect(store.data.personas[0].occupation).toBe('产品经理')
    expect(window.autosave).toHaveBeenCalled()
    expect(seen).toHaveLength(1)
    wrapper.unmount()
  })


  it('adds a tag on Enter, clears the input and dispatches change', async () => {
    const { store } = hydratePersonas([persona({ id: 'p1' })])
    const wrapper = mountCard()
    const changes = []
    // Only the proxy change dispatched from the card root counts; setValue may
    // also emit a native change from the input itself.
    wrapper.element.addEventListener('change', event => {
      if (event.target === wrapper.element) changes.push(event)
    })

    const input = wrapper.find('[data-tag-key="values"] input')
    await input.setValue('品质')
    await input.trigger('keydown.enter')

    expect(store.data.personas[0].values).toEqual(['品质'])
    expect(input.element.value).toBe('')
    expect(window.autosave).toHaveBeenCalled()
    expect(changes).toHaveLength(1)
    wrapper.unmount()
  })

  it('commits a typed tag on blur when the user never pressed Enter', async () => {
    const { store } = hydratePersonas([persona({ id: 'p1' })])
    const wrapper = mountCard()
    const changes = []
    wrapper.element.addEventListener('change', event => {
      if (event.target === wrapper.element) changes.push(event)
    })

    const input = wrapper.find('[data-tag-key="values"] input')
    await input.setValue('务实')
    await input.trigger('blur')

    expect(store.data.personas[0].values).toEqual(['务实'])
    expect(input.element.value).toBe('')
    expect(changes).toHaveLength(1)
    wrapper.unmount()
  })

  it('does not swallow IME Enter text — the composition commit stays and blur adds the tag', async () => {
    const { store } = hydratePersonas([persona({ id: 'p1' })])
    const wrapper = mountCard()

    const input = wrapper.find('[data-tag-key="values"] input')
    await input.setValue('品质')
    // Chinese IME: the first Enter commits the candidate with isComposing=true.
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    Object.defineProperty(enter, 'isComposing', { value: true })
    input.element.dispatchEvent(enter)

    expect(store.data.personas[0].values).toEqual([])
    expect(input.element.value).toBe('品质')

    await input.trigger('blur')
    expect(store.data.personas[0].values).toEqual(['品质'])
    expect(input.element.value).toBe('')
    wrapper.unmount()
  })

  it('removes a tag through Interaction.removeItem and supports undo', async () => {
    const { store } = hydratePersonas([persona({ id: 'p1', values: ['品质', '克制'] })])
    const calls = []
    window.Interaction = {
      deleteLabel: (_type, name) => `删除画像：${name}`,
      removeItem: vi.fn(async payload => {
        calls.push(payload)
        payload.list().splice(payload.index, 1)
        payload.onChange()
        return true
      }),
    }
    const wrapper = mountCard()
    const button = wrapper.find('[data-tag-key="values"] .chip-remove')
    await button.trigger('click')
    await flushPromises()

    expect(calls).toHaveLength(1)
    expect(calls[0].type).toBe('价值观')
    expect(calls[0].name).toBe('品质')
    expect(calls[0].trigger).toBe(button.element)
    expect(store.data.personas[0].values).toEqual(['克制'])
    expect(window.autosave).toHaveBeenCalled()

    // Interaction's undo path re-inserts the same item through the proxy.
    calls[0].list().splice(0, 0, '品质')
    calls[0].onChange()
    expect(store.data.personas[0].values).toEqual(['品质', '克制'])
    wrapper.unmount()
  })

  it('deletes through Work1.removePersona and labels via Interaction', async () => {
    hydratePersonas([persona({ id: 'p1', name: 'P1' })])
    const removePersona = vi.fn()
    window.Work1 = { removePersona }
    window.Interaction = {
      deleteLabel: (_type, name) => `删除画像：${name}`,
    }
    const wrapper = mountCard()
    const button = wrapper.find('.bin-delete')

    expect(button.attributes('aria-label')).toBe('删除画像：P1')
    await button.trigger('click')
    expect(removePersona).toHaveBeenCalledWith(0, button.element)
    wrapper.unmount()
  })

  it('uses the fallback delete label without Interaction', () => {
    hydratePersonas([persona({ id: 'p1', name: 'P1' })])
    const wrapper = mountCard()
    expect(wrapper.find('.bin-delete').attributes('aria-label')).toBe('删除画像：P1')
    wrapper.unmount()
  })
})

describe('W1 personas bridge integration', () => {
  it('mounts one card per persona, expands the host, and replaces on rerender', async () => {
    const personas = [
      persona({ id: 'a', name: 'P1' }),
      persona({ id: 'b', name: 'P2' }),
      persona({ id: 'c', name: 'P3' }),
    ]
    const state = {
      work1: { sbu: emptySbu(), environment: emptyEnvironment(), personas },
    }
    window.__gbw = { getState: () => state }

    const sec = document.createElement('div')
    sec.innerHTML = '<div class="plate"><div id="personaList"></div></div>'
    window.Work1 = {
      render: {
        personas(section) {
          const list = section.querySelector('#personaList')
          personas.forEach((p, index) => {
            list.appendChild(window.Work1.personaCard(p, index))
          })
        },
      },
    }

    installW1PersonasBridge()
    window.Work1.render.personas(sec)

    const cells = Array.from(sec.querySelectorAll('.w1-persona-cell'))
    expect(cells).toHaveLength(3)
    expect(cells.map(cell => cell.className)).toEqual([
      'w1-persona-cell',
      'w1-persona-cell',
      'w1-persona-cell',
    ])
    expect(sec.querySelectorAll('.persona-card')).toHaveLength(3)

    const firstToggle = cells[0].querySelector('.persona-card-toggle')
    firstToggle.click()
    await flushPromises()
    expect(cells[0].classList.contains('is-open')).toBe(true)
    expect(sec.querySelector('#personaList').classList.contains('has-open')).toBe(true)

    window.Work1.render.personas(sec)
    expect(sec.querySelectorAll('.w1-persona-cell')).toHaveLength(3)
    expect(sec.querySelectorAll('.persona-card')).toHaveLength(3)

    delete window.Work1
    delete window.__gbw
  })
})