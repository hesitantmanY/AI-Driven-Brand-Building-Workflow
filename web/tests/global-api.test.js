// @vitest-environment node
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { resolveGlobalApi } from '../src/services/global-api'

describe('runtime global API resolution', () => {
  it('falls back to an explicitly attached scope API', () => {
    const attached = { aiButton() {} }
    expect(resolveGlobalApi({ API: attached })).toBe(attached)
  })

  it('prefers the script-level API binding over window.API', () => {
    vm.runInThisContext('const API = { aiButton() {} }', { filename: 'runtime-api.js' })

    expect(resolveGlobalApi({})).toBe(API)
  })
})
