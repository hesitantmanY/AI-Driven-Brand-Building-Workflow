/* W1 SBU grouping bridge — after the runtime render, wrap the 7 sbu cells,
   the 业务三问 block and the 边界声明 callout into semantic cards. Cell and
   block nodes (listeners, country-field refs, verdict closure, boundary
   textarea closure) move intact; only wrappers change. Re-renders recreate
   the source DOM, so grouping is idempotent per render. */
const GROUPS = [
  { title: 'SBU 定义', from: 0, to: 2 },       // 名称 / 品类
  { title: '阶段与地理范围', from: 2, to: 5 }, // 阶段 / 地区 / 具体国家
  { title: '业务概述', from: 5, to: 6 },       // 一句话概述
  { title: '业务类型', from: 6 },              // 实体 / 服务 / 混合
]

function makeCard(num, title, meta) {
  const card = document.createElement('section')
  card.className = 'sbu-card'
  const head = document.createElement('div')
  head.className = 'sbu-card-head'
  const numEl = document.createElement('span')
  numEl.className = 'sbu-card-num'
  numEl.textContent = num
  const titleEl = document.createElement('h3')
  titleEl.textContent = title
  head.append(numEl, titleEl)
  if (meta) {
    const metaEl = document.createElement('span')
    metaEl.className = 'sbu-card-meta'
    metaEl.textContent = meta
    head.appendChild(metaEl)
  }
  card.appendChild(head)
  return card
}

export function groupSbu(sec) {
  if (!sec || sec.querySelector('.sbu-cards')) return
  const plate = sec.querySelector('.plate')
  if (!plate) return
  const grid = plate.querySelector('.sbu-grid')
  if (!grid) return
  const cells = Array.from(grid.children)
  if (!cells.length) return

  const cards = document.createElement('div')
  cards.className = 'sbu-cards'

  GROUPS.forEach((group, index) => {
    const slice = cells.slice(group.from, group.to)
    if (!slice.length) return
    const card = makeCard(String(index + 1).padStart(2, '0'), group.title)
    const inner = document.createElement('div')
    inner.className = 'sbu-grid'
    slice.forEach(cell => inner.appendChild(cell))
    card.appendChild(inner)
    cards.appendChild(card)
  })

  // 05 — 业务三问（三问 + verdict）
  const subHead = plate.querySelector('.sbu-sub-head')
  const subLead = plate.querySelector('.sbu-sub-lead')
  const questionList = plate.querySelector('.hallmark-list')
  const verdict = plate.querySelector('.sbu-verdict')
  if (subLead || questionList || verdict) {
    const meta = subHead?.querySelector('.sbu-sub-meta')?.textContent.trim() || ''
    const card = makeCard('05', '业务三问', meta)
    if (subLead) card.appendChild(subLead)
    if (questionList) card.appendChild(questionList)
    if (verdict) card.appendChild(verdict)
    cards.appendChild(card)
    subHead?.remove()
  }

  // 06 — 边界声明（原 callout 的 textarea 换成输入模板）
  const callout = plate.querySelector('.callout.sbu-callout')
  if (callout) {
    const card = makeCard('06', '边界声明')
    const hint = callout.querySelector('.c-hint')
    const textarea = callout.querySelector('textarea')
    const countHint = callout.querySelector('.sbu-count-hint')
    if (hint) card.appendChild(hint)
    if (textarea) {
      textarea.classList.add('sbu-textarea')
      card.appendChild(textarea)
    }
    if (countHint) card.appendChild(countHint)
    cards.appendChild(card)
    callout.remove()
  }

  grid.replaceWith(cards)
}

/* Replace the runtime plain "✓ 35 字" text with the green confirmation badge
   from the supplied checkbox template. The runtime updateCountHint() rewrites
   textContent on every input; the bridge is called again from the step's
   input listener and re-applies the badge. Animation only on the first
   transition from unmet -> met, not on every keystroke. */
export function enhanceCountHints(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  root.querySelectorAll('.sbu-count-hint').forEach(node => {
    const met = node.classList.contains('is-met')
    if (!met) {
      node.dataset.wasMet = '0'
      return
    }
    const text = node.textContent || ''
    if (!text.startsWith('✓')) return
    const rest = text.replace(/^✓\s*/, '')
    const wasMet = node.dataset.wasMet === '1'
    node.textContent = ''
    const badge = document.createElement('span')
    badge.className = 'count-check' + (wasMet ? '' : ' is-new')
    badge.setAttribute('aria-hidden', 'true')
    node.appendChild(badge)
    node.appendChild(document.createTextNode(rest))
    node.dataset.wasMet = '1'
  })
}
