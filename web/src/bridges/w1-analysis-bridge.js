import { createApp } from 'vue'
import W1AnalysisStep from '../workshops/w1/W1AnalysisStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* Complete-Vue W1 analysis step (1.6). The runtime shell still owns the step
   chrome (title, rail, CTAs); this replaces only Work1.render.analysis with a
   Vue component backed by the shared work1 slice. AI theme extraction stays
   runtime (Work1.extractThemes); insights writes go through the Pinia action. */
const mounted = new WeakMap()

export function installW1AnalysisBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__analysisVue) return
  Work1.__analysisVue = true

  Work1.render.analysis = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-analysis-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1AnalysisStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}