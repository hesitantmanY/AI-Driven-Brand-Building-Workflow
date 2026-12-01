import { createApp } from 'vue'
import router from '../router'
import W3CandidatesStep from '../workshops/w3/W3CandidatesStep.vue'
import W3IdentityStep from '../workshops/w3/W3IdentityStep.vue'
import W3MatrixStep from '../workshops/w3/W3MatrixStep.vue'
import W3MiningStep from '../workshops/w3/W3MiningStep.vue'
import W3PropositionStep from '../workshops/w3/W3PropositionStep.vue'
import W3ScenariosStep from '../workshops/w3/W3ScenariosStep.vue'
import { pinia } from '../stores'
import { useWork3Store } from '../stores/work3'

const mounted = new WeakMap()

const components = {
  scenarios: W3ScenariosStep,
  mining: W3MiningStep,
  candidates: W3CandidatesStep,
  matrix: W3MatrixStep,
  proposition: W3PropositionStep,
  identity: W3IdentityStep,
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
  host.className = 'w3-vue-host w3-vue-host--' + step
  plate.appendChild(host)

  // The runtime candidates renderer healed stale pain bindings before painting;
  // keep that migration on the bridge path too.
  if (step === 'candidates') {
    try { window.Work3?.healCandidatesPain?.() } catch (_) { /* runtime heal is best-effort */ }
  }
  if (step === 'mining') {
    try { window.Work3?.ensureLdaEngine?.() } catch (_) { /* engine guard is best-effort */ }
  }

  const store = useWork3Store(pinia)
  store.hydrate(window.__gbw?.getState?.()?.work3)

  const app = createApp(components[step])
  app.use(pinia)
  // The slice mounts in its own app (not ShellView's), so install the shared
  // router here; useRouter/useRoute in W3ScenariosStep would otherwise miss
  // the root app's provides and the 「去修改」 jumps would silently no-op.
  app.use(router)
  app.mount(host)
  mounted.set(sec, { app, host })
}

export function installW3Bridge() {
  const Work3 = window.Work3
  if (!Work3 || Work3.__w3Vue) return
  Work3.__w3Vue = true
  Work3.render = Work3.render || {}
  for (const step of Object.keys(components)) {
    Work3.render[step] = function (sec) {
      mountStep(sec, step)
    }
  }
}
