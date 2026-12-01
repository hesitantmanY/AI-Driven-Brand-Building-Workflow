export function resolveGlobalApi(scope = typeof window !== 'undefined' ? window : globalThis) {
  try {
    if (typeof API !== 'undefined' && API) return API
  } catch (_) { /* fall through to explicitly attached globals */ }
  return scope?.API || null
}
