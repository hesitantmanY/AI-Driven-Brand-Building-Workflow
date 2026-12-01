import { createPinia } from 'pinia'
import { registerStateHydrator } from '../services/state'
import { useAppStore } from './app'
import { useWork1Store } from './work1'
import { useWork2Store } from './work2'
import { useWork3Store } from './work3'
import { useWork4Store } from './work4'
import { useWork5Store } from './work5'

// Single Pinia instance shared by the shell app and the per-step Vue apps
// mounted into runtime-rendered steps during the incremental migration.
export const pinia = createPinia()

let hydrationInstalled = false

/* M1b: one replaceState() hydrates all five workshop stores plus appStore.
   Called once from main.js; safe to call before the runtime state exists. */
export function installStoreHydration() {
  if (hydrationInstalled) return
  hydrationInstalled = true
  const app = useAppStore(pinia)
  const work1 = useWork1Store(pinia)
  const work2 = useWork2Store(pinia)
  const work3 = useWork3Store(pinia)
  const work4 = useWork4Store(pinia)
  const work5 = useWork5Store(pinia)
  registerStateHydrator(state => {
    if (!state) return
    app.hydrate(state)
    work1.hydrate(state.work1)
    work2.hydrate(state.work2)
    work3.hydrate(state.work3)
    work4.hydrate(state.work4)
    work5.hydrate(state.work5)
  })
  // App.goWork/goStep publish their position; the store mirrors it for Vue UI.
  window.addEventListener('gbw:position-changed', event => {
    const detail = event.detail || {}
    app.setPosition({ w: detail.work, s: detail.step, case: detail.case })
  })
}
