import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

describe('shared hover contract', () => {
  it('gives danger controls a visible paper-2 hover without losing the warning colour', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/interaction.css'),
      'utf8',
    )

    expect(css).toMatch(
      /button\.danger:hover[^{]*\{[^}]*color:\s*var\(--color-warn\)[^}]*border:\s*1px solid var\(--color-warn\)[^}]*background:\s*var\(--color-paper-2\)/s,
    )
  })

  it('restores the ghost-small hover that the base button rule used to reset', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/interaction.css'),
      'utf8',
    )

    expect(css).toMatch(
      /button\.ghost\.small:not\(:disabled\):hover[^{]*\{[^}]*background:\s*var\(--color-paper-2\)[^}]*border-color:\s*var\(--color-ink\)/s,
    )
  })

  it('removes the separator line above every W3 generate button', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w3.css'),
      'utf8',
    )

    expect(css).toMatch(/#steps3 \.ai-box\s*\{[^}]*border-top:\s*none/s)
  })

  it('styles the chosen alternative as a paper/accent state instead of a disabled ghost', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w3.css'),
      'utf8',
    )

    expect(css).toMatch(/\.w3-alt-choose\.is-chosen[^{]*\{[^}]*opacity:\s*1[^}]*background:\s*var\(--color-paper\)[^}]*color:\s*var\(--color-accent\)/s)
  })

  it('keeps W3 generate-button running copy paper on the ink fill', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w3.css'),
      'utf8',
    )

    expect(css).toMatch(/#steps3 button\.primary\.running[^{]*\{[^}]*background:\s*var\(--color-ink\)/s)
    expect(css).toMatch(/#steps3 button\.primary\.running \.ai-draft-title[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/#steps3 button\.primary\.running \.ai-draft-state-time[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
  })

  it('paints the W3 simulated-corpus loader paper on the ink button', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w3.css'),
      'utf8',
    )

    expect(css).toMatch(/button\.w3-sim-btn\.running[^{]*\{[^}]*background:\s*var\(--color-ink\)/s)
    expect(css).toMatch(/\.w3-sim-btn \.bounce-circle\s*\{[^}]*background:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w3-sim-btn \.bounce-shadow\s*\{[^}]*z-index:\s*0/s)
  })

  it('defines the supplied W3 representative-docs chevron template', () => {
    // 2026-12-01 起模板在控件层（controls/disclosure.css），类名仍是 w3-docs*
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/components/controls/disclosure.css'),
      'utf8',
    )

    expect(css).toMatch(/\.w3-docs-toggle input:checked ~ \.w3-docs-icon \.chevron-down\s*\{[^}]*display:\s*inline-flex/s)
    expect(css).toMatch(/@keyframes w3-chevron-fill\s*\{/s)
    expect(css).toMatch(/@keyframes w3-chevron-return\s*\{/s)
  })

  it('paints the W3 pain-map loader paper on the ink button', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w3.css'),
      'utf8',
    )

    expect(css).toMatch(/button\.w3-pain-btn\.running[^{]*\{[^}]*background:\s*var\(--color-ink\)/s)
    expect(css).toMatch(/\.w3-pain-btn \.dominos-spinner span\s*\{[^}]*background:\s*var\(--color-paper\)/s)
  })

  it('gives W3 pain-map table inputs a visible soft border and focus ring', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w3.css'),
      'utf8',
    )

    expect(css).toMatch(/table\.data\.w3-pain-table input[^{]*\{[^}]*border:\s*2px solid transparent/s)
    expect(css).toMatch(/table\.data\.w3-pain-table input:focus[^{]*\{[^}]*box-shadow:\s*0 0 0 7px/s)
  })

  it('covers W2 buttons, chips, checks and surface hover states', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w2.css'),
      'utf8',
    )

    expect(css).toMatch(/\.w2-btn:hover\s*\{[^}]*background:\s*var\(--color-paper-2\)/s)
    expect(css).toMatch(/\.w2-btn--primary:hover\s*\{[^}]*background:\s*#000/s)
    expect(css).toMatch(/button\.w2-btn--danger:hover\s*\{[^}]*border-color:\s*var\(--color-warn\)[^}]*background:\s*var\(--color-paper-2\)/s)
    expect(css).toMatch(/\.w2-check:hover input\[type="checkbox"\]\s*\{[^}]*box-shadow:/s)
    expect(css).toMatch(/\.w2-perspective-chip:hover\s*\{/s)
  })

  it('defines the supplied W2 2.1 orbit loader', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/components/controls/loader.css'),
      'utf8',
    )

    expect(css).toMatch(/\.w2-loader\s*\{[^}]*transform:\s*rotate\(165deg\)/s)
    expect(css).toMatch(/@keyframes w2Before8\s*\{/s)
    expect(css).toMatch(/@keyframes w2After6\s*\{/s)
    expect(css).toMatch(/rgba\(225,\s*20,\s*98,\s*0\.75\)/s)
    expect(css).toMatch(/rgba\(111,\s*202,\s*220,\s*0\.75\)/s)
    expect(css).toMatch(/rgba\(61,\s*184,\s*143,\s*0\.75\)/s)
    expect(css).toMatch(/rgba\(233,\s*169,\s*32,\s*0\.75\)/s)
  })

  it('keeps W2 convergence running text white on the ink button', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w2.css'),
      'utf8',
    )

    expect(css).toMatch(/button\.w2-converge\.running[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w2-converge\.running \.ai-draft-title[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w2-converge\.running \.ai-draft-state-time[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w2-converge\.running \.abort-inline[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w2-converge\.running \.abort-inline\s*\{[^}]*border-color:\s*var\(--color-paper\)/s)
  })

  it('gives W4 soft inputs, visible hover/press states, and animated custom checks', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w4.css'),
      'utf8',
    )

    expect(css).toMatch(/\.w4-cell-input[^{]*\{[^}]*border:\s*2px solid transparent/s)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/s)

    // 选择卡皮肤 2026-12-01 起在控件层；类名仍是 w4-choice*
    const choice = fs.readFileSync(
      path.resolve(__dirname, '../src/components/controls/choice-grid.css'),
      'utf8',
    )
    expect(choice).toMatch(/\.w4-choice:hover[^{]*\{[^}]*border-color:\s*var\(--color-ink\)/s)
    expect(choice).toMatch(/\.w4-choice:active[^{]*\{[^}]*transform:\s*scale\(0\.98\)/s)
    expect(choice).toMatch(/\.w4-choice input:checked \+ \.w4-choice-check/s)
    expect(choice).toMatch(/\.w4-choice-check::after[^{]*\{[^}]*transform:\s*rotate\(45deg\) scale\(0\.6\)/s)
  })

  it('keeps W4 AI loaders and running copy visible on the ink fill', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w4.css'),
      'utf8',
    )

    expect(css).toMatch(/#steps4 button\.primary\.running[^{]*\{[^}]*background:\s*var\(--color-ink\)/s)
    expect(css).toMatch(/#steps4 button\.primary\.running \.ai-draft-title[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w4-ai-draft \.bounce-circle\s*\{[^}]*background:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w4-ai-draft \.dominos-spinner span\s*\{[^}]*background:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w4-ai-draft \.newtons-cradle__dot::after\s*\{[^}]*background-color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w4-ai-draft \.loadingspinner span\s*\{[^}]*background:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/\.w4-policy-ai \.loadingspinner span\s*\{[^}]*background:\s*var\(--color-paper\)/s)
  })

  it('gives W5 editable controls, hover/press feedback, and the approved polish task bar', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/w5.css'),
      'utf8',
    )

    expect(css).toMatch(/\.w5-editable[^{]*\{[^}]*transition:/s)
    expect(css).toMatch(/\.w5-editable:hover[^{]*\{[^}]*background:/s)
    expect(css).toMatch(/\.w5-editable:focus[^{]*\{[^}]*box-shadow:/s)
    expect(css).toMatch(/\.w5-btn:active[^{]*\{[^}]*transform:\s*scale\(0\.97\)/s)
    expect(css).toMatch(/\.wheel-and-hamster[^{]*\{[^}]*--dur:\s*1\.3s/s)
    expect(css).toMatch(/backdrop-filter:\s*blur\(28px\) saturate\(1\.55\)/s)
    // The frost only reads when the bar overlaps real text.
    expect(css).toMatch(/#steps5 button\.primary\.w5-polish-running[^{]*\{[^}]*margin-bottom:\s*-58px/s)
    expect(css).toMatch(/#steps5 button\.primary\.w5-polish-running[^{]*\{[^}]*z-index:\s*12/s)
    expect(css).toMatch(/#steps5 button\.primary\.running[^{]*\{[^}]*background:\s*var\(--color-ink\)/s)
    expect(css).toMatch(/#steps5 button\.primary\.running \.ai-draft-title[^{]*\{[^}]*color:\s*var\(--color-paper\)/s)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/s)
  })

  it('uses the supplied animated check template across W1-W5 without replacing native inputs', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/components/controls/checkbox.css'),
      'utf8',
    )
    const main = fs.readFileSync(
      path.resolve(__dirname, '../src/main.js'),
      'utf8',
    )
    const styles = fs.readFileSync(
      path.resolve(__dirname, '../src/styles/index.css'),
      'utf8',
    )

    expect(main).toMatch(/import '\.\/styles\/index\.css'/)
    expect(styles).toMatch(/@import '\.\.\/components\/controls\/checkbox\.css';\s*$/m)
    expect(css).toMatch(/:is\(#steps1, #steps2, #steps3, #steps4, #steps5\)\s+input\[type="checkbox"\]:not\(\.toggle-input\):not\(\.w3-docs-check\)/s)
    expect(css).toMatch(/border:\s*3px solid var\(--color-check-edge\)/s)
    expect(css).toMatch(/background:\s*var\(--color-check-fill\)/s)
    expect(css).toMatch(/@keyframes templateCheckWipeDown/s)
    expect(css).toMatch(/@keyframes templateCheckWipeUp/s)
    expect(css).toMatch(/left:\s*50%;\s*top:\s*50%;/s)
    expect(css).toMatch(/border-width:\s*0 2px 2px 0/s)
    expect(css).toMatch(/transform:\s*translate\(-50%,\s*-50%\)\s*rotate\(45deg\)\s*scale\(1\)/s)
    expect(css).toMatch(/#steps4 \.w4-choice input\[type="checkbox"\] \+ \.w4-choice-check/s)
    expect(css).toMatch(/#steps4 \.w4-check input\[type="checkbox"\] \+ span/s)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/s)
  })
})
