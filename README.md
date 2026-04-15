# 疆理--万亿级无人机管理平台

<div align="center">

🛸 **新一代智能无人机管理系统**

[![Vue 3](https://img.shields.io/badge/Vue-3.4+-4FC08D?style=flat-square&logo=vue.js)](https://vuejs.org/)
[![Cesium](https://img.shields.io/badge/Cesium-1.114+-00B5E2?style=flat-square)](https://cesium.com/)
[![ECharts](https://img.shields.io/badge/ECharts-5.5+-AA344D?style=flat-square)](https://echarts.apache.org/)

</div>

## 📋 项目简介

疆理平台是一个基于 Vue 3 开发的现代化无人机管理系统，集成了实时监控、智能调度、3D航路规划等功能。采用科技感深色主题设计，适合大屏展示和实时监控场景。

### ✨ 核心特性

- 🎯 **综合态势看板** - 实时统计数据、任务列表、日志反馈
- 🗺️ **3D 航路可视化** - 基于 Cesium.js 的三维地图交互
- 📊 **数据可视化** - ECharts 图表展示飞行趋势和状态分布
- 🚁 **双模式切换** - 支持规划模式和演示模式（预设航路无人机演示）
- 🎨 **科技感 UI** - 深色主题，赛博朋克风格设计
- ⚡ **实时更新** - 模拟实时数据流和日志推送

## 🏗️ 技术栈

| 技术       | 版本     | 用途          |
| ---------- | -------- | ------------- |
| Vue 3      | ^3.4.0   | 前端框架      |
| Vite       | ^5.0.11  | 构建工具      |
| Vue Router | ^4.2.5   | 路由管理      |
| Pinia      | ^2.1.7   | 状态管理      |
| Cesium.js  | ^1.114.0 | 3D 地理可视化 |
| ECharts    | ^5.5.0   | 数据图表      |
| Axios      | ^1.6.5   | HTTP 请求     |

## 📁 项目结构

```
drone-management-platform/
├── public/                 # 静态资源
├── src/
│   ├── assets/            # 资源文件
│   ├── components/        # 公共组件
│   ├── stores/            # Pinia 状态管理
│   │   └── droneStore.js  # 无人机数据状态
│   ├── views/             # 页面组件
│   │   ├── Dashboard.vue           # 综合态势看板
│   │   └── MapVisualization.vue    # 3D 可视化地图
│   ├── router/            # 路由配置
│   │   └── index.js
│   ├── mock/              # 模拟数据
│   │   └── droneData.json # 后端数据示例
│   ├── App.vue            # 根组件
│   ├── main.js            # 入口文件
│   └── style.css          # 全局样式
├── index.html
├── vite.config.js         # Vite 配置
├── package.json
└── README.md
```

## 🚀 快速开始

### 环境要求

- Node.js >= 16.0.0
- npm >= 7.0.0 或 yarn >= 1.22.0

### 安装依赖

```bash
# 进入项目目录
cd drone-management-platform

# 安装依赖
npm install

# 或使用 yarn
yarn install
```

### 启动开发服务器

```bash
npm run dev

# 或使用 yarn
yarn dev
```

访问 `http://localhost:3000` 即可查看应用。

### GeoTIFF 影像与 DEM 接入

项目已支持在地图页加载本地 TIF 影像和本地 DEM（量化网格地形）。

1. 使用 GDAL 将 tif 转成切片并更新配置：

```bash
npm run convert:geotiff -- --input data/wuhan.tif --name wuhan-tif --minZoom 10 --maxZoom 18
```

2. 转换后的影像切片会写入 `public/geo/raster/imagery/<name>/`。
3. 配置文件为 `public/geo/raster/index.json`，地图将按该文件加载影像。
4. 若要启用本地 DEM，请将 Cesium quantized-mesh 地形放到 `public/geo/raster/terrain/<your-dem>/`，并在 `index.json` 的 `terrain.url` 指向对应目录。
5. 打开地图页后，可通过顶部按钮切换 `TIF影像` 和 `本地DEM`。

### 构建生产版本

```bash
npm run build

# 或使用 yarn
yarn build
```

### 预览生产构建

```bash
npm run preview

# 或使用 yarn
yarn preview
```

## 📱 功能模块详解

### 1️⃣ 综合态势看板 (Dashboard)

**路由**: `/`

**功能特性**:

- **统计卡片**: 显示无人机总数、在飞台数、在线设备、在线率
- **项目简介**: 平台功能概览
- **任务列表**: 分类显示任务状态（全部/已完成/进行中/未开始）
- **实时日志**: 滚动显示无人机警告和状态信息
- **数据图表**:
  - 饼图：无人机状态分布
  - 折线图：24小时飞行趋势

**技术实现**:

```javascript
// 使用 Pinia 管理状态
import { useDroneStore } from "@/stores/droneStore";

// ECharts 图表初始化
import * as echarts from "echarts";
const chart = echarts.init(container);
```

### 2️⃣ 3D 航路可视化 (MapVisualization)

**路由**: `/map`

**功能特性**:

#### 模式 A：规划模式 📍

- **操作方式**:
  - 左键点击设置起点
  - 再次点击设置终点
  - 自动生成航路（带高度变化模拟避障）
  - 右键清除当前航路

- **显示信息**:
  - 起点/终点坐标
  - 航路总距离
  - 航线可视化

#### 模式 B：演示模式 📡

- **数据来源**: 接收 JSON 格式的无人机数据
- **显示内容**:
  - 实时飞行轨迹
  - 无人机位置标记
  - 设备状态信息（电量、速度、高度、信号）
  - 多架无人机同时监控

**技术实现**:

```javascript
// Cesium 初始化
import * as Cesium from "cesium";

const viewer = new Cesium.Viewer(container, {
  terrainProvider: Cesium.createWorldTerrain(),
  // ...配置项
});

// 设置武汉视角
viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(114.3055, 30.5928, 50000),
});

// 绘制航路
viewer.entities.add({
  polyline: {
    positions: positions,
    material: new Cesium.PolylineGlowMaterialProperty({
      color: Cesium.Color.CYAN,
    }),
  },
});
```

## 📊 后端数据格式

### 模式 B 所需的 JSON 数据结构

完整示例见 `src/mock/droneData.json`，核心结构如下：

```json
{
  "timestamp": "2026-02-12T10:30:00Z",
  "drones": [
    {
      "id": "UAV-1001",
      "name": "长江大桥巡检-01",
      "status": "flying",
      "battery": 85,
      "signal": 95,
      "speed": 12.5,
      "altitude": 150,
      "heading": 45,
      "trajectory": [
        {
          "longitude": 114.28,
          "latitude": 30.55,
          "altitude": 120,
          "timestamp": "2026-02-12T10:25:00Z"
        },
        {
          "longitude": 114.285,
          "latitude": 30.552,
          "altitude": 135,
          "timestamp": "2026-02-12T10:26:00Z"
        }
      ],
      "mission": {
        "id": "MISSION-001",
        "type": "inspection",
        "startTime": "2026-02-12T10:25:00Z",
        "estimatedEndTime": "2026-02-12T11:00:00Z",
        "progress": 45
      }
    }
  ],
  "statistics": {
    "totalDrones": 1250,
    "onlineDrones": 1186,
    "flyingDrones": 847
  }
}
```

### 数据字段说明

#### Drone 对象

| 字段         | 类型   | 说明                             |
| ------------ | ------ | -------------------------------- |
| `id`         | string | 无人机唯一标识                   |
| `name`       | string | 无人机名称/任务名                |
| `status`     | string | 状态：flying/standby/maintenance |
| `battery`    | number | 电池电量百分比 (0-100)           |
| `signal`     | number | 信号强度百分比 (0-100)           |
| `speed`      | number | 飞行速度 (m/s)                   |
| `altitude`   | number | 当前高度 (m)                     |
| `heading`    | number | 航向角度 (0-360°)                |
| `trajectory` | array  | 轨迹点数组                       |

#### Trajectory Point 对象

| 字段        | 类型   | 说明            |
| ----------- | ------ | --------------- |
| `longitude` | number | 经度            |
| `latitude`  | number | 纬度            |
| `altitude`  | number | 高度 (m)        |
| `timestamp` | string | ISO 8601 时间戳 |

## 🎨 UI 设计特色

### 色彩系统

- **主色调**: `#00c6ff` (青色) - 科技感
- **辅助色**: `#667eea` (紫色) - 渐变效果
- **背景色**: `#0a0e27` (深蓝黑) - 深色模式
- **成功色**: `#00ff7f` (春绿) - 完成状态
- **警告色**: `#ffa500` (橙色) - 警告信息
- **错误色**: `#ff4444` (红色) - 错误提示

### 视觉效果

- **渐变边框**: 使用 `rgba(0, 198, 255, 0.3)` 实现科技感边框
- **毛玻璃效果**: `backdrop-filter: blur(10px)` 实现半透明背景
- **发光效果**: 使用 `box-shadow` 和 `PolylineGlowMaterial` 实现发光特效
- **动画效果**: 浮动动画、滑入动画、淡入动画

## 🔧 配置说明

### Cesium Token

项目使用 Cesium Ion 提供的地形和影像服务，需要配置 Access Token：

```javascript
// src/views/MapVisualization.vue
Cesium.Ion.defaultAccessToken = "YOUR_CESIUM_ION_TOKEN";
```

获取 Token:

1. 访问 [Cesium Ion](https://cesium.com/ion/)
2. 注册账号
3. 创建 Access Token
4. 替换代码中的 token

### 地图配置

默认视角定位到武汉市：

```javascript
{
  longitude: 114.3055,  // 经度
  latitude: 30.5928,    // 纬度
  height: 50000         // 高度 (m)
}
```

可根据需要修改为其他城市坐标。

## 🔌 API 集成

### 接入实际后端

1. 创建 API 服务文件 `src/api/drone.js`:

```javascript
import axios from "axios";

const API_BASE_URL = "http://your-backend-api.com";

export const fetchDroneData = () => {
  return axios.get(`${API_BASE_URL}/api/drones`);
};

export const fetchStatistics = () => {
  return axios.get(`${API_BASE_URL}/api/statistics`);
};
```

2. 在组件中使用:

```javascript
import { fetchDroneData } from "@/api/drone";

// 加载真实数据
const loadRealData = async () => {
  const response = await fetchDroneData();
  activeDrones.value = response.data.drones;
};
```

## 🐛 常见问题

### 1. Cesium 无法加载地形

**问题**: 地图显示空白或报错

**解决方案**:

- 检查 Cesium Ion Token 是否正确配置
- 确认网络连接正常
- 尝试使用离线地形数据

### 2. ECharts 图表不显示

**问题**: 图表容器存在但无内容

**解决方案**:

- 确保容器有明确的宽高
- 在 DOM 挂载后初始化图表（使用 `onMounted`）
- 检查数据格式是否正确

### 3. 路由切换后地图卡顿

**问题**: 从地图页切换后性能下降

**解决方案**:

- 在 `onUnmounted` 中正确销毁 Cesium Viewer
- 清理定时器和事件监听器

## 📈 性能优化建议

1. **懒加载路由**: 使用动态 import 减少首屏加载时间
2. **虚拟滚动**: 日志列表较多时使用虚拟列表
3. **数据分页**: 大量无人机数据分批加载
4. **防抖节流**: 地图交互事件添加防抖
5. **Web Worker**: 复杂计算移至 Worker 线程

## 🚧 未来规划

- [ ] WebSocket 实时数据推送
- [ ] 历史轨迹回放功能
- [ ] 多用户权限管理
- [ ] 导出报表和数据分析
- [ ] 移动端适配
- [ ] 地图热力图展示
- [ ] AI 智能航路规划
- [ ] 集群协同调度算法

## 📄 许可证

MIT License

## 👨‍💻 开发者

疆理团队 - 致力于打造最先进的无人机管理平台

---

<div align="center">

**如有问题或建议，欢迎提交 Issue 或 Pull Request**

Made with ❤️ by 疆理团队

</div>
