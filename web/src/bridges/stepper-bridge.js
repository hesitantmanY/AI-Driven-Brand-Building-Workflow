import { createApp, ref } from 'vue'
import { StepperRail } from '../components/controls'
import { enhanceSelects } from './select-bridge'
import { groupSbu, enhanceCountHints } from './sbu-bridge'
import { enhanceToggles } from './toggle-bridge'

/* Rail bridge: each migrated workshop still renders its form from the runtime
   module, but the "本步流程" rail is a Vue component. UI.mountMvo is the single
   seam used by every workshop's step shell. W1–W4 use the rail; W5 is a long
   document and keeps its runtime MVO card. */
const mounted = new WeakMap()
const wired = new WeakSet()

function refresh(sec) {
  const entry = mounted.get(sec)
  if (!entry) return
  entry.revision.value++
  // Keep the runtime step/next-workshop CTA gate in sync with the rail.
  if (window.UI && typeof window.UI.syncCtas === 'function') window.UI.syncCtas(sec)
  enhanceCountHints(sec)
}

function mountRail(sec, W, id) {
  const previous = mounted.get(sec)
  if (previous) {
    try { previous.app.unmount() } catch (_) { /* host already detached */ }
    previous.host.remove()
    mounted.delete(sec)
  }

  const plate = sec.querySelector('.plate')
  if (!plate) return

  let grid = sec.querySelector('.step-with-rail')
  if (!grid) {
    grid = document.createElement('div')
    grid.className = 'step-with-rail'
    const main = document.createElement('div')
    main.className = 'step-main'
    sec.insertBefore(grid, plate)
    grid.appendChild(main)
    main.appendChild(plate)
  }
  const main = grid.querySelector('.step-main')
  const host = document.createElement('div')
  host.className = 'stepper-rail'
  grid.insertBefore(host, main)

  const cfg = (typeof W.mvo === 'function')
    ? W.mvo()
    : (W.mvo && W.mvo[id] ? W.mvo[id]() : null)
  const isW1Analysis = W === window.Work1 && id === 'analysis'
  const revision = ref(0)
  const app = createApp(StepperRail, {
    checks: cfg?.checks || [],
    getRevision: () => revision.value,
    alertLabel: isW1Analysis ? '写了综合洞察' : null,
    jumpHref: isW1Analysis ? '#sec-insights' : null,
  })
  app.mount(host)
  mounted.set(sec, { app, host, revision })

  if (!wired.has(sec)) {
    wired.add(sec)
    sec.addEventListener('input', () => refresh(sec))
    sec.addEventListener('change', () => refresh(sec))
  }
  // The render function fills the plate after mountMvo returns; re-evaluate
  // once the new DOM is in place and enhance any native selects. W1 additionally
  // gets the SBU semantic cards and switch controls.
  // rAF avoids a flash in visible tabs; setTimeout is the fallback for hidden
  // tabs, where rAF is paused and the cards/selects previously never applied.
  const run = () => {
    refresh(sec)
    enhanceSelects(sec)
    if (W === window.Work1) {
      groupSbu(sec)
      enhanceToggles(sec)
    }
  }
  requestAnimationFrame(run)
  setTimeout(run, 0)
  return host
}

export function installStepperBridge() {
  const UI = window.UI
  if (!UI) return null
  // The sticky offset depends on the subtab bar height, which is only correct
  // after App.init() renders the subtabs. Return update() so the shell can
  // recalculate once the bootstrap finishes.
  const bar = document.getElementById('subtabsBar')
  const update = () => {
    const h = bar?.offsetHeight || 0
    document.documentElement.style.setProperty(
      '--stepper-top',
      `calc(var(--width-notice-height,0px) + var(--demo-banner-height,0px) + var(--masthead-height,160px) + var(--tabs-height,80px) + ${h}px + 16px)`,
    )
  }
  if (bar && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(update).observe(bar)
  }
  if (bar && typeof MutationObserver !== 'undefined') {
    // App.renderSubtabs replaces the bar's children on every work/step switch.
    new MutationObserver(update).observe(bar, { childList: true, subtree: true })
  }
  update()

  if (UI.__stepperBridge) return update
  UI.__stepperBridge = true
  const runtimeMount = UI.mountMvo
  const railWorks = [window.Work1, window.Work2, window.Work3, window.Work4].filter(Boolean)
  UI.mountMvo = function (sec, W, id) {
    if (railWorks.includes(W)) return mountRail(sec, W, id)
    return runtimeMount.call(this, sec, W, id)
  }
  return update
}
