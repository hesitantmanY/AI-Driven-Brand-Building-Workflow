import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const srcDir = path.resolve(__dirname, '../src')
const stylesDir = path.join(srcDir, 'styles')
const controlsDir = path.join(srcDir, 'components/controls')

function read(relPath) {
  return fs.readFileSync(path.join(srcDir, relPath), 'utf8')
}

// 「旧方案」注释块里仍保留着合并前的声明，比对时必须先剥掉注释。
function live(relPath) {
  return read(relPath).replace(/\/\*[\s\S]*?\*\//g, '')
}

function cssFilesIn(dir) {
  return fs.readdirSync(dir).filter(f => f.endsWith('.css'))
}

describe('controls/ category layer', () => {
  it('keeps the soft input template in exactly one stylesheet', () => {
    const offenders = cssFilesIn(stylesDir)
      .filter(f => /border:\s*2px solid transparent/.test(live(`styles/${f}`)))

    expect(offenders).toEqual([])
    expect(live('components/controls/input.css')).toMatch(/border:\s*2px solid transparent/)
  })

  it('defines the blue-border focus template with the 7px ring only once', () => {
    // 7px 光圈只能出现在控件层的文本控件模板与内凹面里；勾选框家族
    //（checkbox.css 与 w4 的 .w4-choice-check 视觉兄弟）是另一套皮肤。
    // inset.css 是同一个聚焦语言（表面代替字段吃环），属于白名单。
    const offenders = []
    for (const rel of cssFilesIn(controlsDir).map(f => `components/controls/${f}`)
      .concat(cssFilesIn(stylesDir).map(f => `styles/${f}`))) {
      if (/controls\/(input|checkbox|inset)\.css$/.test(rel)) continue
      for (const m of live(rel).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!/box-shadow:\s*0 0 0 7px var\(--color-input-focus-soft/.test(m[2])) continue
        const selectors = m[1].split(',').map(s => s.trim()).filter(Boolean)
        const checkboxOnly = selectors.every(s => /\+\s*\.(w4-choice-check|span)\b/.test(s))
        if (!checkboxOnly) offenders.push(`${rel}: ${selectors.join(' / ')}`)
      }
    }

    expect(offenders).toEqual([])
    expect(live('components/controls/input.css')).toMatch(/box-shadow:\s*0 0 0 7px var\(--color-input-focus-soft/)
  })

  it('keeps the button. prefix on danger hovers so interaction.css cannot out-rank them', () => {
    const css = live('components/controls/button.css')

    // button:not(:disabled):hover in interaction.css is (0,2,1); a class-only
    // :hover here would drop to (0,2,0) and repaint the border ink-black.
    expect(css).toMatch(
      /button\.w2-btn--danger:hover,\s*button\.w4-btn--danger:hover,\s*button\.survey-btn--danger:hover\s*\{[^}]*border-color:\s*var\(--color-warn\)/s,
    )
  })

  it('loads the category stylesheets at the same cascade positions as before', () => {
    const order = read('styles/index.css')
      .split('\n')
      .map(line => (line.match(/@import '(.+\.css)'/) || [])[1])
      .filter(Boolean)

    const idx = p => order.indexOf(p)
    // 2026-12-03 起五个占位类别已落地：labels/bar/table 紧跟 core（原规则就出自 core），
    // tab 占据原 tabs.css 的位置，loader 跟在 ai-draft.css 之后。
    expect(idx('../components/controls/labels.css')).toBeGreaterThan(idx('./core.css'))
    expect(idx('../components/controls/bar.css')).toBeGreaterThan(idx('./core.css'))
    expect(idx('../components/controls/table.css')).toBeGreaterThan(idx('./core.css'))
    expect(idx('../components/controls/labels.css')).toBeLessThan(idx('./interaction.css'))
    expect(idx('../components/controls/input.css')).toBeGreaterThan(idx('./soft.css'))
    expect(idx('../components/controls/input.css')).toBeLessThan(idx('../components/controls/tab.css'))
    expect(idx('../components/controls/button.css')).toBeGreaterThan(idx('../components/controls/input.css'))
    // window.css 排在 input.css 之后：窗口内的文本框仍由 input.css 定义皮肤，
    // 需要覆盖时也只有控件层内部能压得住。
    expect(idx('../components/controls/window.css')).toBeGreaterThan(idx('../components/controls/input.css'))
    // inset.css 必须在所有 workshop 样式之后（要压过 #steps5 / .w1-... 的既有规则），但不能抢 checkbox.css 的末位
    // AI 圆形展开按钮：19 处复用的按钮皮肤，必须在 interaction.css 之后、各坊之前
    expect(idx('../components/controls/ai-draft-button.css')).toBeGreaterThan(idx('./interaction.css'))
    expect(idx('../components/controls/ai-draft-button.css')).toBeLessThan(idx('./w2.css'))
    expect(idx('../components/controls/card.css')).toBeLessThan(idx('./soft.css'))
    expect(idx('../components/controls/inset.css')).toBeGreaterThan(idx('./w5.css'))
    expect(idx('../components/controls/inset.css')).toBeLessThan(idx('../components/controls/checkbox.css'))
    expect(idx('../components/controls/tab.css')).toBeGreaterThan(idx('./chrome.css'))
    expect(idx('../components/controls/loader.css')).toBeGreaterThan(idx('./ai-draft.css'))
    expect(idx('../components/controls/loader.css')).toBeLessThan(idx('./w5.css'))
    for (const later of ['w2.css', 'w3.css', 'w4.css', 'w5.css', 'metrics-step.css', 'survey-step.css']) {
      expect(idx('../components/controls/button.css')).toBeLessThan(idx(`./${later}`))
    }
    expect(idx('../components/controls/checkbox.css')).toBe(order.length - 1)
  })

  it('uses background-color instead of the background shorthand so native select chevrons survive', () => {
    const css = live('components/controls/input.css')

    expect(css).toContain('background-color: var(--color-paper-2)')
    expect(css).not.toMatch(/background:\s*var\(--color-paper-2\)/)
  })

  it('keeps one category file per control kind, with the vue atoms named by category', () => {
    const files = fs.readdirSync(controlsDir)

    expect(files).toEqual(expect.arrayContaining([
      'index.js',
      'input.css', 'button.css', 'checkbox.css',
      'bar.css', 'tab.css', 'labels.css', 'popup.css', 'table.css', 'loader.css',
      'window.css', 'inset.css', 'ai-draft-button.css', 'choice-grid.css', 'disclosure.css', 'card.css',
      'select.vue', 'toggle.vue', 'bin.vue', 'rail.vue', 'window.vue', 'choice-grid.vue', 'disclosure.vue',
    ]))
    const barrel = read('components/controls/index.js')
    for (const name of ['SelectMenu', 'ToggleSwitch', 'DeleteBinButton', 'StepperRail', 'MacWindow', 'ChoiceGrid', 'Disclosure']) {
      expect(barrel).toMatch(new RegExp(`export \\{[^}]*${name}[^}]*\\} from`))
    }
    // macOS 窗口皮肤只允许有一份权威定义在控件层；w2/w3 里的历史复制是待收的债务，
    // 但新使用必须走 controls/window.css。
    const window = live('components/controls/window.css')
    expect(window).toMatch(/\.ctl-window\s*\{[^}]*background:\s*#f8fbfe/)
    expect(window).toMatch(/\.ctl-window-dot--red\s*\{\s*background:\s*#ff605c/)
  })

  it('keeps the inset field variant in input.css, token-based and still a textarea skin', () => {
    const css = live('components/controls/inset.css')
    expect(css).toMatch(/\.rec-list textarea\.ctl-inset\s*\{[^}]*background-color:\s*var\(--color-paper-2\)/s)
    expect(css).toMatch(/\.rec-list textarea\.ctl-inset:is\(:hover, :focus\)\s*\{[^}]*0 0 0 7px var\(--color-input-focus-soft\)/s)
    // W5 正文块（contenteditable）：只有带 .ctl-inset 的才套，且打印必须还原
    expect(css).toMatch(/#steps5 \.w5-editable\.ctl-inset,[\s\S]*?\{[^}]*background-color:\s*var\(--color-paper-2\)/s)
    expect(css).toMatch(/#steps5 \.w5-editable\.chapter-text\.ctl-inset\s*\{[^}]*border-left:\s*2px solid var\(--color-accent\)/s)
    // SWOT 的四块内凹面挂在 .items 容器上（容器不可聚焦，用 :focus-within）
    expect(css).toMatch(/#steps5 \.swot-cell \.items\.ctl-inset:is\(:hover, :focus-within\)/s)
    // 参考稿的字面色值不得原样进入：纸感与聚焦都走 token
    expect(css).not.toMatch(/#ccc|#969696/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
  })
})