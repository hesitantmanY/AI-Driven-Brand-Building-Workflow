import { createApp } from 'vue'
import W1SurveyStep from '../workshops/w1/W1SurveyStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* Complete-Vue W1 survey step (1.5): the question designer and the run module
   now render from W1SurveyStep; the runtime shell keeps the step chrome. The
   run pipeline stays runtime (Work1.runSurvey); its progress reaches Vue through
   the revision bridge in w1-survey-run-bridge.js. */
const mounted = new WeakMap()

export function installW1SurveyBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__surveyVue) return
  Work1.__surveyVue = true

  Work1.render.survey = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return

    const previous = mounted.get(sec)
    if (previous) {
      try { previous.app.unmount() } catch (_) { /* already detached */ }
      previous.host.remove()
      mounted.delete(sec)
    }

    const host = document.createElement('div')
    host.className = 'w1-survey-vue-host'
    plate.appendChild(host)

    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)

    const app = createApp(W1SurveyStep)
    app.use(pinia)
    app.mount(host)
    mounted.set(sec, { app, host })
  }
}