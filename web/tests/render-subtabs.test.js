import fs from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

/* Regression: App.renderSubtabs() is called after deletes/backfills while the
   user stays on the current step. Rebuilding the bar must re-apply the active
   subtab, otherwise the sliding indicator falls back to the first tab even
   though the URL and the step content still point at the current step. */

const appSource = fs.readFileSync(
  path.resolve(__dirname, '../../docs/lib/app.js'),
  'utf8',
)

function makeEl(tag, attrs, ...children) {
  const node = document.createElement(tag)
  Object.entries(attrs || {}).forEach(([key, value]) => {
    if (value == null || value === false) return
    if (key === 'class') node.className = value
    else if (key === 'type') node.type = value
    else node.setAttribute(key, value === true ? '' : String(value))
  })
  children.flat().forEach(child => {
    if (child == null || child === false) return
    node.appendChild(typeof child === 'string' || typeof child === 'number'
      ? document.createTextNode(String(child))
      : child)
  })
  return node
}

function loadApp() {
  document.body.innerHTML = '<div id="subtabsBar"></div>'
  const state = {
    work1: { metrics: { dimensions: [] } },
    meta: { currentWork: 1, currentStep: 'personas' },
  }
  const Work1 = {
    steps: [
      { id: 'sbu', label: '1. SBU' },
      { id: 'environment', label: '2. 环境' },
      { id: 'personas', label: '3. 客户画像' },
      { id: 'metrics', label: '4. 指标' },
    ],
  }
  const noopModule = { steps: [{ id: 'only', label: '1. 仅一步' }] }
  const loader = new Function(
    'window', 'document', 'el', '$', '$$', 'state',
    'Work1', 'Work2', 'Work3', 'Work4', 'Work5',
    `${appSource}\nreturn window.App;`,
  )
  const App = loader(
    window,
    document,
    makeEl,
    selector => document.querySelector(selector),
    selector => Array.from(document.querySelectorAll(selector)),
    state,
    Work1,
    { ...noopModule },
    { ...noopModule },
    { ...noopModule },
    { ...noopModule },
  )
  App.currentWork = 1
  App.currentStep = 'personas'
  return { App }
}

describe('App.renderSubtabs active step', () => {
  beforeEach(() => {
    window.App = undefined
  })

  it('keeps the current step active when the bar is rebuilt', () => {
    const { App } = loadApp()
    App.renderSubtabs(1)

    const active = document.querySelectorAll('#subtabsBar .subtab.active')
    expect(active).toHaveLength(1)
    expect(active[0].dataset.target).toBe('personas')
    expect(active[0].getAttribute('aria-current')).toBe('step')
  })

  it('moves the active class when the current step changes', () => {
    const { App } = loadApp()
    App.currentStep = 'environment'
    App.renderSubtabs(1)

    const active = document.querySelector('#subtabsBar .subtab.active')
    expect(active?.dataset.target).toBe('environment')
  })
})
