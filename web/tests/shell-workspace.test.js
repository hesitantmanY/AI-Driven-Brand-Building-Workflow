import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ShellTopNotices from '../src/components/shell/ShellTopNotices.vue'
import { installShellWorkspaceBridge } from '../src/bridges/shell-workspace-bridge'

let cleanupBridge = null

describe('shell workspace and notices Vue slices', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  afterEach(() => {
    cleanupBridge?.()
    cleanupBridge = null
    document.body.innerHTML = ''
  })

  it('renders the narrow notice and reactive demo banner', async () => {
    const wrapper = mount(ShellTopNotices)
    expect(wrapper.find('.narrow-width-notice').text()).toContain('1024px')
    expect(wrapper.find('#demoBanner').classes()).not.toContain('show')

    window.dispatchEvent(new CustomEvent('gbw:demo-state-changed', {
      detail: { active: true, caseKey: 'douya-mama', bannerText: '当前案例：douya-mama · 只读浏览' },
    }))
    await nextTick()
    expect(wrapper.find('#demoBanner').classes()).toContain('show')
    expect(wrapper.find('#demoBannerText').text()).toContain('douya-mama')
    wrapper.unmount()
  })

  it('mounts all five workshop containers into the existing main host', async () => {
    document.body.innerHTML = '<div id="shellNoticesHost"></div><main id="workArea"></main>'
    cleanupBridge = installShellWorkspaceBridge()
    await nextTick()

    expect(document.querySelector('#shellNoticesHost .narrow-width-notice')).not.toBeNull()
    expect(document.querySelector('#shellNoticesHost #demoBanner')).not.toBeNull()
    expect(document.querySelectorAll('#workArea .workshop')).toHaveLength(5)
    expect(document.getElementById('steps1')).not.toBeNull()
    expect(document.getElementById('steps5')).not.toBeNull()
    expect(document.getElementById('workArea').dataset.vueOwned).toBe('true')
    // notices 的落点在 5 个 workshop 之前（Teleport 只会 append 到目标里）
    expect(document.getElementById('workArea').firstElementChild.id).toBe('workspaceNoticesSlot')
  })
})
