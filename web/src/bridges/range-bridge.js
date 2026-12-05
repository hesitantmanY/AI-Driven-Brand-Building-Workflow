/* Keeps --range-progress on native range inputs in sync with their value.
   controls/range.css paints the filled track from this variable because
   WebKit has no ::-range-progress pseudo-element. Covers the Vue slices and
   runtime markup alike, including values assigned imperatively by the
   settings service. */

function progressPercent(input) {
  const min = input.min === '' ? 0 : Number(input.min)
  const max = input.max === '' ? 100 : Number(input.max)
  const value = Number(input.value)
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min || !Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

function sync(input) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'range') return
  input.style.setProperty('--range-progress', progressPercent(input).toFixed(2) + '%')
}

function syncAll(root = document) {
  root.querySelectorAll?.('input[type="range"]').forEach(sync)
}

function isRange(event) {
  return event.target instanceof HTMLInputElement && event.target.type === 'range'
}

export function installRangeBridge() {
  if (window.__rangeBridgeInstalled) return
  window.__rangeBridgeInstalled = true

  document.addEventListener('input', event => {
    if (isRange(event)) sync(event.target)
  })
  // Bubble phase: by the time this runs, target handlers (e.g. provider
  // switch → temperature assignment) have already updated related inputs.
  document.addEventListener('change', event => {
    if (isRange(event)) sync(event.target)
    else syncAll()
  })
  document.addEventListener('focusin', event => {
    if (isRange(event)) sync(event.target)
  })

  // Step switches mount fresh subtrees; initialise ranges as they appear.
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue
        if (node.matches('input[type="range"]')) sync(node)
        syncAll(node)
      }
    }
  }).observe(document.body, { childList: true, subtree: true })

  // Settings.open() assigns #setTemperature.value imperatively right before
  // it adds .open, so re-sync when the modal becomes visible.
  const settingsModal = document.getElementById('settingsModal')
  if (settingsModal) {
    new MutationObserver(() => {
      if (settingsModal.classList.contains('open')) syncAll(settingsModal)
    }).observe(settingsModal, { attributes: true, attributeFilter: ['class'] })
  }

  syncAll()
}