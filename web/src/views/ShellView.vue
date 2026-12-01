<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import shellHtml from '../shell/legacy-shell.html?raw'
import { installAppService, applyInitialRoute, createPositionWriter, setPositionWriter } from '../services/app'
import { installStateService } from '../services/state'
import { installRunner } from '../services/runner'
import { installShellNavigationBridge } from '../legacy/shell-navigation-bridge'
import { installShellSummaryBridge } from '../legacy/shell-summary-bridge'
import { installShellMastheadBridge } from '../legacy/shell-masthead-bridge'
import { installShellModalsBridge } from '../legacy/shell-modals-bridge'
import { installInteractionBridge } from '../legacy/interaction-bridge'
import { installShellWorkspaceBridge } from '../legacy/shell-workspace-bridge'
import { installStepperBridge } from '../legacy/stepper-bridge'
import { installCtaBridge } from '../legacy/cta-bridge'
import { installProviderSelectBridge } from '../legacy/provider-select-bridge'
import { installW1SbuBridge } from '../legacy/w1-sbu-bridge'
import { installW1EnvironmentBridge } from '../legacy/w1-environment-bridge'
import { installW1PersonasBridge } from '../legacy/w1-personas-bridge'
import { installW1MetricsBridge } from '../legacy/w1-metrics-bridge'
import { installW1SurveyRunBridge } from '../legacy/w1-survey-run-bridge'
import { installW1SurveyBridge } from '../legacy/w1-survey-bridge'
import { installW1AnalysisBridge } from '../legacy/w1-analysis-bridge'
import { installW1ValuesBridge } from '../legacy/w1-values-bridge'
import { installW1RecommendationsBridge } from '../legacy/w1-recommendations-bridge'
import { installW2Bridge } from '../legacy/w2-bridge'
import { installW3Bridge } from '../legacy/w3-bridge'
import { installW4Bridge } from '../legacy/w4-bridge'
import { installW5Bridge } from '../legacy/w5-bridge'

const vueRouter = useRouter()

// M1b bootstrap: install the Vue App/Runner services and the state hydrators,
// then hand off to App.init(). Vue Router owns the position query; the shell
// captures the initial query before init renders and applies it afterwards.
onMounted(async () => {
  installStateService()
  installAppService()
  installRunner()
  if (vueRouter) setPositionWriter(createPositionWriter(vueRouter))

  installShellNavigationBridge()
  installShellSummaryBridge()
  installShellMastheadBridge()
  installShellModalsBridge()
  installInteractionBridge()
  installShellWorkspaceBridge()
  const updateStepperOffset = installStepperBridge()
  installCtaBridge()
  installProviderSelectBridge()
  installW1SbuBridge()
  installW1EnvironmentBridge()
  installW1PersonasBridge()
  installW1MetricsBridge()
  installW1SurveyRunBridge()
  installW1SurveyBridge()
  installW1AnalysisBridge()
  installW1ValuesBridge()
  installW1RecommendationsBridge()
  installW2Bridge()
  installW3Bridge()
  installW4Bridge()
  installW5Bridge()

  if (!window.App || typeof window.App.init !== 'function') {
    console.error('[vue shell] App service is not installed')
    return
  }

  if (vueRouter?.isReady) {
    try { await vueRouter.isReady() } catch (_) { /* history quirk: keep booting */ }
  }
  const initialQuery = { ...(vueRouter?.currentRoute?.value?.query || {}) }

  try {
    await window.App.init()
  } catch (err) {
    console.error('[vue shell] App.init failed:', err)
  }
  try {
    await applyInitialRoute(initialQuery)
  } catch (err) {
    console.error('[vue shell] initial route failed:', err)
  }
  updateStepperOffset?.()

  // Build stamp: App.init writes the legacy `b:<BUILD>`. Append the actual
  // bundle file so a stale tab (old bundle) is visible at a glance — the
  // tooltip already says "刷新后旧值 = 浏览器缓存，请 Cmd+Shift+R".
  const bundle = (document.querySelector('script[type="module"][src*="assets/"]')?.src || '')
    .split('/')
    .pop()
  window.App?.setBuildTag?.(`b:${window.Work1?.BUILD || '?'}${bundle ? ' · ' + bundle : ''}`)
})
</script>

<template>
  <div class="vue-shell" v-html="shellHtml"></div>
</template>
