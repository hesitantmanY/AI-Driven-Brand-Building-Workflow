import { createApp } from 'vue'
import ShellTopNotices from '../components/shell/ShellTopNotices.vue'
import ShellWorkspace from '../components/shell/ShellWorkspace.vue'

let activeTeardown = null

function mountInto(host, component, apps) {
  if (!host) return
  host.innerHTML = ''
  host.dataset.vueOwned = 'true'
  const app = createApp(component)
  app.mount(host)
  apps.push({ app, host })
}

export function installShellWorkspaceBridge() {
  if (activeTeardown) return activeTeardown
  const apps = []
  mountInto(document.getElementById('shellNoticesHost'), ShellTopNotices, apps)
  mountInto(document.getElementById('workArea'), ShellWorkspace, apps)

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
