import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

/* W1 migration store. During the incremental migration the runtime `state`
   object remains the persistence source; this store wraps the same work1
   slice reactively and exposes explicit actions for migrated steps.
   Nested objects assigned by hydrate are the live runtime objects, so every
   action below writes through to `state.work1` before autosave(). */
const emptySbu = () => ({
  name: '', category: '', stage: '', scope: '', countries: [], summary: '',
  threeQuestions: { customer: false, channel: false, brand: false },
  boundary: '', businessType: 'product',
})

const BUSINESS_TYPES = ['product', 'service', 'platform', 'content']
const LEGACY_BUSINESS_TYPES = { physical: 'product', hybrid: 'service' }
function normalizeBusinessType(value) {
  const next = LEGACY_BUSINESS_TYPES[value] || value
  return BUSINESS_TYPES.includes(next) ? next : 'product'
}

const emptyBasicRow = () => ({ actual: '', target: '', source: '' })
const emptyBasics = () => ({
  scale: emptyBasicRow(), scope: emptyBasicRow(), products: emptyBasicRow(),
  customers: emptyBasicRow(), supply: emptyBasicRow(),
  performance: { share: emptyBasicRow(), roi: emptyBasicRow(), growth: emptyBasicRow() },
})
const emptyCapabilities = () => ({
  delivery: '', core: '', brand: '', customer: '', compliance: '',
  defensive: '', critical: '', structural: '',
  smileCurve: '', _vcSig: '', trends: '',
})
const emptyEnvironment = () => ({
  political: '', economic: '', social: '', technological: '',
  industry: '', basics: emptyBasics(), competitors: [], ourCapabilities: emptyCapabilities(),
})

const emptyScenario = () => ({
  id: newId('sc'),
  name: '',
  personaIds: [],
  benefits: { usage: '', service: '', staff: '', image: '' },
  costs: { monetary: '', time: '', energy: '', psychic: '' },
  anchor: '',
  decisiveGap: '',
})

const emptyMetrics = () => ({ dimensions: [], disclaimerAcknowledged: false, _aiGenerated: false })
const emptyAnalysis = () => ({ likertStats: {}, openThemes: [], indicatorMeans: [], insights: '' })
const VALUE_DIM_KEYS = ['functional', 'emotional', 'social', 'epistemic', 'conditional']
const VALUE_TEXT_KEYS = ['chosenFunctional', 'chosenEmotional', 'chosenSocial', 'rationale']
const emptyValues = () => ({
  functional: [], emotional: [], social: [], epistemic: [], conditional: [],
  chosenFunctional: '', chosenEmotional: '', chosenSocial: '', rationale: '',
})

/* AI drafts sometimes return [{value,evidence,priority}] while the editors
   expect string[]; coerce on hydrate + on draft, keeping only non-empty. */
const coerceValueList = list => (Array.isArray(list) ? list : [])
  .map(item => (typeof item === 'string' ? item : (item && item.value) ? item.value : ''))
  .filter(Boolean)

function normalizeValues(values) {
  if (!isObject(values)) return emptyValues()
  VALUE_DIM_KEYS.forEach(key => { values[key] = coerceValueList(values[key]) })
  VALUE_TEXT_KEYS.forEach(key => { if (typeof values[key] !== 'string') values[key] = '' })
  return values
}

const REC_TEXT_KEYS = ['short', 'mid', 'long']
const emptyRecommendations = () => ({ short: '', mid: '', long: '', risks: [], _aiGenerated: false })

function normalizeRecommendations(rec) {
  if (!isObject(rec)) return emptyRecommendations()
  REC_TEXT_KEYS.forEach(key => { if (typeof rec[key] !== 'string') rec[key] = '' })
  rec.risks = (Array.isArray(rec.risks) ? rec.risks : [])
    .map(item => String(item == null ? '' : item))
    .filter(item => item.trim())
  if (typeof rec._aiGenerated !== 'boolean') rec._aiGenerated = false
  return rec
}

const CAP_OLD_TO_NEW = { manufacturing: 'delivery', technology: 'core', channel: 'customer' }
const PEST_KEYS = ['political', 'economic', 'social', 'technological']
const BASIC_KEYS = ['scale', 'scope', 'products', 'customers', 'supply']
const PERFORMANCE_KEYS = ['share', 'roi', 'growth']

const newCompetitorId = () => 'c_' + Math.random().toString(36).slice(2, 10)
const newId = prefix => prefix + '_' + Math.random().toString(36).slice(2, 10)
const newMetricId = newId
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)

/* Runtime Work1.render.metrics healed imported/old metrics on every render
   (string secondaries → objects, forecast → selfScore, target dropped). The
   Vue slice owns that migration now; idempotent and in place. */
function normalizeMetrics(metrics) {
  if (!Array.isArray(metrics.dimensions)) metrics.dimensions = []
  metrics.dimensions.forEach(dim => {
    if (!isObject(dim)) return
    if (!Array.isArray(dim.secondaries)) dim.secondaries = []
    dim.secondaries = dim.secondaries.map(secondary => {
      if (isObject(secondary)) {
        const out = { selfScore: null, actual: null, measure: '', ...secondary }
        if (secondary.forecast != null && out.selfScore == null) out.selfScore = secondary.forecast
        delete out.target
        delete out.forecast
        return out
      }
      return { id: newMetricId('s'), name: String(secondary == null ? '' : secondary), selfScore: null, actual: null, measure: '' }
    })
  })
  return metrics
}

/* Core migrations from Work1.render.environment. Idempotent and
   in place so the store and the runtime state keep sharing the same objects. */
function normalizeEnvironment(env) {
  let changed = false
  if (typeof env.competitors === 'string') {
    env._runtimeCompetitors = env.competitors
    env.competitors = []
    changed = true
  }
  if (!Array.isArray(env.competitors)) { env.competitors = []; changed = true }

  if (!isObject(env.basics)) { env.basics = emptyBasics(); changed = true }
  BASIC_KEYS.forEach(key => {
    if (!isObject(env.basics[key])) { env.basics[key] = emptyBasicRow(); changed = true }
  })
  if (!isObject(env.basics.performance)) {
    env.basics.performance = { share: emptyBasicRow(), roi: emptyBasicRow(), growth: emptyBasicRow() }
    changed = true
  }
  PERFORMANCE_KEYS.forEach(key => {
    if (!isObject(env.basics.performance[key])) {
      env.basics.performance[key] = emptyBasicRow()
      changed = true
    }
  })

  if (!isObject(env.ourCapabilities)) {
    env.ourCapabilities = emptyCapabilities()
    changed = true
  }
  const cap = env.ourCapabilities
  Object.keys(CAP_OLD_TO_NEW).forEach(oldKey => {
    if (cap[oldKey]) {
      if (!cap[CAP_OLD_TO_NEW[oldKey]]) cap[CAP_OLD_TO_NEW[oldKey]] = cap[oldKey]
      delete cap[oldKey]
      changed = true
    } else if (oldKey in cap) {
      delete cap[oldKey]
      changed = true
    }
  })
  if (isObject(env.edges)) {
    Object.keys(CAP_OLD_TO_NEW).forEach(oldKey => {
      if (env.edges[oldKey] && !cap[CAP_OLD_TO_NEW[oldKey]]) {
        cap[CAP_OLD_TO_NEW[oldKey]] = env.edges[oldKey]
        changed = true
      }
    })
    ;['brand', 'compliance', 'defensive', 'critical', 'structural', 'smileCurve'].forEach(key => {
      if (env.edges[key] && !cap[key]) { cap[key] = env.edges[key]; changed = true }
    })
  }
  if (typeof env.edgesText === 'string' && env.edgesText.trim()) {
    const parsed = parseOldEdgesText(env.edgesText)
    Object.keys(parsed).forEach(key => {
      if (!cap[key]) { cap[key] = parsed[key]; changed = true }
    })
  }
  if (env.trends && !cap.trends) { cap.trends = env.trends; changed = true }
  return changed
}

function parseOldEdgesText(text) {
  const out = {}
  const map = {
    '制造': 'delivery', '技术': 'core', '品牌': 'brand', '渠道': 'customer', '合规': 'compliance',
    '防御性优势': 'defensive', '关键劣势': 'critical', '结构性劣势': 'structural',
    '微笑曲线收口': 'smileCurve', '关键趋势': 'trends',
  }
  const re = /【([^】]+)】([\s\S]*?)(?=【|$)/g
  let match
  while ((match = re.exec(text)) !== null) {
    const key = map[match[1].trim()]
    if (key && !out[key]) out[key] = match[2].trim()
  }
  return out
}

export const useWork1Store = defineStore('work1', () => {
  const data = reactive({ sbu: emptySbu(), environment: emptyEnvironment(), personas: [], metrics: emptyMetrics() })
  let competitorProxy = null
  const personaTagProxies = new Map()
  const valuesTagProxies = new Map()
  let riskProxy = null
  // The live runtime state.work1 object; top-level replacements (personas,
  // scenarios arrays) must be written here as well, not only on the reactive
  // facade, or autosave/runtime services keep seeing the old values.
  let liveSlice = null
  // Runtime Work1.runSurvey mutates the raw survey object (status/progress) and
  // calls refreshDynamic; the bridge bumps this so the Vue run module re-reads
  // those raw writes without replacing the shared survey object.
  const surveyRevision = ref(0)

  function hydrate(slice) {
    const next = slice || {}
    liveSlice = slice || null
    Object.keys(data).forEach(key => { if (!(key in next)) delete data[key] })
    Object.assign(data, next)

    if (!data.sbu) {
      data.sbu = emptySbu()
      if (slice) slice.sbu = data.sbu
    }
    if (!data.sbu.threeQuestions) data.sbu.threeQuestions = { customer: false, channel: false, brand: false }
    if (!Array.isArray(data.sbu.countries)) data.sbu.countries = []
    data.sbu.businessType = normalizeBusinessType(data.sbu.businessType)

    if (!isObject(data.environment)) {
      data.environment = emptyEnvironment()
      if (slice) slice.environment = data.environment
    }
    normalizeEnvironment(data.environment)

    if (!Array.isArray(data.personas)) {
      data.personas = []
      if (slice) slice.personas = data.personas
    }
    if (!Array.isArray(data.scenarios)) {
      data.scenarios = []
      if (slice) slice.scenarios = data.scenarios
    } else {
      data.scenarios = data.scenarios.map(item => {
        const scenario = isObject(item) ? item : {}
        if (!scenario.id) scenario.id = newId('sc')
        scenario.name = String(scenario.name || '')
        scenario.personaIds = Array.isArray(scenario.personaIds) ? scenario.personaIds : []
        scenario.benefits = { usage: '', service: '', staff: '', image: '', ...(isObject(scenario.benefits) ? scenario.benefits : {}) }
        scenario.costs = { monetary: '', time: '', energy: '', psychic: '', ...(isObject(scenario.costs) ? scenario.costs : {}) }
        scenario.anchor = String(scenario.anchor || '')
        scenario.decisiveGap = String(scenario.decisiveGap || '')
        return scenario
      })
      if (slice) slice.scenarios = data.scenarios
    }

    if (!isObject(data.metrics)) {
      data.metrics = emptyMetrics()
      if (slice) slice.metrics = data.metrics
    } else {
      normalizeMetrics(data.metrics)
    }

    if (!isObject(data.analysis)) {
      data.analysis = emptyAnalysis()
      if (slice) slice.analysis = data.analysis
    } else {
      if (!isObject(data.analysis.likertStats)) data.analysis.likertStats = {}
      if (!Array.isArray(data.analysis.openThemes)) data.analysis.openThemes = []
      if (!Array.isArray(data.analysis.indicatorMeans)) data.analysis.indicatorMeans = []
      if (typeof data.analysis.insights !== 'string') data.analysis.insights = ''
    }

    if (!isObject(data.values)) {
      data.values = emptyValues()
      if (slice) slice.values = data.values
    } else {
      normalizeValues(data.values)
    }

    if (!isObject(data.recommendations)) {
      data.recommendations = emptyRecommendations()
      if (slice) slice.recommendations = data.recommendations
    } else {
      normalizeRecommendations(data.recommendations)
    }
  }

  function save() {
    if (typeof window.autosave === 'function') window.autosave()
  }

  function updateSummary() {
    if (window.App && typeof window.App.updateSummary === 'function') window.App.updateSummary()
  }

  /* ---------- SBU ---------- */

  function setField(key, value) {
    data.sbu[key] = value
    save()
    if (key === 'name' || key === 'category') updateSummary()
  }

  function setStage(value) {
    data.sbu.stage = value
    save()
  }

  function setScope(value) {
    const regions = window.Work1?.REGION_COUNTRIES || {}
    data.sbu.scope = value
    const list = regions[value]
    if (!list || value === '全球' || value === '国内') {
      data.sbu.countries = []
    } else {
      data.sbu.countries = (data.sbu.countries || []).filter(c => list.includes(c))
    }
    save()
  }

  function toggleCountry(country) {
    const list = data.sbu.countries = data.sbu.countries || []
    const index = list.indexOf(country)
    if (index >= 0) list.splice(index, 1)
    else list.push(country)
    save()
  }

  function setBusinessType(value) {
    data.sbu.businessType = normalizeBusinessType(value)
    save()
  }

  function setQuestion(key, value) {
    data.sbu.threeQuestions = data.sbu.threeQuestions || {}
    data.sbu.threeQuestions[key] = !!value
    save()
  }

  /* ---------- Environment ---------- */

  function env() { return data.environment }

  function setEnvField(key, value) {
    data.environment[key] = value
    save()
  }

  function basicsRow(key) {
    const basics = data.environment.basics
    if (key.startsWith('performance.')) return basics.performance[key.split('.')[1]]
    return basics[key]
  }

  function setBasicsValue(key, field, value) {
    const row = basicsRow(key)
    if (!row) return
    row[field] = value
    save()
  }

  function setCapability(key, value) {
    if (!data.environment.ourCapabilities) data.environment.ourCapabilities = emptyCapabilities()
    data.environment.ourCapabilities[key] = value
    save()
  }

  function setCompetitorField(index, key, value) {
    const item = data.environment.competitors[index]
    if (!item) return
    item[key] = value
    save()
  }

  function addCompetitor() {
    data.environment.competitors.push({
      id: newCompetitorId(), name: '', price: '', strengths: '', weaknesses: '', position: '',
    })
    save()
    return data.environment.competitors.length - 1
  }

  function afterEnvironmentRemoval() {
    save()
    if (window.App) {
      if (window.App.currentWork === 1 && typeof window.App.renderSubtabs === 'function') window.App.renderSubtabs(1)
      if (typeof window.App.updateSummary === 'function') window.App.updateSummary()
    }
  }

  /* Interaction.removeItem needs a live array it can splice; expose a stable
     proxy that routes splice() through the store so removal and undo both
     stay inside Pinia actions. */
  function competitorList() {
    if (competitorProxy) return competitorProxy
    competitorProxy = new Proxy([], {
      get(_target, prop) {
        const items = data.environment?.competitors || []
        if (prop === 'splice') {
          return (...args) => {
            const removed = items.splice(...args)
            save()
            return removed
          }
        }
        const value = items[prop]
        return typeof value === 'function' ? value.bind(items) : value
      },
      set(_target, prop, value) {
        const items = data.environment?.competitors || []
        items[prop] = value
        return true
      },
      has(_target, prop) {
        return prop in (data.environment?.competitors || [])
      },
      ownKeys() {
        return Reflect.ownKeys(data.environment?.competitors || [])
      },
      getOwnPropertyDescriptor(_target, prop) {
        return Object.getOwnPropertyDescriptor(data.environment?.competitors || [], prop)
      },
    })
    return competitorProxy
  }

  /* AI draft result: only fill blanks, as the runtime environment step did. */
  function applyEnvironmentDraft(result) {
    if (!result) return false
    const d = data.environment
    let changed = false

    PEST_KEYS.concat(['industry']).forEach(key => {
      if (result[key] && !(d[key] || '').trim()) { d[key] = result[key]; changed = true }
    })

    if (Array.isArray(result.competitors) && result.competitors.length && !d.competitors.length) {
      d.competitors = result.competitors.map(c => ({
        id: newCompetitorId(),
        name: c.name || '', price: c.price || '', strengths: c.strengths || '',
        weaknesses: c.weaknesses || '', position: c.position || '',
      }))
      changed = true
    }

    if (Array.isArray(result.valueChain) && result.valueChain.length
      && !(Array.isArray(d.valueChain) && d.valueChain.length)) {
      d.valueChain = result.valueChain.map(item => ({
        label: String(item.label || '').trim() || '环节',
        v: Math.max(0, Math.min(10, Number(item.v) || 0)),
        reason: String(item.reason || '').trim(),
      }))
      changed = true
    }

    const cap = result.ourCapabilities || result.edges
    if (isObject(cap)) {
      if (!d.ourCapabilities) d.ourCapabilities = emptyCapabilities()
      Object.keys(cap).forEach(key => {
        if (cap[key] == null) return
        const target = CAP_OLD_TO_NEW[key] || key
        if (!(d.ourCapabilities[target] || '').trim()) {
          d.ourCapabilities[target] = cap[key]
          changed = true
        }
      })
    }

    if (changed) save()
    return changed
  }

  function setValueChain(nodes, conclusion) {
    const d = data.environment
    d.valueChain = (nodes || []).map(node => ({
      label: String(node.label || '').trim() || '环节',
      v: Math.max(0, Math.min(10, Number(node.v) || 0)),
      reason: String(node.reason || node.tip || '').trim(),
    }))
    const cap = d.ourCapabilities || (d.ourCapabilities = emptyCapabilities())
    cap.smileCurve = conclusion || ''
    cap._vcSig = (nodes || []).map(node => `${node.label}#${node.v}`).join('|')
    save()
  }

  function setSmileCurve(value, signature) {
    const cap = data.environment.ourCapabilities || (data.environment.ourCapabilities = emptyCapabilities())
    cap.smileCurve = value
    if (signature != null) cap._vcSig = signature
    save()
  }

  /* Derived smile-curve conclusion on render: mirrors the runtime build(),
     which updates the in-memory conclusion without marking the workspace
     dirty. User edits go through setSmileCurve() + autosave. */
  function syncSmileDerived(value, signature) {
    const cap = data.environment.ourCapabilities || (data.environment.ourCapabilities = emptyCapabilities())
    cap.smileCurve = value
    cap._vcSig = signature
  }

  /* ---------- Personas ---------- */

  /* Imported data can miss or duplicate persona ids. Resolve by unique id
     first, then fall back to the render index. This keeps scenario/survey
     join keys valid without reordering the runtime array. */
  function findPersona(id, index) {
    const list = data.personas || []
    if (id) {
      const matches = list.filter(p => p && p.id === id)
      if (matches.length === 1) return matches[0]
    }
    if (typeof index === 'number') return list[index] || null
    return null
  }

  function setPersonaField(id, key, value, index) {
    const persona = findPersona(id, index)
    if (!persona) return false
    persona[key] = value
    save()
    return true
  }

  function addPersonaTag(id, key, text, index) {
    const value = String(text == null ? '' : text).trim()
    if (!value) return false
    const persona = findPersona(id, index)
    if (!persona) return false
    if (!Array.isArray(persona[key])) persona[key] = []
    persona[key].push(value)
    save()
    return true
  }

  /* Stable per-(id,key,index) proxy so Interaction.removeItem can rely on
     identity (`live === items`) for both removal and undo restoration. Every
     trap reads the live runtime array; every splice autosaves. */
  function personaTagList(id, key, index) {
    const cacheKey = `${id || ''}\u0000${key}\u0000${index == null ? '' : index}`
    const cached = personaTagProxies.get(cacheKey)
    if (cached) return cached

    const resolve = () => {
      const persona = findPersona(id, index)
      if (!persona) return []
      if (!Array.isArray(persona[key])) persona[key] = []
      return persona[key]
    }

    const proxy = new Proxy([], {
      get(_target, prop) {
        const items = resolve()
        if (prop === 'splice') {
          return (...args) => {
            const removed = items.splice(...args)
            if (findPersona(id, index)) save()
            return removed
          }
        }
        const value = items[prop]
        return typeof value === 'function' ? value.bind(items) : value
      },
      set(_target, prop, value) {
        resolve()[prop] = value
        return true
      },
      has(_target, prop) {
        return prop in resolve()
      },
      ownKeys() {
        return Reflect.ownKeys(resolve())
      },
      getOwnPropertyDescriptor(_target, prop) {
        return Object.getOwnPropertyDescriptor(resolve(), prop)
      },
    })
    personaTagProxies.set(cacheKey, proxy)
    return proxy
  }

  /* ---------- Metrics (1.4 CBBE 指标体系) ---------- */

  function metricDimensions() {
    return data.metrics?.dimensions || []
  }

  function metricDimension(index) {
    return metricDimensions()[index] || null
  }

  function metricSecondary(dimIndex, secIndex) {
    const dim = metricDimension(dimIndex)
    return dim && Array.isArray(dim.secondaries) ? dim.secondaries[secIndex] || null : null
  }

  function addMetricDimension() {
    metricDimensions().push({ id: newMetricId('m'), name: '', secondaries: [] })
    save()
    return metricDimensions().length - 1
  }

  function addMetricSecondary(dimIndex) {
    const dim = metricDimension(dimIndex)
    if (!dim) return -1
    if (!Array.isArray(dim.secondaries)) dim.secondaries = []
    dim.secondaries.push({ id: newMetricId('s'), name: '', measure: '', selfScore: null, actual: null })
    save()
    return dim.secondaries.length - 1
  }

  function setMetricDimensionName(dimIndex, value) {
    const dim = metricDimension(dimIndex)
    if (!dim) return false
    dim.name = value
    save()
    return true
  }

  function setMetricSecondaryField(dimIndex, secIndex, key, value) {
    if (key !== 'name' && key !== 'measure') return false
    const secondary = metricSecondary(dimIndex, secIndex)
    if (!secondary) return false
    secondary[key] = value
    save()
    return true
  }

  /* Mirrors the runtime number input: empty → null, otherwise clamp to 1-10
     (parseInt keeps the runtime truncation). Returns the value to echo back
     into the DOM (the component rewrites the input). */
  function setMetricSelfScore(dimIndex, secIndex, raw) {
    const secondary = metricSecondary(dimIndex, secIndex)
    if (!secondary) return null
    const text = String(raw == null ? '' : raw).trim()
    const parsed = parseInt(text, 10)
    secondary.selfScore = text === '' || !Number.isFinite(parsed)
      ? null
      : Math.max(1, Math.min(10, parsed))
    save()
    return secondary.selfScore
  }

  function applyMetricTemplate(template) {
    if (!isObject(template)) return false
    metricDimensions().push({
      id: newMetricId('m'),
      name: template.name || '',
      secondaries: (template.secondaries || []).map(item => ({
        id: newMetricId('s'), name: item.name || '', measure: item.measure || '',
        selfScore: null, actual: null,
      })),
    })
    save()
    return true
  }

  /* AI draft (重新生成 = 整组直接覆盖, no append/confirm). The island normalizes
     via Work1.normalizeMetricDims first; this action just owns the write+save. */
  function applyMetricsDraft(dimensions) {
    if (!Array.isArray(dimensions)) return false
    const clampScore = value => {
      const n = Number(value)
      return Number.isFinite(n) ? Math.max(1, Math.min(10, n)) : null
    }
    data.metrics.dimensions = dimensions.map(dim => ({
      id: dim.id || newMetricId('m'),
      name: dim.name || '',
      secondaries: (dim.secondaries || []).map(item => ({
        id: item.id || newMetricId('s'),
        name: item.name || '',
        measure: item.measure || '',
        selfScore: item.selfScore == null ? null : clampScore(item.selfScore),
        actual: null,
      })),
    }))
    data.metrics._aiGenerated = true
    save()
    return true
  }

  /* ---------- Survey designer (1.5 题目设计器) ---------- */

  const SURVEY_LIKERT5 = ['非常不同意', '不同意', '一般', '同意', '非常同意']

  function surveyQuestions() {
    return data.survey?.questions || []
  }

  function addSurveyQuestion() {
    const survey = data.survey
    if (!survey) return -1
    if (!Array.isArray(survey.questions)) survey.questions = []
    survey.questions.push({
      id: newId('q'), type: 'likert', text: '', options: [],
      anchors: [...SURVEY_LIKERT5], sourceIndicatorId: null,
    })
    save()
    return survey.questions.length - 1
  }

  function setSurveyQuestionText(index, value) {
    const question = surveyQuestions()[index]
    if (!question) return false
    question.text = value == null ? '' : String(value)
    save()
    return true
  }

  function setSurveyAnchor(index, anchorIndex, value) {
    const question = surveyQuestions()[index]
    if (!question) return false
    if (!Array.isArray(question.anchors) || question.anchors.length !== 5) {
      question.anchors = [...SURVEY_LIKERT5]
    }
    if (anchorIndex < 0 || anchorIndex > 4) return false
    question.anchors[anchorIndex] = value == null ? '' : String(value)
    save()
    return true
  }

  function moveSurveyQuestion(from, to) {
    const list = surveyQuestions()
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return false
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
    save()
    return true
  }

  /* ---------- Survey run (1.5 运行合成调研) ---------- */

  function survey() {
    return data.survey || null
  }

  function bumpSurveyRevision() {
    surveyRevision.value++
  }

  function setSurveyTier(n) {
    const s = survey()
    if (!s) return false
    const value = Number(n)
    if (![1, 2, 4].includes(value)) return false
    s.n = value
    save()
    return true
  }

  function setSurveyFewShot(value) {
    const s = survey()
    if (!s) return false
    s.useFewShot = !!value
    save()
    return true
  }

  function setSurveyRagContext(value) {
    const s = survey()
    if (!s) return false
    s.ragContext = value
    save()
    return true
  }

  /* ---------- Analysis (1.6 综合洞察) ---------- */

  function setAnalysisInsights(value) {
    if (!isObject(data.analysis)) return false
    data.analysis.insights = value == null ? '' : String(value)
    save()
    return true
  }

  function applyOpenThemeDraft(index, result) {
    const theme = data.analysis?.openThemes?.[index]
    if (!theme || !isObject(result) || !Array.isArray(result.themes)) return false
    theme.themes = result.themes
      .filter(item => isObject(item) && String(item.label || '').trim())
      .map(item => ({ label: String(item.label).trim(), count: Number(item.count) || 0 }))
    theme.quotes = Array.isArray(result.quotes)
      ? result.quotes.map(item => String(item)).filter(Boolean)
      : []
    save()
    return true
  }

  /* ---------- Values (1.7 客户价值框架) ---------- */

  function setValuesField(key, value) {
    if (!VALUE_TEXT_KEYS.includes(key)) return false
    if (!isObject(data.values)) return false
    data.values[key] = value == null ? '' : String(value)
    save()
    return true
  }

  function addValuesTag(dimKey, text) {
    if (!VALUE_DIM_KEYS.includes(dimKey) || !isObject(data.values)) return false
    const value = String(text == null ? '' : text).trim()
    if (!value) return false
    if (!Array.isArray(data.values[dimKey])) data.values[dimKey] = []
    data.values[dimKey].push(value)
    save()
    return true
  }

  /* Stable per-dimension proxy for Interaction.removeItem (remove + undo). */
  function valuesTagList(dimKey) {
    if (!VALUE_DIM_KEYS.includes(dimKey)) return []
    const cached = valuesTagProxies.get(dimKey)
    if (cached) return cached

    const resolve = () => {
      const values = data.values
      if (!isObject(values)) return []
      if (!Array.isArray(values[dimKey])) values[dimKey] = []
      return values[dimKey]
    }

    const proxy = new Proxy([], {
      get(_target, prop) {
        const items = resolve()
        if (prop === 'splice') {
          return (...args) => {
            const removed = items.splice(...args)
            if (isObject(data.values)) save()
            return removed
          }
        }
        const value = items[prop]
        return typeof value === 'function' ? value.bind(items) : value
      },
      set(_target, prop, value) {
        resolve()[prop] = value
        return true
      },
      has(_target, prop) {
        return prop in resolve()
      },
      ownKeys() {
        return Reflect.ownKeys(resolve())
      },
      getOwnPropertyDescriptor(_target, prop) {
        return Object.getOwnPropertyDescriptor(resolve(), prop)
      },
    })
    valuesTagProxies.set(dimKey, proxy)
    return proxy
  }

  /* AI draft (重新生成 = 整组直接覆盖): missing keys clear to empty. */
  function applyValuesDraft(result) {
    if (!isObject(result) || !isObject(data.values)) return false
    VALUE_DIM_KEYS.forEach(key => { data.values[key] = coerceValueList(result[key]) })
    VALUE_TEXT_KEYS.forEach(key => {
      data.values[key] = typeof result[key] === 'string' ? result[key] : ''
    })
    save()
    return true
  }

  /* ---------- Recommendations (1.8 策略建议) ---------- */

  function setRecommendationField(key, value) {
    if (!REC_TEXT_KEYS.includes(key)) return false
    if (!isObject(data.recommendations)) return false
    data.recommendations[key] = value == null ? '' : String(value)
    save()
    return true
  }

  function addRecommendationRisk(text) {
    if (!isObject(data.recommendations)) return false
    const value = String(text == null ? '' : text).trim()
    if (!value) return false
    if (!Array.isArray(data.recommendations.risks)) data.recommendations.risks = []
    data.recommendations.risks.push(value)
    save()
    return true
  }

  /* Stable proxy for Interaction.removeItem (remove + undo). */
  function recommendationRiskList() {
    if (riskProxy) return riskProxy
    const resolve = () => {
      const rec = data.recommendations
      if (!isObject(rec)) return []
      if (!Array.isArray(rec.risks)) rec.risks = []
      return rec.risks
    }
    riskProxy = new Proxy([], {
      get(_target, prop) {
        const items = resolve()
        if (prop === 'splice') {
          return (...args) => {
            const removed = items.splice(...args)
            if (isObject(data.recommendations)) save()
            return removed
          }
        }
        const value = items[prop]
        return typeof value === 'function' ? value.bind(items) : value
      },
      set(_target, prop, value) {
        resolve()[prop] = value
        return true
      },
      has(_target, prop) {
        return prop in resolve()
      },
      ownKeys() {
        return Reflect.ownKeys(resolve())
      },
      getOwnPropertyDescriptor(_target, prop) {
        return Object.getOwnPropertyDescriptor(resolve(), prop)
      },
    })
    return riskProxy
  }

  /* AI draft: replace all four fields; missing keys clear; mark generated. */
  function applyRecommendationsDraft(result) {
    if (!isObject(result) || !isObject(data.recommendations)) return false
    REC_TEXT_KEYS.forEach(key => {
      data.recommendations[key] = typeof result[key] === 'string' ? result[key] : ''
    })
    data.recommendations.risks = Array.isArray(result.risks)
      ? result.risks.map(item => String(item)).filter(item => item.trim())
      : []
    data.recommendations._aiGenerated = true
    save()
    return true
  }

  /* ---------- Scenarios + personas structural editing ---------- */

  function addScenario() {
    data.scenarios.push(emptyScenario())
    save()
    return data.scenarios.length - 1
  }

  function setScenarioField(index, key, value) {
    const scenario = data.scenarios[index]
    if (!scenario || !['name', 'anchor', 'decisiveGap'].includes(key)) return false
    scenario[key] = value == null ? '' : String(value)
    save()
    return true
  }

  function setScenarioMatrixField(index, group, key, value) {
    const scenario = data.scenarios[index]
    if (!scenario || !['benefits', 'costs'].includes(group)) return false
    const fields = group === 'benefits'
      ? ['usage', 'service', 'staff', 'image']
      : ['monetary', 'time', 'energy', 'psychic']
    if (!fields.includes(key)) return false
    if (!isObject(scenario[group])) scenario[group] = {}
    scenario[group][key] = value == null ? '' : String(value)
    save()
    return true
  }

  function toggleScenarioPersona(index, personaId) {
    const scenario = data.scenarios[index]
    if (!scenario || !personaId) return false
    if (!Array.isArray(scenario.personaIds)) scenario.personaIds = []
    const at = scenario.personaIds.indexOf(personaId)
    if (at >= 0) scenario.personaIds.splice(at, 1)
    else scenario.personaIds.push(personaId)
    save()
    return at < 0
  }

  function addPersona() {
    data.personas.push({
      id: newId('p'),
      name: '',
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
    save()
    return data.personas.length - 1
  }

  function applyPersonaDraftVersion(version) {
    if (!isObject(version)) return false
    const sourceNames = Array.isArray(version.personas)
      ? version.personas.map(persona => persona._sourceName || persona.name || '')
      : []
    if (Array.isArray(version.personas) && version.personas.length) {
      const offset = data.personas.length
      data.personas = version.personas.map((persona, index) => ({
        id: newId('p'),
        name: persona.name || `P${offset + index + 1}`,
        gender: persona.gender || '',
        age: persona.age || '',
        occupation: persona.occupation || '',
        income: persona.income || '',
        region: persona.region || '',
        values: Array.isArray(persona.values) ? persona.values : [],
        painPoints: persona.painPoints || '',
        channels: Array.isArray(persona.channels) ? persona.channels : [],
        quote: persona.quote || '',
        traits: persona.traits || '',
      }))
    }
    if (Array.isArray(version.scenarios) && version.scenarios.length) {
      data.scenarios = version.scenarios.map(scenario => ({
        id: newId('sc'),
        name: scenario.name || '',
        personaIds: (scenario.personaNames || [])
          .map(name => {
            const index = sourceNames.indexOf(name)
            return index >= 0 ? data.personas[index]?.id : null
          })
          .filter(Boolean),
        benefits: { usage: '', service: '', staff: '', image: '', ...(isObject(scenario.benefits) ? scenario.benefits : {}) },
        costs: { monetary: '', time: '', energy: '', psychic: '', ...(isObject(scenario.costs) ? scenario.costs : {}) },
        anchor: scenario.anchor || '',
        decisiveGap: scenario.decisiveGap || '',
      }))
    }
    if (liveSlice) {
      liveSlice.personas = data.personas
      liveSlice.scenarios = data.scenarios
    }
    save()
    return true
  }

  return {
    data, hydrate, surveyRevision,
    setField, setStage, setScope, toggleCountry, setBusinessType, setQuestion,
    setEnvField, setBasicsValue, setCapability,
    setCompetitorField, addCompetitor, competitorList, afterEnvironmentRemoval,
    applyEnvironmentDraft, setValueChain, setSmileCurve, syncSmileDerived,
    findPersona, setPersonaField, addPersonaTag, personaTagList,
    addMetricDimension, addMetricSecondary, setMetricDimensionName,
    setMetricSecondaryField, setMetricSelfScore, applyMetricTemplate, applyMetricsDraft,
    bumpSurveyRevision, setSurveyTier, setSurveyFewShot, setSurveyRagContext,
    addSurveyQuestion, setSurveyQuestionText, setSurveyAnchor, moveSurveyQuestion,
    setAnalysisInsights, applyOpenThemeDraft,
    setValuesField, addValuesTag, valuesTagList, applyValuesDraft,
    setRecommendationField, addRecommendationRisk, recommendationRiskList,
    applyRecommendationsDraft,
    addScenario, setScenarioField, setScenarioMatrixField, toggleScenarioPersona, addPersona,
    applyPersonaDraftVersion,
  }
})
