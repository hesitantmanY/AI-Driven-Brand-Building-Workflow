import { createApp } from 'vue'
import W1MetricsStep from '../workshops/w1/W1MetricsStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* Complete-Vue W1 metrics step (1.4 CBBE). The runtime shell still owns the
   step chrome (title, rail, CTAs); this replaces only Work1.render.metrics
   with a Vue component backed by the shared work1 slice via the Pinia store.
   Deletes keep the runtime cascade service (Work1.removeMetric). */
const mounted = new WeakMap()

export function installW1MetricsBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__metricsVue) return
  Work1.__metricsVue = true

  Work1.render.metrics = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-metrics-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1MetricsStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}