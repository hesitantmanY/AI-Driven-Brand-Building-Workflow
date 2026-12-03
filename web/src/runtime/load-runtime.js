const RUNTIME_SCRIPTS = [
  '/core-runtime.js?v=2',
  '/lib/ai_context.js?v=50004',
  '/lib/json_extract.js?v=3',
  '/lib/schema_check.js?v=1',
  '/lib/call_json_strict.js?v=1',
  '/lib/likert_parse.js?v=2',
  '/lib/providers.js?v=2',
  '/lib/interaction.js?v=1',
  '/lib/archive.js?v=2',
  '/lib/backend.js?v=1',
  '/lib/matrix_chart.js?v=3',
  '/lib/store.js?v=3',
  '/lib/schema_migrate.js?v=2',
  '/lib/markdown_exchange.js?v=1',
  '/lib/ui.js?v=3',
  '/lib/settings.js?v=5',
  '/lib/savepanel.js?v=2',
  '/lib/demomenu.js?v=1',
  '/lib/history.js?v=2',
  '/lib/export_menu.js?v=1',
  '/workshop1.js?v=50043',
  '/workshop2.js?v=50022',
  '/workshop3.js?v=50022',
  '/workshop4.js?v=50031',
  '/workshop5.js?v=50024',
  '/lib/pdf_export.js?v=1',
  '/cases/bundle.js?v=4',
  '/cases/loader.js?v=50037',
]

let runtimePromise = null

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = false
    script.dataset.runtimeScript = src
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`Runtime script failed to load: ${src}`))
    document.head.appendChild(script)
  })
}

export function loadRuntime() {
  if (runtimePromise) return runtimePromise
  runtimePromise = (async () => {
    for (const src of RUNTIME_SCRIPTS) await loadScript(src)
  })().catch(error => {
    runtimePromise = null
    throw error
  })
  return runtimePromise
}

export { RUNTIME_SCRIPTS }
