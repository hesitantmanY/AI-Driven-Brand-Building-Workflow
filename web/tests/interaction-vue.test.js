import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { installInteractionBridge } from '../src/bridges/interaction-bridge'

let cleanupBridge = null

function makeEl(tag, attrs = {}, ...children) {
  const node = document.createElement(tag)
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null || value === false) return
    if (key === 'class') node.className = value
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value)
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value)
    else if (typeof value === 'boolean') {
      if (value) node.setAttribute(key, '')
    } else node.setAttribute(key, String(value))
  })
  children.flat().forEach(child => {
    if (child == null || child === false) return
    node.appendChild(typeof child === 'string' || typeof child === 'number'
      ? document.createTextNode(String(child))
      : child)
  })
  return node
}

function installRuntimeInteraction(state) {
  const source = fs.readFileSync(path.resolve(__dirname, '../../docs/lib/interaction.js'), 'utf8')
  const factory = new Function(
    'window',
    'document',
    'el',
    'state',
    'showToast',
    `${source}\nreturn window.Interaction;`,
  )
  const dynamicToast = (...args) => window.showToast?.(...args)
  window.Interaction = factory(window, document, makeEl, state, dynamicToast)
  return window.Interaction
}

describe('Interaction Vue overlay', () => {
  beforeEach(() => {
    document.body.innerHTML = '<main></main><button id="dialogTrigger">触发</button>'
    window.showToast = vi.fn()
    window.state = {
      meta: {},
      settings: { api: {} },
      work1: {},
      work2: {},
      work3: {},
      work4: { list: [{ name: 'A' }, { name: 'B' }] },
      work5: {},
    }
  })

  afterEach(() => {
    cleanupBridge?.()
    cleanupBridge = null
    document.body.innerHTML = ''
    delete window.Interaction
    delete window.state
    delete window.showToast
    delete window.__gbwInteractionVue
  })

  it('renders a focus-trapped dialog and resolves the interaction result', async () => {
    const trigger = document.getElementById('dialogTrigger')
    trigger.focus()
    cleanupBridge = installInteractionBridge()
    await nextTick()
    const result = new Promise(resolve => {
      window.addEventListener('interaction:dialog-result', event => resolve(event.detail.value), { once: true })
    })

    window.dispatchEvent(new CustomEvent('interaction:dialog-open', {
      detail: {
        id: 'dialog-test',
        title: '删除条目？',
        message: '不可撤销。',
        trigger,
        actions: [
          { value: null, label: '取消' },
          { value: true, label: '删除', danger: true },
        ],
      },
    }))
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))

    const dialog = document.querySelector('.interaction-dialog')
    expect(dialog).not.toBeNull()
    expect(document.querySelector('main').inert).toBe(true)
    const remove = Array.from(dialog.querySelectorAll('button')).find(button => button.textContent.trim() === '删除')
    expect(remove).toBeTruthy()
    remove.click()
    expect(await result).toBe(true)
    await nextTick()
    expect(document.querySelector('main').inert).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('wires choose, undo, notices, tooltips, and toast through the bridge', async () => {
    cleanupBridge = installInteractionBridge()
    const interaction = installRuntimeInteraction(window.state)
    await nextTick()

    const choice = interaction.choose({
      title: '选择操作',
      message: '请选择',
      actions: [{ value: null, label: '取消' }, { value: 'go', label: '继续' }],
    })
    await nextTick()
    const go = Array.from(document.querySelectorAll('.interaction-dialog button')).find(button => button.textContent.trim() === '继续')
    go.click()
    expect(await choice).toBe('go')

    let undone = false
    interaction.offerUndo({
      type: '伙伴',
      name: 'A',
      restore: () => { undone = true },
    })
    await nextTick()
    expect(document.querySelector('.undo-notice').textContent).toContain('A')
    await document.querySelector('.undo-notice button').click()
    expect(undone).toBe(true)
    await nextTick()
    expect(document.querySelector('.undo-notice')).toBeNull()

    let retried = 0
    interaction.notice({ key: 'retry', message: '保存失败', actionLabel: '重试', onAction: () => { retried++ } })
    await nextTick()
    expect(document.querySelector('.interaction-notice').textContent).toContain('保存失败')
    document.querySelector('.interaction-notice button').click()
    await nextTick()
    expect(retried).toBe(1)
    interaction.clearNotice('retry')

    const tipTarget = document.createElement('button')
    tipTarget.setAttribute('data-tooltip', '说明文本')
    tipTarget.getBoundingClientRect = () => ({ left: 500, top: 100, right: 700, bottom: 140, width: 200, height: 40 })
    document.body.appendChild(tipTarget)
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1200 })
    try {
      tipTarget.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }))
      await nextTick()
      await nextTick()
      const tipEl = document.getElementById('interactionTargetTip')
      expect(tipEl.hidden).toBe(false)
      expect(tipEl.textContent).toContain('说明文本')
      // 位置跟按钮走，不能被 maxWidth clamp 压到左边缘（12px）。
      expect(tipEl.style.left).toBe('500px')
      expect(tipEl.style.top).toBe('146px')
    } finally {
      delete document.documentElement.clientWidth
    }

    window.showToast('已保存')
    await nextTick()
    expect(document.getElementById('toast').textContent).toContain('已保存')
    expect(document.getElementById('toast').classList.contains('show')).toBe(true)
  })

  it('classifies the alert tone from the message and honors an explicit type', async () => {
    cleanupBridge = installInteractionBridge()
    await nextTick()

    window.showToast('已保存')
    await nextTick()
    expect(document.getElementById('toast').className).toContain('alert--success')

    window.showToast('保存失败')
    await nextTick()
    const toast = document.getElementById('toast')
    expect(toast.className).toContain('alert--error')
    expect(toast.getAttribute('role')).toBe('alert')
    expect(toast.querySelector('svg.alert-icon')).not.toBeNull()

    window.showToast('正在同步', 1800, 'info')
    await nextTick()
    expect(document.getElementById('toast').className).toContain('alert--info')
  })

  it('carries the notice tone through the runtime service', async () => {
    cleanupBridge = installInteractionBridge()
    const interaction = installRuntimeInteraction(window.state)
    await nextTick()

    interaction.notice({ key: 'stale', message: '内容已更新但未保存。', tone: 'warning' })
    await nextTick()
    const notice = document.querySelector('.interaction-notice')
    expect(notice.className).toContain('alert--warning')
    expect(notice.getAttribute('role')).toBe('alert')
    expect(notice.querySelector('svg.alert-icon')).not.toBeNull()
    interaction.clearNotice('stale')
  })

  it('installs the interaction overlay after the workspace bridge so the notices host survives', () => {
    const source = fs.readFileSync(path.resolve(__dirname, '../src/bridges/index.js'), 'utf8')
    const workspace = source.indexOf('installShellWorkspaceBridge()')
    const interaction = source.indexOf('installInteractionBridge()')
    expect(workspace).toBeGreaterThan(-1)
    expect(interaction).toBeGreaterThan(-1)
    expect(interaction).toBeGreaterThan(workspace)
  })
})
