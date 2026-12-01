import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { pinia, installStoreHydration } from './stores'

installStoreHydration()

// Legacy seams (API.noContextNotice) need to jump upstream, but Vue Router owns
// `?w=&s=&case=` exclusively — so expose a push-only helper instead of letting
// classic code touch the URL or call App.goWork/goStep.
window.__gbw = window.__gbw || {}
window.__gbw.navigate = query =>
  router.push({ query: { ...router.currentRoute.value.query, ...query } })
// Keep the legacy cascade order: workshop5-editorial -> bulk legacy -> interaction.
import './styles/workshop5-editorial.css'
import './styles/legacy.css'
import './styles/interaction.css'
import './styles/stepper.css'
import './styles/chrome.css'
import './styles/soft.css'
import './styles/tabs.css'
import './styles/type.css'
import './styles/cta.css'
import './styles/ai-draft.css'
import './styles/ai-settings.css'
import './styles/environment.css'
import './styles/metrics-step.css'
import './styles/persona-card.css'
import './styles/scenario-matrix.css'
import './styles/persona-draft.css'
import './styles/settings-button.css'
import './styles/settings-modal.css'
import './styles/workshop-fields.css'
import './styles/survey-step.css'
import './styles/survey-run.css'
import './styles/analysis-step.css'
import './styles/values-step.css'
import './styles/recommendations-step.css'
import './styles/w2.css'
import './styles/w3.css'
import './styles/w4.css'
import './styles/w5.css'
import './styles/template-checkbox.css'

createApp(App).use(pinia).use(router).mount('#app')
