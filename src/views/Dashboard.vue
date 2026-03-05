<template>
  <div class="dashboard">
    <!-- 顶部导航栏 -->
    <header class="header">
      <div class="logo">
        <span class="logo-icon">🛸</span>
        <h1>疆理--万亿级无人机航路平台</h1>
      </div>
      <nav class="nav">
        <button class="btn" @click="$router.push('/')">综合态势</button>
        <button class="btn" @click="$router.push('/map')">3D可视化</button>
      </nav>
    </header>

    <div class="dashboard-content">
      <!-- 左侧区域 -->
      <aside class="left-panel">
        <!-- 项目简介 -->
        <div class="panel tech-border">
          <h2 class="panel-title">📋 项目简介</h2>
          <div class="intro-content">
            <p>
              疆理平台是新一代智能无人机管理系统，集成了实时监控、
              智能调度、3D航路规划等功能，可同时管理万亿级无人机集群。
            </p>
            <div class="features">
              <div class="feature-item">✓ 实时监控</div>
              <div class="feature-item">✓ 智能调度</div>
              <div class="feature-item">✓ 3D可视化</div>
              <div class="feature-item">✓ 自动避障</div>
            </div>
          </div>
        </div>

        <!-- 任务列表 -->
        <div class="panel tech-border">
          <h2 class="panel-title">📊 任务列表</h2>
          <div class="task-tabs">
            <button
              :class="['tab-btn', { active: activeTab === 'all' }]"
              @click="activeTab = 'all'"
            >
              全部 ({{ tasks.length }})
            </button>
            <button
              :class="['tab-btn', { active: activeTab === 'completed' }]"
              @click="activeTab = 'completed'"
            >
              已完成 ({{ completedTasks.length }})
            </button>
            <button
              :class="['tab-btn', { active: activeTab === 'in_progress' }]"
              @click="activeTab = 'in_progress'"
            >
              进行中 ({{ inProgressTasks.length }})
            </button>
            <button
              :class="['tab-btn', { active: activeTab === 'pending' }]"
              @click="activeTab = 'pending'"
            >
              未开始 ({{ pendingTasks.length }})
            </button>
          </div>
          <div class="task-list">
            <div v-for="task in filteredTasks" :key="task.id" class="task-item">
              <div class="task-header">
                <span class="task-name">{{ task.name }}</span>
                <span :class="['task-status', task.status]">
                  {{ statusText[task.status] }}
                </span>
              </div>
              <div class="progress-bar">
                <div
                  class="progress-fill"
                  :style="{ width: task.progress + '%' }"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <!-- 中央区域 -->
      <main class="center-panel">
        <!-- 统计数据 -->
        <div class="stats-grid">
          <div class="stat-card tech-border">
            <div class="stat-icon">📡</div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.totalDrones }}</div>
              <div class="stat-label">无人机总数</div>
            </div>
          </div>
          <div class="stat-card tech-border">
            <div class="stat-icon">✈️</div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.flyingDrones }}</div>
              <div class="stat-label">在飞台数</div>
            </div>
          </div>
          <div class="stat-card tech-border">
            <div class="stat-icon">🟢</div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.onlineDrones }}</div>
              <div class="stat-label">在线设备</div>
            </div>
          </div>
          <div class="stat-card tech-border">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
              <div class="stat-value">{{ statistics.onlineRate }}%</div>
              <div class="stat-label">在线率</div>
            </div>
          </div>
        </div>

        <!-- ECharts 图表 -->
        <div class="charts-container">
          <div class="chart-panel tech-border">
            <h3>无人机状态分布</h3>
            <div ref="pieChart" class="chart"></div>
          </div>
          <div class="chart-panel tech-border">
            <h3>24小时飞行趋势</h3>
            <div ref="lineChart" class="chart"></div>
          </div>
        </div>
      </main>

      <!-- 右侧区域 -->
      <aside class="right-panel">
        <!-- 实时日志 -->
        <div class="panel tech-border">
          <h2 class="panel-title">📝 实时反馈日志</h2>
          <div class="log-container">
            <div
              v-for="log in logs"
              :key="log.id"
              :class="['log-item', log.type]"
            >
              <span class="log-time">{{ log.timestamp }}</span>
              <span class="log-message">{{ log.message }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useDroneStore } from "@/stores/droneStore";
import * as echarts from "echarts";

const droneStore = useDroneStore();
const {
  tasks,
  logs,
  statistics,
  completedTasks,
  inProgressTasks,
  pendingTasks,
} = droneStore;

// 任务标签页
const activeTab = ref("all");
const statusText = {
  completed: "已完成",
  in_progress: "进行中",
  pending: "未开始",
};

// 过滤任务
const filteredTasks = computed(() => {
  if (activeTab.value === "all") return tasks;
  return tasks.filter((task) => task.status === activeTab.value);
});

// ECharts 实例
const pieChart = ref(null);
const lineChart = ref(null);
let pieChartInstance = null;
let lineChartInstance = null;
let logInterval = null;

// 初始化饼图
const initPieChart = () => {
  pieChartInstance = echarts.init(pieChart.value);
  const option = {
    backgroundColor: "transparent",
    tooltip: {
      trigger: "item",
      backgroundColor: "rgba(0, 0, 0, 0.8)",
      borderColor: "#00c6ff",
      textStyle: { color: "#fff" },
    },
    legend: {
      bottom: "2%",
      left: "center",
      textStyle: { color: "#fff", fontSize: 13 },
      icon: "circle",
      itemGap: 20,
    },
    series: [
      {
        name: "无人机状态",
        type: "pie",
        radius: ["40%", "70%"],
        center: ["50%", "45%"],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 10,
          borderColor: "#0a0e27",
          borderWidth: 2,
        },
        label: {
          show: true,
          color: "#fff",
          fontSize: 13,
          formatter: "{b}\n{d}%",
          lineHeight: 18,
          distanceToLabelLine: 5,
        },
        labelLine: {
          show: true,
          length: 15,
          length2: 20,
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 18,
            fontWeight: "bold",
          },
        },
        data: [
          { value: 847, name: "飞行中", itemStyle: { color: "#00c6ff" } },
          { value: 339, name: "待命中", itemStyle: { color: "#667eea" } },
          { value: 64, name: "维护中", itemStyle: { color: "#f093fb" } },
        ],
      },
    ],
  };
  pieChartInstance.setOption(option);
};

// 初始化折线图
const initLineChart = () => {
  lineChartInstance = echarts.init(lineChart.value);
  const hours = [];
  const data = [];
  for (let i = 0; i < 24; i++) {
    hours.push(i + ":00");
    data.push(Math.floor(Math.random() * 300) + 500);
  }

  const option = {
    backgroundColor: "transparent",
    tooltip: {
      trigger: "axis",
      backgroundColor: "rgba(0, 0, 0, 0.8)",
      borderColor: "#00c6ff",
      textStyle: { color: "#fff" },
    },
    grid: {
      left: "10%",
      right: "5%",
      bottom: "10%",
      top: "10%",
    },
    xAxis: {
      type: "category",
      data: hours,
      axisLine: { lineStyle: { color: "#00c6ff" } },
      axisLabel: { color: "#fff" },
    },
    yAxis: {
      type: "value",
      axisLine: { lineStyle: { color: "#00c6ff" } },
      axisLabel: { color: "#fff" },
      splitLine: { lineStyle: { color: "rgba(255, 255, 255, 0.1)" } },
    },
    series: [
      {
        data: data,
        type: "line",
        smooth: true,
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(0, 198, 255, 0.5)" },
            { offset: 1, color: "rgba(0, 198, 255, 0.01)" },
          ]),
        },
        lineStyle: { color: "#00c6ff", width: 2 },
        itemStyle: { color: "#00c6ff" },
      },
    ],
  };
  lineChartInstance.setOption(option);
};

// 模拟实时日志
const simulateLogs = () => {
  const logMessages = [
    {
      type: "warning",
      message:
        "无人机 UAV-" + Math.floor(Math.random() * 9999) + " 检测到障碍物",
    },
    {
      type: "info",
      message:
        "无人机 UAV-" + Math.floor(Math.random() * 9999) + " 完成航线任务",
    },
    {
      type: "error",
      message:
        "无人机 UAV-" + Math.floor(Math.random() * 9999) + " 电量低于 20%",
    },
    {
      type: "success",
      message: "无人机 UAV-" + Math.floor(Math.random() * 9999) + " 成功返航",
    },
  ];

  logInterval = setInterval(() => {
    const randomLog =
      logMessages[Math.floor(Math.random() * logMessages.length)];
    droneStore.addLog(randomLog);
  }, 3000);
};

onMounted(() => {
  droneStore.initializeTasks();
  droneStore.initializeLogs();

  // 初始化图表
  setTimeout(() => {
    initPieChart();
    initLineChart();
  }, 100);

  // 启动日志模拟
  simulateLogs();

  // 窗口大小改变时重新渲染图表
  window.addEventListener("resize", () => {
    pieChartInstance?.resize();
    lineChartInstance?.resize();
  });
});

onUnmounted(() => {
  pieChartInstance?.dispose();
  lineChartInstance?.dispose();
  if (logInterval) {
    clearInterval(logInterval);
  }
});
</script>

<style scoped>
.dashboard {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%);
}

.header {
  height: 70px;
  background: rgba(0, 0, 0, 0.5);
  border-bottom: 2px solid rgba(0, 198, 255, 0.3);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30px;
  backdrop-filter: blur(10px);
}

.logo {
  display: flex;
  align-items: center;
  gap: 15px;
}

.logo-icon {
  font-size: 32px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.logo h1 {
  font-size: 24px;
  background: linear-gradient(90deg, #00c6ff, #667eea);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.nav {
  display: flex;
  gap: 15px;
}

.dashboard-content {
  flex: 1;
  display: grid;
  grid-template-columns: 300px 1fr 350px;
  gap: 20px;
  padding: 20px;
  overflow: hidden;
}

.panel {
  background: rgba(0, 0, 0, 0.4);
  border-radius: 8px;
  padding: 20px;
  backdrop-filter: blur(10px);
  margin-bottom: 20px;
}

.panel-title {
  font-size: 18px;
  margin-bottom: 15px;
  color: #00c6ff;
  display: flex;
  align-items: center;
  gap: 8px;
}

.left-panel,
.right-panel {
  overflow-y: auto;
}

/* 项目简介 */
.intro-content p {
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 15px;
}

.features {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.feature-item {
  padding: 8px;
  background: rgba(0, 198, 255, 0.1);
  border-radius: 4px;
  text-align: center;
  font-size: 14px;
}

/* 任务列表 */
.task-tabs {
  display: flex;
  gap: 5px;
  margin-bottom: 15px;
}

.tab-btn {
  flex: 1;
  padding: 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s;
}

.tab-btn.active {
  background: rgba(0, 198, 255, 0.2);
  border-color: #00c6ff;
  color: #00c6ff;
}

.task-list {
  max-height: 400px;
  overflow-y: auto;
}

.task-item {
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  margin-bottom: 10px;
}

.task-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.task-name {
  font-size: 14px;
  font-weight: bold;
}

.task-status {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
}

.task-status.completed {
  background: rgba(0, 255, 127, 0.2);
  color: #00ff7f;
}

.task-status.in_progress {
  background: rgba(0, 198, 255, 0.2);
  color: #00c6ff;
}

.task-status.pending {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}

.progress-bar {
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #00c6ff, #667eea);
  transition: width 0.3s;
}

/* 中央面板 */
.center-panel {
  overflow-y: auto;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.stat-card {
  background: rgba(0, 0, 0, 0.4);
  border-radius: 8px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  backdrop-filter: blur(10px);
  transition: transform 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
}

.stat-icon {
  font-size: 40px;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #00c6ff;
}

.stat-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.6);
}

.charts-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.chart-panel {
  background: rgba(0, 0, 0, 0.4);
  border-radius: 8px;
  padding: 20px;
  backdrop-filter: blur(10px);
}

.chart-panel h3 {
  margin-bottom: 15px;
  color: #00c6ff;
}

.chart {
  width: 100%;
  height: 300px;
}

/* 日志面板 */
.log-container {
  max-height: calc(100vh - 200px);
  overflow-y: auto;
}

.log-item {
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border-left: 3px solid;
  border-radius: 4px;
  margin-bottom: 10px;
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.log-item.warning {
  border-left-color: #ffa500;
}

.log-item.error {
  border-left-color: #ff4444;
}

.log-item.info {
  border-left-color: #00c6ff;
}

.log-item.success {
  border-left-color: #00ff7f;
}

.log-time {
  display: block;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  margin-bottom: 5px;
}

.log-message {
  display: block;
  font-size: 13px;
  line-height: 1.5;
}
</style>
