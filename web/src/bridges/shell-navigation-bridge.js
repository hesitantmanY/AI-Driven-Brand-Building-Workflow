import { createApp } from 'vue'
import ShellWorkshopTabs from '../components/shell/ShellWorkshopTabs.vue'
import ShellSubtabs from '../components/shell/ShellSubtabs.vue'
import { pinia } from '../stores'

let activeTeardown = null

function mountInto(selector, component, apps) {
  const host = document.querySelector(selector)
  if (!host) return
  host.innerHTML = ''
  host.dataset.vueOwned = 'true'
  const app = createApp(component)
  app.use(pinia)
  app.mount(host)
  apps.push({ app, host })
}

export function installShellNavigationBridge() {
  if (activeTeardown) return activeTeardown

  const apps = []
  mountInto('#workTabs', ShellWorkshopTabs, apps)
  mountInto('#subtabsBar', ShellSubtabs, apps)

  const App = window.App
  let runtimeRenderSubtabs = null
  if (App && !App.__shellNavigationBridge) {
    App.__shellNavigationBridge = true
    runtimeRenderSubtabs = App.renderSubtabs
    App.renderSubtabs = function renderSubtabsVue(n) {
      const bar = document.getElementById('subtabsBar')
      if (bar?.dataset.vueOwned === 'true') {
        window.dispatchEvent(new CustomEvent('gbw:subtabs-refresh', { detail: { work: Number(n) } }))
        return
      }
      return runtimeRenderSubtabs?.call(this, n)
    }
  }

  activeTeardown = () => {
    apps.forEach(({ app, host }) => {
      try { app.unmount() } catch (_) { /* host already detached */ }
      if (host) {
        host.innerHTML = ''
        delete host.dataset.vueOwned
      }
    })
    if (App?.__shellNavigationBridge) {
      if (runtimeRenderSubtabs) App.renderSubtabs = runtimeRenderSubtabs
      delete App.__shellNavigationBridge
    }
    activeTeardown = null
  }
  return activeTeardown
}
