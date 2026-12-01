import { createRouter, createWebHistory } from 'vue-router'
import ShellView from './views/ShellView.vue'
import { handleRouteQuery } from './services/app'

// M1b: one route; Vue Router owns `?w=&s=&case=` (no path routes). In-app
// navigation pushes a history entry; URL reconciliation replaces it. Incoming
// query changes (popstate, initial deep link) go through handleRouteQuery.
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [{ path: '/', name: 'shell', component: ShellView }],
})

router.afterEach(to => {
  void handleRouteQuery(to.query)
})

export default router
