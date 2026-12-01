import { createApp } from 'vue'
import SelectMenu from '../components/SelectMenu.vue'

/* Settings provider select — replace the native dark popup with the custom
   SelectMenu and show the supplied checkbox-template check next to the
   "厂商" label when the current provider has a key. The native <select>
   stays hidden and remains the source of truth for Settings.

   Animation: only on a real configured-state change (provider switch /
   clear / save). Opening the modal with a key already configured is static;
   Settings.open is wrapped to suppress the opening sync. */

let suppressAnimation = false

function ensureProviderCheck(label) {
  let check = label.querySelector('.provider-config-check')
  if (check) return check
  label.classList.add('provider-field-label')
  label.textContent = '厂商'
  check = document.createElement('span')
  check.className = 'provider-config-check'
  check.setAttribute('aria-label', '已配置')
  check.hidden = true
  const mark = document.createElement('span')
  mark.className = 'provider-config-checkmark'
  check.appendChild(mark)
  label.appendChild(check)
  return check
}

function syncProviderCheck(animate) {
  const select = document.getElementById('setProvider')
  const label = select?.previousElementSibling
  if (!select || !label || label.tagName !== 'LABEL') return

  const check = ensureProviderCheck(label)
  const option = select.options[select.selectedIndex]
  const configured = /✓\s*$/.test(option?.textContent || '')
  const wasShown = check.dataset.shown === '1'

  check.hidden = !configured
  if (configured) {
    if (animate && !wasShown && !suppressAnimation) {
      check.classList.remove('is-wiping')
      void check.offsetWidth
      check.classList.add('is-wiping')
      setTimeout(() => check.classList.remove('is-wiping'), 650)
    }
    check.dataset.shown = '1'
  } else {
    check.dataset.shown = '0'
    check.classList.remove('is-wiping')
  }
}

function syncProviderSelect(animate = false) {
  const select = document.getElementById('setProvider')
  if (!select) return

  const parent = select.parentNode
  if (!parent) return

  const options = Array.from(select.options).map(o => {
    const raw = (o.textContent || '').trim()
    const configured = /✓\s*$/.test(raw)
    return {
      value: o.value,
      label: raw.replace(/\s*✓\s*$/g, '').trim() || raw,
      configured,
    }
  })
  const value = select.value
  const signature = JSON.stringify({ options, value })
  const existing = parent.querySelector(':scope > .provider-select-host')
  if (!existing || existing.dataset.signature !== signature) {
    if (existing) {
      try { existing.__app?.unmount() } catch (_) { /* already detached */ }
      existing.remove()
    }
    const host = document.createElement('div')
    host.className = 'provider-select-host'
    parent.insertBefore(host, select.nextSibling)
    select.style.display = 'none'

    const app = createApp(SelectMenu, {
      options,
      initialValue: value,
      placeholder: '请选择厂商',
      ariaLabel: '厂商',
      onSelect: next => {
        select.value = next
        select.dispatchEvent(new Event('change', { bubbles: true }))
      },
    })
    app.mount(host)
    host.__app = app
    host.dataset.signature = signature
  }

  syncProviderCheck(animate)
}

export function installProviderSelectBridge() {
  const select = document.getElementById('setProvider')
  if (!select || select.__providerBridge) return
  select.__providerBridge = true

  new MutationObserver(() => syncProviderSelect(true)).observe(select, {
    childList: true,
    subtree: true,
    characterData: true,
  })
  select.addEventListener('change', () => syncProviderCheck(true))

  const Settings = window.Settings
  if (Settings && !Settings.__providerBridgeOpen) {
    Settings.__providerBridgeOpen = true
    const runtimeOpen = Settings.open
    Settings.open = function (...args) {
      const result = runtimeOpen.apply(this, args)
      suppressAnimation = true
      setTimeout(() => { suppressAnimation = false }, 80)
      return result
    }
  }

  syncProviderSelect(false)
}
