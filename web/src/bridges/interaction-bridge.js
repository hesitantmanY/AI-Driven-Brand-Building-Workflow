import { createApp } from 'vue'
import InteractionOverlay from '../components/shell/InteractionOverlay.vue'

let activeTeardown = null

export function installInteractionBridge() {
  if (activeTeardown) return activeTeardown
  const existing = document.getElementById('interactionVueHost')
  if (existing) existing.remove()

  const host = document.createElement('div')
  host.id = 'interactionVueHost'
  document.body.appendChild(host)
  const app = createApp(InteractionOverlay)
  app.mount(host)

  const runtimeShowToast = window.showToast
  window.__gbwInteractionVue = true
  window.showToast = (message, ms = 1800) => {
    window.dispatchEvent(new CustomEvent('gbw:toast', { detail: { message, ms } }))
  }

  activeTeardown = () => {
    try { app.unmount() } catch (_) { /* host already detached */ }
    host.remove()
    if (runtimeShowToast) window.showToast = runtimeShowToast
    delete window.__gbwInteractionVue
    activeTeardown = null
  }
  return activeTeardown
}
