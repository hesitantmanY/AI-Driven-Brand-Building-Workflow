/* Subtabs bridge — keep the runtime renderSubtabs content, then add a sliding
   indicator sized to the current tab count. The active class is still toggled
   by App.goStep; the indicator moves via CSS :has() (no second controller). */

function syncSubtabSlidebar() {
  const bar = document.getElementById('subtabsBar');
  if (!bar) return
  if (bar.style.display === 'none') return
  const tabs = bar.querySelectorAll('.subtab')
  if (!tabs.length) return
  let slide = bar.querySelector('.subtabs-slidebar')
  if (!slide) {
    slide = document.createElement('span')
    slide.className = 'subtabs-slidebar'
    slide.setAttribute('aria-hidden', 'true')
    bar.appendChild(slide)
  }
  // clientWidth includes the 8px horizontal padding on both sides.
  const width = Math.max(0, (bar.clientWidth - 16) / tabs.length)
  slide.style.width = width + 'px'
}

export function installSubtabBridge() {
  const App = window.App
  if (!App || App.__subtabBridge) return
  App.__subtabBridge = true
  const runtimeRender = App.renderSubtabs
  App.renderSubtabs = function (n) {
    runtimeRender.call(this, n)
    syncSubtabSlidebar()
  }
  const bar = document.getElementById('subtabsBar')
  if (bar && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncSubtabSlidebar).observe(bar)
  }
}
