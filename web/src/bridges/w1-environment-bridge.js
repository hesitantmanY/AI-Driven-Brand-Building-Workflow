import { createApp } from 'vue'
import W1EnvironmentStep from '../workshops/w1/W1EnvironmentStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* Complete-Vue W1 environment step. The runtime shell still owns the step chrome
   (title, rail, CTAs); this replaces only Work1.render.environment with a Vue
   component backed by the shared work1 slice via the Pinia store. */
const mounted = new WeakMap()

export function installW1EnvironmentBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__environmentVue) return
  Work1.__environmentVue = true

  Work1.render.environment = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-env-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1EnvironmentStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}