# Vue 3 组件结构建议

## 📋 组件目录结构

建议的完整组件结构：

```
src/
├── components/              # 公共组件
│   ├── common/             # 通用组件
│   │   ├── Button.vue      # 按钮组件
│   │   ├── Card.vue        # 卡片组件
│   │   └── Loading.vue     # 加载组件
│   │
│   ├── dashboard/          # 看板专用组件
│   │   ├── StatCard.vue    # 统计卡片
│   │   ├── TaskList.vue    # 任务列表
│   │   ├── TaskItem.vue    # 任务项
│   │   ├── LogPanel.vue    # 日志面板
│   │   ├── LogItem.vue     # 日志项
│   │   └── Charts/         # 图表组件
│   │       ├── PieChart.vue
│   │       └── LineChart.vue
│   │
│   └── map/                # 地图专用组件
│       ├── CesiumViewer.vue    # Cesium 视图
│       ├── ControlPanel.vue    # 控制面板
│       ├── InfoPanel.vue       # 信息面板
│       ├── DroneList.vue       # 无人机列表
│       └── Legend.vue          # 图例
│
├── views/                  # 页面组件
│   ├── Dashboard.vue
│   └── MapVisualization.vue
│
├── stores/                 # 状态管理
│   ├── droneStore.js
│   ├── mapStore.js
│   └── userStore.js
│
└── composables/            # 组合式函数
    ├── useCesium.js       # Cesium 相关逻辑
    ├── useChart.js        # 图表相关逻辑
    └── useWebSocket.js    # WebSocket 逻辑
```

## 🔨 组件拆分示例

### 1. Dashboard 组件拆分

#### StatCard.vue (统计卡片组件)

```vue
<template>
  <div class="stat-card tech-border">
    <div class="stat-icon">{{ icon }}</div>
    <div class="stat-info">
      <div class="stat-value">{{ value }}</div>
      <div class="stat-label">{{ label }}</div>
      <div v-if="trend" :class="['stat-trend', trend.type]">
        {{ trend.value }}
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  icon: {
    type: String,
    required: true
  },
  value: {
    type: [Number, String],
    required: true
  },
  label: {
    type: String,
    required: true
  },
  trend: {
    type: Object,
    default: null
  }
})
</script>

<style scoped>
/* 卡片样式 */
</style>
```

**使用方式**:

```vue
<StatCard
  icon="📡"
  :value="statistics.totalDrones"
  label="无人机总数"
  :trend="{ type: 'up', value: '+5%' }"
/>
```

#### TaskList.vue (任务列表组件)

```vue
<template>
  <div class="task-list-container">
    <div class="task-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :class="['tab-btn', { active: activeTab === tab.key }]"
        @click="$emit('update:activeTab', tab.key)"
      >
        {{ tab.label }} ({{ tab.count }})
      </button>
    </div>

    <div class="task-list">
      <TaskItem
        v-for="task in tasks"
        :key="task.id"
        :task="task"
        @click="$emit('taskClick', task)"
      />
    </div>
  </div>
</template>

<script setup>
import TaskItem from './TaskItem.vue'

defineProps({
  tasks: {
    type: Array,
    required: true
  },
  tabs: {
    type: Array,
    required: true
  },
  activeTab: {
    type: String,
    required: true
  }
})

defineEmits(['update:activeTab', 'taskClick'])
</script>
```

#### TaskItem.vue (任务项组件)

```vue
<template>
  <div class="task-item" @click="$emit('click')">
    <div class="task-header">
      <span class="task-name">{{ task.name }}</span>
      <span :class="['task-status', task.status]">
        {{ statusMap[task.status] }}
      </span>
    </div>
    
    <div class="task-progress">
      <div class="progress-bar">
        <div
          class="progress-fill"
          :style="{ width: task.progress + '%' }"
        ></div>
      </div>
      <span class="progress-text">{{ task.progress }}%</span>
    </div>

    <div v-if="task.deadline" class="task-footer">
      <span class="task-deadline">
        截止: {{ formatDate(task.deadline) }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  task: {
    type: Object,
    required: true
  }
})

defineEmits(['click'])

const statusMap = {
  completed: '已完成',
  in_progress: '进行中',
  pending: '未开始'
}

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('zh-CN')
}
</script>
```

#### LogPanel.vue (日志面板组件)

```vue
<template>
  <div class="log-panel">
    <div class="log-header">
      <h3>实时反馈日志</h3>
      <div class="log-controls">
        <button class="btn-small" @click="$emit('clear')">清空</button>
        <button class="btn-small" @click="togglePause">
          {{ isPaused ? '继续' : '暂停' }}
        </button>
      </div>
    </div>

    <div class="log-container" ref="logContainer">
      <LogItem
        v-for="log in visibleLogs"
        :key="log.id"
        :log="log"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import LogItem from './LogItem.vue'

const props = defineProps({
  logs: {
    type: Array,
    required: true
  }
})

defineEmits(['clear'])

const isPaused = ref(false)
const logContainer = ref(null)

const visibleLogs = computed(() => {
  return isPaused.value ? [...props.logs] : props.logs
})

const togglePause = () => {
  isPaused.value = !isPaused.value
}

// 自动滚动到最新日志
watch(() => props.logs.length, async () => {
  if (!isPaused.value) {
    await nextTick()
    if (logContainer.value) {
      logContainer.value.scrollTop = 0
    }
  }
})
</script>
```

#### LogItem.vue (日志项组件)

```vue
<template>
  <div :class="['log-item', log.type]">
    <div class="log-icon">{{ typeIcon }}</div>
    <div class="log-content">
      <div class="log-time">{{ log.timestamp }}</div>
      <div class="log-message">{{ log.message }}</div>
      <div v-if="log.details" class="log-details">
        {{ log.details }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  log: {
    type: Object,
    required: true
  }
})

const typeIcon = computed(() => {
  const icons = {
    info: 'ℹ️',
    success: '✅',
    warning: '⚠️',
    error: '❌'
  }
  return icons[props.log.type] || 'ℹ️'
})
</script>
```

### 2. MapVisualization 组件拆分

#### CesiumViewer.vue (Cesium 视图组件)

```vue
<template>
  <div ref="cesiumContainer" class="cesium-viewer">
    <slot name="overlay"></slot>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as Cesium from 'cesium'

const props = defineProps({
  initialView: {
    type: Object,
    default: () => ({
      longitude: 114.3055,
      latitude: 30.5928,
      height: 50000
    })
  }
})

const emit = defineEmits(['viewerReady', 'click', 'rightClick'])

const cesiumContainer = ref(null)
let viewer = null

const initViewer = () => {
  viewer = new Cesium.Viewer(cesiumContainer.value, {
    terrainProvider: Cesium.createWorldTerrain(),
    animation: false,
    timeline: false,
    baseLayerPicker: false,
    geocoder: false,
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    fullscreenButton: false,
    infoBox: false,
    selectionIndicator: false
  })

  // 设置初始视角
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(
      props.initialView.longitude,
      props.initialView.latitude,
      props.initialView.height
    )
  })

  // 设置事件监听
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
  
  handler.setInputAction((click) => {
    emit('click', click)
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  handler.setInputAction((click) => {
    emit('rightClick', click)
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK)

  emit('viewerReady', viewer)
}

onMounted(() => {
  initViewer()
})

onUnmounted(() => {
  if (viewer) {
    viewer.destroy()
  }
})

// 暴露方法给父组件
defineExpose({
  getViewer: () => viewer
})
</script>
```

#### ControlPanel.vue (控制面板组件)

```vue
<template>
  <div class="control-panel tech-border">
    <div class="control-section">
      <h4>模式选择</h4>
      <div class="mode-buttons">
        <button
          v-for="mode in modes"
          :key="mode.key"
          :class="['btn', { active: currentMode === mode.key }]"
          @click="$emit('modeChange', mode.key)"
        >
          {{ mode.icon }} {{ mode.label }}
        </button>
      </div>
    </div>

    <div v-if="currentMode === 'planning'" class="control-section">
      <h4>航路规划</h4>
      <div class="route-controls">
        <button class="btn" @click="$emit('generateRoute')">
          生成航路
        </button>
        <button class="btn btn-danger" @click="$emit('clearRoute')">
          清除航路
        </button>
      </div>
      <div v-if="routeInfo" class="route-info">
        <div class="info-row">
          <span>距离:</span>
          <span>{{ routeInfo.distance.toFixed(2) }} km</span>
        </div>
        <div class="info-row">
          <span>预计时间:</span>
          <span>{{ routeInfo.estimatedTime }} 分钟</span>
        </div>
      </div>
    </div>

    <div v-if="currentMode === 'monitoring'" class="control-section">
      <h4>监控设置</h4>
      <div class="monitoring-controls">
        <label>
          <input
            type="checkbox"
            :checked="showTrajectory"
            @change="$emit('update:showTrajectory', $event.target.checked)"
          />
          显示轨迹
        </label>
        <label>
          <input
            type="checkbox"
            :checked="autoFollow"
            @change="$emit('update:autoFollow', $event.target.checked)"
          />
          自动跟随
        </label>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  currentMode: {
    type: String,
    required: true
  },
  modes: {
    type: Array,
    required: true
  },
  routeInfo: {
    type: Object,
    default: null
  },
  showTrajectory: {
    type: Boolean,
    default: true
  },
  autoFollow: {
    type: Boolean,
    default: false
  }
})

defineEmits([
  'modeChange',
  'generateRoute',
  'clearRoute',
  'update:showTrajectory',
  'update:autoFollow'
])
</script>
```

#### DroneList.vue (无人机列表组件)

```vue
<template>
  <div class="drone-list">
    <div class="list-header">
      <h4>在线无人机 ({{ drones.length }})</h4>
      <div class="filter-controls">
        <select v-model="filterStatus" @change="onFilterChange">
          <option value="all">全部</option>
          <option value="flying">飞行中</option>
          <option value="standby">待命</option>
        </select>
      </div>
    </div>

    <div class="list-content">
      <div
        v-for="drone in filteredDrones"
        :key="drone.id"
        :class="['drone-item', { selected: selectedDrone === drone.id }]"
        @click="$emit('droneSelect', drone)"
      >
        <div class="drone-header">
          <span class="drone-id">{{ drone.id }}</span>
          <span :class="['drone-status', drone.status]">
            {{ statusMap[drone.status] }}
          </span>
        </div>

        <div class="drone-info">
          <div class="info-row">
            <span class="label">速度:</span>
            <span class="value">{{ drone.speed }} m/s</span>
          </div>
          <div class="info-row">
            <span class="label">高度:</span>
            <span class="value">{{ drone.altitude }} m</span>
          </div>
          <div class="info-row">
            <span class="label">电量:</span>
            <span :class="['value', batteryClass(drone.battery)]">
              {{ drone.battery }}%
            </span>
          </div>
          <div class="info-row">
            <span class="label">信号:</span>
            <span :class="['value', signalClass(drone.signal)]">
              {{ drone.signal }}%
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  drones: {
    type: Array,
    required: true
  },
  selectedDrone: {
    type: String,
    default: null
  }
})

defineEmits(['droneSelect'])

const filterStatus = ref('all')

const statusMap = {
  flying: '飞行中',
  standby: '待命',
  maintenance: '维护中'
}

const filteredDrones = computed(() => {
  if (filterStatus.value === 'all') {
    return props.drones
  }
  return props.drones.filter(d => d.status === filterStatus.value)
})

const batteryClass = (battery) => {
  if (battery > 50) return 'good'
  if (battery > 20) return 'warning'
  return 'danger'
}

const signalClass = (signal) => {
  if (signal > 80) return 'good'
  if (signal > 50) return 'warning'
  return 'danger'
}

const onFilterChange = () => {
  // 可以添加额外的过滤逻辑
}
</script>
```

## 🔧 Composables (组合式函数)

### useCesium.js

```javascript
import { ref, onMounted, onUnmounted } from 'vue'
import * as Cesium from 'cesium'

export function useCesium(containerRef, options = {}) {
  const viewer = ref(null)
  const isReady = ref(false)

  const initViewer = () => {
    viewer.value = new Cesium.Viewer(containerRef.value, {
      terrainProvider: Cesium.createWorldTerrain(),
      ...options
    })

    isReady.value = true
  }

  const flyTo = (longitude, latitude, height, duration = 2) => {
    if (!viewer.value) return

    viewer.value.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
      duration
    })
  }

  const addMarker = (longitude, latitude, options = {}) => {
    if (!viewer.value) return

    return viewer.value.entities.add({
      position: Cesium.Cartesian3.fromDegrees(longitude, latitude),
      point: {
        pixelSize: 10,
        color: Cesium.Color.RED,
        ...options
      }
    })
  }

  const addPolyline = (positions, options = {}) => {
    if (!viewer.value) return

    return viewer.value.entities.add({
      polyline: {
        positions: positions.map(p =>
          Cesium.Cartesian3.fromDegrees(p.longitude, p.latitude, p.altitude || 0)
        ),
        width: 2,
        material: Cesium.Color.CYAN,
        ...options
      }
    })
  }

  const removeEntity = (entity) => {
    if (!viewer.value || !entity) return
    viewer.value.entities.remove(entity)
  }

  const clearEntities = () => {
    if (!viewer.value) return
    viewer.value.entities.removeAll()
  }

  onMounted(() => {
    initViewer()
  })

  onUnmounted(() => {
    if (viewer.value) {
      viewer.value.destroy()
    }
  })

  return {
    viewer,
    isReady,
    flyTo,
    addMarker,
    addPolyline,
    removeEntity,
    clearEntities
  }
}
```

### useChart.js

```javascript
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

export function useChart(containerRef, option, autoResize = true) {
  const chart = ref(null)

  const initChart = () => {
    if (!containerRef.value) return
    
    chart.value = echarts.init(containerRef.value)
    chart.value.setOption(option)

    if (autoResize) {
      window.addEventListener('resize', handleResize)
    }
  }

  const handleResize = () => {
    if (chart.value) {
      chart.value.resize()
    }
  }

  const updateOption = (newOption) => {
    if (chart.value) {
      chart.value.setOption(newOption)
    }
  }

  const dispose = () => {
    if (chart.value) {
      chart.value.dispose()
      chart.value = null
    }
    if (autoResize) {
      window.removeEventListener('resize', handleResize)
    }
  }

  onMounted(() => {
    initChart()
  })

  onUnmounted(() => {
    dispose()
  })

  // 监听 option 变化
  watch(() => option, (newOption) => {
    updateOption(newOption)
  }, { deep: true })

  return {
    chart,
    updateOption,
    dispose
  }
}
```

### useWebSocket.js

```javascript
import { ref, onUnmounted } from 'vue'

export function useWebSocket(url) {
  const ws = ref(null)
  const isConnected = ref(false)
  const messages = ref([])

  const connect = () => {
    ws.value = new WebSocket(url)

    ws.value.onopen = () => {
      isConnected.value = true
      console.log('WebSocket connected')
    }

    ws.value.onmessage = (event) => {
      const message = JSON.parse(event.data)
      messages.value.push(message)
    }

    ws.value.onerror = (error) => {
      console.error('WebSocket error:', error)
    }

    ws.value.onclose = () => {
      isConnected.value = false
      console.log('WebSocket disconnected')
      // 重连逻辑
      setTimeout(() => {
        if (!isConnected.value) {
          connect()
        }
      }, 3000)
    }
  }

  const send = (data) => {
    if (ws.value && isConnected.value) {
      ws.value.send(JSON.stringify(data))
    }
  }

  const disconnect = () => {
    if (ws.value) {
      ws.value.close()
    }
  }

  onUnmounted(() => {
    disconnect()
  })

  return {
    connect,
    send,
    disconnect,
    isConnected,
    messages
  }
}
```

## 📝 使用示例

### Dashboard 页面使用组件

```vue
<template>
  <div class="dashboard">
    <header class="header">
      <!-- 头部内容 -->
    </header>

    <div class="dashboard-content">
      <!-- 左侧面板 -->
      <aside class="left-panel">
        <TaskList
          :tasks="filteredTasks"
          :tabs="taskTabs"
          v-model:activeTab="activeTab"
          @taskClick="handleTaskClick"
        />
      </aside>

      <!-- 中央面板 -->
      <main class="center-panel">
        <div class="stats-grid">
          <StatCard
            v-for="stat in statisticsCards"
            :key="stat.label"
            v-bind="stat"
          />
        </div>

        <div class="charts-container">
          <PieChart :data="pieChartData" />
          <LineChart :data="lineChartData" />
        </div>
      </main>

      <!-- 右侧面板 -->
      <aside class="right-panel">
        <LogPanel
          :logs="logs"
          @clear="clearLogs"
        />
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useDroneStore } from '@/stores/droneStore'
import StatCard from '@/components/dashboard/StatCard.vue'
import TaskList from '@/components/dashboard/TaskList.vue'
import LogPanel from '@/components/dashboard/LogPanel.vue'
import PieChart from '@/components/dashboard/Charts/PieChart.vue'
import LineChart from '@/components/dashboard/Charts/LineChart.vue'

const droneStore = useDroneStore()
const { tasks, logs, statistics } = droneStore

const activeTab = ref('all')

const statisticsCards = computed(() => [
  { icon: '📡', value: statistics.totalDrones, label: '无人机总数' },
  { icon: '✈️', value: statistics.flyingDrones, label: '在飞台数' },
  { icon: '🟢', value: statistics.onlineDrones, label: '在线设备' },
  { icon: '📊', value: statistics.onlineRate + '%', label: '在线率' }
])

const filteredTasks = computed(() => {
  // 过滤逻辑
})

const handleTaskClick = (task) => {
  console.log('Task clicked:', task)
}

const clearLogs = () => {
  // 清空日志
}
</script>
```

### MapVisualization 页面使用组件

```vue
<template>
  <div class="map-container">
    <ControlPanel
      :current-mode="mode"
      :modes="modes"
      :route-info="routeInfo"
      @modeChange="handleModeChange"
      @generateRoute="generateRoute"
      @clearRoute="clearRoute"
    />

    <CesiumViewer
      ref="cesiumViewer"
      @viewerReady="handleViewerReady"
      @click="handleMapClick"
      @rightClick="handleRightClick"
    >
      <template #overlay>
        <DroneList
          :drones="activeDrones"
          :selected-drone="selectedDroneId"
          @droneSelect="handleDroneSelect"
        />
      </template>
    </CesiumViewer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import CesiumViewer from '@/components/map/CesiumViewer.vue'
import ControlPanel from '@/components/map/ControlPanel.vue'
import DroneList from '@/components/map/DroneList.vue'

const mode = ref('planning')
const activeDrones = ref([])
const selectedDroneId = ref(null)

const modes = [
  { key: 'planning', icon: '📍', label: '规划模式' },
  { key: 'monitoring', icon: '📡', label: '监控模式' }
]

const handleViewerReady = (viewer) => {
  console.log('Cesium viewer ready:', viewer)
}

const handleMapClick = (click) => {
  // 处理地图点击
}

const handleModeChange = (newMode) => {
  mode.value = newMode
}

const handleDroneSelect = (drone) => {
  selectedDroneId.value = drone.id
  // 相机飞到无人机位置
}
</script>
```

---

这个组件结构建议遵循了 Vue 3 的最佳实践，包括组合式 API、Props/Emits 规范、组合式函数等。可以根据实际需求进行调整和扩展。
