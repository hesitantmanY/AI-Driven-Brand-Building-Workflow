import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'

/*
 * W4 migration store. The runtime state.work4 object stays the persistence
 * source; hydrate() attaches a reactive facade to that live slice. All Vue
 * edits go through actions here, while runtime parsing/markdown/export helpers
 * remain callable as pure services.
 */

const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)
const newId = prefix => prefix + '_' + Math.random().toString(36).slice(2, 10)
const text = value => String(value == null ? '' : value)

const BUSINESS_TYPES = ['product', 'service', 'platform', 'content']
const LEGACY_BUSINESS_TYPES = { physical: 'product', hybrid: 'service' }
function normalizeBusinessType(value) {
  const next = LEGACY_BUSINESS_TYPES[value] || value
  return BUSINESS_TYPES.includes(next) ? next : 'product'
}

const TABLE_DEFAULTS = {
  tiers: { name: '', targetSegment: '', price: null, unit: '', hero: false, notes: '' },
  channelPricing: { channel: '', priceAdjustment: '', rationale: '' },
  promotions: { occasion: '', discount: '', period: '' },
  skus: { name: '', specs: '', price_range: '', differentiator: '' },
  advertising: { media: '', budgetShare: null, message: '', kpi: '' },
  pr: { event: '', timing: '', expectedReach: '' },
  salesPromotion: { tactic: '', mechanic: '', period: '' },
}

const NUMBER_COLUMNS = new Set(['price', 'budgetShare', 'share'])
const CHECK_COLUMNS = new Set(['hero'])

function tagArray(value) {
  if (Array.isArray(value)) {
    return value
      .map(item => text(typeof item === 'object' ? item?.value : item).trim())
      .filter(Boolean)
  }
  return text(value)
    .split(/[,，、;；\n]/)
    .map(item => item.replace(/^[\s\-*•·]+/, '').trim())
    .filter(Boolean)
}

function normalizeRows(list, key) {
  const source = Array.isArray(list) ? list : []
  const defaults = TABLE_DEFAULTS[key] || {}
  return source.filter(isObject).map(row => {
    if (!text(row.id).trim()) row.id = newId(key)
    for (const [field, fallback] of Object.entries(defaults)) {
      if (NUMBER_COLUMNS.has(field)) {
        const number = row[field] === '' || row[field] == null ? null : Number(row[field])
        row[field] = Number.isFinite(number) ? number : null
      } else if (CHECK_COLUMNS.has(field)) {
        row[field] = !!row[field]
      } else if (typeof row[field] !== 'string') {
        row[field] = fallback
      }
    }
    return row
  })
}

function guessPartnerSide(name) {
  const Work4 = window.Work4
  if (typeof Work4?.guessPartnerSide === 'function') {
    try { return Work4.guessPartnerSide(name) || '' } catch (_) { /* fall through */ }
  }
  const normalized = text(name).toLowerCase()
  const online = ['平台', '电商', '天猫', '淘宝', '京东', '拼多多', 'amazon', 'tiktok', 'shopee', 'lazada', '独立站', '官网', '小程序', 'app', '直播']
  const offline = ['经销', '代理', '商超', 'ka', '超市', '门店', '专柜', '直营', '批发', '分销', '连锁']
  if (online.some(word => normalized.includes(word))) return '线上'
  if (offline.some(word => normalized.includes(word))) return '线下'
  return ''
}

function normalizePartners(list) {
  return (Array.isArray(list) ? list : []).map(item => {
    if (isObject(item)) {
      const name = text(item.name).trim()
      if (!name) return null
      return {
        ...item,
        id: text(item.id).trim() || newId('partner'),
        name,
        side: item.side === '线上' || item.side === '线下' ? item.side : '',
      }
    }
    const name = text(item).trim()
    if (!name) return null
    return { id: newId('partner'), name, side: guessPartnerSide(name) }
  }).filter(Boolean)
}

function normalizeStructure(structure) {
  const groups = (Array.isArray(structure) ? structure : []).filter(isObject).map(group => {
    if (!text(group.id).trim()) group.id = newId('channel_group')
    group.name = text(group.name).trim()
    group.children = (Array.isArray(group.children) ? group.children : [])
      .filter(isObject)
      .map(child => {
        const share = child.share === '' || child.share == null ? 0 : Number(child.share)
        return {
          ...child,
          id: text(child.id).trim() || newId('channel'),
          name: text(child.name),
          share: Number.isFinite(share) ? Math.max(0, Math.min(100, share)) : 0,
        }
      })
    return group
  }).filter(group => group.name || group.children.length)

  // 位置契约只约束两个标准桶（线上排在线下之前）；一级分组名是用户可改的，
  // 其它分组按原顺序原样保留。旧实现只留 [线上,线下]，改名一次就整组丢数据。
  const online = groups.find(group => group.name === '线上')
  const offline = groups.find(group => group.name === '线下')
  if (online && offline && groups.indexOf(offline) < groups.indexOf(online)) {
    groups.splice(groups.indexOf(offline), 1)
    groups.splice(groups.indexOf(online) + 1, 0, offline)
  }
  if (groups.length < 2) {
    if (!online) groups.unshift({ id: newId('channel_group'), name: '线上', children: [] })
    if (!offline && groups.length < 2) groups.push({ id: newId('channel_group'), name: '线下', children: [] })
  }
  return groups
}

function normalize(slice) {
  if (!isObject(slice)) slice = {}

  // 加载期迁移（Work4.migrations）只在 core-runtime 的 mergeWithDefaults 里跑一次；
  // hydrate 每次挂载都重跑一遍，会把用户刚写下的内容再归一化一次。

  if (!isObject(slice.route)) slice.route = {}
  const route = slice.route
  if (route.scope !== 'domestic') route.scope = 'global'
  for (const key of ['oemType', 'entryMode', 'politicalPower']) {
    if (typeof route[key] !== 'string') route[key] = ''
  }
  route.politicalPowerAi = route.politicalPowerAi === true
  route.light = Array.isArray(route.light) ? route.light.map(text).filter(Boolean) : []

  if (!isObject(slice.product)) slice.product = {}
  const product = slice.product
  for (const key of [
    'name', 'description', 'physicalFeatures', 'serviceOffering', 'technologyMoat',
    'certifications', 'localization', 'serviceLocalization', 'people', 'process',
    'physicalEvidence', 'aiResult',
  ]) {
    if (typeof product[key] !== 'string') product[key] = ''
  }
  product.coreDifferentiators = tagArray(product.coreDifferentiators)
  product.skus = normalizeRows(product.skus, 'skus')
  product._aiGenerated = !!product._aiGenerated
  product.businessType = normalizeBusinessType(product.businessType)
  if (!isObject(product.adoptedSegments)) product.adoptedSegments = {}

  if (!isObject(slice.price)) slice.price = {}
  const price = slice.price
  for (const key of [
    'strategy', 'strategyNote', 'competitorPrices', 'aiResult',
    'ppp', 'pricingNumbers', 'fxSensitivity',
  ]) {
    if (typeof price[key] !== 'string') price[key] = ''
  }
  for (const key of ['competitorPrices', 'ppp', 'pricingNumbers', 'fxSensitivity']) {
    if (window.Work4?.isScaffoldText?.(key, price[key])) price[key] = ''
  }
  for (const key of ['tiers', 'channelPricing', 'promotions']) {
    price[key] = normalizeRows(price[key], key)
  }
  price._aiGenerated = !!price._aiGenerated
  if (!isObject(price.adoptedSegments)) price.adoptedSegments = {}

  if (!isObject(slice.place)) slice.place = {}
  const place = slice.place
  for (const key of [
    'onlineSelf', 'onlineThird', 'offlineDirect', 'offlineDistrib', 'offlineRetail',
  ]) {
    place[key] = tagArray(place[key])
  }
  for (const key of [
    'onlineNotes', 'offlineNotes', 'channelIncentives', 'aiResult', 'localChannelRelations',
  ]) {
    if (typeof place[key] !== 'string') place[key] = ''
  }
  place.keyPartners = normalizePartners(place.keyPartners)
  place.structure = normalizeStructure(place.structure)
  place._aiGenerated = !!place._aiGenerated
  if (!isObject(place.adoptedSegments)) place.adoptedSegments = {}

  if (!isObject(slice.promotion)) slice.promotion = {}
  const promotion = slice.promotion
  for (const key of [
    'contentStrategy', 'aiResult', 'theme', 'context', 'taboos', 'kolTiers', 'language',
  ]) {
    if (typeof promotion[key] !== 'string') promotion[key] = ''
  }
  for (const key of ['advertising', 'pr', 'salesPromotion']) {
    promotion[key] = normalizeRows(promotion[key], key)
  }
  if (!isObject(promotion.crm)) promotion.crm = {}
  for (const key of ['tool', 'membership', 'repurchase', 'notes']) {
    if (typeof promotion.crm[key] !== 'string') promotion.crm[key] = ''
  }
  promotion._aiGenerated = !!promotion._aiGenerated
  if (!isObject(promotion.adoptedSegments)) promotion.adoptedSegments = {}

  return slice
}

function cleanDraftTags(value) {
  return tagArray(value)
}

export const useWork4Store = defineStore('work4', () => {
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
    syncFromSbu(false)
    bumpRevision()
    return data
  }

  function syncFromSbu(shouldSave = false) {
    const sbu = window.__gbw?.getState?.()?.work1?.sbu
    if (!sbu || !data.product) return false
    let changed = false
    const name = text(sbu.name)
    const description = text(sbu.summary)
    const businessType = normalizeBusinessType(sbu.businessType)
    if (data.product.name !== name) { data.product.name = name; changed = true }
    if (data.product.description !== description) { data.product.description = description; changed = true }
    if (data.product.businessType !== businessType) { data.product.businessType = businessType; changed = true }
    if (changed) bumpRevision()
    if (changed && shouldSave) save()
    return changed
  }

  function setRouteField(key, value) {
    if (!data.route || !['scope', 'oemType', 'entryMode', 'politicalPower'].includes(key)) return false
    if (key === 'scope') data.route.scope = value === 'domestic' ? 'domestic' : 'global'
    else {
      data.route[key] = text(value)
      if (key === 'politicalPower') data.route.politicalPowerAi = false
    }
    save()
    return true
  }

  function setPoliticalPower(value, aiGenerated = false) {
    if (!data.route) return false
    data.route.politicalPower = text(value)
    data.route.politicalPowerAi = aiGenerated === true
    save()
    return true
  }

  function toggleRouteLight(value) {
    if (!data.route) return false
    const list = data.route.light || (data.route.light = [])
    const index = list.indexOf(value)
    if (index >= 0) list.splice(index, 1)
    else list.push(value)
    save()
    return index < 0
  }

  function setProductField(key, value) {
    const allowed = [
      'physicalFeatures', 'serviceOffering', 'technologyMoat', 'certifications',
      'localization', 'serviceLocalization', 'people', 'process', 'physicalEvidence',
    ]
    if (!data.product || !allowed.includes(key)) return false
    data.product[key] = text(value)
    save()
    return true
  }

  function addProductTag(key, value) {
    if (key !== 'coreDifferentiators' || !data.product) return false
    const item = text(value).trim()
    if (!item) return false
    if (!Array.isArray(data.product[key])) data.product[key] = []
    data.product[key].push(item)
    save()
    return true
  }

  function addTableRow(section, key) {
    const table = data[section]?.[key]
    const defaults = TABLE_DEFAULTS[key]
    if (!Array.isArray(table) || !defaults) return -1
    table.push({ ...defaults, id: newId(key) })
    save()
    return table.length - 1
  }

  function addPriceTableRow(key) {
    return addTableRow('price', key)
  }

  function addPromotionTableRow(key) {
    return addTableRow('promotion', key)
  }

  function setTableValue(section, key, index, column, value) {
    const row = data[section]?.[key]?.[index]
    if (!row || !column) return false
    if (NUMBER_COLUMNS.has(column)) {
      const number = value === '' || value == null ? null : Number(value)
      row[column] = Number.isFinite(number) ? number : null
    } else if (CHECK_COLUMNS.has(column)) {
      row[column] = !!value
    } else {
      row[column] = text(value)
    }
    save()
    return true
  }

  function setPriceField(key, value) {
    if (!data.price || ![
      'strategy', 'strategyNote', 'competitorPrices', 'ppp', 'pricingNumbers', 'fxSensitivity',
    ].includes(key)) return false
    data.price[key] = text(value)
    save()
    return true
  }

  function setPlaceText(key, value) {
    if (!data.place || ![
      'onlineNotes', 'offlineNotes', 'channelIncentives', 'localChannelRelations',
    ].includes(key)) return false
    data.place[key] = text(value)
    save()
    return true
  }

  function addPlaceTag(key, value) {
    if (!data.place || ![
      'onlineSelf', 'onlineThird', 'offlineDirect', 'offlineDistrib', 'offlineRetail',
    ].includes(key)) return false
    const item = text(value).trim()
    if (!item) return false
    if (!Array.isArray(data.place[key])) data.place[key] = []
    data.place[key].push(item)
    save()
    return true
  }

  function addPlacePartner(name) {
    if (!data.place) return -1
    const value = text(name).trim()
    if (!value) return -1
    data.place.keyPartners.push({
      id: newId('partner'),
      name: value,
      side: '',
    })
    save()
    return data.place.keyPartners.length - 1
  }

  function setPlacePartnerSide(index, side) {
    const partner = data.place?.keyPartners?.[index]
    if (!partner || !['线上', '线下'].includes(side)) return false
    partner.side = partner.side === side ? '' : side
    save()
    return true
  }

  function addPlaceStructureChannel(groupIndex) {
    const group = data.place?.structure?.[groupIndex]
    if (!group) return -1
    if (!Array.isArray(group.children)) group.children = []
    group.children.push({ id: newId('channel'), name: '', share: 0 })
    save()
    return group.children.length - 1
  }

  function setStructureGroupName(groupIndex, value) {
    const group = data.place?.structure?.[groupIndex]
    if (!group) return false
    group.name = text(value)
    save()
    return true
  }

  function setStructureField(groupIndex, childIndex, key, value) {
    const child = data.place?.structure?.[groupIndex]?.children?.[childIndex]
    if (!child || !['name', 'share'].includes(key)) return false
    if (key === 'share') {
      const number = value === '' || value == null ? 0 : Number(value)
      child.share = Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : 0
    } else {
      child.name = text(value)
    }
    save()
    return true
  }

  function setPromotionField(key, value) {
    if (!data.promotion || ![
      'contentStrategy', 'theme', 'context', 'taboos', 'kolTiers', 'language',
    ].includes(key)) return false
    data.promotion[key] = text(value)
    save()
    return true
  }

  function setCrmField(key, value) {
    if (!data.promotion?.crm || !['tool', 'membership', 'repurchase', 'notes'].includes(key)) return false
    data.promotion.crm[key] = text(value)
    save()
    return true
  }

  function prefillPriceContexts(shouldSave = false) {
    const price = data.price
    if (!price) return false
    let changed = false
    for (const key of ['competitorPrices', 'ppp', 'pricingNumbers', 'fxSensitivity']) {
      if (window.Work4?.isScaffoldText?.(key, price[key])) {
        price[key] = ''
        changed = true
      }
    }
    if (changed) bumpRevision()
    if (changed && shouldSave) save()
    return changed
  }

  function applyDraftText(section, rawText) {
    const Work4 = window.Work4
    const target = data[section]
    if (!target) return { ok: false, n: 0, total: 0, reason: '未知步骤' }
    if (typeof Work4?.caseLocked === 'function' && Work4.caseLocked()) {
      return { ok: false, n: 0, total: 0, reason: '案例浏览中，不可修改' }
    }

    const obj = Work4?.extractStepJsonObject?.(rawText)
    const specs = Work4?.stepSpecs?.(section) || []
    let written = 0
    const warnings = []
    const keepWarning = label => warnings.push(label + ' 返回空结果，已保留原值')

    if (obj) {
      for (const spec of specs) {
        if (!(spec.key in obj) || obj[spec.key] == null) continue
        const value = obj[spec.key]
        const label = spec.key === 'keyPartners' ? '关键伙伴' : (spec.name || spec.key)
        if (spec.kind === 'tags') {
          const tags = cleanDraftTags(value)
          if (tags.length) {
            target[spec.key] = tags
            written++
          } else {
            keepWarning(label)
          }
        } else if (spec.kind === 'partners' || spec.kind === 'table' || spec.kind === 'structure') {
          if (Array.isArray(value) && !value.length) {
            keepWarning(label)
            continue
          }
          const schema = spec.kind === 'partners'
            ? 'partnerList'
            : (spec.kind === 'structure' ? 'structure' : spec.schema)
          const parsed = Work4?.parseStructured?.(
            '```json\n' + JSON.stringify(value) + '\n```',
            schema,
          )
          if (parsed?.ok && Array.isArray(parsed.value) && parsed.value.length) {
            if (spec.kind === 'structure') target.structure = normalizeStructure(parsed.value)
            else if (spec.kind === 'partners') target.keyPartners = normalizePartners(parsed.value)
            else target[spec.key] = normalizeRows(parsed.value, spec.key)
            written++
            if (parsed.warnings?.length) warnings.push(...parsed.warnings)
          } else {
            warnings.push(label + ' 解析失败，已保留原值' + (parsed?.reason ? '：' + parsed.reason : ''))
          }
        } else if (spec.kind === 'crm') {
          const crm = isObject(value) ? value : {}
          target.crm = target.crm || {}
          let wrote = 0
          for (const key of ['tool', 'membership', 'repurchase', 'notes']) {
            if (crm[key] !== undefined) {
              target.crm[key] = text(crm[key]).trim()
              wrote++
            }
          }
          if (wrote) written++
          else keepWarning(label)
        } else if (spec.kind === 'enum') {
          const next = text(value)
          if (spec.values?.includes(next)) {
            target[spec.key] = next
            written++
          } else {
            warnings.push((spec.name || spec.key) + ' 值不在可选范围，已保留原值（' + next.slice(0, 20) + '）')
          }
        } else {
          target[spec.key] = text(value).trim()
          written++
        }
      }
    }

    const narrative = text(rawText)
      .replace(/```(?:json|JSON)?[\s\S]*?```/g, '')
      .trim()
    target._aiGenerated = true
    target.aiResult = narrative && typeof Work4?._prettifyJsonBlocks === 'function'
      ? Work4._prettifyJsonBlocks(narrative)
      : narrative
    target.adoptedSegments = {}
    if (narrative) {
      const segments = Work4?.segResult?.(target.aiResult) || []
      segments.forEach(segment => {
        target.adoptedSegments[segment.segId] = {
          at: Date.now(),
          source: 'bulk',
          targetField: null,
        }
      })
    }

    save()

    if (!obj) {
      return {
        ok: false,
        n: 0,
        total: specs.length,
        reason: '未找到字段 JSON 对象',
        warnings,
      }
    }
    if (!written && !warnings.length) {
      return { ok: false, n: 0, total: specs.length, reason: '对象里没有可用字段', warnings }
    }
    return { ok: true, n: written, total: specs.length, warnings }
  }

  function clearNarrative(section) {
    const target = data[section]
    if (!target || (typeof window.Work4?.caseLocked === 'function' && window.Work4.caseLocked())) return false
    target.aiResult = ''
    target.adoptedSegments = {}
    save()
    return true
  }

  return {
    data,
    revision,
    hydrate,
    save,
    syncFromSbu,
    setRouteField,
    setPoliticalPower,
    toggleRouteLight,
    setProductField,
    addProductTag,
    addTableRow,
    addPriceTableRow,
    addPromotionTableRow,
    setTableValue,
    setPriceField,
    setPlaceText,
    addPlaceTag,
    addPlacePartner,
    setPlacePartnerSide,
    addPlaceStructureChannel,
    setStructureGroupName,
    setStructureField,
    setPromotionField,
    setCrmField,
    prefillPriceContexts,
    applyDraftText,
    clearNarrative,
    liveSlice: () => liveSlice,
  }
})
