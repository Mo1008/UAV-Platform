import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useDroneStore = defineStore('drone', () => {
  // 状态
  const drones = ref([])
  const tasks = ref([])
  const logs = ref([])
  
  // 统计数据
  const statistics = ref({
    totalDrones: 1250,
    onlineDrones: 1186,
    flyingDrones: 847,
    onlineRate: 94.9
  })

  // 计算属性
  const completedTasks = computed(() => 
    tasks.value.filter(t => t.status === 'completed')
  )
  
  const pendingTasks = computed(() => 
    tasks.value.filter(t => t.status === 'pending')
  )
  
  const inProgressTasks = computed(() => 
    tasks.value.filter(t => t.status === 'in_progress')
  )

  // 方法
  function updateStatistics(data) {
    statistics.value = { ...statistics.value, ...data }
  }

  function addLog(log) {
    logs.value.unshift({
      id: Date.now(),
      timestamp: new Date().toLocaleString('zh-CN'),
      ...log
    })
    // 保持最多100条日志
    if (logs.value.length > 100) {
      logs.value = logs.value.slice(0, 100)
    }
  }

  function updateDrones(droneData) {
    drones.value = droneData
  }

  function initializeTasks() {
    tasks.value = [
      { id: 1, name: '武汉长江大桥巡检', status: 'completed', progress: 100 },
      { id: 2, name: '东湖绿道环境监测', status: 'in_progress', progress: 67 },
      { id: 3, name: '光谷广场交通监控', status: 'in_progress', progress: 45 },
      { id: 4, name: '汉口江滩安全巡逻', status: 'pending', progress: 0 },
      { id: 5, name: '黄鹤楼周边航拍', status: 'completed', progress: 100 },
      { id: 6, name: '武汉天河机场周边监测', status: 'pending', progress: 0 }
    ]
  }

  function initializeLogs() {
    const logTypes = [
      { type: 'warning', message: '无人机 UAV-1024 检测到障碍物，自动避障中' },
      { type: 'info', message: '无人机 UAV-0521 完成航线任务，正在返航' },
      { type: 'error', message: '无人机 UAV-2048 电量低于 20%，触发低电量警告' },
      { type: 'warning', message: '无人机 UAV-0789 遇到强风，偏航 15°，正在修正' },
      { type: 'success', message: '无人机 UAV-3456 成功完成数据采集任务' },
      { type: 'info', message: '无人机 UAV-1111 已抵达指定区域，开始执行任务' }
    ]
    
    logTypes.forEach((log, index) => {
      setTimeout(() => {
        addLog(log)
      }, index * 500)
    })
  }

  return {
    drones,
    tasks,
    logs,
    statistics,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    updateStatistics,
    addLog,
    updateDrones,
    initializeTasks,
    initializeLogs
  }
})
