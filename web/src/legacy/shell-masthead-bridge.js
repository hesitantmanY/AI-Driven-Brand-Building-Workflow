import { createApp } from 'vue'
import ShellMastheadActions from '../components/shell/ShellMastheadActions.vue'

let activeTeardown = null

export function installShellMastheadBridge() {
  if (activeTeardown) return activeTeardown
  const host = document.getElementById('mastheadActions')
  if (!host) return () => {}

  host.innerHTML = ''
  host.dataset.vueOwned = 'true'
  const app = createApp(ShellMastheadActions)
  app.mount(host)

  activeTeardown = () => {
    try { app.unmount() } catch (_) { /* host already detached */ }
    host.innerHTML = ''
    delete host.dataset.vueOwned
    activeTeardown = null
  }
  return activeTeardown
}
