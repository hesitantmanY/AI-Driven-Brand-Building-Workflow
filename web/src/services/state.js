/* State service (M1b) — the single entry point for whole-state swaps.

   The runtime classic core (docs/core-runtime.js) still owns the live `state`
   object, persistence and migrations; the Vue stores hydrate from that same
   object. Every whole-state replacement goes through replaceState():

     - classic callers use window.__gbw.replaceState(next);
     - modules use replaceState() from this service;
     - both end in the same `gbw:state-replaced` event, which fans out to the
       Pinia hydrators registered by stores/index.js.

   The previous behavior (assigning `state = next` directly) left the Pinia
   stores pointing at detached slices; replaceState keeps them on the live
   object without copying it. */

const hydrators = new Set()
let installed = false

function safeHydrate(fn, state) {
  try { fn(state) } catch (err) { console.error('[state hydrator]', err) }
}

function notify(state) {
  hydrators.forEach(fn => safeHydrate(fn, state))
}

export function getState() {
  return window.__gbw?.getState?.() || null
}

export function getDirty() {
  return !!window.__gbw?.getDirty?.()
}

export function setDirty(value) {
  window.__gbw?.setDirty?.(!!value)
}

export function getLastServerStamp() {
  return window.__gbw?.getLastServerStamp?.() ?? null
}

export function setLastServerStamp(value) {
  window.__gbw?.setLastServerStamp?.(value)
}

export function defaultState() {
  return typeof window.defaultState === 'function' ? window.defaultState() : null
}

export function mergeWithDefaults(parsed, options) {
  return typeof window.mergeWithDefaults === 'function'
    ? window.mergeWithDefaults(parsed, options)
    : (parsed || null)
}

export function runSchemaMigrations(state) {
  return typeof window.runSchemaMigrations === 'function'
    ? window.runSchemaMigrations(state)
    : false
}

/* Replace the live state object and hydrate every registered store.
   Core runtime callers reach the same path through window.__gbw. */
export function replaceState(next) {
  if (!next) return null
  if (typeof window.__gbw?.replaceState === 'function') {
    window.__gbw.replaceState(next)
    return next
  }
  // Test harnesses without the runtime core: still fan out to the stores.
  window.__gbw?.setState?.(next)
  notify(next)
  return next
}

export function registerStateHydrator(fn) {
  if (typeof fn !== 'function') return () => {}
  hydrators.add(fn)
  const current = getState()
  if (current) safeHydrate(fn, current)
  return () => hydrators.delete(fn)
}

/* Start listening for replacements made by classic scripts (history.js,
   saveNow reconciliation, __gbw.replaceState). Idempotent. */
export function installStateService() {
  if (installed) return
  installed = true
  window.addEventListener('gbw:state-replaced', event => notify(event.detail))
  const current = getState()
  if (current) notify(current)
}
