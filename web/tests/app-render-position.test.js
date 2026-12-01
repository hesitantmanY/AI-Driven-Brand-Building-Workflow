import { afterEach, describe, expect, it, vi } from 'vitest'
import { App, endBoot, setPositionWriter } from '../src/services/app'

function installDom() {
  document.body.innerHTML = `
    <div id="subtabsBar"></div>
    <section class="workshop" data-workshop="1" id="work1"></section>
    <section class="workshop" data-workshop="2" id="work2"></section>
    <section class="workshop" data-workshop="3" id="work3"></section>
    <section class="workshop" data-workshop="4" id="work4"></section>
    <section class="workshop" data-workshop="5" id="work5"></section>
    <div id="steps1"></div>
    <div id="steps2"></div>
    <div id="steps3"></div>
    <div id="steps4"></div>
    <div id="steps5"></div>
  `
}

function makeEl(tag, attrs = {}, ...children) {
  const node = document.createElement(tag)
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null || value === false) return
    if (key === 'class') node.className = value
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value)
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

describe('App.renderAll position writes', () => {
  afterEach(() => {
    setPositionWriter(null)
    window.Work1 = undefined
    window.__gbw = undefined
    document.body.innerHTML = ''
  })

  it('publishes only the final restored step after rendering every workshop', () => {
    installDom()
    window.scrollTo = vi.fn()
    const state = {
      meta: { currentWork: 1, currentStep: 'survey', demoCase: null },
      work1: {},
      work2: {},
      work3: {},
      work4: {},
      work5: {},
    }
    window.__gbw = { getState: () => state, el: makeEl }
    window.Work1 = {
      steps: [
        { id: 'sbu', label: '1. SBU' },
        { id: 'survey', label: '5. 合成调研' },
      ],
      defaultData: () => ({}),
      renderStep: vi.fn(),
    }
    const writes = []
    setPositionWriter((position, options = {}) => writes.push({ position, options }))
    endBoot()

    App.renderAll()

    expect(writes).toEqual([
      {
        position: { work: 1, step: 'survey', case: null },
        options: { replace: true },
      },
    ])
  })
})
