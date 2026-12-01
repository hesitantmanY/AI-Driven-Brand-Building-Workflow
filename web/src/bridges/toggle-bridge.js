import { createApp } from 'vue'
import ToggleSwitch from '../components/ToggleSwitch.vue'

/* Replace the runtime 不/是 segmented controls in the SBU 业务三问 card with
   a toggle switch. The two hidden buttons keep their runtime click handlers
   (tq update, status, verdict, autosave); the switch proxies clicks to them. */
export function enhanceToggles(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  root.querySelectorAll('.sbu-segmented').forEach(seg => {
    if (seg.dataset.vueToggle === '1') return
    const buttons = seg.querySelectorAll('.sbu-seg')
    const noBtn = buttons[0]
    const yesBtn = buttons[1]
    if (!noBtn || !yesBtn) return

    const row = seg.closest('.hallmark-item')
    const ariaLabel = (row?.querySelector('.hallmark-headline')?.textContent || '').trim()
    const host = document.createElement('div')
    host.className = 'toggle-switch-host'
    seg.parentNode.insertBefore(host, seg)
    seg.style.display = 'none'
    seg.dataset.vueToggle = '1'

    const app = createApp(ToggleSwitch, {
      initialValue: yesBtn.classList.contains('is-on'),
      ariaLabel,
      onChange: value => { (value ? yesBtn : noBtn).click() },
    })
    app.mount(host)
    host.__vueToggleApp = app
  })
}
