<template>
  <div class="map-container">
    <!-- 顶部控制栏 -->
    <div class="control-bar">
      <div class="left-controls">
        <button class="btn" @click="$router.push('/')">← 返回看板</button>
        <h2 class="title">3D 航路可视化 - 武汉市</h2>
      </div>
      <div class="right-controls">
        <button
          :class="['btn', { active: mode === 'planning' }]"
          @click="switchMode('planning')"
        >
          📍 规划模式
        </button>
        <button
          :class="['btn', { active: mode === 'demo' }]"
          @click="switchMode('demo')"
        >
          📡 演示模式
        </button>
        <button
          :class="['btn', { active: showBasemap }]"
          @click="toggleBasemap"
        >
          🗺️ 底图
        </button>
        <button
          v-if="mode === 'planning' && allRoutes.length > 0"
          class="btn btn-danger"
          @click="clearRoute"
        >
          清除所有航路 ({{ allRoutes.length }})
        </button>
        <button
          v-if="mode === 'planning' && entities.flyingDrones.length > 0"
          class="btn"
          @click="toggleAnimation"
        >
          {{
            viewer && viewer.clock.shouldAnimate ? "⏸ 暂停动画" : "▶ 播放动画"
          }}
        </button>
      </div>
    </div>

    <!-- Cesium 容器 -->
    <div ref="cesiumContainer" class="cesium-viewer"></div>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>正在加载3D地图...</p>
    </div>

    <!-- 错误提示 -->
    <div v-if="loadingError" class="error-overlay">
      <div class="error-content">
        <h3>⚠️ 地图加载失败</h3>
        <p>{{ loadingError }}</p>
        <button class="btn" @click="initCesium">重试</button>
      </div>
    </div>

    <!-- 信息面板 -->
    <div class="info-panel tech-border">
      <div class="mode-info">
        <h3>{{ mode === "planning" ? "📍 规划模式" : "" }}</h3>
        <p v-if="mode === 'planning'">
          左键点击地图（可点击建筑物）设置起点和终点<br />
          每次完成一条航线后可继续规划新航线<br />
          右键点击起点/终点可删除该条航线<br />
          右键点击空白处取消当前规划<br />
          航线到达终点后15秒自动清除
        </p>
        <!-- 📡 演示模式 展示预设低空航路网络及无人机飞行动画<br />
        可通过左下角图层面板控制各层航路显示 -->
        <p v-else></p>
      </div>

      <div v-if="mode === 'planning'" class="route-info">
        <h4>航路列表 ({{ allRoutes.length }})</h4>

        <!-- 当前正在规划的航线 -->
        <div v-if="currentRoutePoints.length > 0" class="current-route">
          <h5>🚁 当前航线</h5>
          <div class="info-item">
            <span class="label">已设置:</span>
            <span class="value">{{ currentRoutePoints.length }} 个点</span>
          </div>
        </div>

        <!-- 已完成的航线列表 -->
        <div
          v-if="allRoutes.length === 0 && currentRoutePoints.length === 0"
          class="empty-state"
        >
          点击地图设置航线起点和终点
        </div>
        <div v-else class="routes-list">
          <div v-for="route in allRoutes" :key="route.id" class="route-item">
            <div class="route-header">
              <span class="route-id">航线 {{ route.id }}</span>
              <span class="route-distance">{{ route.distance }} km</span>
            </div>
            <div class="route-points">
              <div class="point-info">
                <span class="point-label">起:</span>
                <span class="point-coord">{{ formatCoord(route.start) }}</span>
              </div>
              <div class="point-info">
                <span class="point-label">终:</span>
                <span class="point-coord">{{ formatCoord(route.end) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="drone-list">
        <div class="drone-list-header">
          <h4>飞行无人机 ({{ activeDrones.length }})</h4>
          <button class="btn-collapse" @click="droneListCollapsed = !droneListCollapsed" :title="droneListCollapsed ? '展开' : '折叠'">
            {{ droneListCollapsed ? '▼' : '▲' }}
          </button>
        </div>
        <div class="collapsible-body" :class="{ collapsed: droneListCollapsed }">
          <div class="drone-item" v-for="drone in activeDrones" :key="drone.id">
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
        </div>
      </div>
    </div>

    <!-- 航路图层控制面板 -->
    <div
      v-if="routeLayersIndex.length > 0"
      class="route-layer-panel tech-border"
    >
      <div class="layer-panel-header">
        <h4>航路图层</h4>
        <div class="layer-header-actions">
          <button class="btn-small" @click="toggleAllRouteLayers">
            {{ showRouteLayers ? "全部隐藏" : "全部显示" }}
          </button>
          <button class="btn-collapse" @click="layerPanelCollapsed = !layerPanelCollapsed" :title="layerPanelCollapsed ? '展开' : '折叠'">
            {{ layerPanelCollapsed ? '▲' : '▼' }}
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
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from "vue";
import * as Cesium from "cesium";

// Cesium Ion token
Cesium.Ion.defaultAccessToken =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI1ZTA5MTQ5ZC1iMzQxLTQ1ODYtOGQxNC05NTM5MTA3NTk5OTgiLCJpZCI6Mzg1OTQ4LCJpYXQiOjE3NzA4NjQzMTl9.HGI806xBuLILyBfgbQAvLjJg-GgwstcBvv97XjzYPBA";

const cesiumContainer = ref(null);
let viewer = null;
let handler = null;
const loadingError = ref(null);
const isLoading = ref(true);

// 底图控制
const showBasemap = ref(true);
let basemapLayer = null;

// 状态
const mode = ref("planning"); // 'planning' 或 'demo'
const currentRoutePoints = ref([]); // 当前正在规划的航线点
const allRoutes = ref([]); // 所有已完成的航线
const activeDrones = ref([]);

// 面板折叠状态
const droneListCollapsed = ref(false);
const layerPanelCollapsed = ref(false);

// 航路图层数据
const routeLayersIndex = ref([]); // 从 index.json 加载的图层元数据
const routeLayerEntities = {}; // layerName -> [Cesium.Entity]
const routeLayersVisible = ref({}); // layerName -> boolean
const showRouteLayers = ref(true); // 总开关
const demoRoutePositions = {}; // layerName -> [[Cartesian3, ...], ...]
let demoDrones = []; // 演示模式下的无人机实体
let demoInterval = null; // 演示模式刷新定时器

// 实体引用
const entities = {
  routes: [], // 改为数组存储多条航线
  drones: [],
  flyingDrones: [], // 正在飞行的无人机
};

const addLog = (message, type = "info") => {
  console.log(`[Cesium][${type}] ${message}`);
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
    try {
      terrainProvider = await Cesium.createWorldTerrainAsync({
        requestVertexNormals: true,
      });
      addLog("世界地形加载成功", "success");
    } catch (e) {
      terrainProvider = new Cesium.EllipsoidTerrainProvider();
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

    // 替换默认影像为 CartoDB Dark Matter 暗色底图
    viewer.imageryLayers.removeAll();
    basemapLayer = viewer.imageryLayers.addImageryProvider(
      new Cesium.UrlTemplateImageryProvider({
        url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        subdomains: "abcd",
        maximumLevel: 19,
        credit: "© OpenStreetMap contributors, © CARTO",
      }),
    );
    addLog("CartoDB Dark Matter 暗色底图已加载", "success");

    // 场景配置
    viewer.scene.globe.enableLighting = false;
    // 强制地形加载高精度瓦片，确保与建筑底部高度匹配
    viewer.scene.globe.maximumScreenSpaceError = 1.0;
    viewer.scene.globe.tileCacheSize = 1000;
    // 启用深度测试：让地形遮挡低于地面的建筑部分，消除视觉悬浮
    viewer.scene.globe.depthTestAgainstTerrain = true;
    viewer.scene.pickTranslucentDepth = true;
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

    // 优先加载本地 3DTiles 城市模型，失败则降级到 OSM
    let localLoaded = false;
    try {
      addLog("加载本地 3DTiles 城市模型...");
      const localTileset = await Cesium.Cesium3DTileset.fromUrl(
        "/tileset/tileset.json",
        { maximumScreenSpaceError: 2 },
      );
      viewer.scene.primitives.add(localTileset);

      // 本地模型加载成功，保留底图；隐藏天空/大气效果
      viewer.scene.skyAtmosphere.show = false;
      viewer.scene.skyBox.show = false;
      viewer.scene.sun.show = false;
      viewer.scene.moon.show = false;
      viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#888888");

      // 添加地面效果
      addCityGroundEffect();

      // 飞到模型位置
      await viewer.zoomTo(localTileset);

      localLoaded = true;
      addLog("本地 3DTiles 城市模型加载成功！", "success");
    } catch (e) {
      addLog(`本地模型加载失败 (${e.message})，回退到 OSM 建筑`, "warning");
      console.warn("本地 3DTiles 错误:", e);
    }

    // 无本地模型时加载 OSM 建筑
    if (!localLoaded) {
      try {
        addLog("加载 OSM 建筑物...");
        const buildingTileset = await Cesium.createOsmBuildingsAsync();
        viewer.scene.primitives.add(buildingTileset);
        buildingTileset.maximumScreenSpaceError = 8;
        buildingTileset.style = new Cesium.Cesium3DTileStyle({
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
        addLog("OSM 建筑物加载成功", "success");
      } catch (e) {
        addLog("OSM 建筑物加载失败", "warning");
      }
    }

    // 设置鼠标事件监听
    addLog("设置鼠标事件监听");
    setupMouseHandler();

    isLoading.value = false;
    addLog("🎉 Cesium 初始化完成！", "success");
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
    viewer.entities.add({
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
  }
  for (let lat = cy - range; lat <= cy + range + 0.001; lat += step) {
    const snapped = Math.round(lat / step) * step;
    viewer.entities.add({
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
  }

  // ③ 粗网格线（每10格一条高亮线）
  const majorStep = step * 10;
  const majorColor = Cesium.Color.fromCssColorString("#1a6faa").withAlpha(0.95);

  for (let lon = cx - range; lon <= cx + range + 0.001; lon += majorStep) {
    const snapped = Math.round(lon / majorStep) * majorStep;
    viewer.entities.add({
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
  }
  for (let lat = cy - range; lat <= cy + range + 0.001; lat += majorStep) {
    const snapped = Math.round(lat / majorStep) * majorStep;
    viewer.entities.add({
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
    viewer.entities.add({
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
  }
};

// 加载预设航路图层（hanyang2 数据）
const loadRouteLayers = async () => {
  try {
    addLog("加载预设航路图层...");
    const res = await fetch("/geo/routes/index.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const index = await res.json();
    routeLayersIndex.value = index.layers || [];

    let totalFeatures = 0;

    for (const layer of routeLayersIndex.value) {
      routeLayersVisible.value[layer.name] = true;
      routeLayerEntities[layer.name] = [];
      demoRoutePositions[layer.name] = [];

      try {
        const dataRes = await fetch(`/geo/routes/${layer.file}`);
        const geojson = await dataRes.json();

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
            polyline: {
              positions:
                Cesium.Cartesian3.fromDegreesArrayHeights(degreesArray),
              width: layer.type === "main" ? 4 : 2.5,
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
  // 同步控制 globe 可见性
  if (viewer) {
    viewer.scene.globe.show = showBasemap.value;
  }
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

    // 使用发光点表示无人机
    point: {
      pixelSize: 14,
      color: color,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      scaleByDistance: new Cesium.NearFarScalar(500, 1.5, 50000, 0.6),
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
      pixelOffset: new Cesium.Cartesian2(0, -15),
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

// 切换动画播放/暂停
const toggleAnimation = () => {
  if (viewer) {
    viewer.clock.shouldAnimate = !viewer.clock.shouldAnimate;
  }
};

// 切换模式
const switchMode = (newMode) => {
  mode.value = newMode;

  if (newMode === "demo") {
    clearRoute();
    startDemo();
  } else {
    stopDemo();
  }
};

// 演示模式：加载航路图层并创建无人机飞行动画
const startDemo = async () => {
  addLog("进入演示模式，加载航路数据...");

  await loadRouteLayers();
  createDemoFlights();

  // 飞到航路区域（汉阳）
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(114.22, 30.51, 25000),
    orientation: {
      heading: Cesium.Math.toRadians(15),
      pitch: Cesium.Math.toRadians(-40),
      roll: 0,
    },
    duration: 2,
  });

  // 定时更新无人机面板信息（模拟速度/电量波动）
  demoInterval = setInterval(() => {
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

// 创建演示飞行动画：每个图层随机 2~5 架无人机，均匀分布在该层所有航路上
const createDemoFlights = () => {
  const startTime = viewer.clock.currentTime.clone();
  let droneId = 1;

  for (const layer of routeLayersIndex.value) {
    const routes = demoRoutePositions[layer.name];
    if (!routes || routes.length === 0) continue;

    // 每层随机 2~5 架，不超过可用航路数量
    const pickCount = Math.min(routes.length, Math.floor(Math.random() * 4) + 2);
    // 均等步长从所有航路中均匀采样
    const step = routes.length / pickCount;

    for (let p = 0; p < pickCount; p++) {
      const idx = Math.min(Math.round(p * step), routes.length - 1);
      const positions = routes[idx];
      if (!positions || positions.length < 2) continue;

      const totalTime = 40 + positions.length * 0.5;
      const color = Cesium.Color.fromCssColorString(layer.color);
      const clockDuration = 400; // 与时钟 stopTime 保持一致

      // 随机错开相位，让各无人机不同步出发
      const stagger = Math.random() * totalTime;

      const posProp = new Cesium.SampledPositionProperty();
      // 从 stagger - totalTime 开始铺满整个时钟时长，保证任意时刻都有有效位置
      for (let pass = -1; pass * totalTime + stagger < clockDuration; pass++) {
        const passStart = pass * totalTime + stagger;
        for (let j = 0; j < positions.length; j++) {
          const sampleTime = passStart + (totalTime * j) / (positions.length - 1);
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

      const droneName = `UAV-${String(droneId).padStart(3, "0")}`;

      const drone = viewer.entities.add({
        position: posProp,
        point: {
          pixelSize: 12,
          color: color,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          scaleByDistance: new Cesium.NearFarScalar(500, 1.5, 80000, 0.5),
        },
        label: {
          text: droneName,
          font: "11pt sans-serif",
          fillColor: Cesium.Color.WHITE,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          outlineWidth: 2,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          scaleByDistance: new Cesium.NearFarScalar(500, 1.0, 80000, 0.3),
        },
        path: {
          resolution: 1,
          material: color.withAlpha(0.35),
          width: 2,
          leadTime: 0,
          trailTime: 12,
        },
      });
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

  addLog(`演示模式: ${demoDrones.length} 架无人机开始飞行`, "success");
};

// 停止演示模式
const stopDemo = () => {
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
  viewer.clock.shouldAnimate = false;

  addLog("已退出演示模式");
};

// 格式化坐标
const formatCoord = (point) => {
  const heightStr = point.height ? ` ${point.height.toFixed(0)}m` : "";
  return `${point.longitude.toFixed(4)}°E, ${point.latitude.toFixed(4)}°N${heightStr}`;
};

onMounted(() => {
  addLog("组件已挂载，准备初始化");
  console.log("容器元素:", cesiumContainer.value);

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
  if (handler) {
    handler.destroy();
  }
  if (viewer) {
    viewer.destroy();
  }
});
</script>

<style scoped>
.map-container {
  width: 100%;
  height: 100vh;
  position: relative;
  background: #888888;
}

.control-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  border-bottom: 2px solid rgba(0, 198, 255, 0.3);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  z-index: 1000;
}

.left-controls,
.right-controls {
  display: flex;
  align-items: center;
  gap: 15px;
}

.title {
  font-size: 20px;
  color: #00c6ff;
  margin: 0;
}

.btn.active {
  background: linear-gradient(135deg, #00c6ff 0%, #0072ff 100%);
  box-shadow: 0 0 20px rgba(0, 198, 255, 0.5);
}

.cesium-viewer {
  width: 100%;
  height: 100%;
}

.info-panel {
  position: absolute;
  top: 80px;
  right: 20px;
  width: 320px;
  max-height: calc(100vh - 180px);
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  padding: 20px;
  overflow-y: auto;
  z-index: 1000;
}

.mode-info h3 {
  color: #00c6ff;
  margin-bottom: 10px;
  font-size: 18px;
}

.mode-info p {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 20px;
}

.route-info,
.drone-list {
  margin-top: 20px;
}

.route-info h4,
.drone-list h4 {
  color: #00c6ff;
  margin-bottom: 15px;
  font-size: 16px;
}

.route-info h5 {
  color: #ffa500;
  margin-bottom: 10px;
  font-size: 14px;
}

.current-route {
  background: rgba(255, 165, 0, 0.1);
  border-left: 3px solid #ffa500;
  padding: 10px;
  margin-bottom: 15px;
  border-radius: 4px;
}

.routes-list {
  max-height: 400px;
  overflow-y: auto;
}

.route-item {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 12px;
  border-left: 3px solid #00c6ff;
  transition: all 0.3s;
}

.route-item:hover {
  background: rgba(255, 255, 255, 0.08);
  transform: translateX(5px);
}

.route-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.route-id {
  font-weight: bold;
  color: #00c6ff;
  font-size: 14px;
}

.route-distance {
  background: rgba(0, 198, 255, 0.2);
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  color: #00c6ff;
}

.route-points {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
}

.point-info {
  display: flex;
  gap: 5px;
  margin-top: 4px;
}

.point-label {
  font-weight: bold;
  color: rgba(255, 255, 255, 0.8);
  min-width: 25px;
}

.point-coord {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-state {
  color: rgba(255, 255, 255, 0.5);
  font-style: italic;
  text-align: center;
  padding: 20px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.info-item .label {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.info-item .value {
  color: #00c6ff;
  font-size: 14px;
  font-weight: bold;
}

.drone-item {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 12px;
  border-left: 3px solid #00c6ff;
}

.drone-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.drone-id {
  font-weight: bold;
  color: #ffff00;
  font-size: 14px;
}

.drone-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
}

.drone-status.flying {
  background: rgba(0, 255, 127, 0.2);
  color: #00ff7f;
}

.drone-info-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 5px;
}

/* 无人机列表标题行 */
.drone-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.drone-list-header h4 {
  color: #00c6ff;
  font-size: 16px;
  margin: 0;
}

/* 图层面板标题操作区 */
.layer-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 折叠按钮 */
.btn-collapse {
  width: 24px;
  height: 24px;
  padding: 0;
  font-size: 11px;
  line-height: 24px;
  text-align: center;
  background: rgba(0, 198, 255, 0.08);
  border: 1px solid rgba(0, 198, 255, 0.4);
  color: #00c6ff;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}

.btn-collapse:hover {
  background: rgba(0, 198, 255, 0.22);
  border-color: #00c6ff;
}

/* 可折叠内容区域 */
.collapsible-body {
  overflow: hidden;
  max-height: 600px;
  transition: max-height 0.35s ease, opacity 0.3s ease;
  opacity: 1;
}

.collapsible-body.collapsed {
  max-height: 0;
  opacity: 0;
}

/* 加载状态 */
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 2000;
  color: #00c6ff;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(0, 198, 255, 0.2);
  border-top-color: #00c6ff;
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

/* 错误提示 */
.error-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}

.error-content {
  background: rgba(255, 68, 68, 0.1);
  border: 2px solid #ff4444;
  border-radius: 12px;
  padding: 40px;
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
  margin-bottom: 20px;
  line-height: 1.6;
}

.btn-small {
  padding: 6px 12px;
  font-size: 12px;
  background: rgba(0, 198, 255, 0.1);
  border: 1px solid #00c6ff;
  color: #00c6ff;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-small:hover {
  background: rgba(0, 198, 255, 0.2);
}

/* 航路图层控制面板 */
.route-layer-panel {
  position: absolute;
  bottom: 20px;
  left: 20px;
  width: 260px;
  max-height: calc(100vh - 100px);
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  padding: 15px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.layer-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.layer-panel-header h4 {
  color: #00c6ff;
  font-size: 14px;
  margin: 0;
}

.layer-list {
  overflow-y: auto;
  flex: 1;
}

.layer-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 12px;
}

.layer-item:hover {
  background: rgba(255, 255, 255, 0.08);
}

.layer-item.disabled {
  background: rgba(255, 255, 255, 0.03);
}

.layer-color {
  width: 14px;
  height: 4px;
  border-radius: 2px;
  flex-shrink: 0;
  transition: filter 0.2s, opacity 0.2s;
}

.layer-item.disabled .layer-color {
  filter: grayscale(1);
  opacity: 0.35;
}

.layer-label {
  flex: 1;
  color: rgba(255, 255, 255, 0.85);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.2s, text-decoration 0.2s;
}

.layer-item.disabled .layer-label {
  color: rgba(255, 255, 255, 0.38);
  text-decoration: line-through;
  text-decoration-color: rgba(255, 255, 255, 0.25);
}

.layer-toggle {
  font-size: 10px;
  font-weight: bold;
  padding: 1px 5px;
  border-radius: 3px;
  background: rgba(0, 198, 255, 0.15);
  color: #00c6ff;
  min-width: 28px;
  text-align: center;
  transition: all 0.2s;
}

.layer-item.disabled .layer-toggle {
  background: rgba(255, 80, 80, 0.15);
  color: #ff6060;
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
