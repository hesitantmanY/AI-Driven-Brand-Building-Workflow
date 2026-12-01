import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { Runner } from '../src/services/runner'

function makeEl(tag, attrs = {}, ...children) {
  const node = document.createElement(tag)
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null || value === false) return
    if (key === 'class') node.className = value
    else if (key === 'style' && value && typeof value === 'object') Object.assign(node.style, value)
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

describe('Runner Vue views', () => {
  beforeEach(() => {
    window.__gbw = {
      el: makeEl,
      getState: () => ({ meta: {}, settings: { api: { apiKey: 'test' } } }),
    }
    document.body.innerHTML = ''
  })

  afterEach(() => {
    Runner.finish()
    Runner.current = null
    document.body.innerHTML = ''
    delete window.__gbw
  })

  it('reactively updates inline button content and restores the original markup', async () => {
    const host = document.createElement('div')
    const button = document.createElement('button')
    button.className = 'primary'
    button.textContent = 'AI 起草方案'
    host.appendChild(button)
    document.body.appendChild(host)

    const task = Runner.start({ id: 'inline-vue', label: '起草方案', button, total: 4, pausable: true })
    expect(task._buttonApp).toBeTruthy()
    expect(button.querySelector('.ai-draft-title').textContent).toContain('生成中')

    task.done = 2
    Runner.togglePause()
    await nextTick()
    expect(button.querySelector('.ai-draft-title').textContent).toContain('已暂停 · 2/4')

    Runner.abort()
    await nextTick()
    expect(button.querySelector('.abort-inline')).toBeNull()

    await Runner.finish()
    expect(button.textContent).toBe('AI 起草方案')
    expect(button.querySelector('.ai-draft-row')).toBeNull()
  })

  it('mounts the external runner bar and global control as Vue views', async () => {
    const button = document.createElement('button')
    button.className = 'ghost'
    button.textContent = '普通生成'
    document.body.appendChild(button)

    const task = Runner.start({ id: 'external-vue', label: '外置任务', button, total: 4 })
    expect(task._bar.querySelector('.runner-bar')).not.toBeNull()
    expect(document.querySelector('#globalAiTaskControl')).not.toBeNull()

    task.done = 2
    Runner.renderUI()
    await nextTick()
    expect(task._bar.querySelector('.runner-bar-text').textContent).toContain('50% · 2/4')
    expect(document.querySelector('#globalAiTaskControl').textContent).toContain('2/4')
  })

  it('uses the Vue global control when the task has no button', async () => {
    const task = Runner.start({ id: 'global-vue', label: '自动同步', pausable: true })
    const root = document.getElementById('globalAiTaskControl')
    expect(root.textContent).toContain('自动同步 · 生成中')

    root.querySelector('button').click()
    await nextTick()
    expect(task.paused).toBe(true)
    expect(root.textContent).toContain('已暂停')

    Runner.abort()
    await nextTick()
    expect(root.textContent).toContain('正在中止')
  })
})
