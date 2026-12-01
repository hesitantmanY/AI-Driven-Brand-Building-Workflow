import { createApp } from 'vue'
import W1SbuStep from '../workshops/w1/W1SbuStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* First complete-Vue W1 step. The runtime shell still owns the step chrome
   (title, rail, CTAs); this replaces only Work1.render.sbu with a Vue
   component backed by the runtime work1 slice via the Pinia store. */
const mounted = new WeakMap()

export function installW1SbuBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__sbuVue) return
  Work1.__sbuVue = true

  Work1.render.sbu = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-sbu-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1SbuStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}
