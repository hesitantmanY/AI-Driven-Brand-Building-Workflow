/* Position query helpers (M1b) — `?w=&s=&case=` is owned by Vue Router.

   URL shape is unchanged (BIZ14): user navigation pushes a history entry,
   URL reconciliation replaces the current one, invalid params fall back
   silently, and case is a deep link that may enter the read-only case view.
   These helpers are pure so the router/service glue stays small and testable. */

export const WORK_IDS = [1, 2, 3, 4, 5]

function paramValue(value) {
  if (value == null) return null
  const list = Array.isArray(value) ? value : [value]
  const first = list.find(item => item != null && item !== '')
  return first == null ? null : String(first)
}

/* Mirrors runtime App.posFromUrl(): a malformed w drops w and s together but
   still lets a valid case deep link through; no position params returns null. */
export function parsePositionQuery(query = {}) {
  const rawW = paramValue(query.w)
  const rawS = paramValue(query.s)
  const rawCase = paramValue(query.case)
  const validW = /^[1-5]$/.test(rawW || '')
  if (rawW != null && !validW) {
    return rawCase ? { work: null, step: null, case: rawCase } : null
  }
  if (!validW && !rawS && !rawCase) return null
  return {
    work: validW ? Number(rawW) : null,
    step: rawS || null,
    case: rawCase || null,
  }
}

/* Build the next query from an existing one, preserving unrelated params
   (e.g. ?project=alpha in the BIZ14 test). */
export function buildPositionQuery(existingQuery, position = {}) {
  const query = { ...(existingQuery || {}) }
  const work = Number(position.work)
  if (WORK_IDS.includes(work)) query.w = String(work)
  else delete query.w
  if (position.step) query.s = String(position.step)
  else delete query.s
  if (position.case) query.case = String(position.case)
  else delete query.case
  return query
}

export function sameQuery(a, b) {
  const left = a || {}
  const right = b || {}
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) {
    const av = paramValue(left[key])
    const bv = paramValue(right[key])
    if (av !== bv) return false
  }
  return true
}

/* True when the URL already describes the app's current position, so a
   router event caused by our own navigation does not bounce back into
   goWork/goStep. Missing w/s behave as "current". */
export function positionMatches(query, position = {}) {
  const parsed = parsePositionQuery(query)
  if (!parsed) return true
  if (parsed.work != null && parsed.work !== Number(position.work)) return false
  if ((parsed.step || null) !== (position.step || null)) return false
  if ((parsed.case || null) !== (position.case || null)) return false
  return true
}
