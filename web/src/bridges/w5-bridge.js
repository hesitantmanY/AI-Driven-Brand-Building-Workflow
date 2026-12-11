import { createApp } from 'vue'
import router from '../router'
import W5Plan from '../workshops/w5/W5Plan.vue'
import { pinia } from '../stores'
import { useWork5Store } from '../stores/work5'

const mounted = new WeakMap()

function mountPlan(sec) {
  const previous = mounted.get(sec)
  if (previous) {
    try { previous.app.unmount() } catch (_) { /* already detached */ }
    previous.host.remove()
    mounted.delete(sec)
  }

  sec.innerHTML = ''
  const host = document.createElement('div')
  host.className = 'w5-vue-host'
  sec.appendChild(host)

  // 进渲染即清洗（与 runtime renderStep 同契约：幂等、不受 demo 闸门限制）——
  // SWOT 占位垃圾 + 正文残留 ** 粗体标记。必须在 hydrate 之前跑，否则 Vue 读到
  // 未清洗的档案，屏幕上留着 ** 而磁盘上是另一份。
  try { window.Work5?._entryHeal?.() } catch (_) { /* 清洗失败不挡渲染 */ }

  const store = useWork5Store(pinia)
  store.hydrate(window.__gbw?.getState?.()?.work5)

  const app = createApp(W5Plan)
  app.use(pinia)
  app.use(router)
  app.mount(host)
  const prev = window.UI?.stepPrevCta?.(5, 'plan')
  if (prev) sec.appendChild(prev)
  mounted.set(sec, { app, host })
  window.UI?.mountMark?.(sec, window.Work5)
}

export function installW5Bridge() {
  const Work5 = window.Work5
  if (!Work5 || Work5.__w5Vue) return
  Work5.__w5Vue = true

  const store = useWork5Store(pinia)
  const runtimeAutoSync = typeof Work5.autoSync === 'function'
    ? Work5.autoSync.bind(Work5)
    : null

  if (runtimeAutoSync) {
    Work5.autoSync = async function (...args) {
      try {
        return await runtimeAutoSync(...args)
      } finally {
        const current = window.__gbw?.getState?.()?.work5
        if (current) store.hydrate(current)
      }
    }
  }

  const runtimeUpstreamLink = typeof Work5.upstreamLink === 'function'
    ? Work5.upstreamLink.bind(Work5)
    : null
  Work5.upstreamLink = function (work, step, label) {
    const n = Number(work)
    if (!Number.isInteger(n) || n < 1 || n > 4 || typeof document === 'undefined') {
      return runtimeUpstreamLink ? runtimeUpstreamLink(work, step, label) : null
    }
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'ghost small provenance-go w5-btn'
    button.setAttribute('aria-label', label || `去 Work ${n} 修改`)
    button.setAttribute('title', label || `去 Work ${n} 修改`)
    button.dataset.jumpWork = String(n)
    button.textContent = label || `去 Work ${n} 修改`
    button.addEventListener('click', () => {
      const navigation = router.push({
        query: { ...(router.currentRoute.value.query || {}), w: String(n), s: step || '' },
      })
      if (navigation?.catch) navigation.catch(() => {})
    })
    return button
  }

  Work5.renderStep = function () {
    const sec = document.querySelector('#steps5 .step[data-step="plan"]')
      || document.querySelector('#steps5 .step')
    if (!sec) return
    mountPlan(sec)
  }
}
