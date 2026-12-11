# Design — 中小企业市场分析与品牌布局

Locked design system for the workshop tool. Every page reads this file first
before emitting code. The visual/interaction layer is redesigned in place;
workshop JS modules, IDs, and class names are unchanged.

## Genre

editorial

## Macrostructure family

- App pages: Workbench (5 步骤横向 tabs + sticky masthead + tab-scoped sub-steps)
- Content pages: Long Document (策划书 / 报告汇总)
- Per-page placeholder sections: Marquee Quote (PEST 1×4 quadrant · Hallmark-List 3-col item)

## Theme

A cold-white-paper, ink-on-paper editorial system. Single ink, restrained accent
on functional surfaces only. **Hex (sRGB) is the source of truth in `tokens.css`**
— OKLCH was used during design exploration but caused perceptible colour drift
on certain displays (paper reading as cream rather than white). The hex values
below are the canonical system; OKLCH approximations are listed for design
intent only and should NOT be used in code.

- `--color-paper`   `#ffffff`   (≈ oklch(100% 0 0))         — pure white paper, body background
- `--color-paper-2` `#f6f6f6`   (≈ oklch(96.5% 0 0))         — inset surface (plates, MVO, callout) — barely-there grey
- `--color-ink`     `#1a1a1a`   (≈ oklch(17% 0 0))           — near-black ink, body text & strong rules
- `--color-ink-2`   `#6b6b6b`   (≈ oklch(53% 0 0))           — secondary text, hairlines on paper-2
- `--color-rule`    `#dcdcdc`   (≈ oklch(85% 0 0))           — hairlines on paper — barely-there cool grey
- `--color-accent`  `#6b2e1a`   (≈ oklch(33% 0.085 35))     — burnt-sienna accent (selective: maroon-soft, primary button fill, link)
- `--color-accent-ink` `#ffffff`                                — text on accent surface
- `--color-warn`    `#8b3a1a`   (≈ oklch(43% 0.130 35))     — error / delete
- `--color-warn-soft` `rgba(139,58,26,.1)`                       — 警示底（确认卡图标牌、`.warning--error`）
- `--color-caution` `#a06b00` / soft `rgba(200,140,20,.14)` / ink `#7a5200` — 「需注意」琥珀档
  （alert 的 warning 语义、内容块 `.warning` 的默认档；与 warn 锈红的「已出错」区分）
- `--color-check-edge` `#beddd0` / hover `#8bcdb4` / fill `#2dc38c` / hi `#62eab8` / glow `#cef1e4`
  — 28px 擦入式勾选模板（见 What pages MUST share）
- `--color-ai-adopted-fill` `#f0f7f0` / `--color-ai-adopted-rule` `#2c6e2c`
  — 已采纳的 AI 段落卡（W4 narrative、`.ai-seg-card--adopted`）：长文正文用的淡纸绿底 + 左侧 3px 深绿语义条
- `--color-focus`   `#2c5fb3`   (≈ oklch(45% 0.150 260))    — focus ring (cool blue, contrasts with warm system)
- `--color-input-focus` `#4a9dec` — text/select input hover/focus border; paired with
  `--color-input-focus-soft` `rgba(74,157,236,.2)` for the 7 px glow.
- `--color-switch-on` `#16a34a` / `--color-switch-on-ink` `#14532d` — 业务三问
  toggle switch 的开启态轨道与圆钮文字（与 stepper 已完成绿色同族）。
- `--color-count-check` `#2dc38c` / soft `#62eab8` / edge `#cef1e4` — 字数达标
  确认块（绿色圆角勾）。

## Typography

- Display: Playfair Display 700/900 (Latin) · ChillDuanCN 700 (CJK, web font) — display headings roman（全站禁斜体：所有文字一律 font-style: normal，包括 em / 标签 / 图表 SVG 文本。**仅两处例外**，见「What pages MAY differ on」：AI 起草按钮的标题与箭头、persona 引用）
- Body:    Lora 400/500 (Latin) · ChillDuanCN 400 (CJK) — paragraphs, field labels（同样禁斜体，用字重/颜色区分层级）
- Mono:    JetBrains Mono 400/500 (Latin) · ChillDuanCN 400 (CJK) — eyebrows, tags, table headers, monospaced data
- Digits:  `ChillDigits`（unicode-range U+0030-0039）前置进三条字体栈 — 阿拉伯数字与所属文本的中文字体一致，英文字母不受影响
- Display tracking: -0.01em
- Type scale anchor:
  - `text-display`  = clamp(3rem, 5vw + 1rem, 5.25rem)  — step hero（masthead 标题是 34px 的固定值，不走 text-display）
  - `text-3xl`      = 2.5rem
  - `text-2xl`      = 1.875rem
  - `text-xl`       = 1.375rem
  - `text-md`       = 1.0625rem
  - `text-sm`       = 0.875rem
  - `text-xs`       = 0.75rem

## Spacing

4-point named scale. The values are in `tokens.css`. Pages must use named
tokens (`var(--space-md)`), never raw values.

- `3xs` 0.25rem · `2xs` 0.5rem · `xs` 0.75rem
- `sm`  1.25rem · `md` 2rem    · `lg` 3rem
- `xl`  4.5rem  · `2xl` 6.5rem · `3xl` 9rem

Section padding is generous: `xl` between sub-steps, `2xl` between workshops.

## Motion

- Easings: cubic-bezier(0.16, 1, 0.3, 1) → `--ease-out`
- Reveal pattern: opacity + 8px translateY, 320 ms, no stagger above 3 items
- Bar / progress: GPU-only `transform: scaleX()` from left, 500 ms
- Top-tab / subtab indicator: `translateX` 450 ms `cubic-bezier(0.33, 0.83, 0.99, 0.98)`;
  hovering a tab previews its position, then returns to the active tab.
- Reduced-motion fallback: opacity crossfade, 150 ms, no transform

## Microinteractions stance

- Silent success: AI run completion swaps button label, no toast
- Hover delay 800 ms · focus delay 0 ms
- Buttons: hover emphasizes the border; pressing adds an inset outline. No movement, scaling or expanding underline.
  Exceptions (scoped, do not spread): the step / cross-workshop CTA arrow rotates 90° (see CTA voice);
  W4 cards and buttons keep a press scale; `.ctl-inset` blocks scale `1.01` on focus; floating layers
  enter at `scale(0.97)`. Hover never translates a control — the undo bar and alerts darken with
  `inset 0 0 0 999px` instead.
- Tag chip remove: `color` crossfade 120 ms
- No bounce, no overshoot, no decorative parallax

## CTA voice

- Primary: ink fill with paper text, control radius, mono typography.
- AI draft (supplied circle template, 2026-11-29): full-width paper bar with an
  ink border and a 48px ink circle holding the paper arrow at the right; draft
  titles use the established display font. Hover / focus grows the circle into
  a full ink fill (`450ms cubic-bezier(0.65, 0, 0.076, 1)`) and flips the title
  to paper. The running progress state opts out of the circle fill.
- W1 environment AI draft running state (opt-in `data-cup-loader`): the supplied
  cup-and-smoke loader sits left of「生成中 · 标签…」, 45×36 slot, native 1px
  strokes, three smoke puffs on 1s delays, cup width cycles 25→45px over 6s.
  The thin progress line is dropped for this variant; other AI buttons keep it.
- Step / cross-workshop CTA: ink pill (`999px`), paper text, 32px paper arrow badge;
  hover expands a green (`--color-switch-on`) blob from the left and rotates the
  arrow 90°. The runtime onclick and MVO gate are unchanged.
- Secondary and add: paper fill, ink text and rule border; add labels name the object.
- Delete, clear and overwrite: warning text and border are visible at rest; labels name the object and range.
  W1 competitor rows use the supplied circular bin template instead: a 40px
  ink circle with the two-part white bin icon; hover turns it red (`#ff4545`)
  and tilts the lid 160°. The accessible name still comes from
  `Interaction.deleteLabel`, and undo/removal stays on `Interaction.removeItem`.
- Selected: paper fill with accent text/outline for navigation, segments and chips
  (`aria-pressed` / current-item semantics); primary CTAs remain ink fill with paper text.
- Hover: border emphasis or paper-2 fill. Focus-visible: blue outline. Press: inset outline, no translate or scale
  (same scoped exceptions as Microinteractions stance).
- Disabled: semantic disabled state and reduced emphasis, no hover/press action; explain the reason where needed.
- AI: a single call can only be stopped; a multi-call task can pause, then only stop. There is no resume action
  for W1–W4 tasks. The one exception is the W5 polish task bar, which exposes explicit 暂停 / 继续 / 中止
  (the document body itself never responds to pause).
  Other AI controls are disabled while one task runs. Regenerate directly replaces results; pipelines restart the complete group.
- All buttons use `--radius-control` (10px); no pill; no shadow. Exception:
  step / cross-workshop CTAs are `999px` pills with the arrow badge and float shadow.

## Per-page allowances

- App pages (workshop steps): typography + plates + tables, no decorative imagery
- Demo annotation strip (`demo-note`): allowed everywhere in demo mode
- AI box: uses the same ink primary button and explicit task-state text.
- W1 environment: five numbered section cards like SBU; PEST quadrants are inner
  blocks with display-font letters; the resource audit is four collapsible
  sub-cards inside one section card. The smile curve shows the chart, caption,
  drag hint and the editorial pull-quote card: accent kicker「曲线收口」,
  display-serif editable sentence, mono footer for downstream references. It is
  contenteditable, not a textarea (textarea line metrics clip display-font CJK
  text). Smile nodes use `aria-label`, never SVG `<title>`: the native title
  tooltip is a white box that must not appear on hover.
- W1 customer personas: staggered two-column flow (`#personaList` grid, natural
  card heights; the right column is offset 32px, no a/b/c row spans). Collapsed
  cards show 画像 #NN, display name (real names win; empty ones auto-number
  P1/P2…, editable in the editor), occupation-as-role (fallback 客户画像) and
  the editorial quote. No star row. Opening a card takes the full width (the
  grid collapses to one column, no half-row hole) and reveals the inline editor
  (name, gender SelectMenu, demographics, pain points, quote, value/channel
  chip rows). Hover is restrained: the hovered card lifts and scales, siblings
  soften and blur, but only while a cell is actually hovered, no card is open
  and no field has focus; reduced motion keeps only an opacity change. No
  avatar/imagery. Delete uses the bin template (runtime confirm/undo service);
  print reveals collapsed editors.
- W1 一键生成 CTA (scenario head): ink card with display title + body
  description + paper arrow circle; hover expands the paper circle into a
  green (`--color-switch-on`) fill with text flipping to paper — the same
  mechanic as the 1.2 AI draft button, whose hover fill is also green.
  Persona 一键生成 modal/drawer reskinned by `persona-draft.css` (16px card,
  soft inputs, ghost/primary buttons, float shadow).
- W1 metrics (1.4, complete Vue slice): CBBE dimension cards use the SBU card
  template (16px, 1px rule); the scoring table keeps dense but soft inputs
  (blue focus glow), monospaced actual/Δ columns (Δ warn/focus colours at
  ±1.5); delete is the bin template (40px card-level, 32px in rows); add
  buttons are paper/rule secondary buttons without the runtime underline; the
  AI draft reuses the circle template; the intro (notice + legend) and summary
  are soft blocks; the health panel only appears when there are gaps (warn
  left edge) — a "structure complete" card must not be rendered.
- W1 recommendations (1.8, complete Vue slice): the three horizons are `.sbu-card`
  + `.sbu-card-head` cards (h3 title + mono time range on the right — the same
  card shell as 1.1/1.2, no macOS window chrome, no hairline list); each field is
  a multi-line `<textarea class="ctl-inset">` (recessed paper at rest, white +
  7 px blue ring + `scale(1.01)` on focus); risks use the soft tag input and chips
  with Interaction undo; the AI circle bar's running state uses the supplied
  bouncing-balls loader (three ink balls with soft shadows on the paper running
  bar, reduced-motion disabled).
- W1 values (1.7, complete Vue slice): dimension tag editors keep the
  hallmark list with soft tag inputs (blue focus, Enter/blur commit, chips
  with Interaction undo); the three axes are soft inputs and the rationale a
  soft textarea; the AI circle bar's running state uses the supplied
  five-square snake loader (ink squares on the paper running bar,
  reduced-motion disabled); print hides the AI chrome and tag inputs.
- W1 analysis (1.6, complete Vue slice): section jump chips are soft
  paper/rule controls; the merged-insight card keeps the editorial plate
  chrome with the soft textarea and the AI circle bar (running state uses the
  supplied dominos spinner: eight ink bars on the paper running bar, staggered
  fall, reduced-motion disabled); Likert distributions
  use the L14 hundred field (dot grid + chip legend); means use tick-row bars
  on paper-2 tracks; the backfill table keeps the mono data style with
  warn/focus Δ colours; open-question themes reuse the hallmark item; print
  hides the nav and AI chrome.
- W1 survey designer (1.5, complete Vue slice inside W1SurveyStep): the
  heading row carries the three actions; question cards are Vue (Q number,
  Likert tag, circular bin delete, soft statement input, five anchors as one
  segmented track whose white pill follows hover/focus); native HTML5 drag
  reorders; the empty state is a dashed hint card.
- W1 survey run (1.5, Vue module inside W1SurveyStep): density is one segmented track
  (`#dadadb` + white sliding pill bound to the selected tier; inactive text
  darkens on hover, detail block below for the active tier: time / heterogeneity /
  token / responses); few-shot uses the shared 28 px green check template with a
  `--color-input-focus-soft` 3 px hover ring; RAG is upload-only (no input box): the
  supplied green pill upload button (`#4CC713`, 2em radius, white arrow pointing
  UP above a tray, looping upward when hovered; hover turns `#1a60a2`,
  reduced-motion disables it) plus the loaded-file line (name · chars · clear); progress is a 4px ink bar on paper-2; actions are ink primary /
  paper secondary / warn-bordered clear. Hidden in print.
- W2 target-market steps (2.1–2.3, complete Vue slices): candidate and
  screening tables, retained-market cards, the two-axis 4×2 indicator system,
  Delphi persona weights, 48-cell scoring, the matrix and tier cards all use
  the same soft paper fields and warning hierarchy as W1. 2.3 opens with the
  matrix verdict card in macOS window chrome (light-blue #F8FBFE fill, 8px
  radius, three traffic-light dots in a tools strip; mono kicker「矩阵结论 ·
  MATRIX VERDICT」, display sentence, mono footer) and states the star-market
  conclusion whether or not a star exists; the no-star case says the tier-1
  call is a strategic trade-off, not a matrix conclusion. Tier 1 spans the
  full width (market SelectMenu + resource percentage on one row); tier 2/3
  sit in a two-column subgrid (stacked below 1024px). Structural deletes
  use 32px/40px bin buttons; tier ownership uses the shared green check template; W2
  primary/ghost/danger buttons and SelectMenu triggers expose the shared
  hover/focus states. The matrix remains an imperative `renderMatrix` island
  inside a Vue host so the runtime chart contract stays intact.
- W3 scenarios (3.1, complete Vue slice: `W3ScenariosStep.vue` +
  `W3ScenariosAi.vue` + `stores/work3.js` + `w3-bridge.js`, skinned by
  `w3.css`): the upstream-context card uses the macOS window skin (light-blue
  #F8FBFE fill, 8px radius, three traffic-light dots). Scenario cards stay
  plain paper `.card`s (accent border when 主战场 is checked) with the 40px bin
  delete template, native 1–10 need-strength sliders, and persona association
  chips labeled 「关联画像（点击选择）」— P1…P6 are Work1 personas
  auto-numbered when unnamed; selecting a chip fills it green
  (`--color-check-glow` fill, `--color-switch-on` border,
  `--color-switch-on-ink` text) and keeps the `maroon` class because the PDF
  export filters `chip-row` on `.chip.maroon`. The AI draft button's running state uses the paper-colored
  five-square snake loader. The three 「去修改」 links write the position query
  via Vue Router (1.3 personas / 1.5 survey / 2.3 decision); demo cases hide
  them and the missing-tier1 warning, and demo personas are intentionally
  unnamed (P1/P2… is display-only). Persona-card 「展开详情」 stays clickable
  under the demo lock; editors remain read-only.
- W3 卖点挖掘 (3.2, runtime-rendered): the local real-corpus input module is
  gone; only a read-only composition block (local real + simulated + Work1
  upstream sources) remains above the simulated-corpus generator. That
  generator's running state uses the paper-colored bouncing-balls loader. The
  pain-map table's text inputs use the soft control skin (rule border, 8px
  radius, blue focus ring); a newly added pain carries placeholders for the
  pain and evidence cells so empty rows stay legible. 「代表性文档」is the
  supplied chevron toggle (hidden checkbox, right/down SVG with the 0.5s
  rotate/scale animation; demo cases keep it clickable via the case-lock
  exemption). LDA training keeps
  content words (nouns/verbs/adjectives/time), but the visible
  「Top 25 高频名词」 list and topic keyword chips show only nouns/time words
  (no generic 怕/希望/舒服; no fallback when empty). Old-engine LDA results are
  discarded with a rebuild hint; offline LLM-simulated modeling hides the
  frequency chart entirely.
- W3 candidate selling points (3.3, complete Vue slice): a fixed-layout
  candidate table (`24/19/22/16/14% + 52px`, min-width 1080px) with soft
  inputs; the name column fits 15 CJK characters, custom pain text uses a
  wrapping textarea, pain/scenario are SelectMenus and delete uses the 32px
  bin. The AI draft island replaces the whole group through
  `resolvePainBinding`; `healCandidatesPain()` runs before hydration.
- W3 scoring & matrix (3.4, complete Vue slice): soft scoring inputs and
  dimension management fields, the shared green check template for 显示扇面 /
  入选, the runtime `renderMatrix` chart as an imperative island, a ranking
  table, and the migration-path AI island. Derived selection runs through
  `Work3.syncMatrixSelection` so manual picks survive.
- W3 value proposition (3.5, complete Vue slice): draggable core-selling-point
  cards, soft alternative textareas with 选定, four-element positioning fields
  (soft), a live display-type preview, the Work1 value-chain callout and the
  soul-check callout; the AI pipeline is the extracted
  `Work3.runPropositionPipeline`.
- W3 identity (3.6, complete Vue slice): soft MBTI field, persona-trait tag
  editor, 5 slogan cards with soft inputs / 选定 / bin delete; the AI pipeline
  is `Work3.runIdentityPipeline`.
- W4 营销组合（4.1–4.5，完整 Vue 切片：`W4RouteStep` / `W4ProductStep` /
  `W4PriceStep` / `W4PlaceStep` / `W4PromotionStep` + `stores/work4.js` +
  `w4-bridge.js`，样式在 `w4.css`）：每一步由 `.w4-section` 纸卡组成（1px rule +
  `--radius-card`，卡头是 mono kicker + h4）。共享控件：`ChoiceGrid`（原生
  radio/checkbox 驱动的自定义勾选卡）、`W4TagEditor`（标签 chip）、`W4PartnerEditor`
  （关键合作伙伴）、`W4DataTable`（价格档位 / 渠道差异化定价 / 促销节奏 / 媒介投放 /
  公关事件 / 销售促进 / CRM）、`W4Narrative`（每步叙述块）、`W4ChannelChart`
  （渠道结构 treemap）。AI 起草用圆形展开按钮，运行态 loader 固定为
  product=square、price=cradle、place=cup、promotion=bounce，不新造 loader。
  勾选一律走 28px 绿模板；`W4ChoiceGrid` / `W4DataTable` 自带视觉 sibling 时复用
  sibling，不叠第二层。W4 卡片与按钮的 hover 是 border/background 变化 **加按压缩放**
  （本文件「无缩放」规则的 scoped 例外）。删除目标 ≥24×24 且警示色在静止态可见。
  渠道结构的一级分组名可编辑，改名后的分组必须原样保留（不得在归一化里被丢弃）。
- W5 策划书（单步长文档，完整 Vue 切片：`W5Plan.vue` + 五章 `W5ChapterOne`–`Five` +
  `stores/work5.js` + `w5-bridge.js`，样式在 `w5.css`）：顶部是工具条（从 Work 1–4
  一键汇总 + AI 润色全文）、成稿检查（`W5Readiness`：「去完成」跳到第一个未通过检查
  所在的步骤并列出缺失项）与 MVO 卡（W5 不挂左栏，仍用 runtime `UI.mvoCard`）。
  正文是 contenteditable `W5Editable`，四类正文块（`.chapter-text` / `.four-text` /
  `.stp-text` / `.pest-text`）与 SWOT/PEST 的 `.items` 容器套 `.ctl-inset`
  （pTable 单元格不套）。只读证据块（矩阵、价值体系、决策卡、痛点、主题词、卖点排名、
  渠道树、预算）由 `W5EvidenceBlock` 以 imperative island 调 runtime renderer，
  修改入口回上游；「去 Work N」回链由 Vue Router 驱动。AI 润色（全文 / 4P / 单章）
  是唯一的 `data-hamster-loader` 任务条：非模态毛玻璃浮在正文之上，显式
  暂停 / 继续 / 中止，正文本身不响应暂停。PDF DOM 契约不变（5 个 `.chapter`、
  `.fourp-table`、`.channel-tree-svg`、`.budget-row`、3 个 `.detail-layer`、
  `[contenteditable]` 正文），print 还原规则随控件走。
- W1 scenario matrix (runtime-rendered): cards are 16px paper cards with
  `--shadow-card`; scenario/name/anchor fields use the soft input template; the
  关联画像 checkboxes use the same shared green check template as 消息设置; 删除场景 is the
  supplied 50px bin button (two-part SVG, lid tilts 160° on red hover), marked
  up by `Work1.binScenarioIcons` with per-card clip ids. 一键生成 is an ink CTA
  card (title + description + paper arrow circle; hover expands a green fill);
  「添加画像」is the green slide-cover add button. Restyled by
  `web/src/styles/scenario-matrix.css` + the shared runtime CSS; markup/handlers
  stay runtime.
- 消息设置 (AI context settings, `ai_context.js`): 16px paper card with
  `--shadow-card`, body-font summary row with a border-drawn chevron
  (collapsed ▾ / open ▴), mono sentence-case group captions, the shared 28 px
  green check template, soft select, mono preview block,
  ghost reset button. Square runtime rules are overridden by
  `web/src/styles/ai-settings.css`; markup and behaviour stay in
  `ai_context.js`.
- Settings modal: floating 16 px card with the supplied 30 px dismiss (red hover),
  boxed fields using the blue input focus, a green primary action (`#1aa06d`) and
  outlined secondary actions. The provider dropdown is the custom SelectMenu;
  the current provider's configured state is the supplied checkbox-template
  green check next to the 厂商 label (outside the trigger). Neither the trigger
  nor the list shows a check. Other modals share the card / close chrome.
- 旧版 `/` 页面在 M3 切换前仍使用直角；soft radius/shadow 层只作用于 Vue `/app/`。
- 本步流程左栏（Vue，W1–W4）：允许模板视觉作为 scoped 例外——16px 圆角、
  `0 4px 12px rgba(0,0,0,.05)` 阴影、宽度 `clamp(280px, 24vw, 400px)`、
  slate/绿/蓝三态色。完成态 `#0f172a` 实心圆 + 白序号，状态 `#dcfce7` / `#166534`；
  下一步 `#0f172a` 描边圆，状态 `#dbeafe` / `#1d4ed8`；待完成 `#64748b` 描边圆，
  状态 `#f1f5f9` / `#64748b`（模板的 `#94a3b8` 圆点数字对比度不足，改用 `#64748b`）。
  警示项（如 W1「综合洞察」未写）：`#b91c1c` 描边/文字，状态 `#fee2e2` / `#991b1b`，
  行内「去填 →」链接同色。仅限该组件内部；其余页面与组件继续遵守本文件的 editorial
  规则。该例外在迁移完成后的全站换肤项目中重新评估。

## What pages MUST share

- The masthead (sticky, 2 px ink rule under, `20px 40px 16px` padding, 34 px/900 title)
- The 5-tab strip (sticky segmented pill: paper-2 wrap, 16 px radius, paper
  sliding indicator; 18 px display-font tab-num above a mono-caps label)
- The subtab strip (sticky segmented pill like the 5-tab strip; variable count;
  paper sliding indicator)
- Active tab / subtab / mode switch: paper sliding indicator behind the label +
  accent text; paper-2 hover; hover previews the other segment. No ink fill.
- The accent colour, never repainted
- The display + body fonts
- The button voice (control radius, stable hierarchy, visible keyboard focus and inset press feedback)
- The plate / card style (1 px rule, paper fill, `--radius-card` 16 px; subtle
  `0 2px 8px` card shadow; floating layers use `0 8px 24px`)
- The table style (mono 13 px body / 11 px mono-caps head, ink-2 row heads, no zebra)
- The chip style (1 px rule, paper-2 fill, 5×10 padding)
- The checkbox template: every real `input[type=checkbox]` in W1–W5 and the settings
  modal uses the 28 px erase-in green check from
  `web/src/components/controls/checkbox.css` (paper square, `--color-check-edge`
  border, `--color-check-fill` fill, white tick); the native input stays the only
  state source. `.toggle-input`, `.w3-docs-check` and radios are excluded — the one
  exception is `#steps4 .w4-choice input[type=radio]`, which shares the look of its
  checkbox siblings. No page keeps a private blue check.

## What pages MAY differ on

- Section heading rhythm: h2 40 px default, AI box allows 22–24 px italic,
  persona-quote allows 24 px italic, masthead uses 34 px
- Step body padding (default `lg`, sticky sub-steps get `md`)
- Plate label (defaults to mono caps 10 px 0.18em, AI box uses step number variant)

## Desktop interaction boundary

The editing workbench supports widths of at least 1024 CSS px. Narrower windows show the width notice
and retain the full desktop interface with horizontal scrolling. The notice follows the visible viewport;
it does not create a read-only mode. Tables scroll locally at supported desktop widths. Resizing changes
presentation only, preserving input, location and save status.

Delete targets are at least 24×24 CSS px on desktop and 44×44 on touch, with no overlapping hit areas.
Icon actions provide matching object descriptions on hover and keyboard focus. Low-risk deletion offers
an independent 10-second undo per item; hover/focus pauses its timer and navigation retains it. Successful
workspace replacement ends prior undo entries. Confirmation focuses Cancel, traps focus and restores it on exit.

## Exports

### tokens.css (drop-in)

`docs/tokens.css` is the live file; this block mirrors it (including the
digits-only face and the backwards-compat alias map).

```css
:root{
  --color-paper:        #ffffff;
  --color-paper-2:      #f6f6f6;
  --color-ink:          #1a1a1a;
  --color-ink-2:        #6b6b6b;
  --color-rule:         #dcdcdc;
  --color-accent:       #6b2e1a;
  --color-accent-soft:  #f6f6f6;
  --color-accent-ink:   #ffffff;
  --color-warn:         #8b3a1a;
  --color-warn-soft:    rgba(139,58,26,.1);
  /* 警告档（alert 卡的 warning 语义；比 warn 锈红更偏琥珀） */
  --color-caution:      #a06b00;
  --color-caution-soft: rgba(200,140,20,.14);
  --color-caution-ink:  #7a5200;
  /* 勾选模板（28px 擦入式，W1–W5 + 设置弹层共用） */
  --color-check-edge:       #beddd0;
  --color-check-edge-hover: #8bcdb4;
  --color-check-fill:       #2dc38c;
  --color-check-fill-hi:    #62eab8;
  --color-check-glow:       #cef1e4;
  --color-focus:        #2c5fb3;
  --color-input-focus:  #4a9dec;
  --color-input-focus-soft: rgba(74,157,236,.2);
  --color-switch-on:    #16a34a;
  --color-switch-on-ink: #14532d;
  /* 已采纳的 AI 段落卡（W4 narrative / .ai-seg-card--adopted）：承载长文正文，
     底色比 --color-check-glow 淡一档，左侧 3px 语义条用深一档绿。 */
  --color-ai-adopted-fill: #f0f7f0;
  --color-ai-adopted-rule: #2c6e2c;
  --color-count-check:  #2dc38c;
  --color-count-check-soft: #62eab8;
  --color-count-check-edge: #cef1e4;

  /* ChillDigits：unicode-range 只劫持阿拉伯数字 0-9 → 中文字体 */
  --font-display: 'ChillDigits', 'Playfair Display', 'ChillDuanCN', Georgia, "Songti SC", serif;
  --font-body:    'ChillDigits', 'Lora', 'ChillDuanCN', Georgia, "Songti SC", serif;
  --font-mono:    'ChillDigits', 'JetBrains Mono', 'ChillDuanCN', ui-monospace, "Microsoft YaHei", monospace;

  --space-3xs: 0.25rem; --space-2xs: 0.5rem; --space-xs: 0.75rem;
  --space-sm:  1.25rem; --space-md:  2rem;   --space-lg: 3rem;
  --space-xl:  4.5rem;  --space-2xl: 6.5rem; --space-3xl: 9rem;

  --text-xs:     0.75rem;
  --text-sm:     0.875rem;
  --text-md:     1.0625rem;
  --text-lg:     1.375rem;
  --text-xl:     1.75rem;
  --text-2xl:    1.875rem;
  --text-3xl:    2.5rem;
  --text-display: clamp(3rem, 5vw + 1rem, 5.25rem);

  --rule-hair: 1px; --rule-strong: 2px;
  --radius-control: 10px; --radius-card: 16px; --radius-float: 16px;
  --radius-pill: 8px; --radius-input: 10px;
  --shadow-card: 0 2px 8px rgba(0,0,0,.04);
  --shadow-float: 0 8px 24px rgba(0,0,0,.10);

  --ease-out:     cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out:  cubic-bezier(0.77, 0, 0.175, 1);
  --dur-short:    120ms;
  --dur-base:     220ms;
  --dur-reveal:   320ms;
}

/* Digits-only faces（0-9 → ChillDuanSong） */
@font-face{
  font-family:'ChillDigits';
  src:url('fonts/web/ChillDuanSong-Regular.woff2') format('woff2');
  font-weight:400; font-style:normal; font-display:swap;
  unicode-range:U+0030-0039;
}
@font-face{
  font-family:'ChillDigits';
  src:url('fonts/web/ChillDuanSong-Bold.woff2') format('woff2');
  font-weight:700; font-style:normal; font-display:swap;
  unicode-range:U+0030-0039;
}

/* Backwards-compat alias map (old Atelier names still used in workshop JS) */
:root{
  --bg:           var(--color-paper);
  --panel:        var(--color-paper-2);
  --maroon:       var(--color-accent);
  --maroon-soft:  var(--color-accent-soft);
  --muted:        var(--color-ink-2);
  --line:         var(--color-rule);
  --placeholder:  var(--color-ink-2);
  --ink:          var(--color-ink);
}
```
