import { createApp } from 'vue'
import W1ValuesStep from '../workshops/w1/W1ValuesStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* Complete-Vue W1 values step (1.7). The runtime shell still owns the step
   chrome (title, rail, CTAs); this replaces only Work1.render.values with a
   Vue component backed by the shared work1 slice. Chip removal keeps
   Interaction.removeItem (undo); the AI draft is an imperative island. */
const mounted = new WeakMap()

export function installW1ValuesBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__valuesVue) return
  Work1.__valuesVue = true

  Work1.render.values = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-values-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1ValuesStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}