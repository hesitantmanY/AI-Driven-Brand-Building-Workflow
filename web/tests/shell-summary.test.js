import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ShellSummary from '../src/components/shell/ShellSummary.vue'
import { installShellSummaryBridge } from '../src/bridges/shell-summary-bridge'
import { App } from '../src/services/app'

let cleanupBridge = null

describe('shell summary Vue slice', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
    delete window.__gbw
    delete window.Work2
    window.App = { goWork: vi.fn() }
  })

  afterEach(() => {
    cleanupBridge?.()
    cleanupBridge = null
    document.body.innerHTML = ''
    delete window.__gbw
    delete window.Work2
    delete window.App
  })

  it('renders chrome events and delegates summary navigation', async () => {
    const wrapper = mount(ShellSummary)
    window.dispatchEvent(new CustomEvent('gbw:summary-changed', {
      detail: { sbu: '豆芽妈妈', market: '新加坡', value: '成分透明', backendOnline: true },
    }))
    window.dispatchEvent(new CustomEvent('gbw:save-status-changed', { detail: '已保存 · 10:30' }))
    window.dispatchEvent(new CustomEvent('gbw:build-tag-changed', { detail: 'b:0912G' }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('#sumSbu').text()).toBe('豆芽妈妈')
    expect(wrapper.find('#sumBackend').text()).toBe('已连接')
    expect(wrapper.find('#saveStatus').text()).toBe('已保存 · 10:30')
    expect(wrapper.find('#buildTag').text()).toBe('b:0912G')

    await wrapper.findAll('.clickable')[0].trigger('click')
    expect(window.App.goWork).toHaveBeenCalledWith(2)
    wrapper.unmount()
  })

  it('mounts into the existing summary host and receives App events', async () => {
    document.body.innerHTML = '<div class="summary-bar" id="summaryBar"></div>'
    window.__gbw = {
      getState: () => ({
        work1: { sbu: { name: '品牌 A' } },
        work3: {},
      }),
      isBackendOnline: () => true,
      $: selector => document.querySelector(selector),
    }
    window.Work2 = { selectedTiers: () => ({ tier1: { name: '市场 B' } }) }

    cleanupBridge = installShellSummaryBridge()
    App.updateSummary()
    App.setSaveStatus('已保存 · 11:00')
    App.setBuildTag('b:test')
    await nextTick()

    expect(document.getElementById('summaryBar').dataset.vueOwned).toBe('true')
    expect(document.getElementById('sumSbu').textContent).toBe('品牌 A')
    expect(document.getElementById('sumMarket').textContent).toBe('市场 B')
    expect(document.getElementById('sumBackend').textContent).toBe('已连接')
    expect(document.getElementById('saveStatus').textContent).toBe('已保存 · 11:00')
    expect(document.getElementById('buildTag').textContent).toBe('b:test')
  })
})
