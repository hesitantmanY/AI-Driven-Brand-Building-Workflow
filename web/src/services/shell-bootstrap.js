import { applyInitialRoute, createPositionWriter, installAppService, setPositionWriter } from './app'
import { installStateService } from './state'
import { installRunner } from './runner'
import { installBridges } from '../bridges'

let bootPromise = null

function setBuildTag() {
  const bundle = (document.querySelector('script[type="module"][src*="assets/"]')?.src || '')
    .split('/')
    .pop()
  window.App?.setBuildTag?.(`b:${window.Work1?.BUILD || '?'}${bundle ? ' · ' + bundle : ''}`)
}

async function bootShell(router) {
  installStateService()
  installAppService()
  installRunner()
  if (router) setPositionWriter(createPositionWriter(router))

  const { updateStepperOffset } = installBridges()

  if (!window.App || typeof window.App.init !== 'function') {
    throw new Error('App service is not installed')
  }
  if (router?.isReady) {
    try { await router.isReady() } catch (_) { /* history quirk: keep booting */ }
  }
  const initialQuery = { ...(router?.currentRoute?.value?.query || {}) }

  try {
    await window.App.init()
  } catch (error) {
    console.error('[vue shell] App.init failed:', error)
  }
  try {
    await applyInitialRoute(initialQuery)
  } catch (error) {
    console.error('[vue shell] initial route failed:', error)
  }
  updateStepperOffset?.()
  setBuildTag()
}

export function startShell(router) {
  if (bootPromise) return bootPromise
  bootPromise = bootShell(router).catch(error => {
    bootPromise = null
    throw error
  })
  return bootPromise
}
