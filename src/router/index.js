import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue'),
    meta: { title: '综合态势看板' }
  },
  {
    path: '/map',
    name: 'MapVisualization',
    component: () => import('@/views/MapVisualization.vue'),
    meta: { title: '3D航路可视化' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title || '疆理--无人机管理平台'
  next()
})

export default router
