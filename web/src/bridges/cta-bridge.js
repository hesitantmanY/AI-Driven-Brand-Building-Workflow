/* Step / cross-workshop CTA enhancement. The runtime UI.stepNextCta /
   nextWorkCta still own the label, onclick and MVO gate; this wrapper only
   rewrites the button content into label + circular arrow badge and adds the
   template class. Old / page does not install this bridge. */
const ARROW_SVG = `<svg viewBox="0 0 16 19" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7 18C7 18.5523 7.44772 19 8 19C8.55228 19 9 18.5523 9 18H7ZM8.70711 0.292893C8.31658 -0.0976311 7.68342 -0.0976311 7.29289 0.292893L0.928932 6.65685C0.538408 7.04738 0.538408 7.68054 0.928932 8.07107C1.31946 8.46159 1.95262 8.46159 2.34315 8.07107L8 2.41421L13.6569 8.07107C14.0474 8.46159 14.6805 8.46159 15.0711 8.07107C15.4616 7.68054 15.4616 7.04738 15.0711 6.65685L8.70711 0.292893ZM9 18L9 1H7L7 18H9Z"/></svg>`
const BACK_ARROW_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`

function enhanceCta(cta) {
  if (!cta) return
  const btn = cta.querySelector('button')
  if (!btn || btn.dataset.ctaTemplate === '1') return
  const back = cta.classList.contains('metric-prev')
  btn.dataset.ctaTemplate = '1'
  btn.classList.add('cta-template', back ? 'cta-template--back' : 'cta-template--next')

  const label = (btn.textContent || '').trim().replace(/\s*→\s*$/, '')
  btn.textContent = ''

  const text = document.createElement('span')
  text.className = 'cta-label'
  text.textContent = label

  const icon = document.createElement('span')
  icon.className = 'cta-icon'
  icon.setAttribute('aria-hidden', 'true')
  icon.innerHTML = back ? BACK_ARROW_SVG : ARROW_SVG

  if (back) btn.append(icon, text)
  else btn.append(text, icon)
}

export function installCtaBridge() {
  const UI = window.UI
  if (!UI || UI.__ctaBridge) return
  UI.__ctaBridge = true
  const runtimeStep = UI.stepNextCta
  const runtimeWork = UI.nextWorkCta
  const runtimePrev = UI.stepPrevCta
  UI.stepNextCta = function (...args) {
    const cta = runtimeStep.apply(this, args)
    enhanceCta(cta)
    return cta
  }
  UI.nextWorkCta = function (...args) {
    const cta = runtimeWork.apply(this, args)
    enhanceCta(cta)
    return cta
  }
  if (runtimePrev) {
    UI.stepPrevCta = function (...args) {
      const cta = runtimePrev.apply(this, args)
      enhanceCta(cta)
      return cta
    }
  }
}
