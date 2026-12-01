import { createApp } from 'vue'
import router from '../router'
import W4PlaceStep from '../workshops/w4/W4PlaceStep.vue'
import W4PriceStep from '../workshops/w4/W4PriceStep.vue'
import W4ProductStep from '../workshops/w4/W4ProductStep.vue'
import W4PromotionStep from '../workshops/w4/W4PromotionStep.vue'
import W4RouteStep from '../workshops/w4/W4RouteStep.vue'
import { pinia } from '../stores'
import { useWork4Store } from '../stores/work4'

const mounted = new WeakMap()

const components = {
  route: W4RouteStep,
  product: W4ProductStep,
  price: W4PriceStep,
  place: W4PlaceStep,
  promotion: W4PromotionStep,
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
  host.className = 'w4-vue-host w4-vue-host--' + step
  plate.appendChild(host)

  const store = useWork4Store(pinia)
  store.hydrate(window.__gbw?.getState?.()?.work4)

  const app = createApp(components[step])
  app.use(pinia)
  // Each W4 step is mounted in its own Vue app, so Router must be installed
  // here for the Work 1 upstream jump to resolve useRouter().
  app.use(router)
  app.mount(host)
  mounted.set(sec, { app, host })
}

export function installW4Bridge() {
  const Work4 = window.Work4
  if (!Work4 || Work4.__w4Vue) return
  Work4.__w4Vue = true
  // renderStep calls syncFromSbu() before the step renderer. Route that write
  // through the migrated store; mountStep hydrates the slice before painting.
  Work4.syncFromSbu = function () {
    return useWork4Store(pinia).syncFromSbu(false)
  }
  Work4.render = Work4.render || {}
  for (const step of Object.keys(components)) {
    Work4.render[step] = function (sec) {
      mountStep(sec, step)
    }
  }
}
