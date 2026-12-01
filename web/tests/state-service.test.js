import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getDirty,
  getLastServerStamp,
  getState,
  installStateService,
  registerStateHydrator,
  replaceState,
  setDirty,
  setLastServerStamp,
} from '../src/services/state'

function installRuntimeStub(initialState) {
  const stub = {
    _state: initialState,
    _dirty: false,
    _stamp: null,
    getState() { return this._state },
    setState(next) { this._state = next },
    replaceState(next) {
      this._state = next
      window.dispatchEvent(new CustomEvent('gbw:state-replaced', { detail: next }))
    },
    getDirty() { return this._dirty },
    setDirty(value) { this._dirty = !!value },
    getLastServerStamp() { return this._stamp },
    setLastServerStamp(value) { this._stamp = value },
  }
  window.__gbw = stub
  return stub
}

describe('state service (M1b)', () => {
  let runtime

  beforeEach(() => {
    runtime = installRuntimeStub({ meta: { savedAt: 'a' }, work1: { sbu: {} } })
    installStateService()
  })

  it('reads the live runtime state through __gbw', () => {
    expect(getState()).toBe(runtime._state)
  })

  it('delegates replaceState to the core state entry point', () => {
    const next = { meta: {}, work1: {} }
    replaceState(next)
    expect(runtime._state).toBe(next)
  })

  it('hydrates a registered store immediately and on every replacement', () => {
    const hydrator = vi.fn()
    registerStateHydrator(hydrator)
    expect(hydrator).toHaveBeenCalledWith(runtime._state)

    const next = { meta: { savedAt: 'b' }, work1: {} }
    replaceState(next)
    expect(hydrator).toHaveBeenCalledTimes(2)
    expect(hydrator).toHaveBeenLastCalledWith(next)
  })

  it('forwards replacements made by classic scripts', () => {
    const hydrator = vi.fn()
    registerStateHydrator(hydrator)
    const next = { work2: { tier: 'x' } }
    runtime.replaceState(next) // e.g. history.js / saveNow reconciliation
    expect(hydrator).toHaveBeenCalledWith(next)
  })

  it('a throwing hydrator does not block the others', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const bad = vi.fn(() => { throw new Error('boom') })
    const good = vi.fn()
    const offBad = registerStateHydrator(bad)
    registerStateHydrator(good)
    replaceState({ meta: {} })
    expect(good).toHaveBeenCalled()
    expect(error).toHaveBeenCalled()
    offBad()
    error.mockRestore()
  })

  it('delegates dirty / stamp accessors', () => {
    setDirty(true)
    expect(getDirty()).toBe(true)
    expect(runtime._dirty).toBe(true)
    setLastServerStamp('2026-11-29T00:00:00.000Z')
    expect(getLastServerStamp()).toBe('2026-11-29T00:00:00.000Z')
  })

  it('falls back to setState + local hydration without __gbw.replaceState', () => {
    const hydrator = vi.fn()
    registerStateHydrator(hydrator)
    const fallback = { _state: { meta: {} }, getState() { return this._state }, setState(next) { this._state = next } }
    window.__gbw = fallback
    const next = { meta: { savedAt: 'c' } }
    replaceState(next)
    expect(fallback._state).toBe(next)
    expect(hydrator).toHaveBeenLastCalledWith(next)
  })
})
