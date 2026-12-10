/* App service (M1b) — ported from docs/lib/app.js.

   The runtime module stayed behind as the node-test copy; the browser now gets
   this service through installAppService(), which keeps the public
   `window.App` facade that workshops, UI CTAs and the shell markup call.

   URL ownership moved to Vue Router in this phase: syncUrl / posFromUrl /
   restoreFromUrl are gone. goWork/goStep push their position through
   notifyPosition() → the router writer; URL reconciliation replaces the
   current entry. Incoming query changes come back through handleRouteQuery()
   (router.afterEach) and applyRouteQuery(). */
import {
  getState, replaceState, defaultState, mergeWithDefaults, runSchemaMigrations,
  getDirty, setDirty, setLastServerStamp,
} from './state'
import { buildPositionQuery, parsePositionQuery, positionMatches, sameQuery, WORK_IDS } from './position'

const gbw = () => window.__gbw || {}
const S = () => getState()
const workModule = n => ({ 1: window.Work1, 2: window.Work2, 3: window.Work3, 4: window.Work4, 5: window.Work5 }[n] || null)
const el = (...args) => gbw().el(...args)
const $ = selector => (typeof gbw().$ === 'function' ? gbw().$(selector) : document.querySelector(selector))
const $$ = selector => (typeof gbw().$$ === 'function' ? gbw().$$(selector) : Array.from(document.querySelectorAll(selector)))
const toast = (message, ms) => { if (typeof window.showToast === 'function') window.showToast(message, ms) }
const saveNow = () => (typeof window.saveNow === 'function' ? window.saveNow() : Promise.resolve(true))
const apiUrl = path => (typeof window.apiUrl === 'function' ? window.apiUrl(path) : path)
const settingsDefaults = () => gbw().DEFAULT_SETTINGS || {}
const backendOnline = () => (typeof gbw().isBackendOnline === 'function' ? gbw().isBackendOnline() : false)

function emitChrome(name, detail) {
  if (typeof window.CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(name, { detail }))
  }
}

let positionWriter = null
let booting = true
let suppressPosition = 0

function currentPosition() {
  const state = S()
  return {
    work: App.currentWork,
    step: App.currentStep,
    case: state?.meta?.demoCase || null,
  }
}

function emitPosition() {
  if (typeof window.CustomEvent !== 'function') return
  window.dispatchEvent(new CustomEvent('gbw:position-changed', { detail: currentPosition() }))
}

function notifyPosition(options = {}) {
  emitPosition()
  if (booting || suppressPosition > 0 || typeof positionWriter !== 'function') return
  positionWriter(currentPosition(), options)
}

/* Router writer: user navigation adds a history entry; URL reconciliation
   replaces the current entry. Both preserve unrelated query params. */
export function createPositionWriter(router) {
  return (position, { replace = false } = {}) => {
    const route = router.currentRoute.value
    const query = buildPositionQuery(route.query, position)
    if (sameQuery(query, route.query)) return
    const navigate = replace ? router.replace : router.push
    const navigation = navigate({ query })
    if (navigation?.catch) navigation.catch(() => {})
  }
}

/* Router → app. Called from router.afterEach after boot; the initial query is
   applied explicitly by the shell once App.init() has rendered the workspace. */
export async function handleRouteQuery(query) {
  if (booting || !App._ready) return
  if (positionMatches(query, currentPosition())) return
  await applyRouteQuery(query)
}

/* Apply a parsed URL position: case deep link first (it re-renders the
   workspace), then work/step. Invalid params fall back silently. */
export async function applyRouteQuery(query) {
  const pos = parsePositionQuery(query)
  if (!pos) { notifyPosition({ replace: true }); return }
  suppressPosition++
  try {
    if (pos.case) {
      const state = S()
      if (state?.meta?.demoCase !== pos.case) {
        if (typeof window.Cases?.has === 'function' && window.Cases.has(pos.case)) {
          await App.toggleDemo(pos.case)
        } else {
          pos.case = null
        }
      }
    }
    if (pos.work && WORK_IDS.includes(pos.work)) App.goWork(pos.work)
    if (pos.step) {
      const mod = workModule(App.currentWork)
      if (Array.isArray(mod?.steps) && mod.steps.some(step => step.id === pos.step)) App.goStep(pos.step)
    }
  } finally {
    suppressPosition--
  }
  notifyPosition({ replace: true })
}

export function endBoot() { booting = false }
export function isBooting() { return booting }

/* Shell entry point: hand URL ownership over once the workspace is rendered. */
export async function applyInitialRoute(query) {
  booting = false
  if (!App._ready) return
  if (positionMatches(query, currentPosition())) { notifyPosition({ replace: true }); return }
  await applyRouteQuery(query)
}

export function setPositionWriter(writer) {
  positionWriter = typeof writer === 'function' ? writer : null
}

const App = {
  currentWork: 1,
  currentStep: 1,
  _ready: false,

  // 2026-09-01：work2 毒切片自愈（沿用旧 App 的判据与 toast 文案）。
  healWork2(st) {
    if (st && st.work2 && typeof st.work2 === 'object' && !Array.isArray(st.work2)) return false
    st.work2 = (typeof window.Work2 !== 'undefined' && window.Work2.defaultData) ? window.Work2.defaultData() : {}
    return true
  },

  // DEBT-2：嵌套毒值兜底（容器类型错配回退默认值）。
  _healContainers(node, def) {
    let healed = false
    Object.keys(def).forEach(key => {
      const dv = def[key]
      const value = node[key]
      if (value === undefined) return
      if (Array.isArray(dv) && !Array.isArray(value)) { node[key] = dv; healed = true }
      else if (dv && typeof dv === 'object' && !Array.isArray(dv)) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) { node[key] = dv; healed = true }
        else if (this._healContainers(value, dv)) healed = true
      }
    })
    return healed
  },

  healNested(st) {
    if (!st || typeof st !== 'object') return false
    let healed = false
    WORK_IDS.forEach(n => {
      const key = 'work' + n
      const mod = workModule(n)
      const def = mod && typeof mod.defaultData === 'function' ? mod.defaultData() : null
      if (!def) return
      if (!st[key] || typeof st[key] !== 'object' || Array.isArray(st[key])) {
        st[key] = def
        healed = true
      } else if (this._healContainers(st[key], def)) healed = true
    })
    return healed
  },

  async init() {
    const Interaction = window.Interaction
    if (Interaction && typeof Interaction.installTargetTips === 'function') Interaction.installTargetTips()
    this.observeShellLayout()
    this.observeCaseLock()
    // 1. Backend is mandatory — block with instructions if unreachable.
    const ok = typeof window.Backend?.health === 'function' ? await window.Backend.health() : false
    if (!ok) {
      const blocker = $('#backendBlocker')
      if (blocker) blocker.classList.add('open')
      return
    }
    // 2. Config from server (source of truth for API settings).
    let cfg = { ...settingsDefaults(), apiKeyExists: false }
    try { cfg = await (await fetch(apiUrl('/api/config'))).json() } catch {}
    replaceState(defaultState())
    const fresh = S()
    if (!fresh) return
    fresh.settings.api = { ...cfg, apiKey: cfg.apiKeyExists ? '********' : '' }
    // 3. Load state from server; first run migrates runtime localStorage data.
    let data = typeof window.Store?.load === 'function' ? await window.Store.load() : null
    if (!data && typeof window.Store?.migrateFromLocalStorage === 'function') {
      data = await window.Store.migrateFromLocalStorage()
      if (data) toast('已将浏览器本地数据迁移到服务器')
    }
    if (data) {
      const keepApi = S()?.settings?.api
      replaceState(mergeWithDefaults(data))
      if (S()?.settings) S().settings.api = keepApi  // server config wins over saved copy
    }
    // 4. 未保存时关闭/刷新 → 浏览器原生确认弹窗。
    window.addEventListener('beforeunload', event => {
      if (getDirty()) { event.preventDefault(); event.returnValue = '' }
    })
    // 5. 初始保存状态（与服务器数据一致 = 已保存）
    setDirty(false)
    // BIZ03：对账基准 = 本页签载入时服务器上的 savedAt。
    setLastServerStamp(S()?.meta?.savedAt || null)
    if (!S()?.meta?.isDemo) this.setSaveStatus('已保存')
    if (S()?.meta?.demoCase) this.setDemoState({ active: true, caseKey: S().meta.demoCase })
    // 5.6 案例数据新鲜度。
    try { this.refreshCaseIfStale(S()) } catch (e) { console.warn('[case refresh]', e) }
    // 5.5 每 2 分钟自动保存。
    setInterval(() => { if (getDirty() && S()) saveNow() }, 120000)
    // 6. Render.
    this.renderAll()
    this.bindKeys()
    this.updateSummary()
    if (typeof window.Work1 !== 'undefined' && window.Work1.BUILD) this.setBuildTag('b:' + window.Work1.BUILD)
    if (typeof window.DemoMenu?.init === 'function') {
      try { window.DemoMenu.init() } catch (e) { console.error('[DemoMenu.init] failed:', e) }
    } else {
      setTimeout(() => { if (typeof window.DemoMenu !== 'undefined') { try { window.DemoMenu.init() } catch (e) { console.error(e) } } }, 50)
    }
    this._ready = true
  },

  bindKeys() {
    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key >= '1' && event.key <= '5') {
        event.preventDefault(); this.goWork(parseInt(event.key))
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault(); window.SavePanel?.open()
      }
    })
  },

  observeShellLayout() {
    if (typeof ResizeObserver === 'undefined') return
    const shell = [document.querySelector('.narrow-width-notice'), document.querySelector('.demo-banner'), document.querySelector('.masthead'), document.querySelector('.tabs')]
    const update = () => {
      const names = ['--width-notice-height', '--demo-banner-height', '--masthead-height', '--tabs-height']
      shell.forEach((node, i) => document.documentElement.style.setProperty(names[i], (node?.offsetHeight || 0) + 'px'))
    }
    const observer = new ResizeObserver(update)
    shell.filter(Boolean).forEach(node => observer.observe(node))
    // Display:none → block does not reliably fire ResizeObserver; the class
    // toggle on the demo banner must re-measure the sticky stack explicitly.
    const banner = document.querySelector('.demo-banner')
    if (banner && typeof MutationObserver !== 'undefined') {
      this._bannerObserver = new MutationObserver(update)
      this._bannerObserver.observe(banner, { attributes: true, attributeFilter: ['class'] })
    }
    update()
    this._shellObserver = observer
  },

  syncCaseLock() {
    const state = S()
    const locked = !!(state?.meta?.isDemo || state?.meta?.demoCase)
    const originals = this._caseControls || (this._caseControls = new WeakMap())
    for (let n = 1; n <= 5; n++) {
      const scope = document.getElementById('steps' + n)
      if (!scope) continue
      scope.querySelectorAll('button,input,textarea,select,[contenteditable],[tabindex]').forEach(control => {
        // Read-only navigation (upstream links / step CTAs), the persona card's
        // expand toggle and 代表性文档 disclosure stay clickable in demo; editors
        // remain locked.
        if (control.matches?.('.provenance-go,.metric-next button,[data-readonly-nav],.persona-card-toggle,.w3-docs-check')) return
        if (locked) {
          if (!originals.has(control)) originals.set(control, {
            disabled: control.disabled, readOnly: control.readOnly,
            editable: control.getAttribute('contenteditable'), tabindex: control.getAttribute('tabindex'),
            ariaReadonly: control.getAttribute('aria-readonly'),
          })
          if (control.matches('button,select,input[type=checkbox],input[type=radio],input[type=range],input[type=file],input[type=button],input[type=submit]')) control.disabled = true
          else if (control.matches('input,textarea')) { control.readOnly = true; control.setAttribute('aria-readonly', 'true') }
          if (control.hasAttribute('contenteditable')) { control.setAttribute('contenteditable', 'false'); control.setAttribute('aria-readonly', 'true') }
          if (!control.matches('input,textarea,select,button') && control.hasAttribute('tabindex')) control.setAttribute('tabindex', '-1')
        } else if (originals.has(control)) {
          const original = originals.get(control)
          if (original.disabled !== undefined) control.disabled = original.disabled
          if (original.readOnly !== undefined) control.readOnly = original.readOnly
          for (const [attr, key] of [['contenteditable', 'editable'], ['tabindex', 'tabindex'], ['aria-readonly', 'ariaReadonly']]) {
            if (original[key] === null) control.removeAttribute(attr); else control.setAttribute(attr, original[key])
          }
          originals.delete(control)
        }
      })
    }
  },

  observeCaseLock() {
    if (typeof MutationObserver === 'undefined' || this._caseObserver) return
    this._caseObserver = new MutationObserver(() => this.syncCaseLock())
    for (let n = 1; n <= 5; n++) {
      const scope = document.getElementById('steps' + n)
      if (scope) this._caseObserver.observe(scope, { childList: true, subtree: true })
    }
  },

  goWork(n, stepId = null) {
    this.currentWork = n
    const state = S()
    if (state?.meta) state.meta.currentWork = n
    $$('.workshop').forEach(section => section.classList.toggle('active', +section.dataset.workshop === n))
    $$('.tab').forEach(tab => {
      tab.classList.toggle('active', +tab.dataset.work === n)
      tab.setAttribute('aria-current', +tab.dataset.work === n ? 'page' : 'false')
    })
    this.renderSubtabs(n)
    this.bindSubtabs()
    const steps = this.workshopSteps(n)
    const first = steps[0]?.id || 1
    const target = stepId && steps.some(step => step.id === stepId) ? stepId : first
    this.goStep(target)
    // 2026-09-01 wayfinder T03：进入 W5 即同步上游章节。
    if (n === 5) {
      try {
        if (typeof window.Work5 !== 'undefined' && typeof window.Work5.autoSync === 'function' && !(S()?.meta?.isDemo)) {
          Promise.resolve(window.Work5.autoSync()).catch(e => console.warn('[W5 autoSync]', e))
        }
      } catch (e) { console.warn('[W5 autoSync hook]', e) }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  },

  renderSubtabs(n) {
    const bar = $('#subtabsBar')
    if (!bar) return
    bar.innerHTML = ''
    const mod = workModule(n)
    if (!mod || !mod.steps || mod.steps.length <= 1) {
      bar.style.display = 'none'
      return
    }
    bar.style.display = ''
    const state = S()
    mod.steps.forEach(s => {
      const match = s.label.match(/^(\S+)\s+(.+)$/)
      const num = match ? match[1] : ''
      const txt = match ? match[2] : s.label
      // 决策 10：work1 指标步骤显示已回填实测分角标
      let badge = null
      if (mod === window.Work1 && s.id === 'metrics') {
        const count = (state?.work1?.metrics?.dimensions || []).reduce((acc, dim) =>
          acc + (dim.secondaries || []).reduce((x, secondary) => x + (secondary.actual != null ? 1 : 0), 0), 0)
        if (count > 0) badge = el('span', { class: 'subtab-badge' }, '回填 ' + count)
      }
      const button = el('button', { class: 'subtab', type: 'button', 'data-target': s.id },
        num ? el('span', { class: 'sub-num' }, num) : null,
        txt,
        badge,
      )
      bar.appendChild(button)
    })
    this.subtabMod = mod
    // Re-rendering the bar must keep the current step active.
    $$('#subtabsBar .subtab').forEach(tab => {
      const active = tab.dataset.target === this.currentStep
      tab.classList.toggle('active', active)
      tab.setAttribute('aria-current', active ? 'step' : 'false')
    })
  },

  bindSubtabs() {
    if (this._subtabBound) return
    const bar = $('#subtabsBar')
    if (!bar) return
    // Vue 拥有子步栏（ShellSubtabs.vue 在每个按钮上绑了自己的 @click）：
    // 这里再挂委托监听会让一次点击跑两遍 goStep。
    if (bar.dataset?.vueOwned === 'true') return
    this._subtabBound = true
    bar.addEventListener('click', event => {
      const button = event.target.closest('.subtab')
      if (!button) return
      this.goStep(button.dataset.target)
    })
  },

  workshopSteps(n) {
    return workModule(n)?.steps || []
  },

  stepModule(n) {
    return workModule(n)
  },

  goStep(id) {
    if (!this.currentWork) return
    const wMod = workModule(this.currentWork)
    if (!wMod) return
    const validIds = (wMod.steps || []).map(s => s.id)
    if (!validIds.includes(id)) return
    this.currentStep = id
    const state = S()
    if (state?.meta) state.meta.currentStep = id
    // User navigation adds a browser history entry.
    notifyPosition()
    const wEl = document.querySelector(`.workshop[data-workshop="${this.currentWork}"]`)
    if (!wEl) return
    $$('.step', wEl).forEach(section => section.classList.toggle('active', section.dataset.step === id))
    $$('#subtabsBar .subtab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.target === id)
      tab.setAttribute('aria-current', tab.dataset.target === id ? 'step' : 'false')
    })
    // 切步时重渲染目标步（依赖上游状态）。
    try { if (wMod.renderStep) wMod.renderStep(id) } catch (e) { console.error('[goStep render] W' + this.currentWork + '.' + id + ' failed:', e) }
    if (typeof window.Runner !== 'undefined' && window.Runner.renderUI) window.Runner.renderUI()
    this.syncCaseLock()
    const bar = $('#subtabsBar')
    const header = document.querySelector('.masthead')
    const tabs = document.querySelector('.tabs')
    const notice = document.querySelector('.narrow-width-notice')
    const yOffset = -(bar?.offsetHeight || 0) - (header?.offsetHeight || 0) - (tabs?.offsetHeight || 0) - (notice?.offsetHeight || 0) - 8
    const top = wEl.getBoundingClientRect().top + window.scrollY + yOffset
    window.scrollTo({ top, behavior: 'smooth' })
  },

  renderAll(options = {}) {
    const state = S()
    if (!state) return
    // Rendering walks through the first sub-step before restoring the saved
    // one. Publish the completed position once so async router navigation
    // callbacks cannot race the intermediate step and bounce the app back.
    suppressPosition++
    try {
      this._renderAll(state)
    } finally {
      suppressPosition--
    }
    notifyPosition({ replace: true, ...options })
  },

  _renderAll(state) {
    if (this.healWork2(state)) toast('Workshop 2 数据已损坏，已重置为空白模板。', 3200)
    if (this.healNested(state)) toast('部分工作坊数据已损坏，已回退默认值。', 3200)
    if (typeof window.Settings !== 'undefined' && window.Settings.renderModeSwitch) window.Settings.renderModeSwitch()
    for (let n = 1; n <= 5; n++) {
      const mod = workModule(n)
      const steps = $(`#steps${n}`)
      if (!mod || !steps) continue
      steps.innerHTML = ''
      mod.steps.forEach((s, i) => {
        const section = el('section', { class: 'step' + (i === 0 ? ' active' : ''), 'data-step': s.id })
        steps.appendChild(section)
      })
    }
    // 决策 3：渲染前幂等回填实测分。
    if (typeof window.Work1 !== 'undefined' && window.Work1.backfillScores) {
      try { window.Work1.backfillScores() } catch (e) { console.error('[backfillScores] failed:', e) }
    }
    // Render ALL sub-steps for every workshop (long-doc展开).
    for (let n = 1; n <= 5; n++) {
      const mod = workModule(n)
      if (!mod) continue
      mod.steps.forEach(s => {
        try { if (mod.renderStep) mod.renderStep(s.id) } catch (e) { console.error('[renderStep] W' + n + '.' + s.id + ' failed:', e) }
      })
    }
    // Restore the user's last position (persisted in meta).
    const w = WORK_IDS.includes(state.meta?.currentWork) ? state.meta.currentWork : 1
    // Read the persisted step BEFORE goWork() overwrites it.
    const stepBefore = state.meta?.currentStep
    this.goWork(w)
    if (stepBefore && this.workshopSteps(w).some(s => s.id === stepBefore)) this.goStep(stepBefore)
    this.updateArchiveLabel()
    this.syncExportLock()
  },

  syncExportLock() {
    if (typeof window.ExportMenu !== 'undefined' && window.ExportMenu.sync) window.ExportMenu.sync()
  },

  updateSummary() {
    const state = S() || {}
    const sbu = state.work1?.sbu?.name || ''
    const tiers = (typeof window.Work2 !== 'undefined' && window.Work2.selectedTiers) ? window.Work2.selectedTiers() : { tier1: null }
    const market = tiers.tier1?.name || ''
    const value = state.work3?.proposition?.chosenValueText || state.work3?.candidates?.find(c => c.selected)?.name || ''
    const online = backendOnline()
    emitChrome('gbw:summary-changed', { sbu, market, value, backendOnline: online })
    const summary = $('#summaryBar')
    if (summary?.dataset?.vueOwned !== 'true') {
      const setText = (selector, text) => { const node = $(selector); if (node) node.textContent = text }
      setText('#sumSbu', sbu || '— 未填写')
      setText('#sumMarket', market || '— 未填写')
      setText('#sumValue', value || '— 未填写')
      const backend = $('#sumBackend')
      if (backend) {
        if (online) { backend.textContent = '已连接'; backend.style.color = 'var(--color-accent)' }
        else { backend.textContent = '未连接'; backend.style.color = 'var(--color-warn)' }
      }
    }
  },

  setSaveStatus(text) {
    const value = String(text || '— 未保存')
    const node = $('#saveStatus')
    if (node && node.closest?.('#summaryBar')?.dataset.vueOwned !== 'true') node.textContent = value
    emitChrome('gbw:save-status-changed', value)
  },

  /* 临时静默位置写入（计数式，必须成对调用）：导出 PDF 会临时跳到 W5 再跳回，
     这两次跳转不能往浏览器历史里塞记录。 */
  setPositionSuppressed(on) {
    suppressPosition = on ? suppressPosition + 1 : Math.max(0, suppressPosition - 1)
  },

  setBuildTag(text) {
    const value = String(text || '—')
    const node = $('#buildTag')
    if (node && node.closest?.('#summaryBar')?.dataset.vueOwned !== 'true') node.textContent = value
    emitChrome('gbw:build-tag-changed', value)
  },

  setDemoState({ active = false, caseKey = null } = {}) {
    const isActive = !!active
    const bannerText = isActive
      ? '当前案例：' + (caseKey || '') + ' · 只读浏览（可查看 / 复制文本）· 点「退出案例」回到进入前内容'
      : '— 已载入案例 · 可编辑可保存 · 点「退出案例」回到进入前的内容 —'
    const buttonLabel = isActive ? '退出案例' : '载入案例'
    const vueOwned = document.getElementById('shellNoticesHost')?.dataset.vueOwned === 'true'
    if (!vueOwned) {
      $('#demoBanner')?.classList.toggle('show', isActive)
      const text = $('#demoBannerText')
      if (text) text.textContent = bannerText
    }
    document.body.classList.toggle('is-demo', isActive)
    emitChrome('gbw:demo-state-changed', {
      active: isActive,
      caseKey: caseKey || null,
      bannerText,
      buttonLabel,
    })
  },

  updateArchiveLabel() {
    const meta = S()?.meta
    const payload = {
      visible: false,
      text: '',
      canRename: false,
      loadedFrom: meta?.loadedFrom || '',
      loadedFromId: meta?.loadedFromId || null,
    }
    if (meta?.demoCase) {
      payload.visible = true
      payload.text = '当前案例：' + meta.demoCase
    } else if (meta?.loadedFrom) {
      payload.visible = true
      payload.text = '当前：' + meta.loadedFrom
      payload.canRename = true
    }
    emitChrome('gbw:archive-state-changed', payload)
    if (document.getElementById('mastheadActions')?.dataset.vueOwned === 'true') return
    const label = $('#archiveLabel'); const txt = $('#archiveLabelText'); const btn = $('#archiveRenameBtn')
    if (!label || !txt || !btn) return
    label.hidden = !payload.visible
    txt.textContent = payload.text
    btn.hidden = !payload.canRename
    if (payload.canRename) {
      btn.setAttribute('aria-label', '重命名当前档案：' + meta.loadedFrom)
      btn.setAttribute('title', '重命名当前档案：' + meta.loadedFrom)
      btn.onclick = () => { if (meta.loadedFromId && typeof window.History !== 'undefined') window.History.rename(meta.loadedFromId) }
    }
  },

  save() { return saveNow() },

  async reset() {
    const state = S()
    if (state?.meta?.isDemo || state?.meta?.demoCase) { toast('案例浏览中，不可重置'); return }
    if (this._resetPending) return
    this._resetPending = true
    try {
      const Interaction = window.Interaction
      if (!Interaction) return
      if (!await Interaction.confirm({ title: '重置工作区？', message: '重置将清空当前五个工作坊内容。当前内容会先保存为历史版本，API 设置保留。是否重置？', confirmLabel: '重置工作区', trigger: document.activeElement })) return
      const execute = () => Interaction.runProtected({
        key: 'reset', archiveName: '重置前存档 ' + new Date().toLocaleString(), retry: execute,
        apply: () => {
          const keepApi = S()?.settings?.api
          const next = defaultState()
          next.settings.api = keepApi
          replaceState(next)
          Interaction.invalidateUndo()
        },
        refresh: () => { this.renderAll(); this.updateSummary(); this.updateArchiveLabel() },
        onComplete: () => toast('已重置工作区'),
      })
      return await execute()
    } finally { this._resetPending = false }
  },

  caseFp(loaded) {
    const json = JSON.stringify([loaded.work1, loaded.work2, loaded.work3, loaded.work4, loaded.work5])
    let hash = 5381
    for (let i = 0; i < json.length; i++) hash = ((hash << 5) + hash + json.charCodeAt(i)) | 0
    return hash
  },

  caseFpMigrated(loaded) {
    let probe
    try { probe = JSON.parse(JSON.stringify(loaded)) } catch (e) { probe = loaded }
    runSchemaMigrations(probe)
    return this.caseFp(probe)
  },

  applyCaseWorks(st, loaded) {
    if (loaded.work1) Object.assign(st.work1, loaded.work1)
    if (loaded.work2) Object.assign(st.work2, loaded.work2)
    if (loaded.work3) Object.assign(st.work3, loaded.work3)
    st.work4 = loaded.work4
    st.work5 = loaded.work5
    runSchemaMigrations(st)
  },

  refreshCaseIfStale(st) {
    const meta = st.meta
    if (!meta.demoCase) return false
    if (typeof window.Cases === 'undefined' || !window.Cases.has || !window.Cases.has(meta.demoCase)) return false
    let loaded
    try { loaded = window.Cases.load(meta.demoCase) } catch (e) { return false }
    if (!loaded) return false
    const fp = this.caseFpMigrated(loaded)
    if (fp === meta.caseFp) return false
    if (typeof window.Interaction !== 'undefined') window.Interaction.invalidateUndo()
    this.applyCaseWorks(st, loaded)
    meta.caseFp = fp
    saveNow()
    return true
  },

  async toggleDemo(caseKey) {
    const state = S()
    if (!state) return
    // 进入/退出案例 = 沙箱语义。
    if (state.meta.demoCase) {
      if (typeof window.Interaction !== 'undefined') window.Interaction.invalidateUndo()
      if (state.meta.demoSnapshot) {
        const keepApi = state.settings.api
        const restored = JSON.parse(JSON.stringify(state.meta.demoSnapshot))
        restored.settings.api = keepApi
        restored.meta.demoCase = null
        restored.meta.demoSnapshot = null
        restored.meta.isDemo = false
        replaceState(restored)
        await saveNow()
      } else {
        state.meta.demoCase = null
        state.meta.demoSnapshot = null
        state.meta.isDemo = false
      }
      this.setDemoState({ active: false })
      const current = S()
      if (current.meta.loadedFrom == null && current.meta.demoSnapshot?.meta?.loadedFrom) {
        current.meta.loadedFrom = current.meta.demoSnapshot.meta.loadedFrom
        current.meta.loadedFromId = current.meta.demoSnapshot.meta.loadedFromId
      }
    } else {
      if (!caseKey) {
        if (typeof window.DemoMenu !== 'undefined') window.DemoMenu.open()
        return
      }
      await saveNow()
      const snap = JSON.parse(JSON.stringify(state))
      if (typeof window.Cases === 'undefined' || !window.Cases.has(caseKey)) { toast('演示案例加载失败：' + caseKey); return }
      const loaded = window.Cases.load(caseKey)
      if (!loaded) { toast('演示案例加载失败：' + caseKey); return }
      this.applyCaseWorks(state, loaded)
      state.meta.caseFp = this.caseFp(loaded)
      state.meta.demoSnapshot = snap
      state.meta.isDemo = true
      if (typeof window.Interaction !== 'undefined') window.Interaction.invalidateUndo()
      state.meta.demoCase = caseKey
      state.meta.loadedFrom = null
      state.meta.loadedFromId = null
      if (typeof window.Work1 !== 'undefined' && window.Work1.steps && window.Work1.steps[0]) {
        state.meta.currentWork = 1
        state.meta.currentStep = window.Work1.steps[0].id
      }
      this.setDemoState({ active: true, caseKey })
    }
    this.renderAll({ replace: false })
    this.updateSummary()
    this.syncExportLock()
    if (S()?.meta?.demoCase) {
      requestAnimationFrame(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }) })
    }
  },

  exportMd() {
    const build = window.MarkdownExchange?.buildExportMarkdown
    const { markdown, filename } = build
      ? build({
          state: S(),
          workExports: {
            work1: window.Work1?.exportMd?.() || '',
            work2: window.Work2?.exportMd?.() || '',
            work3: window.Work3?.exportMd?.() || '',
            work4: window.Work4?.exportMd?.() || '',
            work5: window.Work5?.exportMd?.() || '',
          },
        })
      : { markdown: '', filename: 'brand-workshop.md' }
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const link = el('a', { href: URL.createObjectURL(blob), download: filename })
    link.click(); URL.revokeObjectURL(link.href)
  },

  importMd() {
    const state = S()
    if (state?.meta?.isDemo || state?.meta?.demoCase) { if (typeof window.showToast === 'function') window.showToast('案例浏览中，不可导入'); return }
    const input = el('input', { type: 'file', accept: '.md,.markdown,.txt' })
    input.addEventListener('change', async () => {
      const file = input.files[0]; if (!file) return
      await this._importFile(file)
    })
    input.click()
  },

  async _importFile(file, confirmed = false) {
    const state = S()
    if (this._importPending || state?.meta?.isDemo || state?.meta?.demoCase) return false
    this._importPending = true
    try {
      const text = await file.text()
      const parsed = (typeof window.MarkdownExchange !== 'undefined' && window.MarkdownExchange.parseEmbeddedMarkdown)
        ? window.MarkdownExchange.parseEmbeddedMarkdown(text)
        : { ok: false, reason: 'MarkdownExchange 未加载' }
      if (!parsed.ok) {
        toast(parsed.reason === 'no embedded data block' ? '无法识别：文件中没有嵌入的数据块'
          : (parsed.reason === 'data block parse failed' ? '数据块解析失败' : '导入失败'))
        return
      }
      const Interaction = window.Interaction
      if (!Interaction) return false
      if (!confirmed && !await Interaction.confirm({ title: '导入并覆盖当前工作区？', message: '导入「' + file.name + '」将覆盖当前五个工作坊内容。当前内容会先保存为历史版本，API 设置保留。是否导入？', confirmLabel: '导入并覆盖', trigger: document.activeElement })) return false
      return await Interaction.runProtected({
        key: 'import', archiveName: '导入前存档 ' + new Date().toLocaleString(), retry: () => this._importFile(file, true),
        apply: () => {
          const keepApi = S()?.settings?.api
          const next = mergeWithDefaults(parsed.state, { persistMigrations: false })
          next.settings.api = keepApi
          next.meta.isDemo = false; next.meta.demoCase = null; next.meta.demoSnapshot = null
          replaceState(next)
          Interaction.invalidateUndo()
          this.setDemoState({ active: false })
        },
        refresh: () => { this.renderAll(); this.updateSummary(); this.updateArchiveLabel() },
        onComplete: () => toast('导入完成：' + file.name),
      })
    } catch (e) { toast('导入失败：' + e.message); return false }
    finally { this._importPending = false }
  },
}

export function installAppService() {
  window.App = App
  return App
}

export { App }
