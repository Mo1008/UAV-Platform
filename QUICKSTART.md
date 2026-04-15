# 🚀 快速开始指南

## 📌 5分钟上手

### 第1步: 安装依赖

```bash
# 使用 npm
npm install

# 或使用 yarn
yarn install

# 或使用 pnpm (推荐，更快)
pnpm install
```

### 第2步: 启动开发服务器

```bash
npm run dev
```

浏览器自动打开 `http://localhost:3000`

### GeoTIFF 快速接入（可选）

```bash
# 先将你的 tif 转为前端可加载的瓦片
npm run convert:geotiff -- --input data/wuhan.tif --name wuhan-tif --minZoom 10 --maxZoom 18

# 再启动项目
npm run dev
```

说明：

1. 影像切片输出到 `public/geo/raster/imagery/wuhan-tif/`。
2. 配置写入 `public/geo/raster/index.json`。
3. 地图页顶部新增 `TIF影像` 与 `本地DEM` 按钮；本地 DEM 需要先准备 quantized-mesh 地形并配置 `terrain.url`。

### 第3步: 探索功能

1. **查看综合态势看板** - 默认首页
   - 观察实时统计数据
   - 查看任务列表
   - 监控日志滚动

2. **体验3D可视化** - 点击顶部"3D可视化"按钮
   - 切换到"规划模式"
   - 在地图上点击两次设置起点和终点
   - 系统自动生成航路

3. **演示模式**
   - 切换到"演示模式"
   - 观察无人机沿预设航路飞行

## 🎯 核心功能演示

### 功能1: 航路规划

```
1. 打开 3D 可视化页面
2. 确保在"规划模式"
3. 左键点击地图 → 设置起点 (绿色标记)
4. 再次左键点击 → 设置终点 (红色标记)
5. 系统自动生成青色航路线
6. 右侧面板显示航路信息 (距离)
7. 右键点击 或 点击"清除航路"按钮重置
```

### 功能2: 实时监控

```
1. 在 3D 可视化页面
2. 点击"监控模式"按钮
3. 地图上显示多架无人机
4. 每架无人机带有黄色标签 (ID)
5. 右侧面板显示无人机详细信息
   - 速度、高度、电量、信号
6. 无人机每2秒更新一次位置
7. 点击无人机列表项可选中
```

### 功能3: 数据看板

```
1. 返回首页 (综合态势看板)
2. 顶部显示4个统计卡片
   - 无人机总数
   - 在飞台数
   - 在线设备
   - 在线率
3. 中间显示两个图表
   - 饼图: 无人机状态分布
   - 折线图: 24小时飞行趋势
4. 左侧任务列表
   - 点击标签切换任务类型
   - 查看任务进度条
5. 右侧实时日志
   - 每3秒自动添加新日志
   - 不同类型日志不同颜色
```

## 🔧 配置 Cesium Token (可选)

默认使用公共 Token，有限制。建议获取自己的 Token:

1. 访问 https://cesium.com/ion/
2. 注册免费账号
3. 创建 Access Token
4. 打开 `src/views/MapVisualization.vue`
5. 替换第 186 行的 Token:

```javascript
Cesium.Ion.defaultAccessToken = "你的Token";
```

## 🎨 自定义配置

### 修改默认城市

编辑 `src/views/MapVisualization.vue` (第 198-203 行):

```javascript
viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(
    116.4074, // 北京经度
    39.9042, // 北京纬度
    50000,
  ),
});
```

### 修改主题颜色

编辑 `src/style.css`:

```css
:root {
  --primary-color: #00c6ff; /* 主色调 */
  --secondary-color: #667eea; /* 辅助色 */
}
```

### 调整统计数据

编辑 `src/stores/droneStore.js`:

```javascript
const statistics = ref({
  totalDrones: 1250, // 总数
  onlineDrones: 1186, // 在线数
  flyingDrones: 847, // 飞行中
  onlineRate: 94.9, // 在线率
});
```

## 📊 接入真实数据

### 方法1: 使用模拟数据

项目自带模拟数据 `src/mock/droneData.json`

### 方法2: 接入 REST API

创建 `src/api/drone.js`:

```javascript
import axios from "axios";

const API_BASE = "http://your-backend.com/api";

export const getDrones = () => {
  return axios.get(`${API_BASE}/drones`);
};

export const getDroneTrajectory = (id) => {
  return axios.get(`${API_BASE}/drones/${id}/trajectory`);
};
```

在组件中使用:

```javascript
import { getDrones } from "@/api/drone";

const loadDrones = async () => {
  const response = await getDrones();
  activeDrones.value = response.data;
};
```

### 方法3: 使用 WebSocket 实时推送

创建 `src/composables/useWebSocket.js`:

```javascript
import { ref } from "vue";

export function useDroneWebSocket() {
  const ws = new WebSocket("ws://your-backend.com/ws/drones");
  const drones = ref([]);

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    if (data.type === "position_update") {
      updateDronePosition(data.droneId, data.position);
    }
  };

  return { drones };
}
```

## 📱 构建生产版本

```bash
# 构建
npm run build

# 预览构建结果
npm run preview
```

生成的文件在 `dist/` 目录，可直接部署到服务器。

## 🐛 常见问题

### Q1: npm install 失败

**解决方案**:

```bash
# 清除缓存
npm cache clean --force

# 删除 node_modules
rm -rf node_modules

# 重新安装
npm install
```

### Q2: Cesium 加载慢

**原因**: Cesium 资源较大 (~100MB)

**解决方案**:

- 首次加载需要耐心等待
- 后续会有缓存，速度正常
- 可以使用离线地形数据

### Q3: 地图显示空白

**检查清单**:

1. ✅ Token 是否配置正确
2. ✅ 网络是否正常
3. ✅ 浏览器控制台是否有错误
4. ✅ 端口 3000 是否被占用

### Q4: 图表不显示

**解决方案**:

```javascript
// 确保容器有宽高
.chart {
  width: 100%;
  height: 300px;  // 必须设置明确高度
}

// 在 DOM 挂载后初始化
onMounted(() => {
  setTimeout(() => {
    initChart()  // 延迟100ms确保 DOM 已渲染
  }, 100)
})
```

### Q5: 性能卡顿

**优化建议**:

1. 减少同时显示的无人机数量
2. 降低轨迹点密度
3. 关闭不必要的 Cesium 效果:

```javascript
viewer.scene.fog.enabled = false;
viewer.scene.skyAtmosphere.show = false;
viewer.scene.globe.maximumScreenSpaceError = 2;
```

## 🔗 相关资源

- [Vue 3 文档](https://cn.vuejs.org/)
- [Cesium 文档](https://cesium.com/learn/)
- [ECharts 文档](https://echarts.apache.org/zh/index.html)
- [Vite 文档](https://cn.vitejs.dev/)

## 📞 技术支持

遇到问题?

1. 查看项目 README.md
2. 查看 ARCHITECTURE.md (架构文档)
3. 查看 COMPONENTS.md (组件文档)
4. 查看浏览器控制台错误信息

## 🎉 下一步

熟悉基础功能后，可以:

- ✨ 添加更多图表类型
- 🗺️ 实现轨迹回放功能
- 📱 适配移动端
- 🔐 添加用户登录
- 📊 导出数据报表
- 🤖 接入 AI 算法

---

**祝您开发愉快! 🚁**
