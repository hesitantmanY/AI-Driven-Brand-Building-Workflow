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
    await dialog.querySelectorAll('button')[2].click()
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
    document.body.appendChild(tipTarget)
    tipTarget.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }))
    await nextTick()
    expect(document.getElementById('interactionTargetTip').hidden).toBe(false)
    expect(document.getElementById('interactionTargetTip').textContent).toContain('说明文本')

    window.showToast('已保存')
    await nextTick()
    expect(document.getElementById('toast').textContent).toContain('已保存')
    expect(document.getElementById('toast').classList.contains('show')).toBe(true)
  })
})
