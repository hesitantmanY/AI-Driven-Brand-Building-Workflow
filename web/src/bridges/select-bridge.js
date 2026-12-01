import { createApp } from 'vue'
import SelectMenu from '../components/SelectMenu.vue'

/* Replace native selects in the migrated workshop step with the custom menu.
   The native <select> stays in the DOM (hidden) so runtime onchange handlers,
   autosave, scope refresh and the demo lock keep working unchanged.
   W1 uses this for .sbu-select / .persona-gender; W2–W4 use it for any native
   select rendered inside the step. The settings provider select has its own
   bridge because it lives outside the steps. */
export function enhanceSelects(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return
  root.querySelectorAll('select').forEach(select => {
    if (select.dataset.vueSelect === '1') return
    const options = Array.from(select.options).map(o => ({
      value: o.value,
      label: (o.textContent || '').trim(),
    }))
    const placeholder = options.find(o => o.value === '')?.label || '请选择'
    const labelNode = select.previousElementSibling
    const ariaLabel = (labelNode?.textContent || '').trim()

    const host = document.createElement('div')
    host.className = 'select-menu-host'
    if (select.style.maxWidth) host.style.maxWidth = select.style.maxWidth
    if (select.style.marginBottom) host.style.marginBottom = select.style.marginBottom
    select.parentNode.insertBefore(host, select.nextSibling)
    select.style.display = 'none'
    select.dataset.vueSelect = '1'

    const app = createApp(SelectMenu, {
      options,
      initialValue: select.value || '',
      placeholder,
      ariaLabel,
      onSelect: (value) => {
        select.value = value
        // Runtime onchange/autosave; the native select remains the source.
        select.dispatchEvent(new Event('change', { bubbles: true }))
      },
    })
    app.mount(host)
    host.__vueSelectApp = app
  })
}
