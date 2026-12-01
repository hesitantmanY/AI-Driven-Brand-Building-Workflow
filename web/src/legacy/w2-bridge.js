import { createApp } from 'vue'
import W2FrameworkStep from '../workshops/w2/W2FrameworkStep.vue'
import W2EvaluateStep from '../workshops/w2/W2EvaluateStep.vue'
import W2DecisionStep from '../workshops/w2/W2DecisionStep.vue'
import { pinia } from '../stores'
import { useWork2Store } from '../stores/work2'

const mounted = new WeakMap()

const components = {
  framework: W2FrameworkStep,
  evaluate: W2EvaluateStep,
  decision: W2DecisionStep,
}

function mountStep(sec, step) {
  const plate = sec?.querySelector?.('.plate')
  if (!plate || !components[step]) return

  const previous = mounted.get(sec)
  if (previous) {
    try { previous.app.unmount() } catch (_) { /* already detached */ }
    previous.host.remove()
    mounted.delete(sec)
  }

  const host = document.createElement('div')
  host.className = 'w2-vue-host w2-vue-host--' + step
  plate.appendChild(host)

  const store = useWork2Store(pinia)
  store.hydrate(window.__gbw?.getState?.()?.work2)

  const app = createApp(components[step])
  app.use(pinia)
  app.mount(host)
  mounted.set(sec, { app, host })
}

export function installW2Bridge() {
  const Work2 = window.Work2
  if (!Work2 || Work2.__w2Vue) return
  Work2.__w2Vue = true
  Work2.render = Work2.render || {}
  for (const step of Object.keys(components)) {
    Work2.render[step] = function (sec) {
      mountStep(sec, step)
    }
  }
}
