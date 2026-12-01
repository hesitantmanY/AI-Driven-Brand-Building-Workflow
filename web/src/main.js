import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { pinia, installStoreHydration } from './stores'
import { loadRuntime } from './runtime/load-runtime'

import './styles/index.css'

function showBootFailure(error) {
  console.error('[runtime load]', error)
  const root = document.getElementById('app')
  if (!root) return
  root.textContent = ''
  const panel = document.createElement('main')
  panel.className = 'boot-failure'
  const title = document.createElement('h1')
  title.textContent = '工作台加载失败'
  const detail = document.createElement('p')
  detail.textContent = String(error?.message || error)
  panel.append(title, detail)
  root.appendChild(panel)
}

async function boot() {
  try {
    await loadRuntime()
  } catch (error) {
    showBootFailure(error)
    return
  }

  installStoreHydration()

  // Runtime callers need one push-only navigation hook, while Vue Router
  // remains the sole owner of `?w=&s=&case=`.
  window.__gbw = window.__gbw || {}
  window.__gbw.navigate = query =>
    router.push({ query: { ...router.currentRoute.value.query, ...query } })

  createApp(App).use(pinia).use(router).mount('#app')
}

void boot()
