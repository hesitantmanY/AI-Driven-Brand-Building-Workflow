import { installShellNavigationBridge } from './shell-navigation-bridge'
import { installShellSummaryBridge } from './shell-summary-bridge'
import { installShellMastheadBridge } from './shell-masthead-bridge'
import { installShellModalsBridge } from './shell-modals-bridge'
import { installInteractionBridge } from './interaction-bridge'
import { installShellWorkspaceBridge } from './shell-workspace-bridge'
import { installStepperBridge } from './stepper-bridge'
import { installCtaBridge } from './cta-bridge'
import { installProviderSelectBridge } from './provider-select-bridge'
import { installRangeBridge } from './range-bridge'
import { installW1SbuBridge } from './w1-sbu-bridge'
import { installW1EnvironmentBridge } from './w1-environment-bridge'
import { installW1PersonasBridge } from './w1-personas-bridge'
import { installW1MetricsBridge } from './w1-metrics-bridge'
import { installW1SurveyRunBridge } from './w1-survey-run-bridge'
import { installW1SurveyBridge } from './w1-survey-bridge'
import { installW1AnalysisBridge } from './w1-analysis-bridge'
import { installW1ValuesBridge } from './w1-values-bridge'
import { installW1RecommendationsBridge } from './w1-recommendations-bridge'
import { installW2Bridge } from './w2-bridge'
import { installW3Bridge } from './w3-bridge'
import { installW4Bridge } from './w4-bridge'
import { installW5Bridge } from './w5-bridge'

export function installBridges() {
  installShellNavigationBridge()
  installShellSummaryBridge()
  installShellMastheadBridge()
  installShellModalsBridge()
  // 必须在 workspace bridge 之后：InteractionOverlay 把 notices Teleport 进 main，
  // 而 shell-workspace bridge 的 mountInto 会先清空 host.innerHTML，先装就把它抹掉了。
  installShellWorkspaceBridge()
  installInteractionBridge()
  const updateStepperOffset = installStepperBridge()
  installCtaBridge()
  installProviderSelectBridge()
  installRangeBridge()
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
  return { updateStepperOffset }
}
