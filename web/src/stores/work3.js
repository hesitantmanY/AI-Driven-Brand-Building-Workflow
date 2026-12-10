import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

/* W3 migration store (3.1 scenarios slice). The runtime state object remains the
   persistence source; hydrate() attaches this reactive facade to the live
   work3 slice and repairs partial/poisoned containers in place, so actions and
   runtime services (Work3.removeScenario / aiCtxBox) mutate the same persisted
   objects. */

const NEED_KEYS = ['pain', 'willingness', 'frequency']
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)
const newId = prefix => prefix + '_' + Math.random().toString(36).slice(2, 10)

function clampNeed(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 5
  return Math.min(10, Math.max(1, Math.round(number)))
}

function normalize(slice) {
  if (!isObject(slice)) return {}

  if (!Array.isArray(slice.scenarios)) slice.scenarios = []
  slice.scenarios = slice.scenarios.filter(isObject)
  for (const scenario of slice.scenarios) {
    if (typeof scenario.id !== 'string' || !scenario.id) scenario.id = newId('sc')
    if (typeof scenario.name !== 'string') scenario.name = ''
    if (typeof scenario.description !== 'string') scenario.description = ''
    if (!Array.isArray(scenario.personaIds)) scenario.personaIds = []
    if (!isObject(scenario.needStrength)) scenario.needStrength = {}
    for (const key of NEED_KEYS) scenario.needStrength[key] = clampNeed(scenario.needStrength[key])
    scenario.selected = !!scenario.selected
  }
  if (typeof slice._scenariosGenerated !== 'boolean') slice._scenariosGenerated = false

  if (!Array.isArray(slice.candidates)) slice.candidates = []
  slice.candidates = slice.candidates.filter(isObject)
  for (const candidate of slice.candidates) {
    if (typeof candidate.id !== 'string' || !candidate.id) candidate.id = newId('c')
    for (const key of ['name', 'pain', 'painId', 'description', 'evidence', 'scenarioId', 'source']) {
      if (typeof candidate[key] !== 'string') candidate[key] = ''
    }
    if (typeof candidate.selected !== 'boolean') candidate.selected = false
    if (!isObject(candidate.desirabilityScores)) candidate.desirabilityScores = {}
    if (!isObject(candidate.extraDims)) candidate.extraDims = {}
  }

  if (!isObject(slice.mining)) slice.mining = {}
  const mining = slice.mining
  if (!Array.isArray(mining.documents)) mining.documents = []
  if (!Array.isArray(mining.simulatedDocuments)) mining.simulatedDocuments = []
  if (!Array.isArray(mining.topics)) mining.topics = []
  if (!Array.isArray(mining.wordFreqTop)) mining.wordFreqTop = []
  if (!Array.isArray(mining.painMap)) mining.painMap = []
  if (!isObject(mining.ldaParams)) mining.ldaParams = {}
  for (const key of ['includeSimulated', 'includeNegative', 'includeWork1Open', 'includeWork1Themes']) {
    if (typeof mining[key] !== 'boolean') mining[key] = true
  }
  for (const pain of mining.painMap) {
    if (!isObject(pain)) continue
    if (typeof pain.id !== 'string' || !pain.id) pain.id = newId('pain')
    for (const key of ['pain', 'evidence', 'scenarioId']) {
      if (typeof pain[key] !== 'string') pain[key] = ''
    }
    if (!['高', '中', '低'].includes(pain.frequency)) pain.frequency = '中'
    if (!['痛点', '痒点'].includes(pain.type)) pain.type = '痛点'
    if (!Array.isArray(pain.linkedNeeds)) pain.linkedNeeds = []
  }

  if (!isObject(slice.proposition)) slice.proposition = {}
  const proposition = slice.proposition
  if (!Array.isArray(proposition.coreValueIds)) proposition.coreValueIds = []
  if (!Array.isArray(proposition.alternatives)) proposition.alternatives = []
  proposition.alternatives = proposition.alternatives.filter(isObject)
  for (const alternative of proposition.alternatives) {
    if (typeof alternative.id !== 'string' || !alternative.id) alternative.id = newId('alt')
    if (typeof alternative.text !== 'string') alternative.text = ''
  }
  if (typeof proposition.chosenValueText !== 'string') proposition.chosenValueText = ''
  if (!isObject(proposition.positioning)) proposition.positioning = {}
  for (const key of ['brand', 'audience', 'coreValue', 'category']) {
    if (typeof proposition.positioning[key] !== 'string') proposition.positioning[key] = ''
  }
  if (typeof proposition.positioningStatement !== 'string') proposition.positioningStatement = ''

  if (!isObject(slice.identity)) slice.identity = {}
  const identity = slice.identity
  if (typeof identity.mbti !== 'string') identity.mbti = ''
  if (!Array.isArray(identity.personalityTraits)) identity.personalityTraits = []
  if (!Array.isArray(identity.sloganOptions)) identity.sloganOptions = []
  if (typeof identity.chosenSlogan !== 'string') identity.chosenSlogan = ''

  if (!isObject(slice.matrix)) slice.matrix = {}
  if (!Array.isArray(slice.matrix.manualSelected)) slice.matrix.manualSelected = []
  if (!isObject(slice.dimensions)) slice.dimensions = {}
  if (!Array.isArray(slice.dimensions.desirability)) slice.dimensions.desirability = []
  if (!Array.isArray(slice.dimensions.implementability)) slice.dimensions.implementability = []
  if (!isObject(slice.migration)) slice.migration = {}
  if (!Array.isArray(slice.migration.analyses)) slice.migration.analyses = []

  if (!isObject(slice.context)) slice.context = {}
  const context = slice.context
  if (!Array.isArray(context.personas)) context.personas = []
  if (!Array.isArray(context.tier2)) context.tier2 = []
  if (!Array.isArray(context.valueFramework)) context.valueFramework = []
  if (!('tier1' in context)) context.tier1 = null
  for (const key of ['sbuName', 'sbuOneLine', 'targetMarket', 'targetMarketReason']) {
    if (typeof context[key] !== 'string') context[key] = ''
  }
  if (typeof context.hasSurvey !== 'boolean') context.hasSurvey = false

  return slice
}

export const useWork3Store = defineStore('work3', () => {
  const data = reactive({})
  const revision = ref(0)
  // The live runtime state.work3 object; top-level replacements (scenarios
  // array, _scenariosGenerated) must be written here as well, not only on the
  // reactive facade, or autosave/runtime services keep seeing the old values.
  let liveSlice = null

  function bumpRevision() {
    revision.value++
  }

  function save() {
    bumpRevision()
    if (typeof window.autosave === 'function') window.autosave()
  }

  function hydrate(next) {
    const slice = normalize(next || {})
    liveSlice = slice
    Object.keys(data).forEach(key => {
      if (!(key in slice)) delete data[key]
    })
    Object.assign(data, slice)
    bumpRevision()
    return data
  }

  function scenario(index) {
    return data.scenarios?.[index] || null
  }

  function setScenarioField(index, key, value) {
    const row = scenario(index)
    if (!row) return false
    row[key] = value
    save()
    return true
  }

  function setNeedStrength(index, key, value) {
    const row = scenario(index)
    if (!row || !NEED_KEYS.includes(key)) return false
    row.needStrength[key] = clampNeed(value)
    save()
    return true
  }

  function setScenarioSelected(index, selected) {
    const row = scenario(index)
    if (!row) return false
    row.selected = !!selected
    save()
    return true
  }

  function togglePersona(index, personaId) {
    const row = scenario(index)
    if (!row) return false
    const ids = row.personaIds
    const at = ids.indexOf(personaId)
    if (at >= 0) ids.splice(at, 1)
    else ids.push(personaId)
    save()
    return ids.includes(personaId)
  }

  function addScenario() {
    data.scenarios.push({
      id: newId('sc'),
      name: '',
      description: '',
      personaIds: [],
      needStrength: { pain: 5, willingness: 5, frequency: 5 },
      selected: false,
    })
    save()
    return data.scenarios.length - 1
  }

  /* AI 重新生成 = 整组覆盖（不追加、不确认），与 runtime onResult 一致。 */
  function applyScenariosDraft(result) {
    const rows = result?.scenarios
    if (!Array.isArray(rows) || !rows.length) return false
    const mapped = rows.map(item => ({
      id: newId('sc'),
      name: String(item.name || '').slice(0, 24),
      description: item.description || '',
      personaIds: Array.isArray(item.personaIds) ? item.personaIds.slice() : [],
      needStrength: {
        pain: clampNeed(item.needStrength?.pain || 5),
        willingness: clampNeed(item.needStrength?.willingness || 5),
        frequency: clampNeed(item.needStrength?.frequency || 5),
      },
      selected: !!item.selected,
    }))
    if (liveSlice) {
      liveSlice._scenariosGenerated = true
      liveSlice.scenarios = mapped
    }
    data._scenariosGenerated = true
    data.scenarios = mapped
    save()
    return true
  }

  function candidate(index) {
    return data.candidates?.[index] || null
  }

  function setCandidateField(index, key, value) {
    const row = candidate(index)
    if (!row || !['name', 'description', 'evidence'].includes(key)) return false
    row[key] = value
    save()
    return true
  }

  /* 下拉绑定：'' 清空、'__custom' 进入自定义（保留 pain 文本）、
     其他值是痛点 id；绑定后按 runtime 语义带入痛点原文与空证据。 */
  function setCandidatePain(index, painId) {
    const row = candidate(index)
    if (!row) return false
    if (painId === '__custom') {
      row.painId = ''
      save()
      return true
    }
    if (painId) {
      const pain = window.Work3?.painById?.(painId)
      row.painId = painId
      if (pain) {
        row.pain = pain.pain
        if (!String(row.evidence || '').trim() && String(pain.evidence || '').trim()) row.evidence = pain.evidence
      }
    } else {
      row.painId = ''
      if (!row.pain) row.pain = ''
    }
    save()
    return true
  }

  function setCandidateCustomPain(index, value) {
    const row = candidate(index)
    if (!row) return false
    row.pain = value
    row.painId = ''
    save()
    return true
  }

  function setCandidateScenario(index, value) {
    const row = candidate(index)
    if (!row) return false
    row.scenarioId = value
    save()
    return true
  }

  function addCandidate() {
    data.candidates.push({
      id: newId('c'),
      name: '',
      pain: '',
      painId: '',
      description: '',
      evidence: '',
      source: 'user',
      scenarioId: '',
      selected: false,
      desirabilityScores: {},
      extraDims: {},
    })
    save()
    return data.candidates.length - 1
  }

  /* AI 起草 = 整组替换（与 runtime onResult 一致），绑定归一走 resolvePainBinding。 */
  function applyCandidatesDraft(result) {
    const rows = result?.candidates
    if (!Array.isArray(rows) || !rows.length) return false
    const scenarioIds = new Set((data.scenarios || []).map(scenario => scenario.id))
    const Work3 = window.Work3
    const mapped = rows.map(item => {
      const bound = Work3?.resolvePainBinding?.(item) || {
        painId: item.painId || '',
        pain: item.pain || '',
        evidence: item.evidence || '',
      }
      return {
        id: newId('c'),
        name: String(item.name || '').trim(),
        pain: bound.pain,
        painId: bound.painId,
        description: String(item.description || '').trim(),
        evidence: bound.evidence,
        source: 'ai',
        scenarioId: scenarioIds.has(item.scenarioId) ? item.scenarioId : '',
        selected: false,
        desirabilityScores: {},
        extraDims: {},
      }
    })
    if (liveSlice) liveSlice.candidates = mapped
    data.candidates = mapped
    save()
    return true
  }

  function setMiningFlag(key, value) {
    const mining = data.mining
    if (!mining || !['includeSimulated', 'includeNegative', 'includeWork1Open', 'includeWork1Themes'].includes(key)) return false
    mining[key] = !!value
    // 纳入勾选只决定下一次建模的语料范围，不清空已生成的主题/统计；
    // 否则用户在没改任何内容时取消勾选，「已有主题」MVO 会翻成未完成（2026-12-02 修复）。
    save()
    return true
  }

  function setLdaParam(key, value) {
    const params = data.mining?.ldaParams
    if (!params || !['k', 'passes', 'iterations', 'no_below', 'no_above'].includes(key)) return false
    const number = Number(value)
    if (!Number.isFinite(number)) return false
    params[key] = number
    window.Work3?.invalidateLda?.()
    save()
    return true
  }

  function setTopicLabel(index, value) {
    const topic = data.mining?.topics?.[index]
    if (!topic) return false
    topic.label = value
    save()
    return true
  }

  function setPainField(index, key, value) {
    const pain = data.mining?.painMap?.[index]
    if (!pain || !['pain', 'evidence', 'frequency', 'type', 'scenarioId'].includes(key)) return false
    pain[key] = value
    save()
    return true
  }

  function setPainNeeds(index, needs) {
    const pain = data.mining?.painMap?.[index]
    if (!pain) return false
    pain.linkedNeeds = Array.isArray(needs) ? needs : []
    save()
    return true
  }

  function addPain() {
    data.mining.painMap.push({
      id: newId('pain'),
      pain: '',
      evidence: '',
      frequency: '中',
      linkedNeeds: [],
      type: '痛点',
      scenarioId: '',
    })
    save()
    return data.mining.painMap.length - 1
  }

  function setPropositionAlternative(index, value) {
    const proposition = data.proposition
    const alternative = proposition?.alternatives?.[index]
    if (!alternative) return false
    const wasChosen = !!proposition.chosenValueText && proposition.chosenValueText === alternative.text
    alternative.text = value
    if (wasChosen) {
      proposition.chosenValueText = value
      window.App?.updateSummary?.()
    }
    save()
    return true
  }

  function chooseProposition(index) {
    const proposition = data.proposition
    const alternative = proposition?.alternatives?.[index]
    if (!alternative) return false
    proposition.chosenValueText = alternative.text
    save()
    window.App?.updateSummary?.()
    return true
  }

  function addPropositionAlternative(text = '') {
    const proposition = data.proposition
    if (!proposition) return -1
    if (!Array.isArray(proposition.alternatives)) proposition.alternatives = []
    proposition.alternatives.push({ id: newId('alt'), text: String(text || '') })
    save()
    return proposition.alternatives.length - 1
  }

  function moveCoreValue(dragId, targetId) {
    const proposition = data.proposition
    if (!proposition || !dragId || dragId === targetId) return false
    const ids = (proposition.coreValueIds || []).slice()
    for (const candidate of data.candidates || []) {
      if ((candidate.selected || ids.includes(candidate.id)) && !ids.includes(candidate.id)) ids.push(candidate.id)
    }
    const from = ids.indexOf(dragId)
    if (from < 0 || !ids.includes(targetId)) return false
    ids.splice(from, 1)
    ids.splice(ids.indexOf(targetId), 0, dragId)
    proposition.coreValueIds = ids
    save()
    return true
  }

  /* 派生默认值预填（brand ← W1 SBU 名）：只写内存并同步派生句，不标脏。
     打开步骤不是用户改动，不能让状态栏变成「未保存」。 */
  function prefillPositioningBrand(name) {
    const positioning = data.proposition?.positioning
    if (!positioning || typeof name !== 'string' || !name.trim()) return false
    if (positioning.brand) return false
    positioning.brand = name
    window.Work3?.updatePositioning?.({ silent: true })
    bumpRevision()
    return true
  }

  function setPositioningField(key, value) {
    const positioning = data.proposition?.positioning
    if (!positioning || !['brand', 'audience', 'coreValue', 'category'].includes(key)) return false
    positioning[key] = value
    window.Work3?.updatePositioning?.()
    save()
    return true
  }

  function setIdentityMbti(value) {
    if (!data.identity) return false
    data.identity.mbti = value
    save()
    return true
  }

  function setSloganOption(index, value) {
    const identity = data.identity
    const previous = identity?.sloganOptions?.[index]
    if (typeof previous !== 'string') return false
    const wasChosen = !!identity.chosenSlogan && identity.chosenSlogan === previous
    identity.sloganOptions[index] = value
    if (wasChosen) {
      identity.chosenSlogan = value
      window.App?.updateSummary?.()
    }
    save()
    return true
  }

  function chooseSlogan(index) {
    const identity = data.identity
    const slogan = identity?.sloganOptions?.[index]
    if (typeof slogan !== 'string') return false
    identity.chosenSlogan = slogan
    save()
    window.App?.updateSummary?.()
    return true
  }

  function addSloganOption(text = '') {
    const identity = data.identity
    if (!identity) return -1
    if (!Array.isArray(identity.sloganOptions)) identity.sloganOptions = []
    identity.sloganOptions.push(String(text || ''))
    save()
    return identity.sloganOptions.length - 1
  }

  function setMatrixField(key, value) {
    const matrix = data.matrix
    if (!matrix || !['showSector', 'sectorWidth', 'xCut', 'yCut'].includes(key)) return false
    if (key === 'showSector') matrix.showSector = !!value
    else if (key === 'sectorWidth') {
      const number = Number(value)
      if (Number.isFinite(number)) matrix.sectorWidth = number
    } else {
      matrix[key] = value === '' || value == null ? null : Number(value)
    }
    save()
    return true
  }

  function setCandidateScore(index, key, value) {
    const candidate = data.candidates?.[index]
    if (!candidate || !key) return false
    const number = value === '' || value == null ? null : Number(value)
    // 维度分值域是 0..10：AI 写入路径与 reviewDes/reviewImp 都 clamp，手输也必须 clamp，
    // 否则 >10 的点会被矩阵图按 /10 映射画到绘图区外（看起来像「少了一个点」）。
    const clamped = Number.isFinite(number) ? Math.min(10, Math.max(0, number)) : null
    candidate[key] = clamped
    candidate['src_' + key] = 'user'
    save()
    return true
  }

  function toggleCandidateSelected(index, selected) {
    const candidate = data.candidates?.[index]
    if (!candidate) return false
    candidate.selected = !!selected
    const manual = new Set(data.matrix.manualSelected || [])
    // 只有「手动入选」需要钉住；取消勾选即恢复自动推导，不再记录“手动排除”。
    if (selected) manual.add(candidate.id)
    else manual.delete(candidate.id)
    data.matrix.manualSelected = [...manual]
    save()
    return true
  }

  function unpinMatrixSelection(id) {
    const list = data.matrix?.manualSelected
    if (!Array.isArray(list) || !list.includes(id)) return false
    data.matrix.manualSelected = list.filter(x => x !== id)
    syncMatrixSelection()
    save()
    return true
  }

  function setDimensionField(axis, index, key, value) {
    const dimension = data.dimensions?.[axis]?.[index]
    if (!dimension || !['label', 'definition'].includes(key)) return false
    dimension[key] = value
    save()
    return true
  }

  function addDimension(axis) {
    if (!Array.isArray(data.dimensions?.[axis])) return false
    data.dimensions[axis].push({
      key: 'dim_' + Math.random().toString(36).slice(2, 8),
      label: '新维度',
      definition: '',
    })
    save()
    return data.dimensions[axis].length - 1
  }

  function syncMatrixSelection() {
    const Work3 = window.Work3
    const points = typeof Work3?.syncMatrixSelection === 'function' ? Work3.syncMatrixSelection() : []
    bumpRevision()
    return points
  }

  return {
    data,
    revision,
    hydrate,
    save,
    setScenarioField,
    setNeedStrength,
    setScenarioSelected,
    togglePersona,
    addScenario,
    applyScenariosDraft,
    setCandidateField,
    setCandidatePain,
    setCandidateCustomPain,
    setCandidateScenario,
    addCandidate,
    applyCandidatesDraft,
    setMiningFlag,
    setLdaParam,
    setTopicLabel,
    setPainField,
    setPainNeeds,
    addPain,
    setPropositionAlternative,
    chooseProposition,
    addPropositionAlternative,
    moveCoreValue,
    setPositioningField,
    prefillPositioningBrand,
    setIdentityMbti,
    setSloganOption,
    chooseSlogan,
    addSloganOption,
    setMatrixField,
    unpinMatrixSelection,
    setCandidateScore,
    toggleCandidateSelected,
    setDimensionField,
    addDimension,
    syncMatrixSelection,
  }
})
