import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ShellMastheadActions from '../src/components/shell/ShellMastheadActions.vue'
import { installShellMastheadBridge } from '../src/bridges/shell-masthead-bridge'

let cleanupBridge = null

describe('shell masthead actions Vue slice', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    window.App = {
      importMd: vi.fn(),
      reset: vi.fn(),
    }
    window.Settings = {
      open: vi.fn(),
      setMode: vi.fn(),
    }
    window.History = { open: vi.fn() }
    window.SavePanel = {
      open: vi.fn(),
      cancel: vi.fn(),
      commit: vi.fn(),
    }
    window.ExportMenu = {
      md: vi.fn(),
      openPrint: vi.fn(),
    }
  })

  afterEach(() => {
    cleanupBridge?.()
    cleanupBridge = null
    document.body.innerHTML = ''
    delete window.App
    delete window.Settings
    delete window.History
    delete window.SavePanel
    delete window.ExportMenu
  })

  it('keeps the masthead IDs and delegates actions to runtime services', async () => {
    const wrapper = mount(ShellMastheadActions)

    expect(wrapper.find('#demoBtn').exists()).toBe(true)
    expect(wrapper.find('#exportBtn').exists()).toBe(true)
    expect(wrapper.find('#saveBtn').exists()).toBe(true)
    expect(wrapper.find('#modeSwitch').exists()).toBe(true)
    expect(wrapper.find('#settingsGear').exists()).toBe(true)
    expect(wrapper.find('[data-mode="api"]').text()).toBe('自动模式')
    expect(wrapper.find('[data-mode="manual"]').text()).toBe('手动模式')

    await wrapper.find('.masthead-import').trigger('click')
    await wrapper.find('.masthead-history').trigger('click')
    await wrapper.find('#saveBtn').trigger('click')
    await wrapper.find('#settingsGear').trigger('click')
    await wrapper.find('[data-mode="manual"]').trigger('click')
    await wrapper.find('.masthead-reset').trigger('click')
    await wrapper.findAll('.export-menu-item')[0].trigger('click')
    await wrapper.findAll('.export-menu-item')[1].trigger('click')

    expect(window.App.importMd).toHaveBeenCalledTimes(1)
    expect(window.History.open).toHaveBeenCalledTimes(1)
    expect(window.SavePanel.open).toHaveBeenCalledTimes(1)
    expect(window.Settings.open).toHaveBeenCalledTimes(1)
    expect(window.Settings.setMode).toHaveBeenCalledWith('manual')
    expect(window.App.reset).toHaveBeenCalledTimes(1)
    expect(window.ExportMenu.md).toHaveBeenCalledTimes(1)
    expect(window.ExportMenu.openPrint).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('mounts into the existing masthead host without adding a second wrapper', async () => {
    document.body.innerHTML = '<div class="masthead-actions" id="mastheadActions"></div>'
    cleanupBridge = installShellMastheadBridge()
    await nextTick()

    const host = document.getElementById('mastheadActions')
    expect(host.dataset.vueOwned).toBe('true')
    expect(host.classList.contains('masthead-actions')).toBe(true)
    expect(host.querySelector('#demoMenuPopup')).not.toBeNull()
    expect(host.querySelector('#savePopup')).not.toBeNull()
    expect(document.querySelectorAll('.masthead-actions')).toHaveLength(1)
  })

  it('reacts to archive, mode, and export state events', async () => {
    window.History.rename = vi.fn()
    const wrapper = mount(ShellMastheadActions)

    window.dispatchEvent(new CustomEvent('gbw:archive-state-changed', {
      detail: { visible: true, text: '当前：终版', canRename: true, loadedFrom: '终版', loadedFromId: 'named_终版' },
    }))
    window.dispatchEvent(new CustomEvent('gbw:mode-state-changed', {
      detail: { active: 'manual', apiDisabled: true, apiTitle: '请先配置 Key' },
    }))
    window.dispatchEvent(new CustomEvent('gbw:export-state-changed', {
      detail: { disabled: true, title: '案例模式不可导出 / 打印' },
    }))
    await nextTick()

    expect(wrapper.find('#archiveLabel').attributes('hidden')).toBeUndefined()
    expect(wrapper.find('#archiveLabelText').text()).toBe('当前：终版')
    expect(wrapper.find('#archiveRenameBtn').attributes('hidden')).toBeUndefined()
    expect(wrapper.find('[data-mode="manual"]').classes()).toContain('active')
    expect(wrapper.find('[data-mode="api"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('#exportBtn').attributes('disabled')).toBeDefined()
    expect(wrapper.find('#exportBtn').attributes('title')).toBe('案例模式不可导出 / 打印')

    await wrapper.find('#archiveRenameBtn').trigger('click')
    expect(window.History.rename).toHaveBeenCalledWith('named_终版')
    wrapper.unmount()
  })
})
