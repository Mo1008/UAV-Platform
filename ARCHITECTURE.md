# 疆理平台 - 技术架构文档

## 🏛️ 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户界面层                            │
│  ┌──────────────────┐         ┌────────────────────────┐    │
│  │  Dashboard.vue   │         │ MapVisualization.vue   │    │
│  │  (综合态势看板)   │         │  (3D航路可视化)         │    │
│  └──────────────────┘         └────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                       状态管理层                             │
│                    ┌──────────────┐                         │
│                    │ Pinia Store  │                         │
│                    │ droneStore   │                         │
│                    └──────────────┘                         │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                       数据层/API                             │
│  ┌──────────────┐   ┌──────────────┐   ┌────────────────┐   │
│  │  Mock Data   │   │  Axios HTTP  │   │   WebSocket    │   │
│  │ (模拟数据)    │   │   (REST)     │   │   (实时推送)    │   │
│  └──────────────┘   └──────────────┘   └────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    第三方库/框架层                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐    │
│  │  Vue 3   │  │ Cesium.js│  │ ECharts  │  │ Vue Router│    │
│  └──────────┘  └──────────┘  └──────────┘  └───────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## 📦 组件设计

### 1. Dashboard.vue (综合态势看板)

#### 组件职责

- 展示系统整体运行状态
- 实时统计数据可视化
- 任务管理和日志监控

#### 子模块划分

```
Dashboard
├── Header (顶部导航)
│   ├── Logo
│   └── Navigation Buttons
│
├── LeftPanel (左侧面板)
│   ├── ProjectIntro (项目简介)
│   └── TaskList (任务列表)
│       ├── TaskTabs (标签切换)
│       └── TaskItem[] (任务项)
│
├── CenterPanel (中央面板)
│   ├── StatisticsCards[] (统计卡片)
│   └── ChartsContainer (图表容器)
│       ├── PieChart (饼图)
│       └── LineChart (折线图)
│
└── RightPanel (右侧面板)
    └── LogContainer (日志容器)
        └── LogItem[] (日志项)
```

#### 数据流

```javascript
// 状态管理
import { useDroneStore } from "@/stores/droneStore";

// 响应式数据
const {
  tasks, // 任务列表
  logs, // 日志数据
  statistics, // 统计信息
  completedTasks, // 已完成任务
  inProgressTasks, // 进行中任务
  pendingTasks, // 待开始任务
} = droneStore;

// 方法
droneStore.initializeTasks(); // 初始化任务
droneStore.initializeLogs(); // 初始化日志
droneStore.addLog(logData); // 添加日志
```

#### ECharts 集成

```javascript
// 饼图配置
const pieOption = {
  series: [
    {
      type: "pie",
      radius: ["40%", "70%"], // 环形图
      data: [
        { value: 847, name: "飞行中" },
        { value: 339, name: "待命中" },
        { value: 64, name: "维护中" },
      ],
    },
  ],
};

// 折线图配置
const lineOption = {
  xAxis: { type: "category", data: hours },
  yAxis: { type: "value" },
  series: [
    {
      type: "line",
      smooth: true,
      areaStyle: {}, // 区域填充
      data: flightData,
    },
  ],
};
```

### 2. MapVisualization.vue (3D航路可视化)

#### 组件职责

- 3D地图展示和交互
- 航路规划和绘制
- 实时无人机监控

#### 架构设计

```
MapVisualization
├── ControlBar (控制栏)
│   ├── BackButton (返回按钮)
│   ├── ModeSwitch (模式切换)
│   └── ActionButtons (操作按钮)
│
├── CesiumViewer (Cesium 容器)
│   ├── Globe (地球/地形)
│   ├── Buildings (建筑白模)
│   ├── Entities (实体)
│   │   ├── Markers (标记点)
│   │   ├── Routes (航路线)
│   │   └── Drones (无人机)
│   └── Camera (相机视角)
│
├── InfoPanel (信息面板)
│   ├── ModeInfo (模式说明)
│   ├── RouteInfo (航路信息)
│   └── DroneList (无人机列表)
│
└── Legend (图例)
```

#### 模式 A: 规划模式

```javascript
// 点击事件处理
const handlePlanningClick = (click) => {
  // 1. 获取点击位置的经纬度
  const cartesian = viewer.camera.pickEllipsoid(click.position);
  const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
  const { longitude, latitude } = cartographic;

  // 2. 添加航路点
  if (routePoints.length < 2) {
    routePoints.push({ longitude, latitude });
    addMarker(longitude, latitude, label);
  }

  // 3. 生成航路
  if (routePoints.length === 2) {
    generateRoute();
  }
};

// 航路生成算法
const generateRoute = () => {
  const positions = [];
  const steps = 50; // 插值步数

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lon = lerp(start.lon, end.lon, t);
    const lat = lerp(start.lat, end.lat, t);
    const height = 100 + Math.sin(t * Math.PI * 3) * 50; // 高度变化
    positions.push(Cesium.Cartesian3.fromDegrees(lon, lat, height));
  }

  // 绘制航路线
  viewer.entities.add({
    polyline: {
      positions: positions,
      width: 4,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.2,
        color: Cesium.Color.CYAN,
      }),
    },
  });
};
```

#### 模式 B: 监控模式

```javascript
// 数据结构
const droneData = {
  id: "UAV-1001",
  trajectory: [
    { longitude: 114.28, latitude: 30.55, altitude: 120 },
    { longitude: 114.29, latitude: 30.56, altitude: 135 },
    // ... 更多轨迹点
  ],
  speed: 12.5,
  battery: 85,
  signal: 95,
};

// 加载无人机数据
const loadDroneData = () => {
  droneData.forEach((drone) => {
    // 创建无人机实体
    const entity = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(
        drone.trajectory[0].longitude,
        drone.trajectory[0].latitude,
        drone.trajectory[0].altitude,
      ),
      billboard: {
        image: droneIcon,
        scale: 0.5,
      },
      label: {
        text: drone.id,
        font: "12pt sans-serif",
      },
    });

    // 绘制轨迹
    const positions = drone.trajectory.map((point) =>
      Cesium.Cartesian3.fromDegrees(
        point.longitude,
        point.latitude,
        point.altitude,
      ),
    );

    viewer.entities.add({
      polyline: {
        positions: positions,
        width: 2,
        material: Cesium.Color.YELLOW,
      },
    });
  });
};

// 更新无人机位置
const updateDronePositions = () => {
  setInterval(() => {
    drones.forEach((drone) => {
      drone.currentIndex++;
      const point = drone.trajectory[drone.currentIndex];
      drone.entity.position = Cesium.Cartesian3.fromDegrees(
        point.longitude,
        point.latitude,
        point.altitude,
      );
    });
  }, 2000);
};
```

## 🔄 状态管理 (Pinia Store)

### droneStore 设计

```javascript
// src/stores/droneStore.js
export const useDroneStore = defineStore("drone", () => {
  // 状态 (State)
  const drones = ref([]); // 无人机列表
  const tasks = ref([]); // 任务列表
  const logs = ref([]); // 日志列表
  const statistics = ref({}); // 统计数据

  // 计算属性 (Getters)
  const completedTasks = computed(() =>
    tasks.value.filter((t) => t.status === "completed"),
  );

  const flyingDrones = computed(() =>
    drones.value.filter((d) => d.status === "flying"),
  );

  // 方法 (Actions)
  function updateStatistics(data) {
    statistics.value = { ...statistics.value, ...data };
  }

  function addLog(log) {
    logs.value.unshift({
      id: Date.now(),
      timestamp: new Date().toLocaleString(),
      ...log,
    });
  }

  function updateDrones(droneData) {
    drones.value = droneData;
  }

  return {
    // 导出状态
    drones,
    tasks,
    logs,
    statistics,
    // 导出计算属性
    completedTasks,
    flyingDrones,
    // 导出方法
    updateStatistics,
    addLog,
    updateDrones,
  };
});
```

### 使用示例

```javascript
// 在组件中使用
import { useDroneStore } from "@/stores/droneStore";

const droneStore = useDroneStore();

// 访问状态
console.log(droneStore.statistics);

// 调用方法
droneStore.addLog({
  type: "warning",
  message: "检测到障碍物",
});

// 使用计算属性
const completed = droneStore.completedTasks;
```

## 🎨 样式系统

### CSS 变量定义

```css
:root {
  /* 主题色 */
  --primary-color: #00c6ff;
  --secondary-color: #667eea;
  --accent-color: #f093fb;

  /* 背景色 */
  --bg-primary: #0a0e27;
  --bg-secondary: #1a1f3a;
  --bg-card: rgba(0, 0, 0, 0.4);

  /* 状态色 */
  --success-color: #00ff7f;
  --warning-color: #ffa500;
  --error-color: #ff4444;
  --info-color: #00c6ff;

  /* 边框和阴影 */
  --border-tech: 1px solid rgba(0, 198, 255, 0.3);
  --shadow-glow: 0 0 20px rgba(0, 198, 255, 0.3);
}
```

### 科技感效果实现

#### 1. 发光边框

```css
.tech-border {
  border: 1px solid rgba(0, 198, 255, 0.3);
  box-shadow:
    0 0 10px rgba(0, 198, 255, 0.2),
    inset 0 0 10px rgba(0, 198, 255, 0.1);
}
```

#### 2. 毛玻璃效果

```css
.glass-effect {
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}
```

#### 3. 渐变背景

```css
.gradient-bg {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
```

#### 4. 悬停动效

```css
.hover-effect {
  transition: all 0.3s ease;
}

.hover-effect:hover {
  transform: translateY(-5px);
  box-shadow: 0 5px 20px rgba(0, 198, 255, 0.4);
}
```

## 🔌 API 设计建议

### RESTful API 规范

#### 1. 获取无人机列表

```
GET /api/drones
```

**响应示例**:

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "total": 1250,
    "drones": [
      {
        "id": "UAV-1001",
        "status": "flying",
        "position": {
          "longitude": 114.28,
          "latitude": 30.55,
          "altitude": 150
        }
      }
    ]
  }
}
```

#### 2. 获取无人机轨迹

```
GET /api/drones/:id/trajectory
```

**参数**:

- `startTime`: 开始时间
- `endTime`: 结束时间

#### 3. 创建航路规划

```
POST /api/routes
```

**请求体**:

```json
{
  "droneId": "UAV-1001",
  "startPoint": {
    "longitude": 114.28,
    "latitude": 30.55
  },
  "endPoint": {
    "longitude": 114.3,
    "latitude": 30.58
  },
  "altitude": 150
}
```

#### 4. 获取统计数据

```
GET /api/statistics
```

### WebSocket 实时推送

#### 连接地址

```
ws://your-backend.com/ws/drone-updates
```

#### 消息格式

```json
{
  "type": "position_update",
  "droneId": "UAV-1001",
  "data": {
    "longitude": 114.28,
    "latitude": 30.55,
    "altitude": 150,
    "speed": 12.5,
    "heading": 45
  },
  "timestamp": "2026-02-12T10:30:00Z"
}
```

#### 前端实现

```javascript
// 建立 WebSocket 连接
const ws = new WebSocket("ws://your-backend.com/ws/drone-updates");

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);

  switch (message.type) {
    case "position_update":
      updateDronePosition(message.droneId, message.data);
      break;
    case "status_change":
      updateDroneStatus(message.droneId, message.status);
      break;
    case "alert":
      droneStore.addLog({
        type: "warning",
        message: message.message,
      });
      break;
  }
};
```

## 🚀 性能优化策略

### 1. Cesium 优化

```javascript
// 减少渲染精度
viewer.scene.globe.maximumScreenSpaceError = 2;

// 禁用不必要的功能
viewer.scene.fog.enabled = false;
viewer.scene.skyAtmosphere.show = false;

// 限制实体数量
const maxEntities = 100;
if (viewer.entities.values.length > maxEntities) {
  // 移除远处的实体
  removeDistantEntities();
}
```

### 2. 数据分页加载

```javascript
// 分批加载无人机数据
const pageSize = 50;
let currentPage = 0;

const loadMoreDrones = async () => {
  const response = await fetch(
    `/api/drones?page=${currentPage}&size=${pageSize}`,
  );
  const drones = await response.json();

  drones.forEach((drone) => renderDrone(drone));
  currentPage++;
};
```

### 3. 虚拟滚动

```javascript
// 日志列表使用虚拟滚动
import { VirtualScroller } from 'vue-virtual-scroller'

// 只渲染可见区域的日志项
<VirtualScroller
  :items="logs"
  :item-height="60"
  class="log-container"
>
  <template #default="{ item }">
    <LogItem :log="item" />
  </template>
</VirtualScroller>
```

## 🔒 安全考虑

### 1. 数据验证

```javascript
// 验证轨迹数据
const validateTrajectory = (trajectory) => {
  return trajectory.every((point) => {
    return (
      typeof point.longitude === "number" &&
      point.longitude >= -180 &&
      point.longitude <= 180 &&
      typeof point.latitude === "number" &&
      point.latitude >= -90 &&
      point.latitude <= 90
    );
  });
};
```

### 2. XSS 防护

```javascript
// 转义用户输入
const escapeHtml = (text) => {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
};
```

### 3. HTTPS 强制

```javascript
// vite.config.js
export default {
  server: {
    https: true,
  },
};
```

## 📊 监控和日志

### 错误追踪

```javascript
// 全局错误处理
app.config.errorHandler = (err, instance, info) => {
  console.error("Global error:", err);
  // 发送到错误追踪服务
  trackError(err, info);
};
```

### 性能监控

```javascript
// 监控 Cesium 渲染性能
viewer.scene.debugShowFramesPerSecond = true;

// 监控内存使用
const checkMemory = () => {
  if (performance.memory) {
    console.log({
      usedJSHeapSize: performance.memory.usedJSHeapSize,
      totalJSHeapSize: performance.memory.totalJSHeapSize,
    });
  }
};
```

---

**文档版本**: v1.0.0  
**最后更新**: 2026-02-12
