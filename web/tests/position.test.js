import { describe, expect, it, vi } from 'vitest'
import {
  buildPositionQuery,
  parsePositionQuery,
  positionMatches,
  sameQuery,
} from '../src/services/position'
import { createPositionWriter } from '../src/services/app'

describe('position query (BIZ14 shape, M1b owner) ', () => {
  it('parses a full position', () => {
    expect(parsePositionQuery({ w: '4', s: 'place', case: 'hengrui-zao' }))
      .toEqual({ work: 4, step: 'place', case: 'hengrui-zao' })
  })

  it('drops w and s when w is malformed but keeps a valid case', () => {
    expect(parsePositionQuery({ w: '1foo', s: 'sbu' })).toBeNull()
    expect(parsePositionQuery({ w: '1foo', s: 'sbu', case: 'hengrui-zao' }))
      .toEqual({ work: null, step: null, case: 'hengrui-zao' })
    expect(parsePositionQuery({ w: '99', s: 'nope', case: 'x' }))
      .toEqual({ work: null, step: null, case: 'x' })
  })

  it('returns null when there is no position at all', () => {
    expect(parsePositionQuery({})).toBeNull()
    expect(parsePositionQuery({ project: 'alpha' })).toBeNull()
  })

  it('allows a step-only deep link (applies to the current work)', () => {
    expect(parsePositionQuery({ s: 'metrics' })).toEqual({ work: null, step: 'metrics', case: null })
  })

  it('builds a query while preserving unrelated params', () => {
    expect(buildPositionQuery({ project: 'alpha', w: '1', s: 'sbu' }, { work: 2, step: 'delphi', case: null }))
      .toEqual({ project: 'alpha', w: '2', s: 'delphi' })
  })

  it('clears stale w/s/case', () => {
    expect(buildPositionQuery({ w: '1', s: 'sbu', case: 'hengrui-zao', project: 'alpha' }, { work: 4, step: null, case: null }))
      .toEqual({ project: 'alpha', w: '4' })
  })

  it('compares queries by value', () => {
    expect(sameQuery({ w: '1', s: 'sbu' }, { s: 'sbu', w: '1' })).toBe(true)
    expect(sameQuery({ w: '1' }, { w: '2' })).toBe(false)
    expect(sameQuery({ w: ['1', '2'] }, { w: '1' })).toBe(true)
  })

  it('treats a missing w as "current work"', () => {
    expect(positionMatches({ s: 'metrics' }, { work: 3, step: 'metrics', case: null })).toBe(true)
    expect(positionMatches({ w: '2', s: 'metrics' }, { work: 3, step: 'metrics', case: null })).toBe(false)
    expect(positionMatches({ w: '3', s: 'matrix' }, { work: 3, step: 'metrics', case: null })).toBe(false)
    expect(positionMatches({ w: '3', s: 'metrics', case: 'x' }, { work: 3, step: 'metrics', case: null })).toBe(false)
  })

  it('an empty query matches the current position (writer normalizes the URL)', () => {
    expect(positionMatches({}, { work: 1, step: 'sbu', case: null })).toBe(true)
    expect(positionMatches({ w: '99' }, { work: 1, step: 'sbu', case: null })).toBe(true)
  })

  it('writer pushes normal in-app navigation with the next query', () => {
    const push = vi.fn(() => Promise.resolve())
    const replace = vi.fn(() => Promise.resolve())
    const router = { currentRoute: { value: { query: { project: 'alpha', w: '1', s: 'sbu' } } }, push, replace }
    const writer = createPositionWriter(router)
    writer({ work: 4, step: 'place', case: null })
    expect(push).toHaveBeenCalledTimes(1)
    expect(push.mock.calls[0][0]).toEqual({ query: { project: 'alpha', w: '4', s: 'place' } })
    expect(replace).not.toHaveBeenCalled()
  })

  it('writer replaces the current entry when reconciling the URL', () => {
    const push = vi.fn(() => Promise.resolve())
    const replace = vi.fn(() => Promise.resolve())
    const router = { currentRoute: { value: { query: {} } }, push, replace }
    const writer = createPositionWriter(router)
    writer({ work: 1, step: 'sbu', case: null }, { replace: true })
    expect(replace).toHaveBeenCalledTimes(1)
    expect(replace.mock.calls[0][0]).toEqual({ query: { w: '1', s: 'sbu' } })
    expect(push).not.toHaveBeenCalled()
  })

  it('writer skips a replace when the query is unchanged', () => {
    const push = vi.fn()
    const replace = vi.fn()
    const router = { currentRoute: { value: { query: { w: '4', s: 'place' } } }, push, replace }
    createPositionWriter(router)({ work: 4, step: 'place', case: null })
    expect(push).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  })

  it('writer writes ?case= when entering a case and clears it on exit', () => {
    const push = vi.fn(() => Promise.resolve())
    const replace = vi.fn(() => Promise.resolve())
    const router = { currentRoute: { value: { query: {} } }, push, replace }
    const writer = createPositionWriter(router)
    writer({ work: 1, step: 'sbu', case: 'hengrui-zao' })
    expect(push.mock.calls[0][0].query).toEqual({ w: '1', s: 'sbu', case: 'hengrui-zao' })
    router.currentRoute.value.query = { w: '1', s: 'sbu', case: 'hengrui-zao' }
    writer({ work: 1, step: 'sbu', case: null })
    expect(push.mock.calls[1][0].query).toEqual({ w: '1', s: 'sbu' })
    expect(replace).not.toHaveBeenCalled()
  })
})
