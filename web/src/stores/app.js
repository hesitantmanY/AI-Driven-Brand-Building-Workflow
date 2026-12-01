import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'

/* App store (M1b): owns meta/settings through the live runtime root object.
   The root object stays the persistence source; hydrate() is called by
   replaceState() so meta/settings/position never point at a detached copy. */
export const useAppStore = defineStore('app', () => {
  const root = shallowRef(null)
  const revision = ref(0)
  const currentWork = ref(1)
  const currentStep = ref(null)
  const caseName = ref(null)

  function setPosition({ w = null, s = null, case: nextCase = null } = {}) {
    if ([1, 2, 3, 4, 5].includes(Number(w))) currentWork.value = Number(w)
    currentStep.value = s || null
    caseName.value = nextCase || null
  }

  function hydrate(next) {
    root.value = next || null
    revision.value++
    const meta = next?.meta
    if (!meta) return
    if ([1, 2, 3, 4, 5].includes(Number(meta.currentWork))) currentWork.value = Number(meta.currentWork)
    currentStep.value = meta.currentStep || null
    caseName.value = meta.demoCase || null
  }

  return { root, revision, currentWork, currentStep, caseName, setPosition, hydrate }
})
