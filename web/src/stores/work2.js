import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

/* W2 migration store. The runtime state object remains the persistence source.
   hydrate() attaches this reactive facade to the live work2 slice and repairs
   partial/poisoned containers in place, so actions and runtime services both
   mutate the same persisted objects. */

const AXES = ['attractiveness', 'competitiveness']
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)
const newId = prefix => prefix + '_' + Math.random().toString(36).slice(2, 10)

function fallbackDefaultData() {
  return {
    candidates: [],
    screening: { criteria: [] },
    retained: [],
    attractiveness: { categories: [] },
    competitiveness: { categories: [] },
    delphi: {
      recruitment: { perspectives: [] },
      personas: [],
      userHosted: true,
      finalWeights: null,
      summary: '',
      status: 'idle',
      phase: null,
      drifted: false,
      panel: [],
      round1: null,
      round2: null,
      synthesis: null,
      finalSynthesis: null,
      weights: null,
    },
    scoring: {},
    matrix: { xCut: null, yCut: null, notes: '' },
    decision: {
      explanations: {},
      tier1: { marketId: null, rationale: '', resourcesPct: 80, milestones: [], reEvalTrigger: '' },
      tier2: { marketIds: [], observationMetrics: [], reEvalTrigger: '' },
      tier3: { marketIds: [], reEvalTrigger: '' },
    },
    meta: { schemaVersion: 2, work1Linked: false },
    _pipeDone: [],
    _frameworkGenerated: false,
  }
}

function defaults() {
  return typeof window.Work2?.defaultData === 'function'
    ? window.Work2.defaultData()
    : fallbackDefaultData()
}

function ensureArray(owner, key, seed = []) {
  if (!Array.isArray(owner[key])) owner[key] = seed
  return owner[key]
}

function ensureObject(owner, key, seed) {
  if (!isObject(owner[key])) owner[key] = seed
  return owner[key]
}

function normalizeRubric(indicator) {
  const rubric = ensureObject(indicator, 'rubric', { high: '', mid: '', low: '' })
  for (const key of ['high', 'mid', 'low']) {
    if (typeof rubric[key] !== 'string') rubric[key] = ''
  }
}

function normalizeCategories(axisData) {
  const categories = ensureArray(axisData, 'categories')
  categories.forEach(category => {
    if (!isObject(category)) return
    if (typeof category.id !== 'string' || !category.id) category.id = newId('cat')
    if (typeof category.name !== 'string') category.name = ''
    if (!Number.isFinite(Number(category.weight))) category.weight = 0.25
    const indicators = ensureArray(category, 'indicators')
    indicators.forEach(indicator => {
      if (!isObject(indicator)) return
      if (typeof indicator.id !== 'string' || !indicator.id) indicator.id = newId('ind')
      if (typeof indicator.name !== 'string') indicator.name = ''
      if (!Number.isFinite(Number(indicator.weight))) indicator.weight = 0.5
      normalizeRubric(indicator)
    })
  })
}

function normalizeDelphi(delphi) {
  const recruitment = ensureObject(delphi, 'recruitment', { perspectives: [] })
  ensureArray(recruitment, 'perspectives')
  ensureArray(delphi, 'personas')
  if (typeof delphi.userHosted !== 'boolean') delphi.userHosted = true
  if (!('finalWeights' in delphi)) delphi.finalWeights = null
  if (typeof delphi.summary !== 'string') delphi.summary = ''
  if (typeof delphi.status !== 'string') delphi.status = 'idle'
  if (!('phase' in delphi)) delphi.phase = null
  if (typeof delphi.drifted !== 'boolean') delphi.drifted = false
  for (const key of ['panel', 'round1', 'round2', 'synthesis', 'finalSynthesis', 'weights']) {
    if (!(key in delphi)) delphi[key] = key === 'panel' ? [] : null
  }
  if (!Array.isArray(delphi.panel)) delphi.panel = []
}

function normalizeDecision(decision) {
  ensureObject(decision, 'explanations', {})
  const tier1 = ensureObject(decision, 'tier1', {
    marketId: null, rationale: '', resourcesPct: 80, milestones: [], reEvalTrigger: '',
  })
  ensureArray(tier1, 'milestones')
  if (typeof tier1.rationale !== 'string') tier1.rationale = ''
  if (!Number.isFinite(Number(tier1.resourcesPct))) tier1.resourcesPct = 80
  if (typeof tier1.reEvalTrigger !== 'string') tier1.reEvalTrigger = ''

  const tier2 = ensureObject(decision, 'tier2', { marketIds: [], observationMetrics: [], reEvalTrigger: '' })
  ensureArray(tier2, 'marketIds')
  ensureArray(tier2, 'observationMetrics')
  if (typeof tier2.reEvalTrigger !== 'string') tier2.reEvalTrigger = ''

  const tier3 = ensureObject(decision, 'tier3', { marketIds: [], reEvalTrigger: '' })
  ensureArray(tier3, 'marketIds')
  if (typeof tier3.reEvalTrigger !== 'string') tier3.reEvalTrigger = ''
}

function normalizeWork2(slice) {
  const def = defaults()
  for (const key of Object.keys(def)) {
    if (!(key in slice)) slice[key] = def[key]
  }

  ensureArray(slice, 'candidates')
  ensureArray(slice, 'retained')
  ensureArray(slice, '_pipeDone')

  const screening = ensureObject(slice, 'screening', { criteria: [] })
  ensureArray(screening, 'criteria')

  for (const axis of AXES) {
    const axisData = ensureObject(slice, axis, { categories: [] })
    normalizeCategories(axisData)
  }

  const delphi = ensureObject(slice, 'delphi', def.delphi)
  normalizeDelphi(delphi)

  const scoring = ensureObject(slice, 'scoring', {})
  Object.keys(scoring).forEach(marketId => {
    if (!isObject(scoring[marketId])) scoring[marketId] = {}
  })

  const matrix = ensureObject(slice, 'matrix', { xCut: null, yCut: null, notes: '' })
  if (!('xCut' in matrix)) matrix.xCut = null
  if (!('yCut' in matrix)) matrix.yCut = null
  if (typeof matrix.notes !== 'string') matrix.notes = ''

  const decision = ensureObject(slice, 'decision', def.decision)
  normalizeDecision(decision)

  const meta = ensureObject(slice, 'meta', { schemaVersion: 2, work1Linked: false })
  if (!Number.isFinite(Number(meta.schemaVersion))) meta.schemaVersion = 2
  if (typeof meta.work1Linked !== 'boolean') meta.work1Linked = false
  if (typeof slice._frameworkGenerated !== 'boolean') slice._frameworkGenerated = false

  return slice
}

function clampNumber(value, min, max, fallback = 0) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, number))
}

export const useWork2Store = defineStore('work2', () => {
  const data = reactive({})
  const revision = ref(0)
  let liveSlice = null

  function bumpRevision() {
    revision.value++
  }

  function save() {
    bumpRevision()
    if (typeof window.autosave === 'function') window.autosave()
  }

  function updateSummary() {
    if (typeof window.App?.updateSummary === 'function') window.App.updateSummary()
  }

  function hydrate(next) {
    const slice = next || {}
    liveSlice = normalizeWork2(slice)
    Object.keys(data).forEach(key => {
      if (!(key in liveSlice)) delete data[key]
    })
    Object.assign(data, liveSlice)
    bumpRevision()
    return data
  }

  function category(axis, index) {
    return data[axis]?.categories?.[index] || null
  }

  function indicator(axis, categoryIndex, indicatorIndex) {
    return category(axis, categoryIndex)?.indicators?.[indicatorIndex] || null
  }

  function setCandidateField(index, key, value) {
    const row = data.candidates[index]
    if (!row) return false
    row[key] = value
    save()
    return true
  }

  function addCandidate() {
    data.candidates.push({ id: newId('cand'), name: '', reason: '', source: 'user' })
    save()
    return data.candidates.length - 1
  }

  function removeCandidate(index, trigger) {
    const row = data.candidates[index]
    if (!row || typeof window.Interaction?.removeItem !== 'function') return Promise.resolve(false)
    return window.Interaction.removeItem({
      list: () => data.candidates,
      index,
      type: '候选市场',
      name: row.name,
      trigger,
      onChange: save,
    })
  }

  function setCriterionField(index, key, value) {
    const row = data.screening.criteria[index]
    if (!row) return false
    row[key] = value
    save()
    return true
  }

  function addCriterion() {
    data.screening.criteria.push({ id: newId('crit'), name: '', source: '', kind: 'user' })
    save()
    return data.screening.criteria.length - 1
  }

  function removeCriterion(index, trigger) {
    return window.Work2?.removeCriterion?.(index, trigger)
  }

  function setRetainedField(index, key, value) {
    const row = data.retained[index]
    if (!row) return false
    row[key] = value
    save()
    if (key === 'name') updateSummary()
    return true
  }

  function addRetained() {
    data.retained.push({
      id: newId('m'), name: '', region: '', population: '', gdpPerCapita: '',
      notes: '', reason: '', source: 'user',
    })
    save()
    return data.retained.length - 1
  }

  function removeRetained(index, trigger) {
    return window.Work2?.removeRetained?.(index, trigger)
  }

  function setAxisCategoryField(axis, index, key, value) {
    const row = category(axis, index)
    if (!row) return false
    if (key === 'weight') {
      row.weight = clampNumber(value, 0, 1, 0)
      if (data.delphi.status === 'done') data.delphi.drifted = true
    } else {
      row[key] = value
    }
    save()
    return true
  }

  function addAxisCategory(axis) {
    if (!AXES.includes(axis)) return false
    const max = Number(window.Work2?.MAX_CATS) || 4
    if (data[axis].categories.length >= max) return false
    data[axis].categories.push({ id: newId('cat'), name: '', weight: 0.25, indicators: [] })
    save()
    return data[axis].categories.length - 1
  }

  function removeAxisCategory(axis, index, trigger) {
    return window.Work2?.removeCategory?.(axis, index, trigger)
  }

  function setIndicatorField(axis, categoryIndex, indicatorIndex, key, value) {
    const row = indicator(axis, categoryIndex, indicatorIndex)
    if (!row) return false
    if (key === 'weight') {
      row.weight = clampNumber(value, 0, 1, 0)
      if (data.delphi.status === 'done') data.delphi.drifted = true
    } else if (key.startsWith('rubric.')) {
      row.rubric = isObject(row.rubric) ? row.rubric : { high: '', mid: '', low: '' }
      row.rubric[key.slice(7)] = value
    } else {
      row[key] = value
    }
    save()
    return true
  }

  function addIndicator(axis, categoryIndex) {
    const row = category(axis, categoryIndex)
    if (!row) return false
    const max = Number(window.Work2?.MAX_INDS) || 2
    if (row.indicators.length >= max) return false
    row.indicators.push({
      id: newId('ind'), name: '', rubric: { high: '', mid: '', low: '' },
      weight: 0.5, support: 0, source: 'user',
    })
    save()
    return row.indicators.length - 1
  }

  function removeIndicator(axis, categoryIndex, indicatorIndex, trigger) {
    const row = category(axis, categoryIndex)
    const id = row?.id
    return window.Work2?.removeIndicator?.(axis, id, indicatorIndex, trigger)
  }

  function setRecruitmentPerspectives(list) {
    data.delphi.recruitment.perspectives = Array.isArray(list) ? list : []
    save()
  }

  function applyRecruitment(list) {
    data.delphi.recruitment.perspectives = Array.isArray(list) ? list : []
    data.delphi.personas = []
    data.delphi.finalWeights = null
    data.delphi.status = data.delphi.recruitment.perspectives.length ? 'recruiting' : 'idle'
    data.delphi.phase = null
    data.delphi.drifted = false
    data.delphi.panel = []
    for (const key of ['round1', 'round2', 'synthesis', 'finalSynthesis', 'weights']) {
      data.delphi[key] = null
    }
    save()
  }

  function setPersonaRating(personaIndex, axis, indicatorId, value) {
    const persona = data.delphi.personas[personaIndex]
    if (!persona || !AXES.includes(axis)) return false
    persona.ratings = isObject(persona.ratings) ? persona.ratings : {}
    persona.ratings[axis] = isObject(persona.ratings[axis]) ? persona.ratings[axis] : {}
    persona.ratings[axis][indicatorId] = clampNumber(value, 0, 1, 0)
    persona.userOverride = true
    save()
    return true
  }

  function setDelphiSummary(value) {
    data.delphi.summary = String(value ?? '')
    save()
  }

  function scoreCell(marketId, indicatorId) {
    data.scoring[marketId] = isObject(data.scoring[marketId]) ? data.scoring[marketId] : {}
    data.scoring[marketId][indicatorId] = isObject(data.scoring[marketId][indicatorId])
      ? data.scoring[marketId][indicatorId]
      : { score: null, evidence: '', url: '', source: 'user' }
    return data.scoring[marketId][indicatorId]
  }

  function setScore(marketId, indicatorId, key, value) {
    const cell = scoreCell(marketId, indicatorId)
    if (key === 'score') {
      if (value === '' || value == null) cell.score = null
      else cell.score = clampNumber(value, 0, 10, 0)
      cell.source = 'user'
    } else {
      cell[key] = String(value ?? '')
    }
    save()
    return key === 'score' ? cell.score : true
  }

  function getScore(marketId, indicatorId) {
    return data.scoring?.[marketId]?.[indicatorId] || {
      score: null,
      evidence: '',
      url: '',
      source: 'user',
    }
  }

  function setMatrixField(key, value) {
    if (value === '' || value == null) {
      data.matrix[key] = null
    } else if (key === 'notes') {
      data.matrix[key] = String(value)
    } else {
      const number = Number(value)
      data.matrix[key] = Number.isFinite(number) ? number : null
    }
    data.decision.cutsChanged = true
    save()
    return data.matrix[key]
  }

  function setDecisionField(tier, key, value) {
    const row = data.decision[tier]
    if (!row) return false
    if (key === 'resourcesPct') row[key] = clampNumber(value, 0, 100, 0)
    else row[key] = String(value ?? '')
    save()
    return true
  }

  function applyDecisionDraft(result, validIds = []) {
    if (!isObject(result)) return false
    if (isObject(result.explanations)) data.decision.explanations = { ...result.explanations }
    for (const tier of ['tier1', 'tier2', 'tier3']) {
      if (isObject(result[tier])) Object.assign(data.decision[tier], result[tier])
    }
    if (typeof window.Work2?.sanitizeTiers === 'function') {
      window.Work2.sanitizeTiers(data.decision, validIds)
    }
    const valid = new Set(validIds)
    data.decision.tier2.marketIds = [...new Set((data.decision.tier2.marketIds || []).filter(id => valid.has(id)))]
    data.decision.tier3.marketIds = [...new Set((data.decision.tier3.marketIds || []).filter(id => valid.has(id)))]
    if (data.decision.tier1.marketId && typeof window.Work2?.syncTiers === 'function') {
      window.Work2.syncTiers(data.decision.tier1.marketId)
    }
    data.decision.cutsChanged = false
    save()
    updateSummary()
    return true
  }

  function setMilestone(index, value) {
    const rows = data.decision.tier1.milestones
    if (index < 0 || index >= rows.length) return false
    rows[index] = String(value ?? '')
    save()
    return true
  }

  function addMilestone() {
    data.decision.tier1.milestones.push('')
    save()
    return data.decision.tier1.milestones.length - 1
  }

  function removeMilestone(index) {
    if (index < 0 || index >= data.decision.tier1.milestones.length) return false
    data.decision.tier1.milestones.splice(index, 1)
    save()
    return true
  }

  function setObservationMetric(index, value) {
    const rows = data.decision.tier2.observationMetrics
    if (index < 0 || index >= rows.length) return false
    rows[index] = String(value ?? '')
    save()
    return true
  }

  function addObservationMetric() {
    data.decision.tier2.observationMetrics.push('')
    save()
    return data.decision.tier2.observationMetrics.length - 1
  }

  function removeObservationMetric(index) {
    if (index < 0 || index >= data.decision.tier2.observationMetrics.length) return false
    data.decision.tier2.observationMetrics.splice(index, 1)
    save()
    return true
  }

  function toggleTierMarket(tier, marketId, checked) {
    const row = data.decision[tier]
    if (!row || !Array.isArray(row.marketIds)) return false
    const index = row.marketIds.indexOf(marketId)
    if (checked && index < 0) row.marketIds.push(marketId)
    if (!checked && index >= 0) row.marketIds.splice(index, 1)
    save()
    return true
  }

  function syncTiers(marketId, previousId = null) {
    for (const tier of ['tier2', 'tier3']) {
      const ids = data.decision[tier].marketIds
      const index = ids.indexOf(marketId)
      if (index >= 0) ids.splice(index, 1)
    }
    if (
      previousId &&
      previousId !== marketId &&
      !data.decision.tier2.marketIds.includes(previousId) &&
      !data.decision.tier3.marketIds.includes(previousId)
    ) {
      data.decision.tier2.marketIds.push(previousId)
    }
  }

  function setTier1(marketId) {
    if (!marketId) return false
    const previous = data.decision.tier1.marketId
    data.decision.tier1.marketId = marketId
    syncTiers(marketId, previous)
    save()
    updateSummary()
    return true
  }

  function hasAnyScore() {
    return Object.values(data.scoring || {}).some(row =>
      isObject(row) && Object.values(row).some(cell => cell && cell.score != null))
  }

  function computeMatrix() {
    return typeof window.Work2?.computeMatrix === 'function'
      ? window.Work2.computeMatrix()
      : []
  }

  function matrixCuts() {
    return typeof window.Work2?.matrixCuts === 'function'
      ? window.Work2.matrixCuts()
      : { xCut: data.matrix.xCut, yCut: data.matrix.yCut }
  }

  return {
    data,
    revision,
    hydrate,
    bumpRevision,
    setCandidateField,
    addCandidate,
    removeCandidate,
    setCriterionField,
    addCriterion,
    removeCriterion,
    setRetainedField,
    addRetained,
    removeRetained,
    setAxisCategoryField,
    addAxisCategory,
    removeAxisCategory,
    setIndicatorField,
    addIndicator,
    removeIndicator,
    setRecruitmentPerspectives,
    applyRecruitment,
    setPersonaRating,
    setDelphiSummary,
    setScore,
    getScore,
    setMatrixField,
    setDecisionField,
    applyDecisionDraft,
    setMilestone,
    addMilestone,
    removeMilestone,
    setObservationMetric,
    addObservationMetric,
    removeObservationMetric,
    toggleTierMarket,
    setTier1,
    hasAnyScore,
    computeMatrix,
    matrixCuts,
  }
})
