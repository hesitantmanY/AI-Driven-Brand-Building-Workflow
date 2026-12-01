import { createApp } from 'vue'
import W1PersonaCard from '../workshops/w1/W1PersonaCard.vue'
import W1PersonaGenerator from '../workshops/w1/W1PersonaGenerator.vue'
import W1PersonasStep from '../workshops/w1/W1PersonasStep.vue'
import { pinia } from '../stores'
import { useWork1Store } from '../stores/work1'

/* The live /app path mounts the complete W1 1.3 Vue slice. Work1.personaCard
   remains as a fallback for the old render path and existing Node fixtures;
   deletion, scenario removal and the persona generator still call runtime
   services. */
const stepApps = new Map()
const cardApps = new Set()

function unmountCard(entry) {
  try { entry.app.unmount() } catch (_) { /* already detached */ }
  entry.host.remove()
  cardApps.delete(entry)
}

function unmountStep(sec) {
  const entry = stepApps.get(sec)
  if (!entry) return
  try { entry.app.unmount() } catch (_) { /* section replaced */ }
  entry.host.remove()
  stepApps.delete(sec)
}

function syncListOpen(host) {
  const list = host.closest('#personaList')
  if (!list) return
  list.classList.toggle('has-open', !!list.querySelector('.w1-persona-cell.is-open'))
}

export function installW1PersonasBridge() {
  const Work1 = window.Work1
  if (!Work1 || Work1.__personasVue) return
  Work1.__personasVue = true

  const runtimeRender = Work1.render.personas
  const vueRender = function (sec) {
    const plate = sec.querySelector('.plate')
    if (!plate) return
    unmountStep(sec)
    const store = useWork1Store(pinia)
    store.hydrate(window.__gbw?.getState?.()?.work1)
    plate.innerHTML = ''
    const host = document.createElement('div')
    host.className = 'w1-personas-vue-host'
    plate.appendChild(host)
    const app = createApp(W1PersonasStep)
    app.use(pinia)
    app.mount(host)
    stepApps.set(sec, { app, host })
  }
  vueRender.__runtimePersonas = runtimeRender
  Work1.render.__runtimePersonas = runtimeRender
  Work1.render.personas = vueRender

  const generatorHost = document.createElement('div')
  generatorHost.id = 'w1PersonaGeneratorHost'
  document.body.appendChild(generatorHost)
  const generatorApp = createApp(W1PersonaGenerator)
  generatorApp.use(pinia)
  generatorApp.mount(generatorHost)

  if (Work1.personaDraft) {
    const runtimeOpen = Work1.openPersonaGenerator
    Work1.openPersonaGenerator = function () {
      window.dispatchEvent(new CustomEvent('gbw:w1-persona-generator-open'))
    }
    Work1.openPersonaGenerator.__runtimeOpen = runtimeOpen
    const runtimeClose = Work1.personaDraft.close
    Work1.personaDraft.close = function () {
      window.dispatchEvent(new CustomEvent('gbw:w1-persona-generator-close'))
      if (typeof runtimeClose === 'function') {
        try { runtimeClose.call(Work1.personaDraft, false) } catch (_) { /* old mount may not exist */ }
      }
      Work1.personaDraft.mode = 'idle'
    }
  }

  // The old render path may still be exercised by Node fixtures. Keep the
  // per-card Vue host compatible without using it in the live full slice.
  Work1.personaCard = function (p, i) {
    if (!String(p.name || '').trim() || /^P\d+$/i.test(String(p.name).trim())) {
      p.name = `P${i + 1}`
    }
    const host = document.createElement('div')
    host.className = 'w1-persona-cell'
    const app = createApp(W1PersonaCard, {
      personaId: p.id || '',
      index: i,
      onToggle: open => {
        host.classList.toggle('is-open', !!open)
        syncListOpen(host)
      },
    })
    app.use(pinia)
    app.mount(host)
    cardApps.add({ host, app })
    return host
  }

  Work1.__unmountPersonaCards = () => {
    Array.from(cardApps).forEach(entry => {
      if (!entry.host.isConnected) unmountCard(entry)
    })
  }
}
