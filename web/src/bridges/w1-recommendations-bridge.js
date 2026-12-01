import { createApp } from 'vue'
import W1RecommendationsStep from '../workshops/w1/W1RecommendationsStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* Complete-Vue W1 recommendations step (1.8). The runtime shell still owns the
   step chrome (title, rail, CTAs); this replaces only
   Work1.render.recommendations with a Vue component backed by the shared
   work1 slice. Risk chips keep Interaction.removeItem; the AI draft is an
   imperative island. */
const mounted = new WeakMap()

export function installW1RecommendationsBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__recommendationsVue) return
  Work1.__recommendationsVue = true

  Work1.render.recommendations = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-recommendations-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1RecommendationsStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}