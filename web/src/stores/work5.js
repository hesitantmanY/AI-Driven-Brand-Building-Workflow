import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)
const text = value => String(value == null ? '' : value)

const SWOT_KEYS = ['strengths', 'weaknesses', 'opportunities', 'threats']
const PEST_KEYS = ['political', 'economic', 'social', 'technological']
const STP_KEYS = ['segmentation', 'targeting', 'positioning']
const MIX_KEYS = [
  'route', 'product', 'price', 'place', 'promotion',
  'customerValue', 'customerCost', 'convenience', 'communication',
  'reactionMechanism',
]
const PT_KEYS = ['product', 'price', 'place', 'promotion']
const PT_FIELDS = ['core', 'actions', 'nums']

function stripBold(value) {
  return text(value).replace(/(\*\*|__)(.+?)\1/g, '$2')
}

function swotGarbage(value) {
  const raw = text(value)
  if (!raw.trim()) return true
  const stripped = raw.replace(/[＋+\s]/g, '').replace(/添加/g, '')
  return stripped.length <= 1 && /[＋+]|添加/.test(raw)
}

function blankPTable() {
  return Object.fromEntries(PT_KEYS.map(key => [
    key,
    Object.fromEntries(PT_FIELDS.map(field => [field, ''])),
  ]))
}

function normalizePTable(value) {
  const source = isObject(value) ? value : {}
  return Object.fromEntries(PT_KEYS.map(key => {
    const row = isObject(source[key]) ? source[key] : {}
    return [key, Object.fromEntries(PT_FIELDS.map(field => [field, text(row[field])]))]
  }))
}

function normalize(slice) {
  if (!isObject(slice)) slice = {}

  slice.ch1_business = stripBold(slice.ch1_business)
  slice.ch5_outlook = stripBold(slice.ch5_outlook)

  if (!isObject(slice.ch2_environment)) slice.ch2_environment = {}
  for (const key of PEST_KEYS) {
    slice.ch2_environment[key] = stripBold(slice.ch2_environment[key])
  }
  for (const key of SWOT_KEYS) {
    const source = Array.isArray(slice.ch2_environment[key]) ? slice.ch2_environment[key] : []
    slice.ch2_environment[key] = source
      .map(stripBold)
      .filter(item => !swotGarbage(item))
  }

  if (!isObject(slice.ch3_strategy)) slice.ch3_strategy = {}
  for (const key of STP_KEYS) {
    slice.ch3_strategy[key] = stripBold(slice.ch3_strategy[key])
  }

  if (!isObject(slice.ch4_mix)) slice.ch4_mix = {}
  for (const key of MIX_KEYS) {
    slice.ch4_mix[key] = stripBold(slice.ch4_mix[key])
  }
  slice.ch4_mix.pTable = normalizePTable(slice.ch4_mix.pTable)

  if (slice.lastAggregated != null) slice.lastAggregated = text(slice.lastAggregated)
  else slice.lastAggregated = null
  if (!isObject(slice.syncedValues)) slice.syncedValues = {}

  return slice
}

export const useWork5Store = defineStore('work5', () => {
  const data = reactive({})
  const revision = ref(0)
  let liveSlice = null

  function bumpRevision() {
    revision.value++
  }

  function save() {
    bumpRevision()
    if (typeof window.autosave === 'function') window.autosave()
    window.App?.updateSummary?.()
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

  function setChapterField(key, value) {
    if (!['ch1_business', 'ch5_outlook'].includes(key)) return false
    const next = stripBold(value)
    data[key] = next
    if (liveSlice) liveSlice[key] = next
    save()
    return true
  }

  function setPestField(key, value) {
    if (!PEST_KEYS.includes(key) || !data.ch2_environment) return false
    data.ch2_environment[key] = stripBold(value)
    save()
    return true
  }

  function setSwotItem(key, index, value) {
    const row = data.ch2_environment?.[key]?.[index]
    if (!SWOT_KEYS.includes(key) || row == null) return false
    const next = stripBold(value)
    if (swotGarbage(next)) data.ch2_environment[key].splice(index, 1)
    else data.ch2_environment[key][index] = next
    save()
    return true
  }

  function addSwotItem(key, value) {
    if (!SWOT_KEYS.includes(key)) return -1
    const next = stripBold(value)
    if (swotGarbage(next)) return -1
    if (!Array.isArray(data.ch2_environment[key])) data.ch2_environment[key] = []
    data.ch2_environment[key].push(next)
    save()
    return data.ch2_environment[key].length - 1
  }

  function setStpField(key, value) {
    if (!STP_KEYS.includes(key) || !data.ch3_strategy) return false
    data.ch3_strategy[key] = stripBold(value)
    save()
    return true
  }

  function setMixField(key, value) {
    if (!MIX_KEYS.includes(key) || !data.ch4_mix) return false
    data.ch4_mix[key] = stripBold(value)
    save()
    return true
  }

  function setReactionMechanism(value) {
    return setMixField('reactionMechanism', value)
  }

  function setPTableField(mixKey, field, value) {
    const row = data.ch4_mix?.pTable?.[mixKey]
    if (!row || !PT_FIELDS.includes(field)) return false
    row[field] = text(value)
    save()
    return true
  }

  async function runRuntimeTask(name, ...args) {
    const service = window.Work5?.[name]
    if (typeof service !== 'function') return undefined
    try {
      return await service(...args)
    } finally {
      const current = window.__gbw?.getState?.()?.work5 || liveSlice
      if (current) hydrate(current)
      else bumpRevision()
    }
  }

  const aggregateAll = () => runRuntimeTask('aggregateAll')
  const aggregateCh1 = force => runRuntimeTask('aggregateCh1', force)
  const aiPolish = (field, label, button) => runRuntimeTask('aiPolish', field, label, button)
  const importPest = () => runRuntimeTask('importPestFromWork1')
  const aiSwot = button => runRuntimeTask('aiSwot', button)
  const importTargeting = () => runRuntimeTask('importTargeting')
  const importPositioning = () => runRuntimeTask('importPositioning')
  const import4P = () => runRuntimeTask('import4P')
  const aiPolish4P = button => runRuntimeTask('aiPolish4P', button)
  const aiSummary4P = button => runRuntimeTask('aiSummary4P', button)
  const convert4C = button => runRuntimeTask('convert4C', button)
  const aiReaction = button => runRuntimeTask('aiReaction', button)
  const aiPolishAll = button => runRuntimeTask('aiPolishAll', button)
  const aiOutlook = button => runRuntimeTask('aiOutlook', button)

  return {
    data,
    revision,
    hydrate,
    save,
    setChapterField,
    setPestField,
    setSwotItem,
    addSwotItem,
    setStpField,
    setMixField,
    setReactionMechanism,
    setPTableField,
    runRuntimeTask,
    aggregateAll,
    aggregateCh1,
    aiPolish,
    importPest,
    aiSwot,
    importTargeting,
    importPositioning,
    import4P,
    aiPolish4P,
    aiSummary4P,
    convert4C,
    aiReaction,
    aiPolishAll,
    aiOutlook,
    liveSlice: () => liveSlice,
  }
})
