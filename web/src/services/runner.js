/* Runner service (M1b) — ported from docs/lib/runner.js.

   Global single-task lock for AI tasks: pause / abort / progress. The public
   `window.Runner` facade is installed by installRunner(); runtime workshops
   keep calling start/togglePause/abort exactly as before. The DOM contract of
   the button (inline progress row, opt-in loaders, parent capture guard) is
   unchanged on purpose — runner_button.test.js locks it. */
import { createApp, reactive } from 'vue'
import RunnerBarView from '../components/runner/RunnerBarView.vue'
import RunnerButtonView from '../components/runner/RunnerButtonView.vue'
import RunnerGlobalControl from '../components/runner/RunnerGlobalControl.vue'
import { getState } from './state'

const el = (...args) => window.__gbw.el(...args)
const toast = message => { if (typeof window.showToast === 'function') window.showToast(message) }
const settingsHasKey = () => (typeof window.Settings !== 'undefined' && window.Settings.hasKey ? window.Settings.hasKey() : !!getState()?.settings?.api?.apiKey)

function restoreButton(button, text) {
  button.disabled = false
  if (text != null) button.textContent = text
}

function loaderKind(button) {
  const data = button?.dataset || {}
  if (data.cupLoader === 'true') return 'cup'
  if (data.cradleLoader === 'true') return 'cradle'
  if (data.dominoLoader === 'true') return 'domino'
  if (data.squareLoader === 'true') return 'square'
  if (data.bounceLoader === 'true') return 'bounce'
  if (data.w2Loader === 'true') return 'w2'
  return ''
}

function runnerUiState(t) {
  if (!t._uiState) {
    t._uiState = reactive({
      label: t.label || '',
      paused: !!t.paused,
      aborted: !!t.aborted,
      done: Number(t.done) || 0,
      total: Number(t.total) || 0,
      unit: t.unit || '',
      elapsed: Number(t._elapsed) || 0,
      pausable: !!t.pausable,
      hamster: t.button?.dataset?.hamsterLoader === 'true',
      loader: loaderKind(t.button),
      terminal: '',
      controlVisible: false,
    })
  }
  return t._uiState
}

function syncRunnerUi(t) {
  if (!t) return null
  const state = runnerUiState(t)
  Object.assign(state, {
    label: t.label || '',
    paused: !!t.paused,
    aborted: !!t.aborted,
    done: Number(t.done) || 0,
    total: Number(t.total) || 0,
    unit: t.unit || '',
    elapsed: Number(t._elapsed) || 0,
    pausable: !!t.pausable,
    hamster: t.button?.dataset?.hamsterLoader === 'true',
    loader: loaderKind(t.button),
  })
  return state
}

function unmountRunnerButton(t) {
  if (!t?._buttonApp) return
  try { t._buttonApp.unmount() } catch (_) { /* button already detached */ }
  t._buttonApp = null
  try { delete t.button.__vue_app__ } catch (_) { /* read-only in strict hosts */ }
}

const Runner = {
  current: null,
  // Returns a task handle, or null if another task is running.
  start({ id, label, button, total = 0, pausable = false, onPause, onResume }) {
    const currentState = getState()
    if (currentState && currentState.meta && (currentState.meta.isDemo || currentState.meta.demoCase)) {
      toast('案例浏览中，不可用 AI')
      return null
    }
    if (this.current && !this.current._finished) {
      toast('已有 AI 任务进行中，请先中止当前任务')
      return null
    }
    const task = {
      id, label, button, total, pausable, onPause, onResume,
      controller: new AbortController(),
      status: 'running', paused: false, aborted: false, done: 0,
      _resume: null, _origText: '', _origHTML: null,
      _abortBtn: null, _bar: null, _tick: null, _timeEl: null, _titleEl: null,
      _inlineAbort: null, _guardHost: null, _guard: null, _finished: false,
    }
    if (button) {
      button.setAttribute?.('data-ai-task', 'true')
      task._origText = button.textContent
      task._origHTML = button.innerHTML
      task._stepHost = button.closest?.('#steps1, #steps2, #steps3, #steps4, #steps5')?.id || ''
      const abort = el('button', {
        class: 'abort-btn', type: 'button', title: '中止 AI 任务：' + label, 'aria-label': '中止 AI 任务：' + label,
        onclick: () => this.abort(),
      }, '×')
      const inlineProgress = button.classList.contains('ai-draft-btn') || button.classList.contains('primary')
      if (inlineProgress) {
        this._paintInlineProgress(task)
      } else {
        button.insertAdjacentElement('afterend', abort)
        task._abortBtn = abort
        const barHost = el('div')
        abort.insertAdjacentElement('afterend', barHost)
        syncRunnerUi(task)
        const barApp = createApp(RunnerBarView, { state: task._uiState })
        barApp.mount(barHost)
        task._bar = barHost
        task._barApp = barApp
        if (!pausable) button.disabled = true
        this._installGuard(task)
      }
    }
    this.current = task
    this.renderUI()
    this.observeTaskDOM()
    return task
  },
  /* Paint the running UI onto the task's button (inline-progress buttons).
     Extracted so attachButton() can repaint after a step remount. */
  _paintInlineProgress(t) {
    this._mountInlineRunner(t)
  },
  _paintW5PolishProgress(t) {
    this._mountInlineRunner(t)
  },
  _mountInlineRunner(t) {
    const button = t.button
    if (!button) return
    if (t._tick) { clearInterval(t._tick); t._tick = null }
    unmountRunnerButton(t)
    t._elapsed = t._elapsed || 0
    const state = syncRunnerUi(t)
    state.terminal = ''
    button.classList.add('running')
    button.classList.remove('w5-polish-complete', 'w5-polish-aborted', 'w5-polish-failed')
    button.classList.toggle('paused', !!t.paused)
    if (state.hamster) {
      button.classList.add('w5-polish-running')
      button.setAttribute('aria-busy', 'true')
    } else {
      button.classList.remove('w5-polish-running')
      button.removeAttribute?.('aria-busy')
    }
    button.innerHTML = ''
    const app = createApp(RunnerButtonView, {
      state,
      onAbort: () => this.abort(),
      onPause: () => this.togglePause(),
    })
    app.mount(button)
    t._buttonApp = app
    t._inlinePause = button.querySelector('.w5-polish-pause')
    t._inlineAbort = button.querySelector('.abort-inline')
    t._tick = setInterval(() => {
      t._elapsed++
      state.elapsed = t._elapsed
    }, 1000)
    this._installGuard(t)
  },
  /* 任务期间独占按钮：调用方的启动监听器注册得更早，挂在父节点捕获阶段
     拦住业务启动器，点内嵌「中止」放行。 */
  _installGuard(t) {
    const button = t.button; if (!button) return
    if (t._guard) { t._guardHost.removeEventListener('click', t._guard, true); t._guardHost = t._guard = null }
    const host = button.parentNode
    if (!host) return
    const guard = e => {
      if (!button.contains(e.target)) return
      if (t._inlineAbort && t._inlineAbort.contains(e.target)) return
      if (button.dataset?.hamsterLoader === 'true') {
        if (t._inlinePause && t._inlinePause.contains(e.target)) return
        e.preventDefault(); e.stopPropagation()
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
        return
      }
      e.preventDefault(); e.stopPropagation()
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
      if (t.pausable && !t.aborted) this.togglePause()
      else if (!t.aborted) this.abort()
    }
    host.addEventListener('click', guard, true)
    t._guardHost = host; t._guard = guard
  },
  /* A step remount during a task leaves task.button detached; rebind the live
     task to the freshly rendered button and repaint the running UI. */
  attachButton(button) {
    const t = this.current
    if (!t || t._finished || !button) return false
    const inline = button.classList.contains('ai-draft-btn') || button.classList.contains('primary')
    if (!inline) return false
    if (t.button === button) {
      this._paintInlineProgress(t)
      this.renderUI()
      return true
    }
    t.button = button
    button.setAttribute?.('data-ai-task', 'true')
    t._origText = button.textContent
    t._origHTML = button.innerHTML
    this._paintInlineProgress(t)
    this.renderUI()
    this.observeTaskDOM()
    return true
  },
  togglePause() {
    const t = this.current; if (!t || !t.pausable || t.aborted) return
    // 暂停后唯一出口是中止；后续普通生成通过已完成单元补缺。
    if (t.paused) {
      if (t.button?.dataset?.hamsterLoader === 'true') {
        t.paused = false
        t.status = 'running'
        if (t.onResume) { try { t.onResume() } catch {} }
        this.renderUI()
        return
      }
      this.abort(); return
    } else {
      t.paused = true; t.status = 'paused'
      if (t.onPause) { try { t.onPause() } catch {} }
    }
    this.renderUI()
  },
  abort() {
    const t = this.current; if (!t || t.aborted) return
    t.aborted = true; t.status = 'aborting'
    try { t.controller.abort() } catch {}
    if (t._resume) { t._resume(); t._resume = null }
    this.renderUI()
  },
  // Await between units: blocks while paused, throws if aborted.
  async checkpoint() {
    const t = this.current; if (!t) return
    if (t.aborted) throw new DOMException('Aborted', 'AbortError')
    if (t.paused) {
      await new Promise(resolve => { t._resume = resolve })
      if (t.aborted) throw new DOMException('Aborted', 'AbortError')
    }
  },
  tick(n = 1) { const t = this.current; if (t) { t.done += n; this.renderUI() } },
  setTotal(n) { const t = this.current; if (t) { t.total = n; this.renderUI() } },
  setUnit(text) { const t = this.current; if (t) { t.unit = text || ''; this.renderUI() } },
  signal() { return this.current ? this.current.controller.signal : undefined },
  finish(options = {}) {
    const t = this.current; if (!t) return
    if (t._finishing) return t._finishPromise
    if (t._tick) { clearInterval(t._tick); t._tick = null }
    const outcome = t.aborted ? 'aborted' : (options.outcome || 'success')
    const delay = Math.max(0, Number(options.delay) || 0)
    if (delay > 0 && t.button?.dataset?.hamsterLoader === 'true') {
      t._finishing = true
      if (this._domObserver) { this._domObserver.disconnect(); this._domObserver = null }
      this._paintW5Terminal(t, outcome)
      t._finishPromise = new Promise(resolve => {
        setTimeout(() => {
          this._finalizeFinish(t)
          resolve()
        }, delay)
      })
      return t._finishPromise
    }
    this._finalizeFinish(t)
    return Promise.resolve()
  },
  _paintW5Terminal(t, outcome) {
    const button = t.button
    if (!button) return
    button.classList.remove('running', 'paused', 'w5-polish-running', 'w5-polish-complete', 'w5-polish-aborted', 'w5-polish-failed')
    button.classList.add(
      outcome === 'aborted' ? 'w5-polish-aborted'
        : outcome === 'failed' ? 'w5-polish-failed'
          : 'w5-polish-complete'
    )
    const state = syncRunnerUi(t)
    state.terminal = outcome
    unmountRunnerButton(t)
    button.innerHTML = ''
    const app = createApp(RunnerButtonView, {
      state,
      onAbort: () => this.abort(),
      onPause: () => this.togglePause(),
    })
    app.mount(button)
    t._buttonApp = app
  },
  _finalizeFinish(t) {
    if (this._domObserver) { this._domObserver.disconnect(); this._domObserver = null }
    t._finished = true
    if (t._tick) { clearInterval(t._tick); t._tick = null }
    if (t.button) {
      unmountRunnerButton(t)
      restoreButton(t.button, t._origText)
      if (t._origHTML != null) { t.button.innerHTML = t._origHTML }
      t.button.classList.remove(
        'running', 'paused', 'w5-polish-running', 'w5-polish-complete',
        'w5-polish-aborted', 'w5-polish-failed',
      )
      t.button.removeAttribute?.('aria-busy')
      if (t._guard) { t._guardHost.removeEventListener('click', t._guard, true); t._guard = t._guardHost = null }
    }
    if (t._abortBtn) { t._abortBtn.remove(); t._abortBtn = null }
    if (t._barApp) { try { t._barApp.unmount() } catch (_) {} t._barApp = null }
    if (t._bar) { t._bar.remove(); t._bar = null }
    this.current = null
    this.renderUI()
  },
  isAiButton(button) {
    if (button.getAttribute?.('data-ai-task') === 'true' || button.classList?.contains('ai-draft-btn')) return true
    const label = String(button.textContent || '').trim()
    return /^(?:AI(?:\s|[一-鿿]|$)|从\s*work1\s*推导|重新(?:生成|推导)|用\s*AI|让\s*AI|一键生成|生成模拟语料|运行 LDA|(?:运行|补全|继续).*合成调研|(?:运行|补全|继续).*persona.*赋权)/i.test(label)
  },
  buttonVisible(button) {
    if (!button || button.isConnected === false) return false
    if (typeof button.getClientRects === 'function') return button.getClientRects().length > 0
    for (let n = button; n; n = n.parentNode) {
      if (n.hidden || n.style?.display === 'none') return false
      if ((n.classList?.contains('workshop') || n.classList?.contains('step')) && !n.classList.contains('active')) return false
    }
    return true
  },
  observeTaskDOM() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) return
    if (this._domObserver) this._domObserver.disconnect()
    this._domObserver = new MutationObserver(records => {
      const t = this.current; if (!t) return
      const changed = this.buttonVisible(t.button) !== t._buttonVisible
      const newEntry = records.some(record => Array.from(record.addedNodes || []).some(node => {
        const buttons = node.tagName === 'BUTTON' ? [node] : Array.from(node.querySelectorAll?.('button') || [])
        return buttons.some(b => b !== t.button && !b.getAttribute?.('data-runner-control') && this.isAiButton(b) && !b.disabled)
      }))
      if (changed || newEntry) this.renderUI()
      if (newEntry) this.reattachAfterRemount(t)
    })
    this._domObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] })
  },
  /* 步骤重挂载会把运行中的按钮换成新节点（内联进度因此消失，只剩全局任务条）。
     按「同一 step 容器 + 同一原始标题」找回替身并重新接管，W1–W5 共用这一个入口。 */
  reattachAfterRemount(t) {
    if (!t || t._finished || !t.button || !t._stepHost) return
    if (typeof document === 'undefined' || document.body.contains(t.button)) return
    const label = (t._origText || '').trim()
    if (!label) return
    const inline = b => b.classList.contains('ai-draft-btn') || b.classList.contains('primary')
    const fresh = Array.from(document.querySelectorAll('#' + t._stepHost + ' button')).find(b =>
      b !== t.button && !b.disabled && !b.hasAttribute?.('data-runner-control') &&
      (this.isAiButton(b) || inline(b)) && (b.textContent || '').trim() === label)
    if (fresh) this.attachButton(fresh)
  },
  renderGlobalControl(t) {
    if (typeof document === 'undefined' || !document.body?.appendChild || typeof window.__gbw?.el !== 'function') return
    if (!t) {
      if (this._globalControl?.app) {
        try { this._globalControl.app.unmount() } catch (_) { /* host detached */ }
      }
      if (this._globalControl?.host) this._globalControl.host.remove()
      this._globalControl = null; return
    }
    const visible = this.buttonVisible(t.button)
    t._buttonVisible = visible
    const state = syncRunnerUi(t)
    state.controlVisible = !visible
    if (!this._globalControl && !visible) {
      const host = el('div')
      document.body.appendChild(host)
      const app = createApp(RunnerGlobalControl, {
        state,
        onAction: () => {
          const active = this.current
          if (!active || active.aborted) return
          if (active.pausable) this.togglePause()
          else this.abort()
        },
        onAbort: () => this.abort(),
      })
      app.mount(host)
      this._globalControl = { host, app }
    }
  },
  renderUI() {
    const t = this.current
    const state = getState()
    const locked = !!(state && state.meta && (state.meta.isDemo || state.meta.demoCase))
    if (typeof document !== 'undefined') {
      this.renderGlobalControl(t)
      const sw = document.getElementById('modeSwitch')
      const hasKey = settingsHasKey()
      if (sw) sw.querySelectorAll('button').forEach(button => { button.disabled = !!t || locked || ((button.dataset?.mode || button.getAttribute?.('data-mode')) === 'api' && !hasKey) })
      const gear = document.getElementById('settingsGear')
      if (gear) gear.disabled = !!t // 案例中 API 设定仍是管理控件。
      this._blockedButtons = this._blockedButtons || new Map()
      if (!t) {
        this._blockedButtons.forEach((old, button) => {
          button.disabled = old.disabled
          if (button.setAttribute) button.setAttribute('title', old.title)
        })
        this._blockedButtons.clear()
        if (typeof window.App !== 'undefined' && window.App.syncCaseLock) window.App.syncCaseLock()
      } else if (document.querySelectorAll) {
        document.querySelectorAll('button').forEach(button => {
          if (button === t.button) return
          if (!this.isAiButton(button)) return
          if (!this._blockedButtons.has(button)) this._blockedButtons.set(button, { disabled: !!button.disabled, title: button.getAttribute?.('title') || '' })
          button.disabled = true; button.setAttribute?.('title', '已有 AI 任务进行中')
        })
      }
    }
    if (!t || !t.button) return
    const uiState = syncRunnerUi(t)
    if (uiState.hamster) {
      t.button.classList.toggle('paused', !!t.paused)
      return
    }
    if (t._abortBtn) t._abortBtn.style.display = t.paused || t.aborted ? 'none' : ''
    if (t.pausable) {
      if (t._buttonApp) {
        t.button.classList.toggle('paused', !!t.paused)
      } else if (t.paused) {
        t.button.textContent = t.total ? `已暂停 · ${t.done}/${t.total}（点击中止）` : '已暂停（点击中止）'
      } else {
        t.button.textContent = t.total ? `暂停 · ${Math.round(100 * t.done / t.total)}%` : '暂停'
      }
    } else if (!(t.button.classList.contains('ai-draft-btn') || t.button.classList.contains('primary'))) {
      t.button.textContent = '生成中…'
    }
  },
}

export function installRunner() {
  window.Runner = Runner
  return Runner
}

export { Runner }
