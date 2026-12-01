import { createApp } from 'vue'
import ShellSummary from '../components/shell/ShellSummary.vue'

let activeTeardown = null

export function installShellSummaryBridge() {
  if (activeTeardown) return activeTeardown
  const host = document.getElementById('summaryBar')
  if (!host) return () => {}

  host.innerHTML = ''
  host.dataset.vueOwned = 'true'
  const app = createApp(ShellSummary)
  app.mount(host)

  activeTeardown = () => {
    try { app.unmount() } catch (_) { /* host already detached */ }
    host.innerHTML = ''
    delete host.dataset.vueOwned
    activeTeardown = null
  }
  return activeTeardown
}
