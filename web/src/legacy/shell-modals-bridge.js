import { createApp } from 'vue'
import ShellBackendBlocker from '../components/shell/ShellBackendBlocker.vue'
import ShellHistoryModal from '../components/shell/ShellHistoryModal.vue'
import ShellPrintModal from '../components/shell/ShellPrintModal.vue'
import ShellSettingsModal from '../components/shell/ShellSettingsModal.vue'

let activeTeardown = null

const mounts = [
  ['settingsModal', ShellSettingsModal],
  ['historyModal', ShellHistoryModal],
  ['printModal', ShellPrintModal],
  ['backendBlocker', ShellBackendBlocker],
]

export function installShellModalsBridge() {
  if (activeTeardown) return activeTeardown
  const apps = []

  mounts.forEach(([id, component]) => {
    const host = document.getElementById(id)
    if (!host) return
    host.innerHTML = ''
    host.dataset.vueOwned = 'true'
    const app = createApp(component)
    app.mount(host)
    apps.push({ app, host })
  })

  activeTeardown = () => {
    apps.forEach(({ app, host }) => {
      try { app.unmount() } catch (_) { /* host already detached */ }
      host.innerHTML = ''
      delete host.dataset.vueOwned
    })
    activeTeardown = null
  }
  return activeTeardown
}
