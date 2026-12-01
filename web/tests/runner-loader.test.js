import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

beforeEach(() => {
  window.__gbw = {
    el: makeEl,
    getState: () => ({ meta: {} }),
  }
  document.body.innerHTML = ''
})

afterEach(() => {
  document.body.innerHTML = ''
  window.__gbw = undefined
})

describe('Runner W2 loader', () => {
  it('paints the supplied orbit loader and omits the generic progress line', () => {
    const button = document.createElement('button')
    button.className = 'ai-draft-btn'
    button.dataset.w2Loader = 'true'
    document.body.appendChild(button)

    const task = {
      button,
      label: '推导评估体系',
      paused: false,
      aborted: false,
      done: 0,
      total: 5,
      _elapsed: 0,
      _tick: null,
    }
    Runner._paintInlineProgress(task)

    expect(button.querySelector('.w2-loader')).not.toBeNull()
    expect(button.querySelector('.ai-draft-progress')).toBeNull()
    expect(button.classList.contains('running')).toBe(true)
    clearInterval(task._tick)
  })
})

describe('Runner W4 policy loader', () => {
  it('paints the five-square snake loader on the policy button', () => {
    const button = document.createElement('button')
    button.className = 'primary small w4-policy-ai__button'
    button.dataset.squareLoader = 'true'
    document.body.appendChild(button)

    const task = {
      button,
      label: 'AI 起草政企关系',
      paused: false,
      aborted: false,
      done: 0,
      total: 0,
      _elapsed: 0,
      _tick: null,
    }
    Runner._paintInlineProgress(task)

    expect(button.classList.contains('running')).toBe(true)
    expect(button.querySelectorAll('.loadingspinner span')).toHaveLength(5)
    expect(button.querySelector('.ai-draft-progress')).toBeNull()
    clearInterval(task._tick)
  })
})

describe('Runner W5 polish task bar', () => {
  it('paints the hamster glass bar with real progress and explicit controls', () => {
    const button = document.createElement('button')
    button.className = 'primary'
    button.dataset.hamsterLoader = 'true'
    document.body.appendChild(button)

    const task = {
      button,
      label: '润色全文',
      unit: 'STP·定位',
      paused: false,
      aborted: false,
      done: 2,
      total: 5,
      pausable: true,
      _elapsed: 0,
      _tick: null,
    }
    Runner._paintInlineProgress(task)

    expect(button.classList.contains('w5-polish-running')).toBe(true)
    expect(button.querySelector('.wheel-and-hamster')).not.toBeNull()
    expect(button.querySelector('.w5-polish-progress-fill').style.width).toBe('40%')
    expect(button.querySelector('.w5-polish-pause').textContent).toBe('暂停')
    expect(button.querySelector('.abort-inline').textContent).toBe('中止')
    clearInterval(task._tick)
  })

  it('does not pause when the task body is clicked, only via the explicit control', () => {
    const host = document.createElement('div')
    const button = document.createElement('button')
    button.className = 'primary'
    button.dataset.hamsterLoader = 'true'
    host.appendChild(button)
    document.body.appendChild(host)

    Runner.current = {
      button,
      label: '润色全文',
      paused: false,
      aborted: false,
      done: 0,
      total: 2,
      pausable: true,
      _elapsed: 0,
      _tick: null,
    }
    Runner._paintInlineProgress(Runner.current)
    Runner._installGuard(Runner.current)

    button.querySelector('.w5-polish-main').click()
    expect(Runner.current.paused).toBe(false)

    button.querySelector('.w5-polish-pause').click()
    expect(Runner.current.paused).toBe(true)
    button.querySelector('.w5-polish-pause').click()
    expect(Runner.current.paused).toBe(false)
    clearInterval(Runner.current._tick)
  })

  it('holds the approved 480ms success state before restoring the button', async () => {
    vi.useFakeTimers()
    const button = document.createElement('button')
    button.className = 'primary'
    button.dataset.hamsterLoader = 'true'
    button.textContent = 'AI 润色全文'
    document.body.appendChild(button)

    const task = {
      button,
      label: '润色全文',
      paused: false,
      aborted: false,
      done: 2,
      total: 2,
      pausable: true,
      _elapsed: 0,
      _tick: null,
      _finished: false,
      _origText: 'AI 润色全文',
      _origHTML: 'AI 润色全文',
    }
    Runner.current = task
    Runner._paintInlineProgress(task)

    const done = Runner.finish({ outcome: 'success', delay: 480 })
    await Promise.resolve()
    expect(button.classList.contains('w5-polish-complete')).toBe(true)
    expect(button.textContent).toContain('已完成')

    await vi.advanceTimersByTimeAsync(479)
    expect(button.classList.contains('w5-polish-complete')).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    await done
    expect(button.classList.contains('running')).toBe(false)
    expect(button.textContent).toBe('AI 润色全文')
    expect(Runner.current).toBeNull()
    vi.useRealTimers()
  })

  it('renders abort and failure terminal states with distinct classes', () => {
    const button = document.createElement('button')
    button.className = 'primary'
    button.dataset.hamsterLoader = 'true'
    const task = { button, label: '润色全文' }

    Runner._paintW5Terminal(task, 'aborted')
    expect(button.classList.contains('w5-polish-aborted')).toBe(true)
    expect(button.textContent).toContain('已中止')

    Runner._paintW5Terminal(task, 'failed')
    expect(button.classList.contains('w5-polish-failed')).toBe(true)
    expect(button.textContent).toContain('润色失败')
  })
})
