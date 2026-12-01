import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import W1SurveyRun from '../src/workshops/w1/W1SurveyRun.vue'
import { useWork1Store } from '../src/stores/work1'
import { pinia } from '../src/stores'

const emptySbu = () => ({
  name: '', category: '', stage: '', scope: '', countries: [], summary: '',
  threeQuestions: { customer: false, channel: false, brand: false },
  boundary: '', businessType: 'physical',
})

const emptyEnvironment = () => ({
  political: '', economic: '', social: '', technological: '', industry: '',
  competitors: [], ourCapabilities: {},
})

const surveySlice = overrides => ({
  questions: [],
  responses: [],
  n: 2,
  status: 'idle',
  mode: 'api',
  useFewShot: true,
  useRag: false,
  ragContext: '',
  progress: { done: 0, total: 0 },
  error: null,
  _doneKeys: [],
  ...overrides,
})

function hydrateSurvey(overrides = {}) {
  const store = useWork1Store(pinia)
  const slice = {
    sbu: emptySbu(),
    environment: emptyEnvironment(),
    personas: overrides.personas || [
      { id: 'p1', name: 'P1', values: [], painPoints: '痛' },
      { id: 'p2', name: 'P2', values: [], painPoints: '痛' },
    ],
    metrics: { dimensions: [] },
    survey: surveySlice(overrides.survey || {}),
    ...(overrides.extra || {}),
  }
  store.hydrate(slice)
  return { store, slice }
}

function mountRun() {
  return mount(W1SurveyRun, { global: { plugins: [pinia] }, attachTo: document.body })
}

beforeEach(() => {
  window.autosave = vi.fn()
  window.Work1 = {
    runSurvey: vi.fn(),
    analyzeResponses: vi.fn(),
    clearResponses: vi.fn(),
  }
  document.body.innerHTML = ''
})

describe('W1 survey run store actions', () => {
  it('sets the density tier, rejecting unknown tiers', () => {
    const { store, slice } = hydrateSurvey()

    expect(store.setSurveyTier(4)).toBe(true)
    expect(slice.survey.n).toBe(4)
    expect(store.setSurveyTier(3)).toBe(false)
    expect(slice.survey.n).toBe(4)
    expect(window.autosave).toHaveBeenCalled()
  })

  it('sets the few-shot flag and the RAG context', () => {
    const { store, slice } = hydrateSurvey()

    expect(store.setSurveyFewShot(false)).toBe(true)
    expect(slice.survey.useFewShot).toBe(false)

    expect(store.setSurveyRagContext('行业资料')).toBe(true)
    expect(slice.survey.ragContext).toBe('行业资料')
  })

  it('bumps a revision for runtime run progress', () => {
    const { store } = hydrateSurvey()
    expect(store.surveyRevision).toBe(0)
    store.bumpSurveyRevision()
    expect(store.surveyRevision).toBe(1)
  })
})

describe('W1 survey run module (Vue)', () => {
  it('renders the three density tabs with the active tier and its detail', () => {
    hydrateSurvey({ survey: { n: 2 } })
    const wrapper = mountRun()

    const tabs = wrapper.findAll('.survey-tier-tab')
    expect(tabs.map(node => node.text().replace('推荐', '').trim())).toEqual(['少量', '标准', '丰富'])
    expect(tabs[1].attributes('aria-checked')).toBe('true')
    expect(tabs[0].getAttribute?.('aria-checked') ?? tabs[0].attributes('aria-checked')).toBe('false')

    const detail = wrapper.find('.survey-tier-detail').text()
    expect(detail).toContain('约 20–40 秒')
    expect(detail).toContain('共 4 份') // 2 personas × n=2

    expect(wrapper.find('.survey-run-note').text()).toContain('客户画像数（2）')
    wrapper.unmount()
  })

  it('switches the tier through the store and bubbles change', async () => {
    const { store } = hydrateSurvey()
    const wrapper = mountRun()
    const changes = []
    wrapper.element.addEventListener('change', event => changes.push(event))

    await wrapper.findAll('.survey-tier-tab')[0].trigger('click')
    expect(store.data.survey.n).toBe(1)
    expect(wrapper.findAll('.survey-tier-tab')[0].attributes('aria-checked')).toBe('true')
    expect(changes).toHaveLength(1)
    wrapper.unmount()
  })

  it('wires the few-shot checkbox and keeps the RAG area upload-only', async () => {
    const { store } = hydrateSurvey()
    const wrapper = mountRun()

    const checkbox = wrapper.find('.survey-check input')
    expect(checkbox.element.checked).toBe(true)
    await checkbox.setValue(false)
    expect(store.data.survey.useFewShot).toBe(false)

    // RAG is upload-only: no editable input box, just the upload control.
    expect(wrapper.find('.survey-rag textarea').exists()).toBe(false)
    expect(wrapper.find('.survey-rag input[type="file"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('loads an uploaded markdown file into the RAG context and clears it', async () => {
    const { store } = hydrateSurvey()
    class SyncFileReader {
      readAsText(file) {
        this.result = file.__text
        this.onload?.()
      }
    }
    vi.stubGlobal('FileReader', SyncFileReader)

    const wrapper = mountRun()
    const input = wrapper.find('.survey-file-input')
    Object.defineProperty(input.element, 'files', {
      value: [{ name: 'industry.md', __text: '行业资料正文' }],
      configurable: true,
    })
    await input.trigger('change')

    expect(store.data.survey.ragContext).toBe('行业资料正文')
    expect(wrapper.find('.survey-rag-file').text()).toContain('industry.md')

    await wrapper.find('.survey-rag-clear').trigger('click')
    expect(store.data.survey.ragContext).toBe('')
    expect(wrapper.find('.survey-rag-file').exists()).toBe(false)

    vi.unstubAllGlobals()
    wrapper.unmount()
  })

  it('truncates an oversized upload and warns about the prompt cost', async () => {
    const { store } = hydrateSurvey()
    window.showToast = vi.fn()
    class SyncFileReader {
      readAsText(file) {
        this.result = file.__text
        this.onload?.()
      }
    }
    vi.stubGlobal('FileReader', SyncFileReader)

    const wrapper = mountRun()
    const input = wrapper.find('.survey-file-input')
    Object.defineProperty(input.element, 'files', {
      value: [{ name: 'big.md', __text: 'x'.repeat(13000) }],
      configurable: true,
    })
    await input.trigger('change')

    expect(store.data.survey.ragContext.length).toBe(12000)
    expect(window.showToast).toHaveBeenCalled()

    vi.unstubAllGlobals()
    delete window.showToast
    wrapper.unmount()
  })

  it('re-attaches a running survey task to the fresh button on mount', () => {
    window.Runner = { current: { id: 'work1-survey' }, attachButton: vi.fn() }
    hydrateSurvey()
    const wrapper = mountRun()
    expect(window.Runner.attachButton).toHaveBeenCalledWith(wrapper.find('.survey-run-btn').element)
    wrapper.unmount()
    delete window.Runner
  })

  it('shows live status/progress from runtime raw writes after a revision bump', async () => {
    const { store, slice } = hydrateSurvey({ survey: { status: 'running', progress: { done: 0, total: 12 } } })
    const wrapper = mountRun()
    expect(wrapper.find('.survey-status').text()).toBe('进行中 0/12')

    slice.survey.status = 'running'
    slice.survey.progress = { done: 3, total: 12 }
    store.bumpSurveyRevision()
    await nextTick()

    expect(wrapper.find('.survey-status').text()).toBe('进行中 3/12')
    expect(wrapper.find('.survey-progress-fill').attributes('style')).toContain('scaleX(0.25)')
    wrapper.unmount()
  })

  it('renders the done status with the response count', () => {
    hydrateSurvey({ survey: { status: 'done', responses: [{ personaId: 'p1', answers: [] }] } })
    const wrapper = mountRun()
    expect(wrapper.find('.survey-status').text()).toBe('完成 · 共 1 份回答')
    wrapper.unmount()
  })

  it('uses the resume label when paused', () => {
    hydrateSurvey({ survey: { status: 'paused' } })
    const wrapper = mountRun()
    expect(wrapper.find('.survey-run-btn').text()).toBe('补全合成调研')
    wrapper.unmount()
  })

  it('delegates run/analyze/clear to the runtime services', async () => {
    hydrateSurvey()
    const wrapper = mountRun()

    const runBtn = wrapper.find('.survey-run-btn')
    await runBtn.trigger('click')
    expect(window.Work1.runSurvey).toHaveBeenCalledWith(runBtn.element)

    await wrapper.findAll('.survey-btn').find(node => node.text() === '重新分析').trigger('click')
    expect(window.Work1.analyzeResponses).toHaveBeenCalled()

    const clear = wrapper.findAll('.survey-btn').find(node => node.text() === '清空回答')
    await clear.trigger('click')
    expect(window.Work1.clearResponses).toHaveBeenCalledWith(clear.element)
    wrapper.unmount()
  })
})

describe('W1 survey hover contract', () => {
  it('gives the blue check-square a visible hover ring without replacing the native input', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/survey-run.css'),
      'utf8',
    )

    expect(css).toMatch(/\.survey-check:hover input\[type="checkbox"\]\s*\{/)
    expect(css).toMatch(/box-shadow:\s*0 0 0 3px var\(--color-input-focus-soft/)
  })

  it('keeps hover visible on density tabs and warning actions', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/survey-run.css'),
      'utf8',
    )

    expect(css).toMatch(/button\.survey-tier-tab:hover\s*\{[^}]*color:\s*var\(--color-ink\)/s)
    expect(css).toMatch(/button\.survey-btn--danger:hover\s*\{[^}]*border-color:\s*var\(--color-warn\)[^}]*background:\s*var\(--color-paper-2\)/s)
  })
})
