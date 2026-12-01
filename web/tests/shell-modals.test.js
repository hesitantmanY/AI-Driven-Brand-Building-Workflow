import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { installShellModalsBridge } from '../src/bridges/shell-modals-bridge'

let cleanupBridge = null

describe('shell modal Vue slices', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="modal-backdrop" id="settingsModal"></div>
      <div class="modal-backdrop" id="historyModal"></div>
      <div class="modal-backdrop" id="printModal"></div>
      <div id="backendBlocker"></div>
    `
    window.Settings = {
      close: vi.fn(),
      discardUnmappedKey: vi.fn(),
      onProviderChange: vi.fn(),
      onApiKeyInput: vi.fn(),
      clearKey: vi.fn(),
      save: vi.fn(),
      test: vi.fn(),
      testBackend: vi.fn(),
    }
    window.History = {
      close: vi.fn(),
      render: vi.fn(),
    }
    window.ExportMenu = {
      closePrint: vi.fn(),
      doPrint: vi.fn(),
    }
  })

  afterEach(() => {
    cleanupBridge?.()
    cleanupBridge = null
    document.body.innerHTML = ''
    delete window.Settings
    delete window.History
    delete window.ExportMenu
  })

  it('mounts the four shell overlays and preserves their service contracts', async () => {
    cleanupBridge = installShellModalsBridge()
    await nextTick()

    expect(document.querySelector('#settingsModal .modal')).not.toBeNull()
    expect(document.querySelector('#setProvider')).not.toBeNull()
    expect(document.querySelector('#historyModal #snapSearch')).not.toBeNull()
    expect(document.querySelector('#printModal #printGoBtn')).not.toBeNull()
    expect(document.querySelector('#backendBlocker .blocker-card')).not.toBeNull()
    expect(document.getElementById('settingsModal').dataset.vueOwned).toBe('true')
    expect(document.getElementById('historyModal').dataset.vueOwned).toBe('true')
    expect(document.getElementById('printModal').dataset.vueOwned).toBe('true')
    expect(document.getElementById('backendBlocker').dataset.vueOwned).toBe('true')
  })

  it('delegates modal actions to the existing services', async () => {
    cleanupBridge = installShellModalsBridge()
    await nextTick()

    document.querySelector('#settingsModal .modal-close').click()
    document.querySelector('#unmappedKeyBanner button').click()
    document.getElementById('setProvider').dispatchEvent(new Event('change'))
    document.getElementById('setApiKey').dispatchEvent(new Event('input'))
    document.getElementById('setClearKey').click()
    document.querySelector('#settingsModal button.primary').click()
    document.querySelector('#settingsModal .settings-test').click()
    document.querySelector('#settingsModal .settings-test-backend').click()
    document.querySelector('#historyModal .modal-close').click()
    document.getElementById('snapSearch').dispatchEvent(new Event('input'))
    document.querySelector('#printModal .modal-close').click()
    document.querySelector('#printModal .print-cancel').click()
    const printGo = document.getElementById('printGoBtn')
    printGo.disabled = false
    printGo.click()

    expect(window.Settings.close).toHaveBeenCalledTimes(1)
    expect(window.Settings.discardUnmappedKey).toHaveBeenCalledTimes(1)
    expect(window.Settings.onProviderChange).toHaveBeenCalledTimes(1)
    expect(window.Settings.onApiKeyInput).toHaveBeenCalledTimes(1)
    expect(window.Settings.clearKey).toHaveBeenCalledTimes(1)
    expect(window.Settings.save).toHaveBeenCalledTimes(1)
    expect(window.Settings.test).toHaveBeenCalledTimes(1)
    expect(window.Settings.testBackend).toHaveBeenCalledTimes(1)
    expect(window.History.close).toHaveBeenCalledTimes(1)
    expect(window.History.render).toHaveBeenCalledTimes(1)
    expect(window.ExportMenu.closePrint).toHaveBeenCalledTimes(2)
    expect(window.ExportMenu.doPrint).toHaveBeenCalledTimes(1)
  })
})
