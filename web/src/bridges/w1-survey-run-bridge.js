import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* 1.5 「运行合成调研」now renders inside W1SurveyStep as a child component. This
   bridge only forwards the runtime run pipeline's refreshDynamic('survey') into
   the store revision the Vue run block reads (status/progress live updates,
   without replacing the shared survey object). */
export function installW1SurveyRunBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__surveyRunRevision) return
  Work1.__surveyRunRevision = true

  const store = useWork1Store(pinia)
  const runtimeRefresh = Work1.refreshDynamic
  Work1.refreshDynamic = function (...args) {
    if (args[0] === 'survey') store.bumpSurveyRevision()
    return runtimeRefresh.apply(this, args)
  }
}