<template>
  <div class="map-container">
    <div ref="cesiumContainer" class="cesium-viewer"></div>
    <div class="hud-background-grid"></div>

    <header class="hud-top">
      <div class="map-brand">
        <span class="map-brand-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48">
            <path
              d="M24 5 39 13v11c0 9.6-6.2 16-15 19-8.8-3-15-9.4-15-19V13L24 5Z"
            />
            <path d="M14 24h20M18 18l6 6 6-6M24 14v18" />
          </svg>
        </span>
        <span class="map-brand-copy">
          <strong>疆理无人机调控系统</strong>
          <small>LOW-ALTITUDE DIGITAL SUPERVISION</small>
        </span>
      </div>
      <div class="hud-system-meta">
        <div
          :class="['hud-time', { 'is-paused': demoPaused }]"
          role="button"
          tabindex="0"
          :aria-pressed="demoPaused"
          :title="demoPaused ? '继续演示动画' : '播放或暂停演示动画'"
          @click="playCinematicDemo"
          @keydown.enter="playCinematicDemo"
          @keydown.space.prevent="playCinematicDemo"
        >
          <span class="demo-control-label">{{
            demoPaused ? "继续" : mode === "demo" && demoStage ? "暂停" : "演示"
          }}</span>
          {{ dashboardTime }}
        </div>
        <span class="operator"><i></i> 管理员</span>
        <button class="power-btn" @click="$router.push('/')">返回首页</button>
      </div>
    </header>

    <section class="hud-metric-strip" aria-label="运行概况与地图工具">
      <div
        :class="['metric-actions', { 'side-collapsed': leftPanelCollapsed }]"
      >
        <h3 class="map-tools-title">场景图层控制</h3>
        <button
          :class="['btn', 'hud-btn', { active: showBasemap }]"
          @click="toggleBasemap"
        >
          底图
        </button>
        <button
          :class="['btn', 'hud-btn', { active: tifImageryEnabled }]"
          :disabled="!rasterImageryReady"
          @click="toggleTifImagery"
        >
          {{ tifImageryBtnLabel }}
        </button>
        <button
          v-if="mode === 'planning' && allRoutes.length > 0"
          class="btn hud-btn danger"
          @click="clearRoute"
        >
          清空航路
        </button>
        <div class="metric-group">
          <button
            class="metric-pill metric-mode-toggle"
            :title="mode === 'planning' ? '切换到运行监测' : '切换到航路规划'"
            @click="switchMode(mode === 'planning' ? 'demo' : 'planning')"
          >
            <span class="metric-label">运行模式</span>
            <span class="metric-value">{{
              mode === "planning" ? "规划" : "监测"
            }}</span>
          </button>
          <div class="metric-pill">
            <span class="metric-label">飞行无人机</span>
            <span class="metric-value"
              >{{ activeDrones.length }} <small>架</small></span
            >
          </div>
          <div class="metric-pill">
            <span class="metric-label">{{ routeMetricLabel }}</span>
            <span class="metric-value">{{ routeMetricCount }}</span>
          </div>
          <div class="metric-pill">
            <span class="metric-label">{{ distanceMetricLabel }}</span>
            <span class="metric-value"
              >{{ routeMetricDistance }} <small>km</small></span
            >
          </div>
        </div>
        <section class="mini-trend" aria-label="近六小时运行趋势">
          <div class="mini-section-title">
            <strong>运行趋势</strong><span>近 6 小时</span>
          </div>
          <svg
            viewBox="0 0 300 92"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#29b8f2" stop-opacity=".42" />
                <stop offset="1" stop-color="#29b8f2" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path class="trend-grid" d="M0 18H300M0 46H300M0 74H300" />
            <path class="trend-area" :d="trendAreaPath" />
            <polyline class="trend-line" :points="trendLinePoints" />
          </svg>
          <div class="trend-axis">
            <span v-for="(label, i) in trendAxisLabels" :key="i">{{
              label
            }}</span>
          </div>
        </section>
        <section class="mini-load" aria-label="近七日任务架次">
          <div class="mini-section-title">
            <strong>任务架次</strong><span>近 7 日</span>
          </div>
          <div class="bar-chart" aria-hidden="true">
            <i
              v-for="(d, i) in weekTaskStats"
              :key="i"
              :style="{ '--value': d.value }"
              ><span>{{ d.label }}</span></i
            >
          </div>
        </section>
        <section class="mini-airspace" aria-label="空域占用率">
          <div class="mini-section-title">
            <strong>空域占用</strong><span>实时</span>
          </div>
          <div class="airspace-body">
            <div class="airspace-ring">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <defs>
                  <linearGradient
                    id="mv-airspace-grad"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop offset="0" stop-color="#34b9e9" />
                    <stop offset="1" stop-color="#63dfc5" />
                  </linearGradient>
                </defs>
                <circle class="ring-track" cx="60" cy="60" r="48" />
                <circle
                  class="ring-value"
                  cx="60"
                  cy="60"
                  r="48"
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div class="airspace-ring-label">
                <strong>68%</strong>
                <small>占用率</small>
              </div>
            </div>
            <div class="airspace-legend">
              <div class="airspace-legend-row">
                <i class="dot dot-cyan"></i>
                <span>适飞空域</span>
                <em>34</em>
              </div>
              <div class="airspace-legend-row">
                <i class="dot dot-amber"></i>
                <span>管制空域</span>
                <em>12</em>
              </div>
              <div class="airspace-legend-row">
                <i class="dot dot-red"></i>
                <span>禁飞区域</span>
                <em>5</em>
              </div>
            </div>
          </div>
        </section>
        <section class="mini-weather" aria-label="实时气象">
          <div class="mini-section-title">
            <strong>实时气象</strong><span>武汉</span>
          </div>
          <div class="weather-grid">
            <div class="weather-cell">
              <span>风速</span>
              <strong>3.2<small>m/s</small></strong>
            </div>
            <div class="weather-cell">
              <span>风向</span>
              <strong>东南</strong>
            </div>
            <div class="weather-cell">
              <span>能见度</span>
              <strong>8.6<small>km</small></strong>
            </div>
            <div class="weather-cell">
              <span>温度</span>
              <strong>24<small>℃</small></strong>
            </div>
          </div>
        </section>
      </div>
    </section>
    <button
      :class="[
        'side-panel-toggle',
        'left-toggle',
        { collapsed: leftPanelCollapsed },
      ]"
      :title="leftPanelCollapsed ? '展开左侧栏' : '折叠左侧栏'"
      @click="leftPanelCollapsed = !leftPanelCollapsed"
    >
      {{ leftPanelCollapsed ? "›" : "‹" }}
    </button>

    <aside
      :class="[
        'compact-panel',
        'hud-card',
        'tech-border',
        { 'side-collapsed': rightPanelCollapsed },
        { 'is-demo-collapsed': mode === 'demo' && droneListCollapsed },
      ]"
    >
      <div class="card-title-row">
        <div>
          <span class="panel-eyebrow">OPERATION PANEL</span>
          <h3>{{ mode === "planning" ? "航路任务面板" : "飞行监测面板" }}</h3>
        </div>
        <span class="mode-badge">{{
          mode === "planning" ? "规划" : "监测"
        }}</span>
      </div>
      <p class="mode-tip">{{ modeGuide }}</p>

      <div v-if="mode === 'planning'" class="route-info">
        <div v-if="currentRoutePoints.length > 0" class="current-route">
          <h5>当前航线</h5>
          <div class="info-item">
            <span class="label">已设置</span>
            <span class="value">{{ currentRoutePoints.length }} 个点位</span>
          </div>
        </div>
        <div
          v-if="allRoutes.length === 0 && currentRoutePoints.length === 0"
          class="empty-state"
        >
          左键设置起终点，右键可取消或删除航线。
        </div>
        <div v-else class="routes-list">
          <div v-for="route in allRoutes" :key="route.id" class="route-item">
            <div class="route-header">
              <span class="route-id">航线 {{ route.id }}</span>
              <span class="route-distance">{{ route.distance }} km</span>
            </div>
            <div class="route-points">
              <div class="point-info">
                <span class="point-label">起</span>
                <span class="point-coord">{{ formatCoord(route.start) }}</span>
              </div>
              <div class="point-info">
                <span class="point-label">终</span>
                <span class="point-coord">{{ formatCoord(route.end) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="drone-list">
        <div class="drone-list-header">
          <h4>飞行无人机 ({{ activeDrones.length }})</h4>
          <div class="drone-list-tools">
            <button
              v-if="hiddenDroneCount > 0"
              class="btn-collapse btn-more"
              :title="showAllDrones ? '收起列表' : '展开全部无人机'"
              @click="showAllDrones = !showAllDrones"
            >
              {{ showAllDrones ? "收起" : `+${hiddenDroneCount}` }}
            </button>
            <button
              class="btn-collapse"
              @click="droneListCollapsed = !droneListCollapsed"
              :title="droneListCollapsed ? '展开' : '折叠'"
            >
              {{ droneListCollapsed ? "▼" : "▲" }}
            </button>
          </div>
        </div>
        <div
          class="collapsible-body drone-scroll"
          :class="{ collapsed: droneListCollapsed }"
        >
          <div
            class="drone-item"
            v-for="drone in displayedDrones"
            :key="drone.id"
          >
            <div class="drone-header">
              <span class="drone-id">{{ drone.id }}</span>
              <span :class="['drone-status', drone.status]">
                {{ drone.status === "flying" ? "飞行中" : "待命" }}
              </span>
            </div>
            <div class="drone-info-row">
              <span>速度: {{ drone.speed }} m/s</span>
              <span>高度: {{ drone.altitude }} m</span>
            </div>
            <div class="drone-info-row">
              <span>电量: {{ drone.battery }}%</span>
              <span>信号: {{ drone.signal }}%</span>
            </div>
            <div v-if="drone.layer" class="drone-info-row">
              <span>航路: {{ drone.layer }}</span>
            </div>
          </div>
          <div
            v-if="hiddenDroneCount > 0 && !showAllDrones"
            class="drone-list-more"
            @click="showAllDrones = true"
          >
            还有 {{ hiddenDroneCount }} 架未显示 · 点击展开
          </div>
        </div>
      </div>

      <section class="mission-progress" aria-label="今日任务完成度">
        <div class="mini-section-title">
          <strong>今日任务</strong><span>完成度</span>
        </div>
        <div class="mission-stats">
          <div class="mission-stat">
            <strong>128</strong>
            <span>总架次</span>
          </div>
          <div class="mission-stat">
            <strong>96</strong>
            <span>已完成</span>
          </div>
          <div class="mission-stat">
            <strong>75%</strong>
            <span>完成率</span>
          </div>
        </div>
        <div class="progress-track" aria-hidden="true">
          <i style="width: 75%"></i>
        </div>
      </section>

      <section class="signal-section" aria-label="通信链路质量">
        <div class="mini-section-title">
          <strong>通信链路</strong><span>链路质量</span>
        </div>
        <div class="signal-list">
          <div class="signal-row">
            <span class="signal-name">5G 主链路</span>
            <span class="signal-bars"
              ><i class="on"></i><i class="on"></i><i class="on"></i
              ><i class="on"></i><i class="on"></i
            ></span>
            <em>98%</em>
          </div>
          <div class="signal-row">
            <span class="signal-name">4G 备链路</span>
            <span class="signal-bars"
              ><i class="on"></i><i class="on"></i><i class="on"></i
              ><i class="on"></i><i></i
            ></span>
            <em>82%</em>
          </div>
          <div class="signal-row">
            <span class="signal-name">北斗定位</span>
            <span class="signal-bars"
              ><i class="on"></i><i class="on"></i><i class="on"></i><i></i
              ><i></i
            ></span>
            <em>64%</em>
          </div>
          <div class="signal-row">
            <span class="signal-name">地面站</span>
            <span class="signal-bars"
              ><i class="on"></i><i class="on"></i><i class="on"></i
              ><i class="on"></i><i class="on"></i
            ></span>
            <em>100%</em>
          </div>
        </div>
      </section>

      <section class="alarm-table-section">
        <div class="mini-section-title">
          <strong>实时告警</strong><span>今日 {{ alarmRows.length }} 条</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>等级</th>
              <th>事件</th>
              <th>区域</th>
              <th>时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="alarm in alarmRows" :key="alarm.text">
              <td>
                <i :class="['alarm-level', alarm.level]">{{ alarm.label }}</i>
              </td>
              <td>{{ alarm.text }}</td>
              <td>{{ alarm.area }}</td>
              <td>{{ alarm.time }}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </aside>
    <button
      :class="[
        'side-panel-toggle',
        'right-toggle',
        { collapsed: rightPanelCollapsed },
      ]"
      :title="rightPanelCollapsed ? '展开右侧栏' : '折叠右侧栏'"
      @click="rightPanelCollapsed = !rightPanelCollapsed"
    >
      {{ rightPanelCollapsed ? "‹" : "›" }}
    </button>

    <div
      v-if="routeLayersIndex.length > 0"
      :class="[
        'route-layer-panel',
        'tech-border',
        { 'side-collapsed': leftPanelCollapsed },
      ]"
    >
      <div class="layer-panel-header">
        <div>
          <span>MAP LAYERS</span>
          <h4>航路图层</h4>
        </div>
        <div class="layer-header-actions">
          <button class="btn-small" @click="toggleAllRouteLayers">
            {{ showRouteLayers ? "全部隐藏" : "全部显示" }}
          </button>
          <button
            class="btn-collapse"
            @click="layerPanelCollapsed = !layerPanelCollapsed"
            :title="layerPanelCollapsed ? '展开' : '折叠'"
          >
            {{ layerPanelCollapsed ? "▲" : "▼" }}
          </button>
        </div>
      </div>
      <div class="collapsible-body" :class="{ collapsed: layerPanelCollapsed }">
        <div class="layer-list">
          <div
            v-for="layer in routeLayersIndex"
            :key="layer.name"
            class="layer-item"
            :class="{ disabled: !routeLayersVisible[layer.name] }"
            @click="toggleRouteLayer(layer.name)"
          >
            <span
              class="layer-color"
              :style="{
                background: layer.color,
                opacity: routeLayersVisible[layer.name] ? 1 : 0.3,
              }"
            ></span>
            <span class="layer-label">{{ layer.label }}</span>
            <span class="layer-toggle">{{
              routeLayersVisible[layer.name] ? "ON" : "OFF"
            }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>正在加载三维地图...</p>
    </div>

    <div v-if="loadingError" class="error-overlay">
      <div class="error-content">
        <h3>地图加载失败</h3>
        <p>{{ loadingError }}</p>
        <button class="btn hud-btn" @click="initCesium">重试</button>
      </div>
    </div>

    <div v-if="mode === 'demo' && demoStage" class="demo-stage-indicator">
      <span class="demo-stage-index">{{ demoStage.index }}</span>
      <div>
        <strong>{{ demoStage.title }}</strong>
        <small>{{ demoStage.subtitle }}</small>
      </div>
      <span class="demo-stage-scan"></span>
    </div>

    <footer class="map-status-bar">
      <span><i></i> 数据服务正常</span>
      <span>坐标系 WGS 84</span>
      <span class="status-hint">{{
        mode === "planning"
          ? "左键设置点位 · 右键取消或删除"
          : "实时运行态势监测中"
      }}</span>
      <span>武汉市低空运行管理中心</span>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from "vue";
import * as Cesium from "cesium";

// Cesium Ion token
Cesium.Ion.defaultAccessToken =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI1ZTA5MTQ5ZC1iMzQxLTQ1ODYtOGQxNC05NTM5MTA3NTk5OTgiLCJpZCI6Mzg1OTQ4LCJpYXQiOjE3NzA4NjQzMTl9.HGI806xBuLILyBfgbQAvLjJg-GgwstcBvv97XjzYPBA";

const cesiumContainer = ref(null);
let viewer = null;
let handler = null;
const loadingError = ref(null);
const isLoading = ref(true);
const tifImageryEnabled = ref(false);
const localDemEnabled = ref(false);
const rasterConfig = ref(null);

// 底图控制
const showBasemap = ref(true);
let basemapLayer = null;
let basemapLabelLayer = null;
let tifImageryLayer = null;
let tifImageryTransitionFrame = null;
let localTerrainProvider = null;
let worldTerrainProvider = null;
let fallbackTerrainProvider = null;
const selectedBuildingSource = ref("local");
const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
const googleApiKeyReady = !!googleMapsApiKey;
const tiandituToken = import.meta.env.VITE_TIANDITU_TOKEN || "";
let activeBuildingTileset = null;
const cityGroundEntities = [];

// 状态
const mode = ref("demo"); // 'demo' 或 'planning'，默认进入运行监测
const currentRoutePoints = ref([]); // 当前正在规划的航线点
const allRoutes = ref([]); // 所有已完成的航线
const activeDrones = ref([]);

// 面板折叠状态
const droneListCollapsed = ref(false);
const showAllDrones = ref(false);
const MAX_VISIBLE_DRONES = 5;
// 监测模式下默认只展示前几架，其余收起，避免挤压下方告警/链路等组件
const displayedDrones = computed(() =>
  showAllDrones.value
    ? activeDrones.value
    : activeDrones.value.slice(0, MAX_VISIBLE_DRONES),
);
const hiddenDroneCount = computed(() =>
  Math.max(0, activeDrones.value.length - MAX_VISIBLE_DRONES),
);
const layerPanelCollapsed = ref(false);
const leftPanelCollapsed = ref(false);
const rightPanelCollapsed = ref(false);
const demoPaused = ref(false);
const dashboardTime = ref("");
const now = ref(new Date());
let dashboardClock = null;

// 航路图层数据
const routeLayersIndex = ref([]); // 从 index.json 加载的图层元数据
const routeLayerEntities = {}; // layerName -> [Cesium.Entity]
const routeLayersVisible = ref({}); // layerName -> boolean
const showRouteLayers = ref(true); // 总开关
const demoRoutePositions = {}; // layerName -> [[Cartesian3, ...], ...]
let demoDrones = []; // 监测模式下的无人机实体
let demoInterval = null; // 监测模式刷新定时器
let demoSequenceId = 0; // 用于取消尚未完成的镜头序列
let demoCameraAnimationCancel = null;
let demoFollowTickRemove = null;
let demoOwnsTifImagery = false;
const demoRouteCount = ref(0);
const demoRouteDistanceKm = ref(0);
const DEMO_MAIN_ROUTE_SEGMENTS = 118;
const demoStage = ref(null);

const DEMO_STAGES = {
  risk: {
    index: "01",
    title: "低风险空域扫描",
    subtitle: "LOW-RISK AIRSPACE SCAN",
  },
  routes: {
    index: "02",
    title: "航路网络展开",
    subtitle: "ROUTE NETWORK OVERVIEW",
  },
  follow: {
    index: "03",
    title: "无人机跟随视角",
    subtitle: "UAV FOLLOW CAM",
  },
};

// 第三阶段“跟随视角”相机参数：位于无人机后上方，无人机为视觉中心。
const DEMO_FOLLOW_BEHIND = 75; // 无人机后方水平距离（米）
const DEMO_FOLLOW_UP = 18; // 无人机上方垂直高度（米）

const modeGuide = computed(() =>
  mode.value === "planning"
    ? "左键规划，右键删除或取消"
    : "展示预设航路网络与无人机飞行",
);

const totalRouteDistance = computed(() => {
  const total = allRoutes.value.reduce(
    (sum, route) => sum + Number(route.distance || 0),
    0,
  );
  return total.toFixed(1);
});

const routeMetricLabel = computed(() =>
  mode.value === "planning" ? "已建航线" : "主航线段",
);

const distanceMetricLabel = computed(() =>
  mode.value === "planning" ? "航线总长" : "航线总长",
);

const routeMetricCount = computed(() =>
  mode.value === "planning" ? allRoutes.value.length : DEMO_MAIN_ROUTE_SEGMENTS,
);

const routeMetricDistance = computed(() =>
  mode.value === "planning"
    ? totalRouteDistance.value
    : demoRouteDistanceKm.value.toFixed(1),
);

const rasterImageryReady = computed(() => {
  const imagery = rasterConfig.value?.imagery;
  return !!imagery?.urlTemplate && imagery.available !== false;
});

const localDemReady = computed(() => {
  const terrain = rasterConfig.value?.terrain;
  return !!terrain?.url && terrain.available === true;
});

const tifImageryBtnLabel = computed(() =>
  rasterImageryReady.value ? "低风险区域" : "TIF影像(未就绪)",
);

const localDemBtnLabel = computed(() =>
  localDemReady.value ? "本地DEM" : "本地DEM(未就绪)",
);

const calcLineDistanceKm = (coordsArr, height) => {
  if (!coordsArr || coordsArr.length < 2) return 0;
  let totalMeters = 0;
  for (let i = 1; i < coordsArr.length; i++) {
    const prev = coordsArr[i - 1];
    const curr = coordsArr[i];
    const prevPos = Cesium.Cartesian3.fromDegrees(
      prev[0],
      prev[1],
      height || 0,
    );
    const currPos = Cesium.Cartesian3.fromDegrees(
      curr[0],
      curr[1],
      height || 0,
    );
    totalMeters += Cesium.Cartesian3.distance(prevPos, currPos);
  }
  return totalMeters / 1000;
};

const updateDashboardTime = () => {
  const current = new Date();
  now.value = current;
  const days = [
    "星期日",
    "星期一",
    "星期二",
    "星期三",
    "星期四",
    "星期五",
    "星期六",
  ];
  const pad = (n) => String(n).padStart(2, "0");

  dashboardTime.value =
    `${pad(current.getHours())}:${pad(current.getMinutes())}:${pad(current.getSeconds())} ` +
    `${current.getFullYear()}年${pad(current.getMonth() + 1)}月${pad(current.getDate())}日 ${days[current.getDay()]}`;
};

const trendAxisLabels = computed(() => {
  const base = now.value;
  const labels = [];
  for (let i = 6; i >= 0; i -= 2) {
    const d = new Date(base.getTime() - i * 3600 * 1000);
    labels.push(`${String(d.getHours()).padStart(2, "0")}:00`);
  }
  return labels;
});

const alarmRows = computed(() => {
  const base = now.value;
  const fmt = (offsetMinutes) => {
    const d = new Date(base.getTime() - offsetMinutes * 60 * 1000);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };
  return [
    {
      level: "high",
      label: "高",
      text: "低电量告警",
      area: "江汉区",
      time: fmt(8),
    },
    {
      level: "medium",
      label: "中",
      text: "航线偏移",
      area: "武昌区",
      time: fmt(19),
    },
    {
      level: "low",
      label: "低",
      text: "信号波动",
      area: "洪山区",
      time: fmt(34),
    },
  ];
});

const weekTaskStats = computed(() => {
  const values = [42, 58, 51, 76, 64, 88, 70];
  const names = ["日", "一", "二", "三", "四", "五", "六"];
  const base = now.value;
  return values.map((value, i) => {
    const d = new Date(base.getTime() - (values.length - 1 - i) * 86400 * 1000);
    return { value: `${value}%`, label: names[d.getDay()] };
  });
});

// 日间活跃度模型：清晨爬升 → 白天高峰（小幅波动）→ 傍晚回落 → 夜间低位
const dailyActivity = (h) => {
  const logistic = (x) => 1 / (1 + Math.exp(-x));
  const rise = logistic((h - 7) / 0.9); // 约 6 点起、10 点达峰
  const fall = 1 - logistic((h - 18) / 1.1); // 约 17 点起、21 点见底
  return rise * fall;
};

const trendPoints = computed(() => {
  const base = now.value.getTime();
  const N = 31;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const x = (300 * i) / (N - 1);
    const t = new Date(base + (-6 + (6 * i) / (N - 1)) * 3600 * 1000);
    const h = t.getHours() + t.getMinutes() / 60;
    const activity = dailyActivity(h);
    // 高峰时段叠加小幅波动，波动幅度随活跃度变化
    const wiggle =
      0.05 * activity * Math.sin(h * 1.7) +
      0.04 * activity * Math.sin(h * 3.9 + 1.3);
    const value = Math.max(0, Math.min(1, 0.18 + 0.82 * activity + wiggle));
    const y = 84 - value * 64;
    pts.push({ x, y });
  }
  return pts;
});

const trendLinePoints = computed(() =>
  trendPoints.value.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
);

const trendAreaPath = computed(() => {
  const pts = trendPoints.value;
  return (
    `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ` +
    pts
      .slice(1)
      .map((p) => `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ") +
    " L300 92 L0 92 Z"
  );
});

// 实体引用
const entities = {
  routes: [], // 改为数组存储多条航线
  drones: [],
  flyingDrones: [], // 正在飞行的无人机
};

const addLog = (message, type = "info") => {
  console.log(`[Cesium][${type}] ${message}`);
};

const createTiandituImageryProvider = (style) =>
  new Cesium.UrlTemplateImageryProvider({
    url: `https://t{s}.tianditu.gov.cn/DataServer?T=${style}&x={x}&y={y}&l={z}&tk=${tiandituToken}`,
    subdomains: ["0", "1", "2", "3", "4", "5", "6", "7"],
    tilingScheme: new Cesium.WebMercatorTilingScheme(),
    maximumLevel: 18,
    credit: "天地图",
  });

const normalizePublicPath = (value) => {
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  if (value.startsWith("/")) return value;
  return `/${value.replace(/^\/+/, "")}`;
};

const getRasterRectangle = (bounds) => {
  if (!Array.isArray(bounds) || bounds.length !== 4) return undefined;
  const [west, south, east, north] = bounds;
  if ([west, south, east, north].some((v) => typeof v !== "number")) {
    return undefined;
  }
  return Cesium.Rectangle.fromDegrees(west, south, east, north);
};

const flyToRasterBounds = (bounds) => {
  if (!viewer) return;
  const rectangle = getRasterRectangle(bounds);
  if (!rectangle) return;

  viewer.camera.flyTo({
    destination: rectangle,
    duration: 1.5,
  });
};

const hexToRgb = (hexColor) => {
  if (typeof hexColor !== "string") return [0, 255, 0];
  const match = hexColor.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return [0, 255, 0];
  const hex = match[1];
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ];
};

const buildBinaryMaskTile = (
  image,
  {
    threshold = 0,
    color = [0, 255, 0],
    invert = false,
    noDataValue = null,
    opacity = 255,
    smoothEdges = true,
    edgeAlpha = 180,
  },
) => {
  if (!image) return image;

  // 兼容 HTMLImageElement、ImageBitmap、OffscreenCanvas、HTMLCanvasElement
  const width = image.naturalWidth || image.width || image.displayWidth || 256;
  const height =
    image.naturalHeight || image.height || image.displayHeight || 256;

  if (width === 0 || height === 0) {
    console.warn("[TIF] buildBinaryMaskTile: image has zero size, skipping");
    return image;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return image;

  const safeThreshold = Math.max(0, Math.min(255, Math.trunc(threshold)));
  const safeNoDataValue = Number.isFinite(noDataValue)
    ? Math.max(0, Math.min(255, Math.trunc(noDataValue)))
    : null;
  const safeOpacity = Number.isFinite(opacity)
    ? Math.max(0, Math.min(255, Math.trunc(opacity)))
    : 255;

  // 关闭 alpha 预乘，确保读出原始像素值
  ctx.globalCompositeOperation = "copy";
  // 同尺寸绘制，平滑设置对原始像素值几乎无影响，但保持默认即可。
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(image, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const foregroundMask = new Uint8Array(width * height);

  const safeEdgeAlpha = Number.isFinite(edgeAlpha)
    ? Math.max(0, Math.min(255, Math.trunc(edgeAlpha)))
    : 180;

  for (let i = 0, p = 0; i < data.length; i += 4, p += 1) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a === 0) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
      continue;
    }

    const rgbVal = Math.max(r, g, b);
    if (safeNoDataValue !== null && rgbVal === safeNoDataValue) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
      continue;
    }

    const isForeground = invert
      ? rgbVal <= safeThreshold
      : rgbVal > safeThreshold;

    if (isForeground) {
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 0;
    } else {
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = safeOpacity;
      foregroundMask[p] = 1;
    }
  }

  // 对掩膜边缘做轻量抗锯齿：边缘像素降低 alpha，减弱放大时锯齿感。
  if (smoothEdges && safeEdgeAlpha < safeOpacity) {
    const isForegroundAt = (x, y) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return false;
      return foregroundMask[y * width + x] === 1;
    };

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const p = y * width + x;
        if (foregroundMask[p] !== 1) continue;

        const hasBackgroundNeighbor =
          !isForegroundAt(x - 1, y) ||
          !isForegroundAt(x + 1, y) ||
          !isForegroundAt(x, y - 1) ||
          !isForegroundAt(x, y + 1) ||
          !isForegroundAt(x - 1, y - 1) ||
          !isForegroundAt(x + 1, y - 1) ||
          !isForegroundAt(x - 1, y + 1) ||
          !isForegroundAt(x + 1, y + 1);

        if (!hasBackgroundNeighbor) continue;

        const alphaIdx = p * 4 + 3;
        data[alphaIdx] = Math.min(data[alphaIdx], safeEdgeAlpha);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
};

const createBinaryMaskImageryProvider = (innerProvider, options = {}) => {
  const renderTile = (image) =>
    buildBinaryMaskTile(image, {
      threshold: Number.isFinite(options.threshold) ? options.threshold : 0,
      color: options.color || [0, 255, 0],
      invert: options.invert === true,
      noDataValue: Number.isFinite(options.noDataValue)
        ? options.noDataValue
        : null,
      opacity: Number.isFinite(options.opacity) ? options.opacity : 255,
      smoothEdges: options.smoothEdges !== false,
      edgeAlpha: Number.isFinite(options.edgeAlpha) ? options.edgeAlpha : 180,
    });

  return {
    get tileWidth() {
      return innerProvider.tileWidth;
    },
    get tileHeight() {
      return innerProvider.tileHeight;
    },
    get maximumLevel() {
      return innerProvider.maximumLevel;
    },
    get minimumLevel() {
      return innerProvider.minimumLevel;
    },
    get tilingScheme() {
      return innerProvider.tilingScheme;
    },
    get rectangle() {
      return innerProvider.rectangle;
    },
    get tileDiscardPolicy() {
      return innerProvider.tileDiscardPolicy;
    },
    get errorEvent() {
      return innerProvider.errorEvent;
    },
    get ready() {
      return innerProvider.ready;
    },
    get readyPromise() {
      return innerProvider.readyPromise;
    },
    get credit() {
      return innerProvider.credit;
    },
    get hasAlphaChannel() {
      return true;
    },
    getTileCredits(x, y, level) {
      return innerProvider.getTileCredits?.(x, y, level);
    },
    requestImage(x, y, level, request) {
      const result = innerProvider.requestImage(x, y, level, request);
      if (!result) return result;
      if (typeof result.then === "function") {
        return result.then((image) => (image ? renderTile(image) : image));
      }
      return renderTile(result);
    },
    pickFeatures(x, y, level, longitude, latitude) {
      if (typeof innerProvider.pickFeatures === "function") {
        return innerProvider.pickFeatures(x, y, level, longitude, latitude);
      }
      return undefined;
    },
  };
};

const flipTileImageVertically = (image) => {
  if (!image) return image;

  const width = image.naturalWidth || image.width || image.displayWidth || 256;
  const height =
    image.naturalHeight || image.height || image.displayHeight || 256;

  if (width === 0 || height === 0) return image;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return image;

  ctx.translate(0, height);
  ctx.scale(1, -1);
  ctx.drawImage(image, 0, 0, width, height);
  return canvas;
};

const createSelectiveVerticalFlipImageryProvider = (
  innerProvider,
  { levels = [] } = {},
) => {
  const levelSet = new Set(levels);
  if (levelSet.size === 0) return innerProvider;

  const renderTile = (image, level) => {
    if (!levelSet.has(level)) return image;
    return flipTileImageVertically(image);
  };

  return {
    get tileWidth() {
      return innerProvider.tileWidth;
    },
    get tileHeight() {
      return innerProvider.tileHeight;
    },
    get maximumLevel() {
      return innerProvider.maximumLevel;
    },
    get minimumLevel() {
      return innerProvider.minimumLevel;
    },
    get tilingScheme() {
      return innerProvider.tilingScheme;
    },
    get rectangle() {
      return innerProvider.rectangle;
    },
    get tileDiscardPolicy() {
      return innerProvider.tileDiscardPolicy;
    },
    get errorEvent() {
      return innerProvider.errorEvent;
    },
    get ready() {
      return innerProvider.ready;
    },
    get readyPromise() {
      return innerProvider.readyPromise;
    },
    get credit() {
      return innerProvider.credit;
    },
    get hasAlphaChannel() {
      return true;
    },
    getTileCredits(x, y, level) {
      return innerProvider.getTileCredits?.(x, y, level);
    },
    requestImage(x, y, level, request) {
      const result = innerProvider.requestImage(x, y, level, request);
      if (!result) return result;
      if (typeof result.then === "function") {
        return result.then((image) =>
          image ? renderTile(image, level) : image,
        );
      }
      return renderTile(result, level);
    },
    pickFeatures(x, y, level, longitude, latitude) {
      if (typeof innerProvider.pickFeatures === "function") {
        return innerProvider.pickFeatures(x, y, level, longitude, latitude);
      }
      return undefined;
    },
  };
};

const loadRasterConfig = async () => {
  try {
    const res = await fetch("/geo/raster/index.json", { cache: "no-store" });
    if (!res.ok) {
      rasterConfig.value = null;
      addLog("未检测到 GeoTIFF 配置，跳过 TIF/DEM 接入", "warning");
      return;
    }
    const config = await res.json();
    rasterConfig.value = config;
    addLog("GeoTIFF 配置已加载", "success");
  } catch (e) {
    rasterConfig.value = null;
    addLog(`GeoTIFF 配置读取失败: ${e.message}`, "warning");
  }
};

const createTifImageryProvider = () => {
  const imagery = rasterConfig.value?.imagery;
  if (!imagery?.urlTemplate) return null;
  const versionTag = rasterConfig.value?.updatedAt || "1";
  const normalizedUrl = normalizePublicPath(imagery.urlTemplate);
  const baseUrl = normalizedUrl;
  const urlWithVersion = baseUrl.includes("?")
    ? `${baseUrl}&v=${encodeURIComponent(versionTag)}`
    : `${baseUrl}?v=${encodeURIComponent(versionTag)}`;

  const scheme =
    imagery.tilingScheme === "geographic"
      ? new Cesium.GeographicTilingScheme()
      : new Cesium.WebMercatorTilingScheme();

  const baseProvider = new Cesium.UrlTemplateImageryProvider({
    url: urlWithVersion,
    tilingScheme: scheme,
    minimumLevel: Number.isFinite(imagery.minimumLevel)
      ? imagery.minimumLevel
      : 0,
    maximumLevel: Number.isFinite(imagery.maximumLevel)
      ? imagery.maximumLevel
      : 18,
    rectangle: getRasterRectangle(imagery.bounds),
    credit: imagery.credit || "GeoTIFF",
  });

  const minLevel = Number.isFinite(imagery.minimumLevel)
    ? imagery.minimumLevel
    : 0;
  const maxLevel = Number.isFinite(imagery.maximumLevel)
    ? imagery.maximumLevel
    : 18;

  const renderMode = imagery.renderMode || "binary-mask";
  let provider = baseProvider;

  if (renderMode === "binary-mask") {
    provider = createBinaryMaskImageryProvider(baseProvider, {
      threshold: Number.isFinite(imagery.maskThreshold)
        ? imagery.maskThreshold
        : 0,
      color: hexToRgb(imagery.maskColor || "#00ff00"),
      invert: imagery.maskInvert === true,
      noDataValue: Number.isFinite(imagery.maskNoDataValue)
        ? imagery.maskNoDataValue
        : null,
      opacity: Number.isFinite(imagery.maskOpacity) ? imagery.maskOpacity : 255,
      smoothEdges: imagery.maskSmoothEdges !== false,
      edgeAlpha: Number.isFinite(imagery.maskEdgeAlpha)
        ? imagery.maskEdgeAlpha
        : 180,
    });
  }

  // 仅对最小和次小两个层级做上下翻转，避免影响其它缩放层级。
  const flipLevels = [minLevel, minLevel + 1].filter(
    (level) => level <= maxLevel,
  );
  provider = createSelectiveVerticalFlipImageryProvider(provider, {
    levels: flipLevels,
  });

  return provider;
};

const cancelTifImageryTransition = () => {
  if (tifImageryTransitionFrame !== null) {
    cancelAnimationFrame(tifImageryTransitionFrame);
    tifImageryTransitionFrame = null;
  }
};

const transitionTifImageryAlpha = (
  layer,
  targetAlpha,
  { duration = 900, onComplete } = {},
) => {
  cancelTifImageryTransition();

  const startAlpha = layer.alpha;
  const startedAt = performance.now();
  const safeDuration = Math.max(0, duration);

  const finish = () => {
    layer.alpha = targetAlpha;
    tifImageryTransitionFrame = null;
    onComplete?.();
  };

  if (safeDuration === 0 || startAlpha === targetAlpha) {
    finish();
    return;
  }

  const animate = (now) => {
    if (!viewer || viewer.isDestroyed() || layer !== tifImageryLayer) {
      tifImageryTransitionFrame = null;
      return;
    }

    const progress = Math.min(1, (now - startedAt) / safeDuration);
    const easedProgress = 1 - Math.pow(1 - progress, 3);
    layer.alpha = startAlpha + (targetAlpha - startAlpha) * easedProgress;

    if (progress < 1) {
      tifImageryTransitionFrame = requestAnimationFrame(animate);
    } else {
      finish();
    }
  };

  tifImageryTransitionFrame = requestAnimationFrame(animate);
};

const removeTifImageryLayer = ({ animated = true, duration = 420 } = {}) => {
  const layer = tifImageryLayer;
  if (!viewer || !layer) return;

  const removeLayer = () => {
    if (!viewer || viewer.isDestroyed() || layer !== tifImageryLayer) return;
    viewer.imageryLayers.remove(layer, true);
    tifImageryLayer = null;
  };

  if (animated) {
    transitionTifImageryAlpha(layer, 0, {
      duration,
      onComplete: removeLayer,
    });
  } else {
    cancelTifImageryTransition();
    removeLayer();
  }
};

const mountTifImageryLayer = ({
  flyToBounds = false,
  reason = "加载",
  transitionDuration = null,
} = {}) => {
  if (!viewer || !rasterImageryReady.value) return false;

  // 快速重复开关时，先清理仍在淡出中的旧图层，避免留下不可控的叠加层。
  if (tifImageryLayer) {
    removeTifImageryLayer({ animated: false });
  }

  const provider = createTifImageryProvider();
  if (!provider) return false;

  tifImageryLayer = viewer.imageryLayers.addImageryProvider(provider);
  tifImageryLayer.show = true;

  const isBinaryMask =
    (rasterConfig.value?.imagery?.renderMode || "binary-mask") ===
    "binary-mask";

  const targetAlpha = isBinaryMask
    ? 1
    : Number(rasterConfig.value?.imagery?.alpha) > 0
      ? Number(rasterConfig.value?.imagery?.alpha)
      : 0.8;
  tifImageryLayer.alpha = 0;

  if (isBinaryMask) {
    tifImageryLayer.minificationFilter =
      Cesium.TextureMinificationFilter.LINEAR;
    tifImageryLayer.magnificationFilter =
      Cesium.TextureMagnificationFilter.LINEAR;
  }

  if (flyToBounds && rasterConfig.value?.imagery?.bounds) {
    flyToRasterBounds(rasterConfig.value.imagery.bounds);
  }

  transitionTifImageryAlpha(tifImageryLayer, targetAlpha, {
    duration:
      transitionDuration ??
      (Number.isFinite(rasterConfig.value?.imagery?.transitionDuration)
        ? rasterConfig.value.imagery.transitionDuration
        : 900),
  });

  addLog(`TIF 影像已${reason}`, "success");
  return true;
};

const toggleTifImagery = () => {
  if (!viewer || !rasterImageryReady.value) return;

  if (tifImageryEnabled.value) {
    removeTifImageryLayer();
    tifImageryEnabled.value = false;
    addLog("TIF 影像已关闭");
    return;
  }

  try {
    const mounted = mountTifImageryLayer({ flyToBounds: true, reason: "加载" });
    if (!mounted) return;
    tifImageryEnabled.value = true;
    if ((rasterConfig.value?.imagery?.minimumLevel || 0) > 0) {
      addLog(
        `当前瓦片最小层级为 ${rasterConfig.value.imagery.minimumLevel}，已自动定位到数据范围`,
        "info",
      );
    }
  } catch (e) {
    addLog(`TIF 影像加载失败: ${e.message}`, "warning");
  }
};

const getDefaultTerrainProvider = () =>
  worldTerrainProvider || fallbackTerrainProvider;

const toggleLocalDem = async () => {
  if (!viewer || !localDemReady.value) return;

  if (localDemEnabled.value) {
    viewer.terrainProvider = getDefaultTerrainProvider();
    localDemEnabled.value = false;
    addLog("已切回默认地形");
    return;
  }

  try {
    if (!localTerrainProvider) {
      localTerrainProvider = await Cesium.CesiumTerrainProvider.fromUrl(
        normalizePublicPath(rasterConfig.value.terrain.url),
      );
    }
    viewer.terrainProvider = localTerrainProvider;
    localDemEnabled.value = true;
    addLog("本地 DEM 地形已启用", "success");
  } catch (e) {
    localTerrainProvider = null;
    addLog(`本地 DEM 加载失败: ${e.message}`, "warning");
  }
};

const addChineseLabelLayer = () => {
  if (!viewer || !tiandituToken) return;
  try {
    basemapLabelLayer = viewer.imageryLayers.addImageryProvider(
      createTiandituImageryProvider("cia_w"),
    );
    basemapLabelLayer.alpha = 0.95;
    basemapLabelLayer.show = showBasemap.value;
    addLog("天地图中文注记图层已加载", "success");
  } catch (e) {
    basemapLabelLayer = null;
    addLog(`中文注记图层加载失败: ${e.message}`, "warning");
  }
};

const clearCityGroundEffect = () => {
  while (cityGroundEntities.length > 0) {
    const entity = cityGroundEntities.pop();
    try {
      viewer?.entities.remove(entity);
    } catch (e) {}
  }
};

const clearBuildingTileset = () => {
  clearCityGroundEffect();
  if (!viewer || !activeBuildingTileset) return;

  const tilesetToRemove = activeBuildingTileset;
  activeBuildingTileset = null;

  try {
    // 先隐藏，避免当前渲染帧继续访问该对象
    tilesetToRemove.show = false;
  } catch (e) {}

  const removeOnNextFrame = () => {
    if (!viewer) return;
    try {
      viewer.scene.postRender.removeEventListener(removeOnNextFrame);
    } catch (e) {}
    try {
      viewer.scene.primitives.remove(tilesetToRemove);
    } catch (e) {}
  };

  try {
    viewer.scene.postRender.addEventListener(removeOnNextFrame);
  } catch (e) {}
};

const applyBuildingSourceVisual = (source) => {
  if (!viewer) return;

  if (!showBasemap.value) {
    viewer.scene.skyAtmosphere.show = false;
    viewer.scene.skyBox.show = false;
    viewer.scene.sun.show = false;
    viewer.scene.moon.show = false;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#000000");
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#000000");
    return;
  }

  if (source === "local") {
    viewer.scene.skyAtmosphere.show = false;
    viewer.scene.skyBox.show = false;
    viewer.scene.sun.show = false;
    viewer.scene.moon.show = false;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#888888");
  } else {
    viewer.scene.skyAtmosphere.show = true;
    viewer.scene.skyBox.show = true;
    viewer.scene.sun.show = true;
    viewer.scene.moon.show = true;
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#020816");
  }
};

const loadBuildingSource = async (
  source,
  { flyTo = false, fallbackToOsm = false } = {},
) => {
  if (!viewer) return false;

  const previousSource = selectedBuildingSource.value;
  clearBuildingTileset();

  try {
    if (source === "local") {
      const localTileset = await Cesium.Cesium3DTileset.fromUrl(
        "/tileset/tileset.json",
        { maximumScreenSpaceError: 2 },
      );
      viewer.scene.primitives.add(localTileset);
      activeBuildingTileset = localTileset;
      addCityGroundEffect();
      applyBuildingSourceVisual("local");

      if (flyTo) {
        await viewer.flyTo(localTileset, {
          duration: 2,
        });
      }

      selectedBuildingSource.value = "local";
      addLog("本地 3DTiles 建筑已加载", "success");
      return true;
    }

    if (source === "google") {
      if (!googleApiKeyReady) {
        throw new Error("未配置 VITE_GOOGLE_MAPS_API_KEY");
      }

      Cesium.GoogleMaps.defaultApiKey = googleMapsApiKey;
      const googleTileset = await Cesium.createGooglePhotorealistic3DTileset();
      viewer.scene.primitives.add(googleTileset);
      activeBuildingTileset = googleTileset;
      applyBuildingSourceVisual("google");

      if (flyTo) {
        await viewer.flyTo(googleTileset, {
          duration: 2,
        });
      }

      selectedBuildingSource.value = "google";
      addLog("Google Photorealistic 3D 建筑已加载", "success");
      return true;
    }

    const osmTileset = await Cesium.createOsmBuildingsAsync();
    viewer.scene.primitives.add(osmTileset);
    osmTileset.maximumScreenSpaceError = 8;
    osmTileset.style = new Cesium.Cesium3DTileStyle({
      color: {
        conditions: [
          [
            "${feature['cesium#estimatedHeight']} > 200",
            "color('#ffffff', 1.0)",
          ],
          [
            "${feature['cesium#estimatedHeight']} > 100",
            "color('#e0e0e0', 1.0)",
          ],
          [
            "${feature['cesium#estimatedHeight']} > 50",
            "color('#c8c8c8', 1.0)",
          ],
          [
            "${feature['cesium#estimatedHeight']} > 20",
            "color('#b0b0b0', 1.0)",
          ],
          ["true", "color('#a0a0a0', 1.0)"],
        ],
      },
    });

    activeBuildingTileset = osmTileset;
    applyBuildingSourceVisual("osm");

    if (flyTo) {
      await viewer.flyTo(osmTileset, {
        duration: 2,
      });
    }

    selectedBuildingSource.value = "osm";
    addLog("OSM 建筑已加载", "success");
    return true;
  } catch (e) {
    addLog(`建筑源 ${source} 加载失败: ${e.message}`, "warning");

    if (fallbackToOsm && source !== "osm") {
      addLog("回退到 OSM 建筑", "warning");
      return loadBuildingSource("osm", {
        flyTo,
        fallbackToOsm: false,
      });
    }

    selectedBuildingSource.value = previousSource;
    return false;
  }
};

const onBuildingSourceChange = async () => {
  if (!viewer) return;
  await loadBuildingSource(selectedBuildingSource.value, {
    flyTo: false,
    fallbackToOsm: true,
  });
};

// 初始化 Cesium 视图
const initCesium = async () => {
  try {
    addLog("开始初始化 Cesium...");
    addLog(`Cesium 版本: ${Cesium.VERSION}`);
    addLog(
      `Token 状态: ${Cesium.Ion.defaultAccessToken ? "已设置" : "未设置"}`,
    );

    // 使用 World Terrain，OSM 建筑底部高度基于真实地形，必须两者匹配
    addLog("加载世界地形...");
    let terrainProvider;
    fallbackTerrainProvider = new Cesium.EllipsoidTerrainProvider();
    worldTerrainProvider = null;
    try {
      worldTerrainProvider = await Cesium.createWorldTerrainAsync({
        requestVertexNormals: true,
      });
      terrainProvider = worldTerrainProvider;
      addLog("世界地形加载成功", "success");
    } catch (e) {
      terrainProvider = fallbackTerrainProvider;
      addLog("地形加载失败，使用椭球体", "warning");
    }

    addLog("创建 Cesium Viewer...");
    viewer = new Cesium.Viewer(cesiumContainer.value, {
      terrainProvider,
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      infoBox: false,
      // 申请高性能 GPU（独显优先）
      contextOptions: {
        webgl: {
          powerPreference: "high-performance",
          antialias: false,
          preserveDrawingBuffer: false,
        },
      },
      requestRenderMode: false,
      useBrowserRecommendedResolution: false,
      selectionIndicator: false,
      shouldAnimate: true,
    });

    addLog("Cesium Viewer 创建成功！", "success");

    // 替换默认影像为高清底图并叠加中文注记，失败时回退到 ArcGIS
    viewer.imageryLayers.removeAll();
    basemapLayer = null;
    basemapLabelLayer = null;
    try {
      const imageryProvider = await Cesium.createWorldImageryAsync({
        style: tiandituToken
          ? Cesium.IonWorldImageryStyle.AERIAL
          : Cesium.IonWorldImageryStyle.AERIAL_WITH_LABELS,
      });
      basemapLayer = viewer.imageryLayers.addImageryProvider(imageryProvider);
      basemapLayer.show = showBasemap.value;
      addLog("Cesium Ion 高清影像底图已加载", "success");
      if (tiandituToken) {
        addChineseLabelLayer();
      } else {
        addLog(
          "未配置 VITE_TIANDITU_TOKEN，使用 Ion 默认注记以保证与模型对齐",
          "warning",
        );
      }
    } catch (imageryError) {
      addLog(
        `Ion 影像加载失败 (${imageryError.message})，回退 ArcGIS`,
        "warning",
      );
      const arcgisProvider =
        await Cesium.ArcGisMapServerImageryProvider.fromUrl(
          "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer",
        );
      basemapLayer = viewer.imageryLayers.addImageryProvider(arcgisProvider);
      basemapLayer.show = showBasemap.value;
      addLog("ArcGIS 高清影像底图已加载", "success");
      if (tiandituToken) {
        addChineseLabelLayer();
      }
    }

    // 场景配置
    viewer.scene.globe.enableLighting = false;
    // 强制地形加载高精度瓦片，确保与建筑底部高度匹配
    viewer.scene.globe.maximumScreenSpaceError = 1.0;
    viewer.scene.globe.tileCacheSize = 1000;
    // 启用深度测试：让地形遮挡低于地面的建筑部分，消除视觉悬浮
    viewer.scene.globe.depthTestAgainstTerrain = true;
    // 避免在资源切换时触发 translucent depth 相关的销毁引用错误
    viewer.scene.pickTranslucentDepth = false;
    viewer.scene.postProcessStages.fxaa.enabled = true;

    addLog("设置相机视角到武汉");
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(114.3055, 30.5928, 50000),
      orientation: {
        heading: Cesium.Math.toRadians(0),
        pitch: Cesium.Math.toRadians(-45),
        roll: 0.0,
      },
    });
    addLog("相机视角设置完成", "success");

    await loadBuildingSource(selectedBuildingSource.value, {
      flyTo: true,
      fallbackToOsm: true,
    });

    await loadRasterConfig();

    if (rasterConfig.value?.imagery?.enabledByDefault) {
      toggleTifImagery();
    }
    if (rasterConfig.value?.terrain?.enabledByDefault) {
      await toggleLocalDem();
    }

    // 设置鼠标事件监听
    addLog("设置鼠标事件监听");
    setupMouseHandler();

    isLoading.value = false;
    addLog("🎉 Cesium 初始化完成！", "success");

    // 默认进入运行监测：初始化完成后自动开始监测
    if (mode.value === "demo") {
      startDemo({ cinematic: false });
    }
  } catch (error) {
    addLog(`❌ Cesium 初始化失败: ${error.message}`, "error");
    console.error("完整错误信息:", error);
    loadingError.value = `地图初始化失败: ${error.message}`;
    isLoading.value = false;

    // 如果还是失败，尝试最基础的配置
    if (!viewer) {
      try {
        addLog("尝试使用最基础配置初始化...", "warning");
        viewer = new Cesium.Viewer(cesiumContainer.value, {
          animation: false,
          timeline: false,
          baseLayerPicker: false,
          geocoder: false,
          homeButton: false,
          sceneModePicker: false,
          navigationHelpButton: false,
          fullscreenButton: false,
          infoBox: false,
          selectionIndicator: false,
        });

        viewer.camera.setView({
          destination: Cesium.Cartesian3.fromDegrees(114.3055, 30.5928, 50000),
        });

        setupMouseHandler();
        loadingError.value = null;
        addLog("基础配置初始化成功！", "success");
      } catch (fallbackError) {
        addLog(`基础配置初始化也失败: ${fallbackError.message}`, "error");
        console.error("基础配置初始化也失败:", fallbackError);
      }
    }
  }
};

// 城市地面效果（用于本地3DTiles模式）
const addCityGroundEffect = () => {
  // 模型中心（从tileset.json的transform推算）
  const cx = 114.38;
  const cy = 30.42;
  // 地面覆盖范围（度）
  const range = 0.7;
  // 网格间距（度），约1km
  const step = 0.01;

  // ① 主网格线（细线）
  const gridMat = new Cesium.PolylineMaterialAppearance();
  const gridColor = Cesium.Color.fromCssColorString("#2980b9").withAlpha(0.75);

  for (let lon = cx - range; lon <= cx + range + 0.001; lon += step) {
    const snapped = Math.round(lon / step) * step;
    const gridEntity = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          snapped,
          cy - range,
          1,
          snapped,
          cy + range,
          1,
        ]),
        width: 1.5,
        material: gridColor,
        clampToGround: false,
      },
    });
    cityGroundEntities.push(gridEntity);
  }
  for (let lat = cy - range; lat <= cy + range + 0.001; lat += step) {
    const snapped = Math.round(lat / step) * step;
    const gridEntity = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          cx - range,
          snapped,
          1,
          cx + range,
          snapped,
          1,
        ]),
        width: 1.5,
        material: gridColor,
        clampToGround: false,
      },
    });
    cityGroundEntities.push(gridEntity);
  }

  // ③ 粗网格线（每10格一条高亮线）
  const majorStep = step * 10;
  const majorColor = Cesium.Color.fromCssColorString("#1a6faa").withAlpha(0.95);

  for (let lon = cx - range; lon <= cx + range + 0.001; lon += majorStep) {
    const snapped = Math.round(lon / majorStep) * majorStep;
    const majorGridEntity = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          snapped,
          cy - range,
          2,
          snapped,
          cy + range,
          2,
        ]),
        width: 3,
        material: majorColor,
        clampToGround: false,
      },
    });
    cityGroundEntities.push(majorGridEntity);
  }
  for (let lat = cy - range; lat <= cy + range + 0.001; lat += majorStep) {
    const snapped = Math.round(lat / majorStep) * majorStep;
    const majorGridEntity = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          cx - range,
          snapped,
          2,
          cx + range,
          snapped,
          2,
        ]),
        width: 3,
        material: majorColor,
        clampToGround: false,
      },
    });
    cityGroundEntities.push(majorGridEntity);
  }

  // ④ 边缘渐变光晕（四条外框发光线）
  const glowColor = Cesium.Color.fromCssColorString("#00aaff").withAlpha(0.8);
  const bounds = [
    [cx - range, cy - range, cx + range, cy - range], // 南
    [cx - range, cy + range, cx + range, cy + range], // 北
    [cx - range, cy - range, cx - range, cy + range], // 西
    [cx + range, cy - range, cx + range, cy + range], // 东
  ];
  for (const [x1, y1, x2, y2] of bounds) {
    const glowEntity = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          x1,
          y1,
          2,
          x2,
          y2,
          2,
        ]),
        width: 5,
        material: new Cesium.PolylineGlowMaterialProperty({
          glowPower: 0.5,
          color: glowColor,
        }),
        clampToGround: false,
      },
    });
    cityGroundEntities.push(glowEntity);
  }
};

// 加载预设航路图层（hanyang2 数据）
const loadRouteLayers = async ({ visible = true, sequenceId = null } = {}) => {
  try {
    addLog("加载预设航路图层...");
    demoRouteCount.value = 0;
    demoRouteDistanceKm.value = 0;
    const res = await fetch("/geo/routes/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const index = await res.json();
    if (sequenceId !== null && sequenceId !== demoSequenceId) return;
    routeLayersIndex.value = index.layers || [];
    showRouteLayers.value = visible;

    let totalFeatures = 0;

    for (const layer of routeLayersIndex.value) {
      if (sequenceId !== null && sequenceId !== demoSequenceId) return;
      routeLayersVisible.value[layer.name] = visible;
      routeLayerEntities[layer.name] = [];
      demoRoutePositions[layer.name] = [];

      try {
        const dataRes = await fetch(`/geo/routes/${layer.file}`);
        const geojson = await dataRes.json();
        if (sequenceId !== null && sequenceId !== demoSequenceId) return;

        const color = Cesium.Color.fromCssColorString(layer.color);
        const height = layer.height || 100;

        const addLine = (coordsArr) => {
          const degreesArray = [];
          const posArray = [];
          for (const c of coordsArr) {
            degreesArray.push(c[0], c[1], height);
            posArray.push(Cesium.Cartesian3.fromDegrees(c[0], c[1], height));
          }

          const entity = viewer.entities.add({
            show: visible,
            polyline: {
              positions:
                Cesium.Cartesian3.fromDegreesArrayHeights(degreesArray),
              width: layer.type === "main" ? 6 : 4,
              material: new Cesium.PolylineGlowMaterialProperty({
                glowPower: layer.type === "main" ? 0.25 : 0.15,
                color: color.withAlpha(0.85),
              }),
              clampToGround: false,
            },
          });
          entity._routeLayer = layer.name;
          routeLayerEntities[layer.name].push(entity);
          if (posArray.length >= 2) {
            demoRoutePositions[layer.name].push(posArray);
          }
          totalFeatures++;
          demoRouteDistanceKm.value += calcLineDistanceKm(coordsArr, height);
        };

        for (const feature of geojson.features) {
          if (!feature.geometry || !feature.geometry.coordinates) continue;
          const coords = feature.geometry.coordinates;

          if (feature.geometry.type === "LineString") {
            addLine(coords);
          }
          if (feature.geometry.type === "MultiLineString") {
            for (const line of coords) {
              addLine(line);
            }
          }
        }
      } catch (e) {
        addLog(`图层 ${layer.label} 加载失败: ${e.message}`, "warning");
      }
    }

    addLog(
      `航路图层加载完成: ${routeLayersIndex.value.length} 层, ${totalFeatures} 条航路`,
      "success",
    );
    demoRouteCount.value = totalFeatures;
  } catch (e) {
    addLog(`航路图层索引加载失败: ${e.message}`, "warning");
  }
};

// 切换单个航路图层可见性
const toggleRouteLayer = (layerName) => {
  const visible = !routeLayersVisible.value[layerName];
  routeLayersVisible.value[layerName] = visible;
  const entities = routeLayerEntities[layerName] || [];
  entities.forEach((e) => (e.show = visible));
};

// 切换底图显示
const toggleBasemap = () => {
  showBasemap.value = !showBasemap.value;
  if (basemapLayer) {
    basemapLayer.show = showBasemap.value;
  }
  if (basemapLabelLayer) {
    basemapLabelLayer.show = showBasemap.value;
  }
  // 保持 globe 可见，避免关闭底图时把 TIF 影像一起隐藏。
  if (viewer) {
    viewer.scene.globe.show = true;
  }
  applyBuildingSourceVisual(selectedBuildingSource.value);
};

// 切换所有航路图层
const toggleAllRouteLayers = () => {
  showRouteLayers.value = !showRouteLayers.value;
  for (const layer of routeLayersIndex.value) {
    routeLayersVisible.value[layer.name] = showRouteLayers.value;
    const entities = routeLayerEntities[layer.name] || [];
    entities.forEach((e) => (e.show = showRouteLayers.value));
  }
};

// 设置鼠标事件
const setupMouseHandler = () => {
  handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

  // 左键点击事件（规划模式）
  handler.setInputAction((click) => {
    if (mode.value === "planning") {
      handlePlanningClick(click);
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // 右键点击事件（删除单条航线或取消当前规划）
  handler.setInputAction((click) => {
    if (mode.value === "planning") {
      handleRightClick(click);
    }
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
};

// 处理右键点击
const handleRightClick = (click) => {
  const pickedObject = viewer.scene.pick(click.position);

  if (Cesium.defined(pickedObject) && Cesium.defined(pickedObject.id)) {
    const entity = pickedObject.id;
    // 查找该实体属于哪条航线
    const routeIndex = entity._routeIndex;

    if (routeIndex !== undefined && routeIndex !== null) {
      removeRouteByIndex(routeIndex);
      return;
    }
  }

  // 如果没有点击到航线实体，取消当前正在规划的航线
  if (currentRoutePoints.value.length > 0) {
    // 删除当前正在规划的标记点
    const lastRoute = entities.routes[entities.routes.length - 1];
    if (lastRoute && !lastRoute.route) {
      lastRoute.markers.forEach((m) => viewer.entities.remove(m));
      entities.routes.pop();
    }
    currentRoutePoints.value = [];
    addLog("已取消当前规划", "warning");
  }
};

// 删除指定索引的航线
const removeRouteByIndex = (routeIndex) => {
  const route = entities.routes[routeIndex];
  if (!route) return;

  // 清除定时器
  if (route.autoDeleteTimer) {
    clearTimeout(route.autoDeleteTimer);
  }

  // 移除所有实体
  if (route.markers) {
    route.markers.forEach((m) => {
      try {
        viewer.entities.remove(m);
      } catch (e) {}
    });
  }
  if (route.route) {
    try {
      viewer.entities.remove(route.route);
    } catch (e) {}
  }
  if (route.drone) {
    try {
      viewer.entities.remove(route.drone);
    } catch (e) {}
    const idx = entities.flyingDrones.indexOf(route.drone);
    if (idx > -1) entities.flyingDrones.splice(idx, 1);
  }

  // 标记为已删除（保持索引稳定，不用splice）
  route.deleted = true;

  // 从UI列表中移除
  const uiIndex = allRoutes.value.findIndex((r) => r.id === routeIndex + 1);
  if (uiIndex > -1) {
    allRoutes.value.splice(uiIndex, 1);
  }

  addLog(`已删除航线 ${routeIndex + 1}`, "warning");
};

// 处理规划模式的点击（支持3D拾取，兼容无底图模式）
const handlePlanningClick = (click) => {
  let cartesian;

  // 先判断点击的是否是 3DTiles 建筑表面
  const picked = viewer.scene.pick(click.position);
  const isBuilding =
    Cesium.defined(picked) &&
    (picked instanceof Cesium.Cesium3DTileFeature ||
      (picked.primitive && picked.primitive instanceof Cesium.Cesium3DTileset));

  if (isBuilding) {
    // 点击到建筑：使用 pickPosition 获取真实表面位置
    cartesian = viewer.scene.pickPosition(click.position);
  }

  // 点击地面或空白：使用地形高度采样
  if (!cartesian || !Cesium.defined(cartesian)) {
    const ray = viewer.camera.getPickRay(click.position);
    // 有地形时从地形表面拾取
    if (viewer.scene.globe.show) {
      cartesian = viewer.scene.globe.pick(ray, viewer.scene);
    }
    // 地球隐藏（本地3DTiles模式）：用椭球体拾取后修正高度
    if (!cartesian || !Cesium.defined(cartesian)) {
      cartesian = viewer.camera.pickEllipsoid(
        click.position,
        viewer.scene.globe.ellipsoid,
      );
      if (cartesian && Cesium.defined(cartesian)) {
        // 将落地点高度修正到地面（采样地形高度）
        const carto = Cesium.Cartographic.fromCartesian(cartesian);
        Cesium.sampleTerrainMostDetailed(viewer.terrainProvider, [carto]).then(
          ([sampled]) => {
            // 异步修正：重新计算 cartesian 用地形高度
            const corrected = Cesium.Cartesian3.fromRadians(
              sampled.longitude,
              sampled.latitude,
              sampled.height ?? 0,
            );
            finalizePlanningPoint(corrected);
          },
        );
        return; // 等待异步完成
      }
    }
  }

  if (cartesian && Cesium.defined(cartesian)) {
    finalizePlanningPoint(cartesian);
  }
};

// 确认规划点（同步/异步共用）
const finalizePlanningPoint = (cartesian) => {
  const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
  const longitude = Cesium.Math.toDegrees(cartographic.longitude);
  const latitude = Cesium.Math.toDegrees(cartographic.latitude);
  const height = cartographic.height;

  // 添加点到当前航线
  currentRoutePoints.value.push({ longitude, latitude, height });

  const pointIndex = currentRoutePoints.value.length;
  const label =
    pointIndex === 1
      ? "起点"
      : pointIndex === 2
        ? "终点"
        : `途径点${pointIndex - 2}`;

  addMarker(longitude, latitude, height, label);

  // 如果有两个点，生成航线
  if (currentRoutePoints.value.length === 2) {
    generateRoute();
  }
};

// 添加标记点（支持高度）
const addMarker = (lon, lat, height, label) => {
  const color = label.includes("起点")
    ? Cesium.Color.GREEN
    : label.includes("终点")
      ? Cesium.Color.RED
      : Cesium.Color.YELLOW;

  const entity = viewer.entities.add({
    position: Cesium.Cartesian3.fromDegrees(lon, lat, height || 0),
    point: {
      pixelSize: 15,
      color: color,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      heightReference: Cesium.HeightReference.NONE, // 使用绝对高度
    },
    label: {
      text: label,
      font: "14pt sans-serif",
      fillColor: Cesium.Color.WHITE,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -20),
    },
  });

  // 确保当前航线存在
  if (
    entities.routes.length === 0 ||
    entities.routes[entities.routes.length - 1].route
  ) {
    entities.routes.push({
      markers: [],
      route: null,
      drone: null,
      deleted: false,
    });
  }

  const routeIdx = entities.routes.length - 1;
  entity._routeIndex = routeIdx; // 绑定航线索引

  const currentRoute = entities.routes[routeIdx];
  currentRoute.markers.push(entity);
};

// 生成航路
const generateRoute = () => {
  const start = currentRoutePoints.value[0];
  const end = currentRoutePoints.value[1];

  // 计算距离
  const startPos = Cesium.Cartesian3.fromDegrees(
    start.longitude,
    start.latitude,
    start.height || 0,
  );
  const endPos = Cesium.Cartesian3.fromDegrees(
    end.longitude,
    end.latitude,
    end.height || 0,
  );
  const distance = Cesium.Cartesian3.distance(startPos, endPos) / 1000;

  // 生成航路点（平滑插值）
  const positions = [];
  const steps = 100;

  // 计算合适的飞行高度（起点和终点高度的平均值加上一定偏移）
  const avgHeight = ((start.height || 0) + (end.height || 0)) / 2;
  const flyHeight = Math.max(avgHeight + 50, 100); // 至少飞行在100米高度

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lon = start.longitude + (end.longitude - start.longitude) * t;
    const lat = start.latitude + (end.latitude - start.latitude) * t;

    // 平滑的高度曲线（起飞、巡航、降落）
    let height;
    if (t < 0.2) {
      // 起飞阶段
      height = start.height + (flyHeight - start.height) * (t / 0.2);
    } else if (t > 0.8) {
      // 降落阶段
      height = flyHeight - (flyHeight - end.height) * ((t - 0.8) / 0.2);
    } else {
      // 巡航阶段（添加轻微波动模拟真实飞行）
      height = flyHeight + Math.sin(t * Math.PI * 4) * 10;
    }

    positions.push(Cesium.Cartesian3.fromDegrees(lon, lat, height));
  }

  // 生成随机颜色
  const routeColors = [
    Cesium.Color.CYAN,
    Cesium.Color.YELLOW,
    Cesium.Color.MAGENTA,
    Cesium.Color.LIME,
    Cesium.Color.ORANGE,
  ];
  const routeColor = routeColors[entities.routes.length % routeColors.length];

  const routeIdx = entities.routes.length - 1;

  // 绘制航路
  const routeEntity = viewer.entities.add({
    polyline: {
      positions: positions,
      width: 4,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.2,
        color: routeColor,
      }),
      clampToGround: false,
    },
  });
  routeEntity._routeIndex = routeIdx;

  // 创建无人机实体并开始飞行动画
  const droneEntity = createDroneOnRoute(positions, routeColor, routeIdx);

  // 保存当前航线
  const currentRoute = entities.routes[routeIdx];
  currentRoute.route = routeEntity;
  currentRoute.drone = droneEntity;
  currentRoute.positions = positions;
  currentRoute.distance = distance;
  currentRoute.points = [...currentRoutePoints.value];

  // 保存到已完成航线列表
  allRoutes.value.push({
    id: routeIdx + 1,
    start: { ...start },
    end: { ...end },
    distance: distance.toFixed(2),
    positions: positions,
  });

  // 清空当前航线点，准备下一条
  currentRoutePoints.value = [];

  addLog(
    `✈️ 航线 ${routeIdx + 1} 已生成，距离 ${distance.toFixed(2)} km`,
    "success",
  );
};

// 无人机朝向：沿速度方向飞行，并校正机头方向。
// CesiumDrone 模型机头在局部 -Y 轴，而 VelocityOrientationProperty 让 +X 对齐速度，
// 因此需绕 Z 轴转 +90° 把机头（-Y）转到 +X（前进方向）。
const makeDroneOrientation = (positionProperty) => {
  const velocityOrientation = new Cesium.VelocityOrientationProperty(
    positionProperty,
  );
  const noseCorrection = Cesium.Quaternion.fromAxisAngle(
    Cesium.Cartesian3.UNIT_Z,
    Cesium.Math.PI_OVER_TWO,
    new Cesium.Quaternion(),
  );
  return new Cesium.CallbackProperty((time, result) => {
    const base = velocityOrientation.getValue(time, new Cesium.Quaternion());
    if (!Cesium.defined(base)) return undefined;
    return Cesium.Quaternion.multiply(base, noseCorrection, result);
  }, false);
};

// 创建沿航线飞行的无人机
const createDroneOnRoute = (positions, color, routeIdx) => {
  const totalTime = 30; // 飞行总时间（秒）
  const startTime = viewer.clock.currentTime.clone();
  const stopTime = Cesium.JulianDate.addSeconds(
    startTime,
    totalTime,
    new Cesium.JulianDate(),
  );

  // 创建位置属性（时间-位置插值）
  const positionProperty = new Cesium.SampledPositionProperty();

  for (let i = 0; i < positions.length; i++) {
    const time = Cesium.JulianDate.addSeconds(
      startTime,
      (totalTime * i) / (positions.length - 1),
      new Cesium.JulianDate(),
    );
    positionProperty.addSample(time, positions[i]);
  }

  // 设置插值方式为线性
  positionProperty.setInterpolationOptions({
    interpolationDegree: 1,
    interpolationAlgorithm: Cesium.LinearApproximation,
  });

  // 创建无人机实体（使用发光点）
  const droneEntity = viewer.entities.add({
    position: positionProperty,

    // 使用 3D 无人机模型表示无人机
    model: {
      uri: "/models/CesiumDrone.glb",
      scale: 0.7,
      minimumPixelSize: 64,
      color: color,
      colorBlendMode: Cesium.ColorBlendMode.REPLACE,
      orientation: makeDroneOrientation(positionProperty),
      distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 200000),
    },

    // 标签
    label: {
      text: `UAV-${routeIdx + 1}`,
      font: "12pt sans-serif",
      fillColor: Cesium.Color.WHITE,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -16),
      scaleByDistance: new Cesium.NearFarScalar(500, 1.0, 50000, 0.4),
    },

    // 飞行轨迹
    path: {
      resolution: 1,
      material: color.withAlpha(0.4),
      width: 2,
      leadTime: 0,
      trailTime: 8,
    },
  });

  droneEntity._routeIndex = routeIdx;

  // 确保时钟范围覆盖所有航线
  if (!viewer.clock.shouldAnimate) {
    viewer.clock.startTime = startTime.clone();
    viewer.clock.currentTime = startTime.clone();
  }
  // 扩展stopTime以覆盖最新的航线
  viewer.clock.stopTime = Cesium.JulianDate.addSeconds(
    stopTime,
    3600,
    new Cesium.JulianDate(),
  );
  viewer.clock.clockRange = Cesium.ClockRange.UNBOUNDED;
  viewer.clock.multiplier = 1;
  viewer.clock.shouldAnimate = true;

  entities.flyingDrones.push(droneEntity);

  // 设置到达终点后15秒自动删除
  const autoDeleteDelay = (totalTime + 15) * 1000; // 飞行时间 + 15秒保留
  const autoDeleteTimer = setTimeout(() => {
    const route = entities.routes[routeIdx];
    if (route && !route.deleted) {
      addLog(`航线 ${routeIdx + 1} 已到达终点，自动清除`, "info");
      removeRouteByIndex(routeIdx);
    }
  }, autoDeleteDelay);

  // 保存定时器引用以便清除时取消
  const route = entities.routes[routeIdx];
  if (route) {
    route.autoDeleteTimer = autoDeleteTimer;
  }

  return droneEntity;
};

// 清除所有航路
const clearRoute = () => {
  entities.routes.forEach((route, idx) => {
    if (route.deleted) return;
    if (route.autoDeleteTimer) clearTimeout(route.autoDeleteTimer);
    if (route.markers) {
      route.markers.forEach((m) => {
        try {
          viewer.entities.remove(m);
        } catch (e) {}
      });
    }
    if (route.route) {
      try {
        viewer.entities.remove(route.route);
      } catch (e) {}
    }
    if (route.drone) {
      try {
        viewer.entities.remove(route.drone);
      } catch (e) {}
    }
  });

  entities.routes = [];
  entities.flyingDrones = [];
  allRoutes.value = [];
  currentRoutePoints.value = [];

  viewer.clock.shouldAnimate = false;

  addLog("已清除所有航线", "warning");
};

const flyToRaceArea = () => {
  if (!viewer) return;
  const center = Cesium.Cartesian3.fromDegrees(114.24, 30.54, 0);
  viewer.camera.flyToBoundingSphere(new Cesium.BoundingSphere(center, 15000), {
    offset: new Cesium.HeadingPitchRange(
      Cesium.Math.toRadians(12),
      Cesium.Math.toRadians(-42),
      26000,
    ),
    duration: 2,
  });
};

const waitUntilDemoResumed = (sequenceId) =>
  new Promise((resolve) => {
    const check = () => {
      if (mode.value !== "demo" || sequenceId !== demoSequenceId) {
        resolve(false);
      } else if (!demoPaused.value) {
        resolve(true);
      } else {
        setTimeout(check, 50);
      }
    };
    check();
  });

const waitForDemo = (milliseconds, sequenceId) =>
  new Promise((resolve) => {
    let remaining = milliseconds;
    let previousTime = performance.now();
    const check = () => {
      if (mode.value !== "demo" || sequenceId !== demoSequenceId) {
        resolve(false);
        return;
      }
      const now = performance.now();
      if (!demoPaused.value) remaining -= now - previousTime;
      previousTime = now;
      if (remaining <= 0) {
        resolve(true);
      } else {
        setTimeout(check, Math.min(50, remaining));
      }
    };
    setTimeout(check, Math.min(50, milliseconds));
  });

const flyCamera = (options, sequenceId) =>
  new Promise((resolve) => {
    if (!viewer || sequenceId !== demoSequenceId) {
      resolve(false);
      return;
    }

    let remainingMilliseconds = Math.max(0, (options.duration || 0) * 1000);
    let flightStartedAt = 0;
    let settled = false;

    const finish = (completed) => {
      if (settled) return;
      settled = true;
      resolve(completed);
    };

    const startFlight = async () => {
      if (demoPaused.value) {
        const resumed = await waitUntilDemoResumed(sequenceId);
        if (!resumed) {
          finish(false);
          return;
        }
      }
      if (!viewer || sequenceId !== demoSequenceId || mode.value !== "demo") {
        finish(false);
        return;
      }

      flightStartedAt = performance.now();
      const duration = remainingMilliseconds / 1000;
      const callbacks = {
        complete: () => finish(sequenceId === demoSequenceId),
        cancel: async () => {
          remainingMilliseconds = Math.max(
            120,
            remainingMilliseconds - (performance.now() - flightStartedAt),
          );
          if (demoPaused.value && sequenceId === demoSequenceId) {
            const resumed = await waitUntilDemoResumed(sequenceId);
            if (resumed) startFlight();
            else finish(false);
          } else {
            finish(false);
          }
        },
      };

      // 指定外接球时用 flyToBoundingSphere，让镜头真正“看向”目标中心；
      // 否则回退到 destination + orientation 的 flyTo（用于跟随视角等场景）。
      if (options.boundingSphere) {
        viewer.camera.flyToBoundingSphere(options.boundingSphere, {
          offset: options.offset,
          duration,
          ...callbacks,
        });
      } else {
        viewer.camera.flyTo({
          ...options,
          duration,
          ...callbacks,
        });
      }
    };

    startFlight();
  });

const ensureDemoRiskLayer = () => {
  if (!viewer || !rasterImageryReady.value || tifImageryEnabled.value) return;

  try {
    if (
      mountTifImageryLayer({
        reason: "为演示自动开启",
        transitionDuration: 2600,
      })
    ) {
      tifImageryEnabled.value = true;
      demoOwnsTifImagery = true;
    }
  } catch (e) {
    addLog(`演示低风险区域加载失败: ${e.message}`, "warning");
  }
};

const hideDemoRiskLayer = async (sequenceId) => {
  if (!viewer || !tifImageryLayer) return true;

  tifImageryEnabled.value = false;
  removeTifImageryLayer({ animated: true, duration: 1000 });

  return waitForDemo(1050, sequenceId);
};

const focusOnLowRiskArea = async (sequenceId) => {
  const bounds = rasterConfig.value?.imagery?.bounds;
  const rectangle = getRasterRectangle(bounds);

  if (!rectangle) {
    flyToRaceArea();
    return waitForDemo(2100, sequenceId);
  }

  // 以矩形外接球为参照，用 lookAt 式飞行从斜上方完整框住低风险区域。
  const sphere = Cesium.BoundingSphere.fromRectangle3D(rectangle);
  return flyCamera(
    {
      boundingSphere: sphere,
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(-8),
        Cesium.Math.toRadians(-74),
        0,
      ),
      duration: 2.8,
    },
    sequenceId,
  );
};

const getDemoRouteBoundingSphere = () => {
  const samplePositions = [];
  for (const routes of Object.values(demoRoutePositions)) {
    for (const route of routes || []) {
      if (!route?.length) continue;
      samplePositions.push(route[0]);
      if (route.length > 2) {
        samplePositions.push(route[Math.floor(route.length / 2)]);
      }
      samplePositions.push(route[route.length - 1]);
    }
  }

  return samplePositions.length
    ? Cesium.BoundingSphere.fromPoints(samplePositions)
    : null;
};

const revealDemoRouteLayers = async (sequenceId) => {
  showRouteLayers.value = true;
  // 与环绕一整圈的时长（12000ms）保持一致，让航路网在转完一圈时刚好加载完。
  const layerDelay = Math.max(
    150,
    Math.floor(12000 / Math.max(routeLayersIndex.value.length, 1)),
  );

  for (const layer of routeLayersIndex.value) {
    if (sequenceId !== demoSequenceId || mode.value !== "demo") return false;
    routeLayersVisible.value[layer.name] = true;
    (routeLayerEntities[layer.name] || []).forEach((entity) => {
      entity.show = true;
    });
    await waitForDemo(layerDelay, sequenceId);
  }

  return sequenceId === demoSequenceId;
};

// 梯形速度曲线：先由 0 加速、再匀速旋转、最后减速到 0。
// t 为 0..1 的线性时间进度，返回 0..1 的角度进度。
// accelRatio / decelRatio 分别控制加速段、减速段占总时长的比例，中间为匀速段。
const trapezoidalEase = (t, accelRatio = 0.25, decelRatio = 0.25) => {
  const ta = accelRatio;
  const td = decelRatio;
  const tc = Math.max(0, 1 - ta - td);
  // 总面积（总角度）为 1 时的峰值角速度。
  const peak = 1 / (ta / 2 + tc + td / 2);
  if (t < ta) {
    // 加速段：角速度从 0 线性升到峰值，角度为二次曲线。
    return (peak * t * t) / (2 * ta);
  }
  if (t < ta + tc) {
    // 匀速段：角速度恒为峰值，角度线性增长。
    return (peak * ta) / 2 + peak * (t - ta);
  }
  // 减速段：角速度从峰值线性降到 0。
  const remain = 1 - t;
  return 1 - (peak * remain * remain) / (2 * td);
};

const orbitDemoRoutes = (sequenceId, sphere) =>
  new Promise((resolve) => {
    if (!viewer || !sphere || sequenceId !== demoSequenceId) {
      resolve(false);
      return;
    }

    const duration = 12000;
    const startHeading = Cesium.Math.toRadians(-35);
    const headingSweep = Cesium.Math.TWO_PI;
    const pitch = Cesium.Math.toRadians(-38);
    const range = Cesium.Math.clamp(sphere.radius * 2.25, 6500, 24000);
    let elapsed = 0;
    let previousTime = performance.now();
    let frameId = null;
    let settled = false;

    const finish = (completed) => {
      if (settled) return;
      settled = true;
      if (frameId !== null) cancelAnimationFrame(frameId);
      if (viewer && !viewer.isDestroyed()) {
        viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY);
      }
      demoCameraAnimationCancel = null;
      resolve(completed);
    };

    demoCameraAnimationCancel = () => finish(false);

    const animate = (now) => {
      if (
        sequenceId !== demoSequenceId ||
        mode.value !== "demo" ||
        !viewer ||
        viewer.isDestroyed()
      ) {
        finish(false);
        return;
      }

      const frameDelta = now - previousTime;
      previousTime = now;
      if (demoPaused.value) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      elapsed += frameDelta;
      const progress = Math.min(elapsed / duration, 1);
      // 梯形速度曲线：先由 0 加速、再匀速旋转、最后减速到 0。
      const eased = trapezoidalEase(progress);
      viewer.camera.lookAt(
        sphere.center,
        new Cesium.HeadingPitchRange(
          startHeading + headingSweep * eased,
          pitch,
          range,
        ),
      );

      if (progress >= 1) {
        finish(true);
        return;
      }
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);
  });

const showDemoRoutesWithOrbit = async (sequenceId) => {
  const sphere = getDemoRouteBoundingSphere();
  if (!sphere) {
    await focusOnDemoArea();
    return sequenceId === demoSequenceId;
  }

  const overviewReady = await flyCamera(
    {
      boundingSphere: sphere,
      offset: new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(-35),
        Cesium.Math.toRadians(-42),
        Math.max(8500, sphere.radius * 2.2),
      ),
      duration: 1.8,
    },
    sequenceId,
  );
  if (!overviewReady) return false;

  const orbitPromise = orbitDemoRoutes(sequenceId, sphere);
  await revealDemoRouteLayers(sequenceId);
  return orbitPromise;
};

const focusOnDemoArea = async () => {
  if (!viewer) return;

  const routeEntities = routeLayersIndex.value.flatMap((layer) =>
    (routeLayerEntities[layer.name] || []).filter(
      (entity) => !!entity.polyline,
    ),
  );

  if (routeEntities.length > 0) {
    try {
      await viewer.flyTo(routeEntities, {
        duration: 2,
        offset: new Cesium.HeadingPitchRange(
          Cesium.Math.toRadians(12),
          Cesium.Math.toRadians(-42),
          18000,
        ),
      });
      addLog("已定位到汉阳航路区域", "success");
      return;
    } catch (e) {
      addLog(`航路自动定位失败: ${e.message}`, "warning");
    }
  }

  flyToRaceArea();
};

// 切换模式
const switchMode = (newMode) => {
  if (newMode === "demo") {
    if (mode.value === "demo") {
      stopDemo({ restoreRiskLayer: true, writeLog: false });
    }
    mode.value = newMode;
    clearRoute();
    startDemo({ cinematic: false });
  } else {
    mode.value = newMode;
    stopDemo();
  }
};

const playCinematicDemo = () => {
  if (mode.value === "demo" && demoStage.value) {
    demoPaused.value = !demoPaused.value;
    if (viewer && !viewer.isDestroyed()) {
      viewer.clock.shouldAnimate = !demoPaused.value;
      if (demoPaused.value) viewer.camera.cancelFlight();
    }
    addLog(demoPaused.value ? "演示动画已暂停" : "演示动画继续播放", "info");
    return;
  }
  if (mode.value === "demo") {
    stopDemo({ restoreRiskLayer: true, writeLog: false });
  }
  demoPaused.value = false;
  mode.value = "demo";
  clearRoute();
  startDemo({ cinematic: true });
};

const startDemoPanelUpdates = () => {
  if (demoInterval) clearInterval(demoInterval);
  demoInterval = setInterval(() => {
    if (demoPaused.value) return;
    activeDrones.value.forEach((d) => {
      d.speed = (12 + Math.random() * 8).toFixed(1);
      d.battery = Math.max(20, d.battery - (Math.random() > 0.7 ? 1 : 0));
      d.signal = Math.min(
        100,
        Math.max(75, d.signal + Math.floor(Math.random() * 5 - 2)),
      );
    });
  }, 3000);
};

const startDemo = async ({ cinematic = false } = {}) => {
  const sequenceId = ++demoSequenceId;
  showAllDrones.value = false;

  if (!cinematic) {
    demoStage.value = null;
    addLog("进入监测模式，加载航路数据...");
    await loadRouteLayers({ visible: true, sequenceId });
    if (sequenceId !== demoSequenceId || mode.value !== "demo") return;
    await focusOnDemoArea();
    if (sequenceId !== demoSequenceId || mode.value !== "demo") return;
    createDemoFlights();
    startDemoPanelUpdates();
    return;
  }

  // 三段式演示：低风险区域俯瞰 → 航路环绕展示 → 无人机跟随视角
  addLog("进入监测模式，开始自动镜头编排...");

  demoStage.value = DEMO_STAGES.risk;
  ensureDemoRiskLayer();
  const routeLoadPromise = loadRouteLayers({ visible: false, sequenceId });
  const riskFocusReady = await focusOnLowRiskArea(sequenceId);
  if (!riskFocusReady) return;
  await waitForDemo(1300, sequenceId);
  await routeLoadPromise;
  if (sequenceId !== demoSequenceId || mode.value !== "demo") return;

  // 进入第二阶段前，淡出并关闭低风险区域图层。
  const riskHidden = await hideDemoRiskLayer(sequenceId);
  if (!riskHidden) return;

  demoStage.value = DEMO_STAGES.routes;
  const routeOverviewReady = await showDemoRoutesWithOrbit(sequenceId);
  if (!routeOverviewReady) return;

  // 航路网完整展示 3 秒后再加载无人机。
  await waitForDemo(3000, sequenceId);
  if (sequenceId !== demoSequenceId || mode.value !== "demo") return;

  createDemoFlights();
  await waitForDemo(5000, sequenceId);
  if (sequenceId !== demoSequenceId || mode.value !== "demo") return;

  demoStage.value = DEMO_STAGES.follow;
  const followReady = await transitionToDemoFollowCamera(
    demoDrones[0],
    sequenceId,
  );
  if (!followReady) return;
  startDemoFollowCamera(demoDrones[0], sequenceId);
  startDemoPanelUpdates();
};

// 创建演示飞行动画：每个图层随机 2~5 架无人机，均匀分布在该层所有航路上
const createDemoFlights = () => {
  const startTime = viewer.clock.currentTime.clone();
  let droneId = 1;

  for (const layer of routeLayersIndex.value) {
    const routes = demoRoutePositions[layer.name];
    if (!routes || routes.length === 0) continue;

    // 每层随机 2~5 架，不超过可用航路数量
    const pickCount = Math.min(
      routes.length,
      Math.floor(Math.random() * 4) + 2,
    );
    // 均等步长从所有航路中均匀采样
    const step = routes.length / pickCount;

    for (let p = 0; p < pickCount; p++) {
      const idx = Math.min(Math.round(p * step), routes.length - 1);
      const positions = routes[idx];
      if (!positions || positions.length < 2) continue;

      const oneWayTime = 40 + positions.length * 0.5;
      const resetHiddenTime = 2.5;
      const cycleTime = oneWayTime + resetHiddenTime;
      const color = Cesium.Color.fromCssColorString(layer.color);
      const clockDuration = 400; // 与时钟 stopTime 保持一致

      // 随机错开相位，让各无人机不同步出发
      const stagger = droneId === 1 ? 0 : Math.random() * cycleTime;

      const posProp = new Cesium.SampledPositionProperty();
      // 仅采样正向飞行，重置阶段通过隐藏无人机避免出现返程动画
      for (let pass = -1; pass * cycleTime + stagger < clockDuration; pass++) {
        const passStart = pass * cycleTime + stagger;
        for (let j = 0; j < positions.length; j++) {
          const sampleTime =
            passStart + (oneWayTime * j) / (positions.length - 1);
          const t = Cesium.JulianDate.addSeconds(
            startTime,
            sampleTime,
            new Cesium.JulianDate(),
          );
          posProp.addSample(t, positions[j]);
        }
      }
      posProp.setInterpolationOptions({
        interpolationDegree: 1,
        interpolationAlgorithm: Cesium.LinearApproximation,
      });

      const droneVisibleProperty = new Cesium.CallbackProperty((time) => {
        const elapsed =
          Cesium.JulianDate.secondsDifference(time, startTime) - stagger;
        const phase = ((elapsed % cycleTime) + cycleTime) % cycleTime;
        return phase <= oneWayTime;
      }, false);

      const droneName = `UAV-${String(droneId).padStart(3, "0")}`;

      const drone = viewer.entities.add({
        position: posProp,
        model: {
          show: droneVisibleProperty,
          uri: "/models/CesiumDrone.glb",
          scale: 0.7,
          minimumPixelSize: 36,
          color: color,
          colorBlendMode: Cesium.ColorBlendMode.REPLACE,
          orientation: makeDroneOrientation(posProp),
        },
        label: {
          show: droneVisibleProperty,
          text: droneName,
          font: "11pt sans-serif",
          fillColor: Cesium.Color.WHITE,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          outlineWidth: 2,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -16),
          scaleByDistance: new Cesium.NearFarScalar(500, 1.0, 80000, 0.3),
        },
        path: {
          show: droneVisibleProperty,
          resolution: 1,
          material: color.withAlpha(0.35),
          width: 2,
          leadTime: 0,
          trailTime: 12,
        },
      });
      drone._demoPositionProperty = posProp;
      demoDrones.push(drone);
      routeLayerEntities[layer.name].push(drone); // 纳入图层管理，关闭图层时一并隐藏

      activeDrones.value.push({
        id: droneName,
        status: "flying",
        speed: (12 + Math.random() * 8).toFixed(1),
        altitude: layer.height,
        battery: Math.floor(70 + Math.random() * 25),
        signal: Math.floor(85 + Math.random() * 15),
        layer: layer.label,
      });

      droneId++;
    }
  }

  // 配置时钟：循环播放（时长加长以覆盖随机错开偏移）
  viewer.clock.startTime = startTime.clone();
  viewer.clock.currentTime = startTime.clone();
  viewer.clock.stopTime = Cesium.JulianDate.addSeconds(
    startTime,
    400,
    new Cesium.JulianDate(),
  );
  viewer.clock.clockRange = Cesium.ClockRange.LOOP_STOP;
  viewer.clock.multiplier = 1;
  viewer.clock.shouldAnimate = true;

  addLog(`监测模式: ${demoDrones.length} 架无人机开始飞行`, "success");
};

const transitionToDemoFollowCamera = async (drone, sequenceId) => {
  const positionProperty = drone?._demoPositionProperty;
  if (!viewer || !positionProperty) return false;

  const arrivalTime = Cesium.JulianDate.addSeconds(
    viewer.clock.currentTime,
    1.4,
    new Cesium.JulianDate(),
  );
  const lookAheadTime = Cesium.JulianDate.addSeconds(
    arrivalTime,
    0.8,
    new Cesium.JulianDate(),
  );
  const arrivalPosition = positionProperty.getValue(arrivalTime);
  const lookAheadPosition = positionProperty.getValue(lookAheadTime);
  if (!arrivalPosition || !lookAheadPosition) return false;

  const direction = Cesium.Cartesian3.normalize(
    Cesium.Cartesian3.subtract(
      lookAheadPosition,
      arrivalPosition,
      new Cesium.Cartesian3(),
    ),
    new Cesium.Cartesian3(),
  );
  const surfaceUp = Cesium.Cartesian3.normalize(
    arrivalPosition,
    new Cesium.Cartesian3(),
  );

  // 相机落在无人机后上方：先沿反方向后退，再向上抬高。
  const behind = Cesium.Cartesian3.negate(direction, new Cesium.Cartesian3());
  const destination = Cesium.Cartesian3.add(
    arrivalPosition,
    Cesium.Cartesian3.add(
      Cesium.Cartesian3.multiplyByScalar(
        behind,
        DEMO_FOLLOW_BEHIND,
        new Cesium.Cartesian3(),
      ),
      Cesium.Cartesian3.multiplyByScalar(
        surfaceUp,
        DEMO_FOLLOW_UP,
        new Cesium.Cartesian3(),
      ),
      new Cesium.Cartesian3(),
    ),
    new Cesium.Cartesian3(),
  );

  // 看向无人机，使无人机成为视觉中心。
  const look = Cesium.Cartesian3.normalize(
    Cesium.Cartesian3.subtract(
      arrivalPosition,
      destination,
      new Cesium.Cartesian3(),
    ),
    new Cesium.Cartesian3(),
  );

  return flyCamera(
    {
      destination,
      orientation: { direction: look, up: surfaceUp },
      duration: 1.4,
    },
    sequenceId,
  );
};

const startDemoFollowCamera = (drone, sequenceId) => {
  if (!viewer || !drone?._demoPositionProperty) return;

  if (demoFollowTickRemove) {
    demoFollowTickRemove();
    demoFollowTickRemove = null;
  }

  viewer.scene.screenSpaceCameraController.enableInputs = false;
  const positionProperty = drone._demoPositionProperty;
  const scratchNextTime = new Cesium.JulianDate();
  const scratchDirection = new Cesium.Cartesian3();
  const scratchSurfaceUp = new Cesium.Cartesian3();
  const scratchBehind = new Cesium.Cartesian3();
  const scratchOffset = new Cesium.Cartesian3();
  const scratchCameraPosition = new Cesium.Cartesian3();
  const scratchLook = new Cesium.Cartesian3();

  const updateFollowCamera = (clock) => {
    if (sequenceId !== demoSequenceId || mode.value !== "demo") return;

    const position = positionProperty.getValue(clock.currentTime);
    const nextTime = Cesium.JulianDate.addSeconds(
      clock.currentTime,
      0.8,
      scratchNextTime,
    );
    const nextPosition = positionProperty.getValue(nextTime);
    if (!position || !nextPosition) return;

    Cesium.Cartesian3.subtract(nextPosition, position, scratchDirection);
    if (Cesium.Cartesian3.magnitudeSquared(scratchDirection) < 0.01) return;
    Cesium.Cartesian3.normalize(scratchDirection, scratchDirection);
    Cesium.Cartesian3.normalize(position, scratchSurfaceUp);

    // 相机位置 = 无人机位置 - 前进方向 * 后距 + 上方向 * 高差
    Cesium.Cartesian3.negate(scratchDirection, scratchBehind);
    Cesium.Cartesian3.multiplyByScalar(
      scratchBehind,
      DEMO_FOLLOW_BEHIND,
      scratchOffset,
    );
    Cesium.Cartesian3.multiplyByScalar(
      scratchSurfaceUp,
      DEMO_FOLLOW_UP,
      scratchCameraPosition,
    );
    Cesium.Cartesian3.add(
      scratchOffset,
      scratchCameraPosition,
      scratchCameraPosition,
    );
    Cesium.Cartesian3.add(
      position,
      scratchCameraPosition,
      scratchCameraPosition,
    );

    // 看向无人机，使其保持在画面中心。
    Cesium.Cartesian3.subtract(position, scratchCameraPosition, scratchLook);
    Cesium.Cartesian3.normalize(scratchLook, scratchLook);

    viewer.camera.setView({
      destination: scratchCameraPosition,
      orientation: {
        direction: scratchLook,
        up: scratchSurfaceUp,
      },
    });
  };

  demoFollowTickRemove =
    viewer.clock.onTick.addEventListener(updateFollowCamera);
  updateFollowCamera(viewer.clock);
  addLog("已切换至演示无人机跟随视角", "success");
};

// 停止监测模式
const stopDemo = ({ restoreRiskLayer = true, writeLog = true } = {}) => {
  demoSequenceId++;
  demoPaused.value = false;
  demoStage.value = null;
  if (viewer && !viewer.isDestroyed()) {
    viewer.camera.cancelFlight();
    viewer.scene.screenSpaceCameraController.enableInputs = true;
    viewer.trackedEntity = undefined;
  }
  if (demoCameraAnimationCancel) {
    demoCameraAnimationCancel();
    demoCameraAnimationCancel = null;
  }
  if (demoFollowTickRemove) {
    demoFollowTickRemove();
    demoFollowTickRemove = null;
  }

  // 清除定时器
  if (demoInterval) {
    clearInterval(demoInterval);
    demoInterval = null;
  }

  // 移除演示无人机
  demoDrones.forEach((d) => {
    try {
      viewer.entities.remove(d);
    } catch (e) {}
  });
  demoDrones = [];

  // 移除航路图层实体
  for (const name in routeLayerEntities) {
    (routeLayerEntities[name] || []).forEach((e) => {
      try {
        viewer.entities.remove(e);
      } catch (ex) {}
    });
    routeLayerEntities[name] = [];
    delete demoRoutePositions[name];
  }

  routeLayersIndex.value = [];
  activeDrones.value = [];
  demoRouteCount.value = 0;
  demoRouteDistanceKm.value = 0;
  viewer.clock.shouldAnimate = false;

  if (restoreRiskLayer && demoOwnsTifImagery) {
    removeTifImageryLayer();
    tifImageryEnabled.value = false;
    demoOwnsTifImagery = false;
  }

  if (writeLog) addLog("已退出监测模式");
};

// 格式化坐标
const formatCoord = (point) => {
  const heightStr = point.height ? ` ${point.height.toFixed(0)}m` : "";
  return `${point.longitude.toFixed(4)}°E, ${point.latitude.toFixed(4)}°N${heightStr}`;
};

onMounted(() => {
  addLog("组件已挂载，准备初始化");
  console.log("容器元素:", cesiumContainer.value);

  updateDashboardTime();
  dashboardClock = setInterval(updateDashboardTime, 1000);

  // 使用延迟确保DOM完全渲染后再初始化
  setTimeout(() => {
    if (cesiumContainer.value) {
      addLog("DOM 已准备就绪");
      initCesium();
    } else {
      addLog("❌ 容器元素未找到", "error");
    }
  }, 100);
});

onUnmounted(() => {
  stopDemo();
  if (dashboardClock) {
    clearInterval(dashboardClock);
    dashboardClock = null;
  }
  if (handler) {
    handler.destroy();
  }
  if (viewer) {
    if (tifImageryLayer) {
      try {
        removeTifImageryLayer({ animated: false });
      } catch (e) {}
    }
    viewer.destroy();
  }
});
</script>

<style scoped>
.map-container {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(
      circle at 78% 24%,
      rgba(39, 124, 255, 0.25),
      transparent 42%
    ),
    radial-gradient(circle at 24% 78%, rgba(11, 74, 170, 0.3), transparent 44%),
    #030b1d;
}

.cesium-viewer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.hud-background-grid {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(40, 114, 212, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(40, 114, 212, 0.08) 1px, transparent 1px);
  background-size: 48px 48px;
  mix-blend-mode: screen;
  pointer-events: none;
  z-index: 2;
}

.hud-top {
  position: absolute;
  top: 12px;
  left: 20px;
  right: 20px;
  display: grid;
  grid-template-columns: 360px minmax(360px, 1fr) 130px;
  align-items: center;
  gap: 14px;
  z-index: 20;
}

.hud-time {
  padding: 12px 16px;
  font-size: 18px;
  letter-spacing: 0.4px;
  color: #d6ecff;
  background: linear-gradient(
    135deg,
    rgba(7, 35, 96, 0.86),
    rgba(8, 49, 132, 0.54)
  );
  border-radius: 10px;
  text-shadow: 0 0 8px rgba(77, 184, 255, 0.5);
  cursor: pointer;
  user-select: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.hud-time:hover,
.hud-time:focus-visible {
  border-color: rgba(103, 232, 255, 0.9);
  box-shadow: 0 0 18px rgba(0, 198, 255, 0.35);
  transform: translateY(-1px);
  outline: none;
}

.hud-title-shell {
  text-align: center;
  padding: 10px 18px 12px;
  border-radius: 14px;
  background: linear-gradient(
    90deg,
    rgba(9, 38, 104, 0.9) 0%,
    rgba(22, 94, 205, 0.75) 50%,
    rgba(9, 38, 104, 0.9) 100%
  );
  clip-path: polygon(4% 0, 96% 0, 100% 50%, 96% 100%, 4% 100%, 0 50%);
  box-shadow:
    inset 0 -14px 20px rgba(35, 128, 255, 0.18),
    0 6px 20px rgba(2, 18, 61, 0.45);
}

.hud-title-shell h1 {
  margin: 0;
  color: #e8f3ff;
  font-size: 26px;
  line-height: 1.15;
  letter-spacing: 2px;
}

.hud-title-shell p {
  margin: 4px 0 0;
  font-size: 10px;
  color: rgba(208, 231, 255, 0.75);
  letter-spacing: 3px;
}

.power-btn {
  justify-self: end;
  width: 98px;
  height: 44px;
  border-radius: 999px;
  border: 1px solid rgba(124, 191, 255, 0.6);
  background: linear-gradient(
    160deg,
    rgba(17, 87, 194, 0.88),
    rgba(4, 47, 124, 0.86)
  );
  color: #eef8ff;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.25s ease;
  box-shadow: 0 0 14px rgba(56, 154, 255, 0.35);
}

.power-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 0 20px rgba(56, 154, 255, 0.65);
}

.hud-metric-strip {
  position: absolute;
  top: 90px;
  left: 20px;
  right: 20px;
  min-height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 16px;
  background: rgba(3, 18, 53, 0.78);
  border-radius: 12px;
  z-index: 20;
}

.metric-group {
  display: grid;
  grid-template-columns: repeat(4, minmax(92px, 1fr));
  gap: 8px;
  flex: 1;
}

.metric-pill {
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid rgba(104, 170, 255, 0.25);
  background: linear-gradient(
    160deg,
    rgba(13, 53, 134, 0.46),
    rgba(6, 29, 84, 0.22)
  );
}

.metric-label {
  display: block;
  font-size: 11px;
  color: rgba(190, 224, 255, 0.75);
  margin-bottom: 4px;
}

.metric-value {
  font-size: 16px;
  color: #edfbff;
  font-weight: 700;
}

.metric-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.building-source-switch {
  height: 34px;
  border-radius: 6px;
  border: 1px solid rgba(134, 201, 255, 0.48);
  background: rgba(4, 39, 103, 0.72);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 8px;
}

.switch-label {
  color: rgba(206, 236, 255, 0.88);
  font-size: 12px;
}

.building-source-select {
  height: 24px;
  min-width: 118px;
  border: 1px solid rgba(134, 201, 255, 0.42);
  border-radius: 4px;
  background: rgba(3, 25, 69, 0.95);
  color: #d9f1ff;
  font-size: 12px;
  padding: 0 4px;
  outline: none;
}

.map-container .btn.hud-btn {
  background: linear-gradient(
    160deg,
    rgba(16, 96, 218, 0.88),
    rgba(4, 46, 127, 0.9)
  );
  border: 1px solid rgba(139, 207, 255, 0.58);
  border-radius: 6px;
  font-size: 12px;
  padding: 7px 12px;
  min-height: 34px;
}

.map-container .btn.hud-btn:hover {
  box-shadow: 0 6px 16px rgba(16, 145, 255, 0.38);
}

.map-container .btn.hud-btn.active {
  background: linear-gradient(
    160deg,
    rgba(39, 177, 255, 0.96),
    rgba(9, 82, 170, 0.94)
  );
}

.map-container .btn.hud-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}

.map-container .btn.hud-btn.danger {
  background: linear-gradient(
    145deg,
    rgba(221, 101, 58, 0.95),
    rgba(161, 51, 25, 0.9)
  );
  border-color: rgba(255, 180, 128, 0.65);
}

.compact-panel {
  position: absolute;
  top: 170px;
  bottom: 78px;
  width: 320px;
  right: 20px;
  z-index: 20;
  display: flex;
  flex-direction: column;
  pointer-events: auto;
}

.compact-panel.is-demo-collapsed {
  bottom: auto !important;
  max-height: 156px;
  overflow: hidden;
}

.hud-card {
  background: linear-gradient(
    165deg,
    rgba(3, 28, 83, 0.88),
    rgba(2, 15, 46, 0.82)
  );
  border-radius: 8px;
  padding: 14px;
  overflow-y: auto;
  box-shadow: inset 0 0 20px rgba(16, 112, 255, 0.14);
}

.card-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.card-title-row h3 {
  margin: 0;
  color: #8fd8ff;
  font-size: 16px;
  letter-spacing: 0.5px;
}

.mode-tip {
  color: rgba(164, 215, 255, 0.74);
  font-size: 11px;
}

.route-info,
.drone-list {
  margin-top: 8px;
}

.current-route {
  background: rgba(255, 196, 90, 0.12);
  border-left: 3px solid rgba(255, 192, 72, 0.9);
  padding: 8px;
  margin-bottom: 9px;
  border-radius: 6px;
}

.current-route h5 {
  color: #ffc470;
  margin: 0 0 8px;
  font-size: 13px;
}

.info-item {
  display: flex;
  justify-content: space-between;
}

.info-item .label {
  color: rgba(221, 235, 255, 0.75);
  font-size: 12px;
}

.info-item .value {
  color: #8fe5ff;
  font-weight: 600;
  font-size: 12px;
}

.routes-list {
  max-height: 240px;
  overflow-y: auto;
}

.route-item {
  background: rgba(14, 56, 129, 0.34);
  border: 1px solid rgba(94, 170, 255, 0.28);
  border-radius: 6px;
  padding: 8px;
  margin-bottom: 8px;
}

.route-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 7px;
}

.route-id {
  color: #95daff;
  font-size: 12px;
  font-weight: 700;
}

.route-distance {
  font-size: 11px;
  color: #ffe89c;
}

.route-points {
  font-size: 11px;
}

.point-info {
  display: flex;
  gap: 5px;
  margin-top: 4px;
  color: rgba(194, 225, 255, 0.72);
}

.point-label {
  color: rgba(233, 242, 255, 0.88);
}

.point-coord {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.empty-state {
  padding: 14px;
  text-align: center;
  color: rgba(182, 214, 247, 0.72);
  font-size: 12px;
  border: 1px dashed rgba(109, 177, 255, 0.28);
  border-radius: 6px;
}

.drone-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 9px;
}

.drone-list-header h4 {
  color: #9edcff;
  font-size: 14px;
  margin: 0;
}

.btn-collapse {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 11px;
  line-height: 24px;
  text-align: center;
  background: rgba(42, 132, 255, 0.17);
  border: 1px solid rgba(124, 194, 255, 0.5);
  color: #93d8ff;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-collapse:hover {
  background: rgba(56, 146, 255, 0.28);
  border-color: #75caff;
}

.collapsible-body {
  overflow: hidden;
  max-height: 600px;
  transition:
    max-height 0.35s ease,
    opacity 0.3s ease;
  opacity: 1;
}

.collapsible-body.collapsed {
  max-height: 0;
  opacity: 0;
}

.drone-item {
  background: rgba(14, 54, 126, 0.35);
  border: 1px solid rgba(95, 165, 249, 0.24);
  border-radius: 6px;
  padding: 9px;
  margin-bottom: 8px;
}

.drone-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 7px;
}

.drone-id {
  font-weight: 700;
  color: #fff2a0;
  font-size: 12px;
}

.drone-status {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 10px;
}

.drone-status.flying {
  background: rgba(0, 255, 127, 0.18);
  color: #7affcf;
}

.drone-info-row {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: rgba(197, 225, 255, 0.8);
  margin-top: 4px;
}

.route-layer-panel {
  position: absolute;
  bottom: 78px;
  left: 20px;
  width: 290px;
  max-height: 34vh;
  background: rgba(2, 21, 62, 0.9);
  border-radius: 8px;
  padding: 12px;
  z-index: 21;
  display: flex;
  flex-direction: column;
}

.layer-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.layer-panel-header h4 {
  color: #8fd8ff;
  font-size: 13px;
  margin: 0;
}

.layer-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-small {
  padding: 5px 9px;
  font-size: 11px;
  background: rgba(45, 130, 237, 0.22);
  border: 1px solid rgba(121, 186, 255, 0.45);
  color: #a9e1ff;
  border-radius: 4px;
  cursor: pointer;
}

.layer-list {
  overflow-y: auto;
  flex: 1;
}

.layer-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 12px;
}

.layer-item:hover {
  background: rgba(54, 134, 233, 0.16);
}

.layer-item.disabled {
  background: rgba(255, 255, 255, 0.03);
}

.layer-color {
  width: 14px;
  height: 4px;
  border-radius: 2px;
  flex-shrink: 0;
  transition:
    filter 0.2s,
    opacity 0.2s;
}

.layer-item.disabled .layer-color {
  filter: grayscale(1);
  opacity: 0.35;
}

.layer-label {
  flex: 1;
  color: rgba(219, 241, 255, 0.88);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.layer-item.disabled .layer-label {
  color: rgba(255, 255, 255, 0.38);
  text-decoration: line-through;
}

.layer-toggle {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(93, 181, 255, 0.22);
  color: #8fdcff;
  min-width: 28px;
  text-align: center;
}

.layer-item.disabled .layer-toggle {
  background: rgba(255, 80, 80, 0.15);
  color: #ff9191;
}

.demo-stage-indicator {
  position: absolute;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  min-width: 310px;
  display: grid;
  grid-template-columns: 46px 1fr;
  align-items: center;
  gap: 12px;
  padding: 10px 18px 11px 12px;
  overflow: hidden;
  color: #eaf8ff;
  border: 1px solid rgba(82, 210, 255, 0.65);
  border-radius: 7px;
  background: linear-gradient(
    100deg,
    rgba(2, 22, 58, 0.94),
    rgba(6, 57, 104, 0.78)
  );
  box-shadow:
    0 0 24px rgba(0, 190, 255, 0.25),
    inset 0 0 18px rgba(30, 169, 255, 0.08);
  backdrop-filter: blur(8px);
  pointer-events: none;
  z-index: 24;
}

.demo-stage-index {
  display: grid;
  place-items: center;
  width: 42px;
  height: 34px;
  color: #071b2b;
  background: #67e8ff;
  clip-path: polygon(12% 0, 100% 0, 88% 100%, 0 100%);
  font-size: 17px;
  font-weight: 900;
  letter-spacing: 1px;
}

.demo-stage-indicator strong,
.demo-stage-indicator small {
  display: block;
}

.demo-stage-indicator strong {
  font-size: 14px;
  letter-spacing: 2px;
}

.demo-stage-indicator small {
  margin-top: 3px;
  color: rgba(153, 225, 255, 0.75);
  font-size: 9px;
  letter-spacing: 1.8px;
}

.demo-stage-scan {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 70px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(105, 232, 255, 0.18),
    transparent
  );
  animation: demo-stage-scan 2.2s ease-in-out infinite;
}

@keyframes demo-stage-scan {
  from {
    left: -80px;
  }
  to {
    left: calc(100% + 20px);
  }
}

.loading-overlay,
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(2, 12, 36, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 40;
}

.loading-overlay {
  flex-direction: column;
  color: #00c6ff;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(100, 180, 255, 0.25);
  border-top-color: #61d2ff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-overlay p {
  font-size: 16px;
  margin: 0;
}

.error-content {
  background: rgba(131, 37, 37, 0.22);
  border: 2px solid rgba(255, 91, 91, 0.82);
  border-radius: 12px;
  padding: 28px;
  max-width: 500px;
  text-align: center;
}

.error-content h3 {
  color: #ff4444;
  margin-bottom: 15px;
  font-size: 24px;
}

.error-content p {
  color: rgba(255, 255, 255, 0.8);
  margin: 10px 0 20px;
  line-height: 1.6;
}

@media (max-width: 1500px) {
  .hud-top {
    grid-template-columns: 300px minmax(320px, 1fr) 120px;
  }

  .compact-panel,
  .route-layer-panel {
    width: 258px;
  }
}

@media (max-width: 1180px) {
  .hud-top {
    grid-template-columns: 1fr;
    gap: 8px;
  }

  .power-btn {
    justify-self: start;
  }

  .hud-title-shell h1 {
    font-size: 20px;
  }

  .hud-metric-strip {
    top: 152px;
    left: 20px;
    right: 20px;
    flex-direction: column;
    align-items: stretch;
  }

  .metric-group {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .metric-actions {
    flex-wrap: wrap;
  }

  .compact-panel {
    top: 262px;
    width: 42vw;
    bottom: 80px;
  }

  .route-layer-panel {
    width: 42vw;
    bottom: 80px;
  }
}

@media (max-width: 900px) {
  .compact-panel {
    width: calc(50vw - 16px);
    top: 262px;
    bottom: 78px;
  }

  .hud-time {
    font-size: 15px;
  }

  .hud-title-shell h1 {
    font-size: 16px;
    letter-spacing: 1px;
  }

  .route-layer-panel {
    left: 10px;
    width: calc(50vw - 16px);
  }
}

/* 地图指挥舱主题：参考成熟 GIS 平台的贴边式控制布局 */
.map-container {
  --hud-bg: rgba(4, 22, 48, 0.92);
  --hud-bg-soft: rgba(5, 29, 60, 0.82);
  --hud-line: rgba(58, 157, 226, 0.52);
  --hud-line-soft: rgba(80, 167, 226, 0.24);
  --hud-text: #e7f4ff;
  --hud-muted: #8fb2cf;
  --hud-accent: #1ba9ed;
  --hud-active: #1178bd;
  font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
}

.map-container::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    rgba(0, 16, 37, 0.22),
    transparent 16%,
    transparent 82%,
    rgba(0, 13, 31, 0.2)
  );
}

.hud-background-grid {
  opacity: 0.24;
  background-size: 64px 64px;
}

.hud-top {
  top: 0;
  left: 0;
  right: 0;
  height: 62px;
  display: grid;
  grid-template-columns: minmax(340px, 1fr) auto minmax(390px, 1fr);
  gap: 18px;
  padding: 0 22px;
  border: 0;
  border-bottom: 1px solid var(--hud-line);
  background: linear-gradient(
    180deg,
    rgba(4, 27, 59, 0.98),
    rgba(3, 21, 47, 0.92)
  );
  box-shadow:
    0 5px 18px rgba(0, 10, 27, 0.38),
    inset 0 -2px rgba(16, 128, 197, 0.16);
  backdrop-filter: blur(12px);
}

.hud-top::before,
.hud-top::after {
  content: "";
  position: absolute;
  bottom: -3px;
  width: 150px;
  height: 3px;
  background: linear-gradient(90deg, transparent, #d99748, transparent);
  opacity: 0.8;
}

.hud-top::before {
  left: 19%;
}
.hud-top::after {
  right: 19%;
}

.map-brand {
  display: flex;
  align-items: center;
  gap: 13px;
  min-width: 0;
}

.map-brand-mark {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: none;
  border: 1px solid rgba(80, 191, 247, 0.7);
  border-radius: 3px;
  background: linear-gradient(145deg, #1595da, #07518c);
  box-shadow: inset 0 0 10px rgba(88, 212, 255, 0.3);
  transform: rotate(45deg);
}

.map-brand-mark svg {
  width: 32px;
  fill: none;
  stroke: white;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: rotate(-45deg);
}

.map-brand-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.map-brand-copy strong {
  overflow: hidden;
  color: #f0f8ff;
  font-size: clamp(16px, 1.05vw, 20px);
  letter-spacing: 0.6px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.map-brand-copy small {
  margin-top: 3px;
  color: #6f9abb;
  font-size: 9px;
  letter-spacing: 0.9px;
}

.map-nav {
  align-self: stretch;
  display: flex;
  align-items: stretch;
}

.map-nav button {
  position: relative;
  min-width: 116px;
  padding: 0 24px;
  border: 0;
  border-left: 1px solid rgba(65, 133, 184, 0.14);
  background: transparent;
  color: #a7c2d9;
  cursor: pointer;
  font-size: 14px;
  transition:
    color 0.18s ease,
    background 0.18s ease;
}

.map-nav button:last-child {
  border-right: 1px solid rgba(65, 133, 184, 0.14);
}
.map-nav button:hover {
  color: white;
  background: rgba(24, 126, 190, 0.18);
}
.map-nav button.active {
  color: white;
  background: linear-gradient(
    180deg,
    rgba(23, 147, 215, 0.75),
    rgba(9, 82, 137, 0.74)
  );
}
.map-nav button.active::after {
  content: "";
  position: absolute;
  left: 22%;
  right: 22%;
  bottom: 0;
  height: 2px;
  background: #59d0ff;
  box-shadow: 0 0 8px #31b7ef;
}

.hud-system-meta {
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 18px;
  color: #b9d0e2;
  font-size: 13px;
}

.hud-time {
  padding: 7px 10px;
  border: 1px solid rgba(82, 166, 218, 0.3);
  border-radius: 2px;
  background: rgba(7, 55, 94, 0.38);
  color: #d7e8f4;
  font-size: 13px;
  letter-spacing: 0;
  text-shadow: none;
  box-shadow: none;
  white-space: nowrap;
}

.hud-time::before {
  display: none;
}

.demo-control-label {
  display: inline-block;
  margin-right: 8px;
  padding-right: 8px;
  border-right: 1px solid rgba(90, 174, 225, 0.35);
  color: #48c5f4;
  font-size: 11px;
}
.hud-time.is-paused {
  border-color: #d49c3d;
  background: rgba(99, 64, 15, 0.48);
}
.hud-time.is-paused .demo-control-label {
  color: #ffd077;
}

.hud-time:hover,
.hud-time:focus-visible {
  color: white;
  border-color: #42b9f0;
  background: rgba(14, 91, 142, 0.58);
  box-shadow: inset 0 -2px rgba(65, 194, 241, 0.45);
  transform: none;
}

.operator {
  display: flex;
  align-items: center;
  gap: 5px;
}
.operator i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #38d597;
  box-shadow: 0 0 6px rgba(56, 213, 151, 0.8);
}

.power-btn {
  width: auto;
  height: 36px;
  padding: 0 15px;
  border: 1px solid rgba(99, 169, 216, 0.38);
  border-radius: 2px;
  background: rgba(10, 63, 104, 0.45);
  color: #d4e8f7;
  font-size: 13px;
  box-shadow: none;
}

.power-btn:hover {
  color: white;
  border-color: #42b9f0;
  background: rgba(19, 111, 169, 0.62);
  transform: none;
  box-shadow: none;
}

.hud-metric-strip {
  top: 78px;
  left: 22px;
  right: calc(clamp(370px, 22vw, 430px) + 44px);
  min-height: 72px;
  padding: 9px 13px;
  border: 1px solid var(--hud-line-soft);
  border-left: 3px solid var(--hud-accent);
  border-radius: 3px;
  background: linear-gradient(
    90deg,
    rgba(4, 25, 54, 0.91),
    rgba(4, 28, 60, 0.76)
  );
  box-shadow: 0 7px 18px rgba(0, 12, 30, 0.25);
  backdrop-filter: blur(10px);
}

.metric-group {
  grid-template-columns: repeat(4, minmax(110px, 1fr));
  gap: 0;
}
.metric-pill {
  min-width: 110px;
  padding: 6px 16px;
  border: 0;
  border-right: 1px solid rgba(96, 166, 212, 0.22);
  border-radius: 0;
  background: none;
}
.metric-pill:last-child {
  border-right: 0;
}
.metric-label {
  margin-bottom: 5px;
  color: #769dbd;
  font-size: 12px;
}
.metric-value {
  color: #f0f8ff;
  font-family: Arial, sans-serif;
  font-size: 19px;
}
.metric-actions {
  flex-wrap: nowrap;
  gap: 7px;
}
.map-container .btn.hud-btn {
  min-height: 36px;
  padding: 8px 13px;
  border-color: rgba(84, 165, 219, 0.4);
  border-radius: 2px;
  background: rgba(8, 59, 103, 0.72);
  color: #b9d6ea;
  font-size: 12px;
  box-shadow: none;
  white-space: nowrap;
}
.map-container .btn.hud-btn:hover {
  color: white;
  border-color: #36ace5;
  background: rgba(12, 99, 157, 0.8);
  box-shadow: none;
}
.map-container .btn.hud-btn.active {
  color: white;
  border-color: #42c4f5;
  background: #116da9;
  box-shadow: inset 0 -2px #49c9f7;
}
.map-container .btn.hud-btn.danger {
  border-color: rgba(213, 116, 89, 0.65);
  background: rgba(139, 54, 39, 0.82);
}

.building-source-switch {
  height: 36px;
  padding: 0 9px;
  border-radius: 2px;
  border-color: rgba(84, 165, 219, 0.4);
  background: rgba(8, 48, 86, 0.8);
}
.switch-label {
  color: #8fb2cc;
  font-size: 12px;
}
.building-source-select {
  min-width: 118px;
  height: 27px;
  border: 0;
  background: rgba(2, 29, 58, 0.9);
  color: #d8ebf7;
  font-size: 12px;
}

.compact-panel {
  top: 78px;
  right: 22px;
  bottom: 50px;
  width: clamp(370px, 22vw, 430px);
}

.hud-card,
.route-layer-panel {
  border: 1px solid var(--hud-line-soft);
  border-top: 2px solid rgba(36, 157, 220, 0.7);
  border-radius: 3px;
  background: linear-gradient(
    160deg,
    rgba(4, 25, 54, 0.94),
    rgba(3, 20, 43, 0.88)
  );
  box-shadow:
    0 9px 24px rgba(0, 11, 28, 0.3),
    inset 0 0 24px rgba(21, 111, 169, 0.06);
  backdrop-filter: blur(11px);
}

.hud-card {
  padding: 0 16px 16px;
}
.card-title-row {
  min-height: 70px;
  margin: 0 -16px 10px;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(80, 158, 210, 0.2);
  background: linear-gradient(90deg, rgba(14, 89, 139, 0.25), transparent);
}
.panel-eyebrow {
  display: block;
  margin-bottom: 2px;
  color: #5085ab;
  font:
    9px Arial,
    sans-serif;
  letter-spacing: 1.3px;
}
.card-title-row h3 {
  color: #dff3ff;
  font-size: 18px;
  letter-spacing: 0.5px;
}
.card-title-row h3::before {
  content: "";
  display: inline-block;
  width: 3px;
  height: 16px;
  margin-right: 9px;
  vertical-align: -2px;
  background: var(--hud-accent);
  box-shadow: 0 0 7px rgba(27, 169, 237, 0.7);
}
.mode-badge {
  padding: 5px 11px;
  border: 1px solid rgba(61, 183, 237, 0.38);
  border-radius: 2px;
  color: #62cff8;
  background: rgba(16, 121, 177, 0.14);
  font-size: 12px;
}
.mode-tip {
  margin: 0 0 13px;
  padding: 9px 11px;
  border-left: 2px solid #268fc8;
  background: rgba(24, 102, 152, 0.12);
  color: #82abc7;
  font-size: 12px;
  line-height: 1.5;
}

.route-info,
.drone-list {
  margin-top: 10px;
}
.current-route {
  padding: 12px;
  margin-bottom: 12px;
}
.current-route h5 {
  margin-bottom: 10px;
  font-size: 15px;
}
.info-item .label,
.info-item .value {
  font-size: 13px;
}
.route-item,
.drone-item {
  padding: 12px;
  margin-bottom: 10px;
}
.route-header,
.drone-header {
  margin-bottom: 9px;
}
.route-id,
.drone-id {
  font-size: 14px;
}
.route-distance,
.drone-status {
  font-size: 12px;
}
.route-points,
.point-info,
.drone-info-row {
  font-size: 13px;
}
.point-info,
.drone-info-row {
  margin-top: 6px;
}
.empty-state {
  padding: 18px 14px;
  font-size: 13px;
}
.drone-list-header {
  margin-bottom: 12px;
}
.drone-list-header h4 {
  font-size: 15px;
}
.btn-collapse {
  width: 30px;
  height: 30px;
  font-size: 13px;
  line-height: 28px;
}
.btn-small {
  padding: 7px 11px;
  font-size: 12px;
}

.current-route {
  border-left-color: #d49b42;
  border-radius: 2px;
  background: rgba(196, 135, 43, 0.12);
}
.route-item,
.drone-item {
  border-color: rgba(77, 148, 196, 0.22);
  border-radius: 2px;
  background: rgba(8, 52, 91, 0.42);
  transition:
    border-color 0.18s ease,
    background 0.18s ease;
}
.route-item:hover,
.drone-item:hover {
  border-color: rgba(64, 181, 235, 0.5);
  background: rgba(9, 66, 111, 0.58);
}
.route-id,
.drone-list-header h4 {
  color: #b8e5fb;
}
.drone-id {
  color: #dceefa;
}
.drone-status {
  border-radius: 2px;
}
.drone-status.flying {
  color: #62dda7;
  background: rgba(34, 168, 105, 0.14);
}
.empty-state {
  border-radius: 2px;
  border-color: rgba(73, 157, 213, 0.3);
  background: rgba(7, 49, 84, 0.28);
  color: #86a9c2;
  line-height: 1.6;
}
.btn-collapse,
.btn-small {
  border-radius: 2px;
  border-color: rgba(80, 164, 218, 0.4);
  background: rgba(16, 93, 145, 0.24);
  color: #9dd9f5;
}

.route-layer-panel {
  left: 22px;
  bottom: 50px;
  width: clamp(310px, 18vw, 360px);
  max-height: 38vh;
  padding: 0 13px 13px;
}
.layer-panel-header {
  min-height: 62px;
  margin: 0 -13px 9px;
  padding: 9px 13px;
  border-bottom: 1px solid rgba(80, 158, 210, 0.2);
  background: linear-gradient(90deg, rgba(14, 89, 139, 0.22), transparent);
}
.layer-panel-header > div:first-child span {
  display: block;
  color: #5085ab;
  font:
    9px Arial,
    sans-serif;
  letter-spacing: 1.2px;
}
.layer-panel-header h4 {
  margin-top: 2px;
  color: #dff3ff;
  font-size: 16px;
}
.layer-item {
  padding: 10px 9px;
  font-size: 13px;
  border-bottom: 1px solid rgba(79, 142, 184, 0.12);
  border-radius: 1px;
}
.layer-item:hover {
  background: rgba(25, 113, 165, 0.22);
}
.layer-toggle {
  min-width: 34px;
  padding: 2px 6px;
  font-size: 11px;
  border-radius: 2px;
}

.map-status-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 23;
  height: 36px;
  display: flex;
  align-items: center;
  gap: 26px;
  padding: 0 22px;
  border-top: 1px solid rgba(65, 147, 201, 0.4);
  background: rgba(3, 20, 42, 0.88);
  color: #7298b6;
  font-size: 11px;
  backdrop-filter: blur(8px);
}
.map-status-bar span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.map-status-bar i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #36cf8c;
  box-shadow: 0 0 5px #36cf8c;
}
.map-status-bar .status-hint {
  margin-left: auto;
  color: #9db8ce;
}

.demo-stage-indicator {
  bottom: 50px;
  border-radius: 3px;
  border-color: rgba(45, 171, 229, 0.55);
  background: rgba(4, 26, 54, 0.92);
  box-shadow: 0 8px 22px rgba(0, 12, 29, 0.34);
}
.demo-stage-index {
  color: white;
  background: #147bb7;
}
.loading-overlay,
.error-overlay {
  background: rgba(3, 18, 39, 0.92);
  backdrop-filter: blur(8px);
}
.loading-spinner {
  width: 40px;
  height: 40px;
  border-width: 3px;
  border-top-color: #28b7ed;
}
.loading-overlay p {
  color: #b9d8ea;
  font-size: 13px;
}
.error-content {
  border-width: 1px;
  border-radius: 3px;
  background: rgba(84, 27, 30, 0.72);
}

@media (max-width: 1280px) {
  .hud-top {
    grid-template-columns: minmax(290px, 1fr) auto minmax(290px, 1fr);
  }
  .map-nav button {
    min-width: 96px;
    padding: 0 15px;
  }
  .hud-metric-strip {
    right: 386px;
  }
  .compact-panel {
    width: 350px;
  }
  .metric-actions {
    flex-wrap: wrap;
  }
}

@media (max-width: 960px) {
  .hud-top {
    grid-template-columns: 1fr auto;
  }
  .map-nav {
    display: none;
  }
  .hud-system-meta {
    grid-column: 2;
  }
  .hud-metric-strip {
    top: 76px;
    left: 10px;
    right: 10px;
    flex-direction: column;
    align-items: stretch;
  }
  .metric-actions {
    justify-content: flex-end;
  }
  .compact-panel {
    top: 226px;
    right: 10px;
    width: min(380px, calc(50vw - 15px));
  }
  .route-layer-panel {
    left: 10px;
    width: min(340px, calc(50vw - 15px));
  }
}

@media (max-width: 640px) {
  .map-brand-copy small,
  .operator {
    display: none;
  }
  .map-brand-copy strong {
    font-size: 13px;
  }
  .hud-time {
    width: 104px;
    overflow: hidden;
    text-overflow: clip;
  }
  .hud-time::before {
    display: none;
  }
  .hud-system-meta {
    gap: 6px;
  }
  .metric-group {
    grid-template-columns: repeat(2, 1fr);
  }
  .metric-pill:nth-child(2) {
    border-right: 0;
  }
  .hud-metric-strip {
    max-height: 146px;
    overflow-y: auto;
  }
  .metric-actions {
    justify-content: flex-start;
  }
  .compact-panel {
    top: 252px;
    width: calc(100vw - 20px);
    max-height: 34vh;
    bottom: auto;
  }
  .route-layer-panel {
    width: calc(100vw - 20px);
    max-height: 25vh;
  }
  .map-status-bar span:nth-child(2),
  .map-status-bar span:last-child {
    display: none;
  }
}

/* 城市运行大屏：中央地图、两翼业务信息、底部运行指标。 */
.map-container {
  --screen-panel: clamp(300px, 23vw, 460px);
  --screen-gap: clamp(16px, 1.4vw, 28px);
  color: #e5f3ff;
}
.hud-background-grid {
  display: none;
}
.map-container::after {
  background:
    linear-gradient(
      90deg,
      rgba(2, 14, 29, 0.86),
      transparent 32%,
      transparent 68%,
      rgba(2, 14, 29, 0.86)
    ),
    linear-gradient(
      180deg,
      rgba(2, 14, 29, 0.6),
      transparent 22%,
      transparent 78%,
      rgba(2, 14, 29, 0.65)
    );
  box-shadow:
    inset 0 0 0 1px #21527d,
    inset 0 -5px 0 rgba(25, 102, 176, 0.2);
}
.hud-top {
  height: 104px;
  display: flex;
  justify-content: center;
  padding: 0;
  background: linear-gradient(
    180deg,
    #071a35 0%,
    rgba(5, 24, 48, 0.95) 70%,
    rgba(4, 18, 36, 0.2) 100%
  );
  border-bottom: 0;
  box-shadow: none;
  backdrop-filter: none;
}
.hud-top::before,
.hud-top::after {
  bottom: 12px;
  width: 34%;
  height: 25px;
  opacity: 1;
  background: linear-gradient(
    180deg,
    transparent 82%,
    rgba(26, 110, 218, 0.7) 86%,
    transparent 96%
  );
  border-bottom: 1px solid #226dc0;
}
.hud-top::before {
  left: 0;
  transform: skewX(-43deg);
  transform-origin: bottom left;
}
.hud-top::after {
  right: 0;
  transform: skewX(43deg);
  transform-origin: bottom right;
}
.map-brand {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  width: 36%;
  height: 74px;
  justify-content: center;
  gap: 0;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(18, 88, 162, 0.42),
    transparent
  );
  border-bottom: 2px solid #2389d5;
  clip-path: polygon(5% 0, 95% 0, 100% 100%, 0 100%);
}
.map-brand-mark {
  display: none;
}
.map-brand-copy {
  text-align: center;
}
.map-brand-copy strong {
  font-size: clamp(23px, 1.7vw, 34px);
  letter-spacing: 3px;
  color: #fff;
  text-shadow: 0 2px 15px #227aca;
}
.map-brand-copy small {
  font-size: 10px;
  letter-spacing: 2.5px;
  color: #7db9e1;
  margin-top: 5px;
}
.hud-system-meta {
  display: contents;
}
.hud-time {
  position: absolute;
  top: 25px;
  left: var(--screen-gap);
  max-width: 29%;
  padding: 11px 14px;
  font-size: clamp(12px, 0.85vw, 17px);
  color: #eaf6ff;
  background: rgba(6, 29, 56, 0.5);
  border-color: #285478;
  white-space: normal;
}
.operator {
  position: absolute;
  right: 130px;
  top: 39px;
  font-size: 14px;
}
.power-btn {
  position: absolute;
  right: var(--screen-gap);
  top: 28px;
  height: 40px;
}
.map-nav {
  position: absolute;
  top: 104px;
  left: 50%;
  transform: translateX(-50%);
  height: 40px;
  border: 1px solid #286393;
  background: rgba(4, 25, 50, 0.88);
}
.map-nav button {
  min-width: 115px;
  font-size: 14px;
}
.hud-metric-strip {
  display: contents;
}
.metric-group {
  position: absolute;
  z-index: 20;
  left: 50%;
  bottom: 56px;
  transform: translateX(-50%);
  width: calc(100% - 2 * var(--screen-panel) - 4 * var(--screen-gap));
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 22px 12px 18px;
  background: linear-gradient(
    180deg,
    rgba(15, 67, 126, 0.8),
    rgba(3, 23, 47, 0.86)
  );
  border: 1px solid #277cb9;
  border-left: 4px solid #34b9e9;
  border-right: 4px solid #34b9e9;
  clip-path: polygon(
    0 12px,
    12px 0,
    35% 0,
    37% 7px,
    63% 7px,
    65% 0,
    calc(100% - 12px) 0,
    100% 12px,
    100% calc(100% - 12px),
    calc(100% - 12px) 100%,
    12px 100%,
    0 calc(100% - 12px)
  );
}
.metric-pill {
  min-width: 0;
  padding: 6px 8px;
  text-align: center;
}
.metric-label {
  color: #b0cde4;
  font-size: 13px;
}
.metric-value {
  color: #79dcff;
  font-size: clamp(16px, 1.25vw, 25px);
  line-height: 1.5;
}
.metric-actions {
  position: absolute;
  z-index: 20;
  top: 138px;
  left: var(--screen-gap);
  width: var(--screen-panel);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 0 16px 20px;
  background: linear-gradient(
    90deg,
    rgba(3, 18, 36, 0.94),
    rgba(4, 22, 43, 0.68)
  );
  border: 0;
  border-bottom: 1px solid #193e62;
}
.map-tools-title,
.card-title-row,
.layer-panel-header {
  background: linear-gradient(
    110deg,
    rgba(17, 68, 133, 0.9),
    rgba(9, 39, 79, 0.4) 72%,
    transparent
  );
  border: 0;
  border-bottom: 2px solid #24578c;
  clip-path: polygon(0 0, 100% 0, 96% 100%, 0 100%);
}
.map-tools-title {
  grid-column: 1 / -1;
  margin: 0 -16px 10px;
  height: 48px;
  padding: 10px 18px;
  font-size: 18px;
  letter-spacing: 2px;
}
.map-tools-title::before {
  content: "Ⅱ";
  color: #3c9df0;
  margin-right: 10px;
}
.map-container .metric-actions .btn.hud-btn {
  min-height: 46px;
  font-size: 14px;
  background: linear-gradient(180deg, #0c345c, #061e39);
}
.map-container .metric-actions .btn.hud-btn.active {
  background: linear-gradient(180deg, #155987, #0a3657);
}
.building-source-switch {
  grid-column: 1 / -1;
  height: 42px;
  padding: 0 12px;
}
.switch-label,
.building-source-select {
  font-size: 13px;
}
.building-source-select {
  flex: 1;
}
.compact-panel {
  top: 138px;
  right: var(--screen-gap);
  bottom: 54px;
  width: var(--screen-panel);
  max-height: none;
  border: 0;
  border-bottom: 1px solid #193e62;
  border-radius: 0;
  background: linear-gradient(
    270deg,
    rgba(3, 18, 36, 0.94),
    rgba(4, 22, 43, 0.68)
  );
  box-shadow: none;
  backdrop-filter: none;
}
.card-title-row {
  min-height: 62px;
  padding-top: 8px;
  padding-bottom: 18px;
}
.card-title-row h3 {
  font-size: 19px;
  letter-spacing: 2px;
}
.panel-eyebrow {
  display: none;
}
.mode-badge {
  margin-bottom: 8px;
}
.mode-tip {
  margin-top: 12px;
  font-size: 13px;
}
.route-item,
.drone-item {
  background: rgba(8, 36, 65, 0.65);
  border: 0;
  border-bottom: 1px solid #1a4365;
  padding: 16px 12px;
}
.route-id,
.drone-id {
  color: #b6e8ff;
  font-size: 15px;
}
.routes-list {
  max-height: none;
}
.drone-list .collapsible-body {
  overflow-y: auto;
}
.compact-panel.is-demo-collapsed {
  max-height: 230px;
}
.route-layer-panel {
  top: 410px;
  left: var(--screen-gap);
  bottom: 54px;
  width: var(--screen-panel);
  max-height: none;
  border: 0;
  border-bottom: 1px solid #193e62;
  border-radius: 0;
  background: linear-gradient(
    90deg,
    rgba(3, 18, 36, 0.94),
    rgba(4, 22, 43, 0.68)
  );
  box-shadow: none;
  backdrop-filter: none;
}
.layer-panel-header {
  min-height: 62px;
  padding-bottom: 20px;
}
.layer-panel-header > div:first-child span {
  display: none;
}
.layer-panel-header h4 {
  font-size: 18px;
  letter-spacing: 2px;
}
.layer-item {
  min-height: 39px;
  font-size: 14px;
}
.route-layer-panel > .collapsible-body {
  min-height: 0;
  overflow-y: auto;
}
.map-status-bar {
  height: 34px;
  background: rgba(2, 15, 30, 0.94);
  border-top-color: #194b78;
}
.demo-stage-indicator {
  bottom: 172px;
  max-width: calc(100% - 2 * var(--screen-panel) - 4 * var(--screen-gap));
  min-width: 0;
  width: 370px;
}
@media (max-width: 1400px) {
  .map-container {
    --screen-panel: 290px;
    --screen-gap: 14px;
  }
  .metric-group {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .metric-pill:nth-child(2) {
    border-right: 0;
  }
  .demo-stage-indicator {
    bottom: 224px;
  }
  .operator {
    display: none;
  }
  .map-brand-copy small {
    font-size: 8px;
    letter-spacing: 1px;
  }
}
@media (max-width: 960px) {
  .map-container {
    --screen-panel: 250px;
    --screen-gap: 10px;
  }
  .hud-top {
    height: 130px;
  }
  .map-brand {
    top: 8px;
    width: 96%;
    height: 50px;
  }
  .hud-time {
    top: 72px;
    max-width: 65%;
    width: auto;
    font-size: 12px;
  }
  .power-btn {
    top: 72px;
  }
  .map-nav {
    display: flex;
    top: 132px;
  }
  .metric-actions,
  .compact-panel {
    top: 190px;
  }
  .metric-actions {
    gap: 8px;
  }
  .route-layer-panel {
    top: 460px;
    bottom: 190px;
  }
  .metric-group {
    width: calc(100% - 24px);
    bottom: 45px;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .compact-panel {
    bottom: 190px;
  }
  .demo-stage-indicator {
    bottom: 170px;
    max-width: 90%;
  }
}
@media (max-width: 640px) {
  .map-container {
    --screen-panel: calc(50vw - 15px);
  }
  .map-brand-copy strong {
    font-size: 22px;
  }
  .hud-time {
    font-size: 11px;
  }
  .metric-actions {
    padding: 0 8px 10px;
    grid-template-columns: 1fr;
    gap: 6px;
  }
  .map-tools-title {
    margin: 0 -8px 0;
    font-size: 14px;
    letter-spacing: 0;
    padding-left: 8px;
  }
  .map-container .metric-actions .btn.hud-btn {
    min-height: 32px;
    padding: 5px;
    font-size: 12px;
  }
  .building-source-switch {
    grid-column: 1;
    padding: 0 4px;
  }
  .building-source-select {
    min-width: 0;
    width: 80px;
  }
  .compact-panel {
    max-height: none;
    padding: 0 8px 8px;
  }
  .card-title-row {
    margin: 0 -8px;
    padding-left: 8px;
  }
  .card-title-row h3 {
    font-size: 14px;
    letter-spacing: 0;
  }
  .mode-badge {
    display: none;
  }
  .route-layer-panel {
    top: 510px;
    padding: 0 8px 8px;
  }
  .layer-header-actions .btn-small {
    display: none;
  }
  .layer-panel-header h4 {
    font-size: 14px;
  }
  .metric-label {
    font-size: 11px;
  }
  .metric-value {
    font-size: 14px;
  }
  .metric-group {
    padding: 14px 4px 10px;
  }
}

/* 收窄两翼并补充运行数据展示 */
.map-container {
  --screen-panel: clamp(260px, 18vw, 340px);
  --screen-gap: clamp(12px, 1vw, 20px);
}
.map-container::after {
  background:
    linear-gradient(
      90deg,
      rgba(2, 14, 29, 0.78),
      transparent 25%,
      transparent 75%,
      rgba(2, 14, 29, 0.78)
    ),
    linear-gradient(
      180deg,
      rgba(2, 14, 29, 0.58),
      transparent 22%,
      transparent 80%,
      rgba(2, 14, 29, 0.48)
    );
}
.metric-actions {
  top: 138px;
  width: var(--screen-panel);
  height: calc(58vh - 132px);
  min-height: 360px;
  max-height: 443px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  overflow-y: auto;
  scrollbar-width: thin;
  transition:
    transform 0.28s ease,
    opacity 0.2s ease;
}
.metric-actions .metric-group {
  position: static;
  z-index: auto;
  left: auto;
  bottom: auto;
  transform: none;
  grid-column: 1 / -1;
  width: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  padding: 0;
  border: 1px solid rgba(48, 124, 181, 0.36);
  clip-path: none;
  background: rgba(3, 27, 51, 0.62);
}
.metric-actions .metric-pill {
  min-height: 60px;
  padding: 9px 6px;
  border: 0;
  border-right: 1px solid rgba(48, 124, 181, 0.26);
  border-bottom: 1px solid rgba(48, 124, 181, 0.26);
}
.metric-actions .metric-pill:nth-child(even) {
  border-right: 0;
}
.metric-actions .metric-pill:nth-last-child(-n + 2) {
  border-bottom: 0;
}
.metric-actions .metric-label {
  margin-bottom: 3px;
  font-size: 11px;
}
.metric-actions .metric-value {
  font-size: 18px;
  line-height: 1.3;
}
.metric-actions .metric-value small {
  color: #86b4d3;
  font-size: 10px;
  font-weight: 400;
}
.mini-trend {
  grid-column: 1 / -1;
  min-width: 0;
  padding: 2px 2px 0;
}
.mini-section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding-left: 9px;
  border-left: 3px solid #28aee7;
}
.mini-section-title strong {
  color: #d9effd;
  font-size: 14px;
  letter-spacing: 0.5px;
}
.mini-section-title span {
  color: #658aa5;
  font-size: 10px;
}
.mini-trend svg {
  display: block;
  width: 100%;
  height: 82px;
  overflow: visible;
}
.trend-grid {
  fill: none;
  stroke: rgba(66, 132, 178, 0.23);
  stroke-width: 1;
  stroke-dasharray: 5 5;
}
.trend-area {
  fill: url(#trendArea);
}
.trend-line {
  fill: none;
  stroke: #39bdf2;
  stroke-width: 2.3;
  vector-effect: non-scaling-stroke;
  filter: drop-shadow(0 0 3px rgba(38, 177, 235, 0.65));
}
.trend-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  color: #61849f;
  font-size: 9px;
}
.route-layer-panel {
  top: min(579px, calc(58vh + 4px));
  width: var(--screen-panel);
  transition:
    transform 0.28s ease,
    opacity 0.2s ease;
}
.compact-panel {
  width: var(--screen-panel);
  transition:
    transform 0.28s ease,
    opacity 0.2s ease;
}
.metric-actions.side-collapsed,
.route-layer-panel.side-collapsed {
  transform: translateX(calc(-100% - var(--screen-gap) - 8px));
  opacity: 0;
  pointer-events: none;
}
.compact-panel.side-collapsed {
  transform: translateX(calc(100% + var(--screen-gap) + 8px));
  opacity: 0;
  pointer-events: none;
}
.side-panel-toggle {
  position: absolute;
  top: 50%;
  z-index: 27;
  width: 30px;
  height: 72px;
  padding: 0;
  border: 1px solid #2679b4;
  background: linear-gradient(
    180deg,
    rgba(13, 76, 125, 0.96),
    rgba(5, 35, 67, 0.96)
  );
  color: #76d7ff;
  cursor: pointer;
  font:
    300 28px/1 Arial,
    sans-serif;
  box-shadow: 0 0 15px rgba(10, 74, 125, 0.45);
  transition:
    left 0.28s ease,
    right 0.28s ease,
    background 0.18s ease;
}
.side-panel-toggle:hover {
  color: white;
  background: #12699e;
}
.left-toggle {
  left: calc(var(--screen-gap) + var(--screen-panel));
  border-left: 0;
  clip-path: polygon(0 0, 75% 0, 100% 14%, 100% 86%, 75% 100%, 0 100%);
}
.right-toggle {
  right: calc(var(--screen-gap) + var(--screen-panel));
  border-right: 0;
  clip-path: polygon(25% 0, 100% 0, 100% 100%, 25% 100%, 0 86%, 0 14%);
}
.left-toggle.collapsed {
  left: 0;
}
.right-toggle.collapsed {
  right: 0;
}
.alarm-table-section {
  margin-top: 16px;
  padding-top: 13px;
  border-top: 1px solid rgba(48, 116, 166, 0.28);
}
.alarm-table-section table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
.alarm-table-section th {
  padding: 8px 4px;
  border-bottom: 1px solid rgba(64, 137, 188, 0.4);
  color: #78a9ca;
  font-size: 10px;
  font-weight: 500;
  text-align: left;
}
.alarm-table-section td {
  padding: 10px 4px;
  border-bottom: 1px solid rgba(49, 103, 143, 0.22);
  overflow: hidden;
  color: #c8ddea;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.alarm-table-section th:first-child,
.alarm-table-section td:first-child {
  width: 38px;
}
.alarm-table-section th:nth-child(3),
.alarm-table-section td:nth-child(3) {
  width: 52px;
}
.alarm-table-section th:last-child,
.alarm-table-section td:last-child {
  width: 42px;
}
.alarm-level {
  display: inline-grid;
  width: 21px;
  height: 19px;
  place-items: center;
  border-radius: 2px;
  font-style: normal;
  font-size: 10px;
}
.alarm-level.high {
  color: #ff8d8d;
  background: rgba(222, 61, 61, 0.2);
}
.alarm-level.medium {
  color: #ffc45f;
  background: rgba(224, 145, 28, 0.18);
}
.alarm-level.low {
  color: #66d7e8;
  background: rgba(31, 162, 181, 0.18);
}
.demo-stage-indicator {
  bottom: 48px;
  max-width: min(
    430px,
    calc(100% - 2 * var(--screen-panel) - 4 * var(--screen-gap))
  );
}
@media (max-width: 1100px) {
  .map-container {
    --screen-panel: 250px;
    --screen-gap: 10px;
  }
  .metric-actions {
    min-height: 330px;
  }
  .map-tools-title {
    font-size: 15px;
  }
}
@media (max-width: 960px) {
  .metric-actions,
  .compact-panel {
    top: 190px;
  }
  .metric-actions {
    height: 310px;
    min-height: 310px;
    max-height: 310px;
  }
  .route-layer-panel {
    top: 512px;
    bottom: 46px;
  }
  .compact-panel {
    bottom: 46px;
  }
  .side-panel-toggle {
    top: 58%;
  }
}
@media (max-width: 640px) {
  .map-container {
    --screen-panel: calc(50vw - 15px);
  }
  .metric-actions {
    height: 305px;
    min-height: 305px;
    padding: 0 7px 9px;
  }
  .metric-actions .metric-group {
    grid-template-columns: 1fr;
  }
  .metric-actions .metric-pill {
    min-height: 48px;
    border-right: 0;
    border-bottom: 1px solid rgba(48, 124, 181, 0.26);
  }
  .metric-actions .metric-pill:nth-last-child(-n + 2) {
    border-bottom: 1px solid rgba(48, 124, 181, 0.26);
  }
  .mini-trend {
    display: none;
  }
  .alarm-table-section th:nth-child(3),
  .alarm-table-section td:nth-child(3) {
    display: none;
  }
  .side-panel-toggle {
    width: 24px;
    height: 58px;
    font-size: 23px;
  }
}

/* 左侧图表区与紧凑航路图层 */
.metric-actions {
  height: auto;
  min-height: 0;
  max-height: none;
  bottom: calc(54px + clamp(190px, 24vh, 250px) + 14px);
}
.mini-load {
  grid-column: 1 / -1;
  min-width: 0;
  padding: 2px 2px 8px;
}
.bar-chart {
  height: 98px;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: 7px;
  padding: 8px 6px 18px;
  border-left: 1px solid rgba(61, 125, 170, 0.28);
  border-bottom: 1px solid rgba(61, 125, 170, 0.28);
  background: repeating-linear-gradient(
    0deg,
    transparent 0 23px,
    rgba(62, 129, 175, 0.16) 24px
  );
}
.bar-chart i {
  position: relative;
  width: 11%;
  height: var(--value);
  min-height: 6px;
  border-radius: 2px 2px 0 0;
  background: linear-gradient(180deg, #48cdf7, #116aa8);
  box-shadow: 0 0 7px rgba(44, 178, 231, 0.3);
}
.bar-chart i:nth-child(6),
.bar-chart i:nth-child(7) {
  background: linear-gradient(180deg, #63dfc5, #168b89);
}
.bar-chart span {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  color: #6387a1;
  font:
    normal 9px/1 Arial,
    sans-serif;
}
.route-layer-panel {
  top: auto;
  height: clamp(190px, 24vh, 250px);
  min-height: 0;
  max-height: none;
}
.route-layer-panel .layer-panel-header {
  min-height: 50px;
  padding-top: 6px;
  padding-bottom: 13px;
}
.route-layer-panel .layer-list {
  max-height: none;
}
.route-layer-panel > .collapsible-body {
  flex: 1;
}
@media (max-width: 960px) {
  .metric-actions {
    top: 190px;
    bottom: calc(46px + 190px + 12px);
    height: auto;
    min-height: 0;
    max-height: none;
  }
  .route-layer-panel {
    top: auto;
    bottom: 46px;
    height: 190px;
  }
  .mini-load {
    display: none;
  }
}
@media (max-width: 640px) {
  .demo-control-label {
    display: none;
  }
  .metric-actions {
    bottom: calc(46px + 170px + 10px);
  }
  .route-layer-panel {
    height: 170px;
  }
}

/* ===== 新增组件：空域占用 / 实时气象 / 通信链路 / 今日任务 ===== */
.mini-airspace,
.mini-weather {
  grid-column: 1 / -1;
  min-width: 0;
  padding: 2px 2px 0;
}

.airspace-body {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 4px 10px;
}

.airspace-ring {
  position: relative;
  width: 108px;
  height: 108px;
  flex: none;
}
.airspace-ring svg {
  width: 100%;
  height: 100%;
  display: block;
}
.ring-track {
  fill: none;
  stroke: rgba(49, 124, 181, 0.28);
  stroke-width: 9;
}
.ring-value {
  fill: none;
  stroke: url(#mv-airspace-grad);
  stroke-width: 9;
  stroke-linecap: round;
  stroke-dasharray: 205 302;
  filter: drop-shadow(0 0 4px rgba(52, 185, 233, 0.55));
  animation: ring-in 1.1s ease-out;
}
@keyframes ring-in {
  from {
    stroke-dasharray: 0 302;
  }
}
.airspace-ring-label {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}
.airspace-ring-label strong {
  font:
    700 22px/1 Arial,
    sans-serif;
  color: #79dcff;
  letter-spacing: 0.5px;
  text-shadow: 0 0 8px rgba(52, 185, 233, 0.5);
}
.airspace-ring-label small {
  color: #658aa5;
  font-size: 10px;
}
.airspace-legend {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.airspace-legend-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #a9c7de;
}
.airspace-legend-row span {
  flex: 1;
}
.airspace-legend-row em {
  font-style: normal;
  font-family: Arial, sans-serif;
  font-weight: 700;
  color: #e5f3ff;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  box-shadow: 0 0 6px currentColor;
}
.dot-cyan {
  background: #34b9e9;
  color: #34b9e9;
}
.dot-amber {
  background: #f0b14b;
  color: #f0b14b;
}
.dot-red {
  background: #ef6a6a;
  color: #ef6a6a;
}

.weather-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  background: rgba(48, 124, 181, 0.26);
  border: 1px solid rgba(48, 124, 181, 0.26);
  border-radius: 2px;
  overflow: hidden;
}
.weather-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 4px;
  background: rgba(4, 27, 51, 0.85);
  text-align: center;
}
.weather-cell span {
  color: #658aa5;
  font-size: 10px;
}
.weather-cell strong {
  font:
    700 17px/1 Arial,
    sans-serif;
  color: #9fdcff;
}
.weather-cell strong small {
  font-size: 10px;
  font-weight: 400;
  color: #6d93ad;
  margin-left: 2px;
}

.signal-section,
.mission-progress {
  margin-top: 16px;
  padding-top: 13px;
  border-top: 1px solid rgba(48, 116, 166, 0.28);
}
.signal-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding-top: 4px;
}
.signal-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.signal-name {
  width: 74px;
  flex: none;
  color: #a9c7de;
  font-size: 12px;
}
.signal-bars {
  flex: 1;
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 16px;
}
.signal-bars i {
  flex: 1;
  max-width: 10px;
  height: 40%;
  border-radius: 1px;
  background: rgba(72, 129, 176, 0.35);
  transition: background 0.2s;
}
.signal-bars i:nth-child(2) {
  height: 55%;
}
.signal-bars i:nth-child(3) {
  height: 70%;
}
.signal-bars i:nth-child(4) {
  height: 85%;
}
.signal-bars i:nth-child(5) {
  height: 100%;
}
.signal-bars i.on {
  background: linear-gradient(180deg, #63dfc5, #168b89);
  box-shadow: 0 0 5px rgba(53, 205, 169, 0.45);
}
.signal-row em {
  font-style: normal;
  font-family: Arial, sans-serif;
  font-weight: 700;
  width: 40px;
  text-align: right;
  color: #79dcff;
  font-size: 12px;
}

.mission-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1px;
  background: rgba(48, 124, 181, 0.26);
  margin-bottom: 12px;
  border: 1px solid rgba(48, 124, 181, 0.26);
  border-radius: 2px;
  overflow: hidden;
}
.mission-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 11px 4px;
  background: rgba(4, 27, 51, 0.85);
}
.mission-stat strong {
  font:
    700 20px/1 Arial,
    sans-serif;
  color: #79dcff;
}
.mission-stat span {
  color: #658aa5;
  font-size: 11px;
}
.progress-track {
  height: 10px;
  border-radius: 5px;
  background: rgba(48, 124, 181, 0.22);
  overflow: hidden;
  position: relative;
}
.progress-track i {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: linear-gradient(90deg, #116aa8, #48cdf7, #63dfc5);
  box-shadow: 0 0 8px rgba(52, 185, 233, 0.5);
  position: relative;
}
.progress-track i::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.35),
    transparent
  );
  animation: progress-sheen 2.4s ease-in-out infinite;
}
@keyframes progress-sheen {
  0% {
    transform: translateX(-100%);
  }
  60%,
  100% {
    transform: translateX(100%);
  }
}

@media (max-width: 640px) {
  .weather-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .airspace-body {
    gap: 8px;
  }
  .airspace-ring {
    width: 88px;
    height: 88px;
  }
  .signal-name {
    width: 62px;
    font-size: 11px;
  }
}

/* ===== 监测模式无人机列表：默认收窄，展开更多组件 ===== */
.drone-list-tools {
  display: flex;
  align-items: center;
  gap: 6px;
}
.btn-more {
  width: auto;
  min-width: 34px;
  padding: 0 8px;
  color: #63dfc5;
  border-color: rgba(53, 205, 169, 0.5);
  background: rgba(22, 139, 137, 0.16);
}
.btn-more:hover {
  background: rgba(22, 139, 137, 0.3);
  border-color: #63dfc5;
}
.drone-scroll {
  max-height: 300px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(53, 160, 214, 0.5) transparent;
}
.drone-list-more {
  padding: 9px 10px;
  text-align: center;
  color: #6fd8e8;
  font-size: 11px;
  border: 1px dashed rgba(53, 160, 214, 0.4);
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
}
.drone-list-more:hover {
  background: rgba(31, 162, 181, 0.12);
  border-color: #63dfc5;
}
/* 收紧无人机卡片，节省纵向空间 */
.drone-list .drone-item {
  padding: 8px 10px;
  margin-bottom: 7px;
}
.drone-list .drone-header {
  margin-bottom: 5px;
}
.drone-list .drone-id {
  font-size: 12px;
}
.drone-list .drone-status {
  font-size: 10px;
  padding: 1px 6px;
}
.drone-list .drone-info-row {
  font-size: 11px;
  margin-top: 3px;
}

/* ===== 运行模式切换按钮：沿用 metric-pill 外观，仅补交互反馈 ===== */
.metric-mode-toggle {
  appearance: none;
  -webkit-appearance: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  outline: none;
  transition: background 0.18s ease;
}
.metric-mode-toggle:hover,
.metric-mode-toggle:focus-visible {
  background: rgba(24, 126, 190, 0.22);
}

/* Cesium 默认样式覆盖 */
:deep(.cesium-widget-credits) {
  display: none !important;
}

:deep(.cesium-viewer-bottom) {
  display: none !important;
}

:deep(.cesium-widget canvas) {
  outline: none;
}
</style>
