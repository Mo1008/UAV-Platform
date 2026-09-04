<template>
  <div class="dashboard">
    <div class="service-bar">
      <span>武汉市低空运行综合管理平台</span>
      <div class="service-links">
        <span class="system-state"><i></i> 系统运行正常</span>
        <span>{{ currentDate }}</span>
        <span>政务内网</span>
      </div>
    </div>

    <header class="header">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48"><path d="M24 5 39 13v11c0 9.6-6.2 16-15 19-8.8-3-15-9.4-15-19V13L24 5Z"/><path d="M14 24h20M18 18l6 6 6-6M24 14v18"/></svg>
        </div>
        <div><h1>疆理无人机综合管理平台</h1><p>JIANG LI · LOW-ALTITUDE OPERATION MANAGEMENT</p></div>
      </div>
      <nav class="nav" aria-label="主导航">
        <button class="nav-item active" aria-current="page" @click="$router.push('/')"><span class="nav-icon overview-icon"></span>综合态势</button>
        <button class="nav-item" @click="$router.push('/map')"><span class="nav-icon map-icon"></span>三维航路</button>
      </nav>
      <div class="user-area">
        <button class="notice-btn" aria-label="通知"><span></span><i>3</i></button>
        <div class="user-avatar">管</div>
        <div class="user-meta"><strong>平台管理员</strong><span>运行管理中心</span></div>
      </div>
    </header>

    <main class="workspace">
      <div class="page-heading">
        <div>
          <div class="breadcrumb">首页 / <span>综合态势</span></div>
          <h2>综合运行态势</h2>
          <p>全域无人机运行、任务与安全事件统一监测</p>
        </div>
        <div class="heading-actions">
          <span class="update-time">数据更新于 {{ currentTime }}</span>
          <button class="primary-action" @click="$router.push('/map')">进入三维指挥中心</button>
        </div>
      </div>

      <section class="stats-grid" aria-label="核心运行指标">
        <article v-for="item in metricCards" :key="item.label" class="stat-card">
          <div :class="['metric-symbol', item.tone]" aria-hidden="true"><span :class="item.icon"></span></div>
          <div class="stat-content">
            <div class="stat-label">{{ item.label }}</div>
            <div class="stat-value">{{ item.value }}<small>{{ item.unit }}</small></div>
            <div :class="['stat-detail', item.trend]">{{ item.detail }}</div>
          </div>
        </article>
      </section>

      <div class="content-grid">
        <section class="card task-card">
          <div class="card-header">
            <div><h3>任务运行监管</h3><p>今日任务执行进度与状态</p></div>
            <button class="text-button">查看全部 <span>›</span></button>
          </div>
          <div class="task-tabs" role="tablist" aria-label="任务状态筛选">
            <button v-for="tab in taskTabs" :key="tab.key" :class="['tab-btn', { active: activeTab === tab.key }]" @click="activeTab = tab.key">{{ tab.label }}<span>{{ tab.count }}</span></button>
          </div>
          <div class="task-list">
            <div v-for="task in filteredTasks" :key="task.id" class="task-item">
              <div class="task-main">
                <span :class="['task-dot', task.status]"></span>
                <div><strong>{{ task.name }}</strong><span>任务编号 WH-2026-{{ String(task.id).padStart(4, '0') }}</span></div>
              </div>
              <div class="task-progress"><div><i :style="{ width: task.progress + '%' }"></i></div><span>{{ task.progress }}%</span></div>
              <span :class="['status-tag', task.status]">{{ statusText[task.status] }}</span>
            </div>
          </div>
        </section>

        <section class="card trend-card">
          <div class="card-header"><div><h3>飞行架次趋势</h3><p>近 24 小时运行数据</p></div><span class="chart-unit">单位：架次</span></div>
          <div ref="lineChart" class="chart"></div>
        </section>

        <section class="card distribution-card">
          <div class="card-header"><div><h3>设备运行状态</h3><p>当前设备状态分布</p></div></div>
          <div ref="pieChart" class="chart"></div>
        </section>

        <section class="card log-card">
          <div class="card-header"><div><h3>实时事件动态</h3><p>告警、任务与设备消息</p></div><span class="live-label"><i></i>实时</span></div>
          <div class="log-container">
            <div v-for="log in logs" :key="log.id" class="log-item">
              <span :class="['log-level', log.type]">{{ logTypeText[log.type] }}</span>
              <div><p>{{ log.message }}</p><time>{{ log.timestamp }}</time></div>
            </div>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useDroneStore } from "@/stores/droneStore";
import { storeToRefs } from "pinia";
import * as echarts from "echarts";

const droneStore = useDroneStore();
const { tasks, logs, statistics, completedTasks, inProgressTasks, pendingTasks } = storeToRefs(droneStore);
const activeTab = ref("all");
const currentTime = ref("");
const currentDate = ref("");
const statusText = { completed: "已完成", in_progress: "执行中", pending: "待执行" };
const logTypeText = { warning: "预警", error: "告警", info: "通知", success: "完成" };
const metricCards = computed(() => [
  { label: "纳管无人机", value: statistics.value.totalDrones.toLocaleString(), unit: "架", detail: "较昨日 +26", trend: "up", tone: "blue", icon: "drone-glyph" },
  { label: "当前在飞", value: statistics.value.flyingDrones.toLocaleString(), unit: "架", detail: "占纳管总量 67.8%", trend: "normal", tone: "cyan", icon: "flight-glyph" },
  { label: "在线设备", value: statistics.value.onlineDrones.toLocaleString(), unit: "架", detail: "在线率保持稳定", trend: "normal", tone: "green", icon: "device-glyph" },
  { label: "设备在线率", value: statistics.value.onlineRate, unit: "%", detail: "较昨日 +1.2%", trend: "up", tone: "gold", icon: "rate-glyph" },
]);
const taskTabs = computed(() => [
  { key: "all", label: "全部任务", count: tasks.value.length },
  { key: "in_progress", label: "执行中", count: inProgressTasks.value.length },
  { key: "pending", label: "待执行", count: pendingTasks.value.length },
  { key: "completed", label: "已完成", count: completedTasks.value.length },
]);
const filteredTasks = computed(() => activeTab.value === "all" ? tasks.value : tasks.value.filter((task) => task.status === activeTab.value));
const pieChart = ref(null);
const lineChart = ref(null);
let pieChartInstance;
let lineChartInstance;
let logInterval;
let clockInterval;
const chartText = "#5f6b7a";

const updateClock = () => {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString("zh-CN", { hour12: false });
  currentDate.value = now.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
};
const initPieChart = () => {
  pieChartInstance = echarts.init(pieChart.value);
  pieChartInstance.setOption({
    tooltip: { trigger: "item", formatter: "{b}<br/>{c} 架（{d}%）" },
    legend: { bottom: 0, left: "center", itemWidth: 9, itemHeight: 9, icon: "circle", itemGap: 18, textStyle: { color: chartText, fontSize: 12 } },
    graphic: [{ type: "text", left: "center", top: "39%", style: { text: "1,250\n设备总量", textAlign: "center", fill: "#1d2b3f", fontSize: 15, fontWeight: 600, lineHeight: 25 } }],
    series: [{ name: "设备状态", type: "pie", radius: ["54%", "76%"], center: ["50%", "43%"], label: { show: false }, itemStyle: { borderColor: "#fff", borderWidth: 3 }, data: [
      { value: 847, name: "飞行中", itemStyle: { color: "#1559a6" } },
      { value: 339, name: "待命中", itemStyle: { color: "#3aa0d8" } },
      { value: 64, name: "维护中", itemStyle: { color: "#d5a23a" } },
    ] }],
  });
};
const initLineChart = () => {
  lineChartInstance = echarts.init(lineChart.value);
  const data = [518, 536, 521, 498, 482, 476, 505, 568, 634, 702, 748, 786, 812, 798, 824, 846, 819, 773, 742, 708, 681, 644, 602, 571];
  lineChartInstance.setOption({
    tooltip: { trigger: "axis", backgroundColor: "#fff", borderColor: "#d9e2ec", textStyle: { color: "#1d2b3f" } },
    grid: { left: 44, right: 20, bottom: 28, top: 20 },
    xAxis: { type: "category", boundaryGap: false, data: Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`), axisLine: { lineStyle: { color: "#dfe6ee" } }, axisTick: { show: false }, axisLabel: { color: chartText, interval: 3 } },
    yAxis: { type: "value", min: 400, axisLabel: { color: chartText }, splitLine: { lineStyle: { color: "#edf1f5", type: "dashed" } } },
    series: [{ data, type: "line", smooth: 0.25, symbol: "none", lineStyle: { color: "#1559a6", width: 3 }, areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: "rgba(21,89,166,.22)" }, { offset: 1, color: "rgba(21,89,166,.015)" }]) } }],
  });
};
const handleResize = () => { pieChartInstance?.resize(); lineChartInstance?.resize(); };
const simulateLogs = () => {
  const messages = [
    { type: "warning", message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 检测到障碍物，正在自动规避` },
    { type: "info", message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 已完成航线任务并返航` },
    { type: "error", message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 电量低于 20%，请及时处置` },
    { type: "success", message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 数据采集任务已归档` },
  ];
  logInterval = setInterval(() => droneStore.addLog(messages[Math.floor(Math.random() * messages.length)]), 5000);
};
onMounted(() => {
  droneStore.initializeTasks(); droneStore.initializeLogs(); updateClock();
  clockInterval = setInterval(updateClock, 1000);
  setTimeout(() => { initPieChart(); initLineChart(); }, 80);
  simulateLogs(); window.addEventListener("resize", handleResize);
});
onUnmounted(() => {
  pieChartInstance?.dispose(); lineChartInstance?.dispose();
  clearInterval(logInterval); clearInterval(clockInterval);
  window.removeEventListener("resize", handleResize);
});
</script>

<style scoped>
.dashboard { min-height: 100vh; background: #f2f5f8; color: #1d2b3f; overflow: auto; }
.service-bar { height: 34px; padding: 0 40px; display: flex; align-items: center; justify-content: space-between; color: #dce9f8; background: #0b376d; font-size: 12px; }
.service-links { display: flex; align-items: center; gap: 24px; }.system-state { display: flex; align-items: center; gap: 7px; }
.system-state i, .live-label i { width: 7px; height: 7px; border-radius: 50%; background: #39b66f; box-shadow: 0 0 0 3px rgba(57,182,111,.15); }
.header { height: 76px; padding: 0 40px; display: grid; grid-template-columns: minmax(370px, 1fr) auto minmax(240px, 1fr); align-items: center; background: #fff; border-bottom: 1px solid #dce3eb; box-shadow: 0 2px 8px rgba(22,47,76,.05); }
.brand { display: flex; align-items: center; gap: 13px; }.brand-mark { width: 43px; height: 43px; display: grid; place-items: center; border-radius: 5px; background: #1559a6; }
.brand-mark svg { width: 34px; fill: none; stroke: #fff; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }.brand h1 { font-size: 20px; line-height: 1.35; letter-spacing: 1px; color: #123f73; font-weight: 700; }.brand p { margin-top: 2px; color: #8491a3; font-size: 9px; letter-spacing: .8px; }
.nav { height: 100%; display: flex; align-items: stretch; gap: 10px; }.nav-item { position: relative; min-width: 116px; padding: 0 18px; border: 0; background: transparent; color: #455468; cursor: pointer; font-size: 15px; font-weight: 500; }.nav-item::after { content: ""; position: absolute; left: 18px; right: 18px; bottom: 0; height: 3px; background: transparent; }.nav-item.active { color: #1559a6; font-weight: 700; }.nav-item.active::after { background: #1559a6; }
.nav-icon { display: inline-block; width: 15px; height: 15px; margin-right: 7px; vertical-align: -2px; border: 1.7px solid currentColor; }.overview-icon { border-radius: 2px; }.overview-icon::after { content: ""; display: block; width: 4px; height: 100%; border-right: 1.5px solid currentColor; }.map-icon { transform: rotate(45deg); border-radius: 50% 50% 50% 0; }
.user-area { justify-self: end; display: flex; align-items: center; gap: 10px; }.notice-btn { position: relative; width: 36px; height: 36px; margin-right: 7px; border: 0; background: #f4f6f8; border-radius: 50%; cursor: pointer; }.notice-btn span { position: absolute; left: 12px; top: 10px; width: 12px; height: 13px; border: 1.6px solid #526174; border-radius: 7px 7px 3px 3px; }.notice-btn i { position: absolute; right: -2px; top: -3px; min-width: 16px; height: 16px; padding: 0 3px; border-radius: 8px; background: #c83a3a; color: white; font: normal 10px/16px Arial; }.user-avatar { width: 36px; height: 36px; display: grid; place-items: center; background: #e5edf7; color: #1559a6; border-radius: 3px; font-weight: 700; }.user-meta { display: flex; flex-direction: column; gap: 3px; }.user-meta strong { font-size: 13px; }.user-meta span { color: #7a8797; font-size: 11px; }
.workspace { max-width: 1680px; margin: 0 auto; padding: 22px 32px 32px; }.page-heading { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 20px; }.breadcrumb { margin-bottom: 12px; color: #8591a1; font-size: 12px; }.breadcrumb span { color: #4f5e70; }.page-heading h2 { font-size: 24px; letter-spacing: .5px; }.page-heading p { margin-top: 7px; color: #738094; font-size: 13px; }.heading-actions { display: flex; align-items: center; gap: 14px; }.update-time { color: #7c8999; font-size: 12px; }.primary-action { height: 38px; padding: 0 18px; border: 1px solid #1559a6; border-radius: 3px; background: #1559a6; color: white; font-size: 13px; cursor: pointer; box-shadow: 0 3px 8px rgba(21,89,166,.16); }.primary-action:hover { background: #0e4a8d; }
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 16px; }.stat-card { position: relative; min-height: 126px; display: flex; align-items: center; gap: 17px; padding: 22px; background: #fff; border: 1px solid #e0e6ed; border-radius: 4px; box-shadow: 0 2px 7px rgba(25,51,79,.04); }.stat-card::before { content: ""; position: absolute; left: -1px; top: 26px; bottom: 26px; width: 3px; background: #1559a6; }.metric-symbol { width: 48px; height: 48px; display: grid; place-items: center; flex: none; border-radius: 4px; }.metric-symbol.blue { background: #eaf2fb; color: #1559a6; }.metric-symbol.cyan { background: #e8f5f8; color: #167f98; }.metric-symbol.green { background: #e9f5ef; color: #27815a; }.metric-symbol.gold { background: #fbf2df; color: #a66f12; }
.metric-symbol span { position: relative; width: 23px; height: 17px; border: 2px solid currentColor; border-radius: 3px; }.metric-symbol span::before, .metric-symbol span::after { content: ""; position: absolute; background: currentColor; }.drone-glyph::before { width: 31px; height: 2px; left: -6px; top: 6px; }.drone-glyph::after { width: 4px; height: 4px; left: 8px; top: 5px; border-radius: 50%; background: #fff !important; }.flight-glyph { border: 0 !important; transform: rotate(-35deg); }.flight-glyph::before { width: 25px; height: 5px; left: 0; top: 7px; clip-path: polygon(0 35%,75% 0,100% 50%,75% 100%,0 65%); }.flight-glyph::after { width: 9px; height: 17px; left: 7px; top: 1px; clip-path: polygon(0 0,100% 35%,100% 65%,0 100%); }.device-glyph::before { width: 7px; height: 7px; right: 3px; bottom: 3px; border-radius: 50%; }.device-glyph::after { width: 13px; height: 2px; left: 3px; top: 4px; box-shadow: 0 4px currentColor; }.rate-glyph::before { width: 3px; height: 7px; left: 3px; bottom: 2px; box-shadow: 6px -4px currentColor, 12px -9px currentColor; }.rate-glyph::after { display: none; }
.stat-label { color: #6a7788; font-size: 13px; }.stat-value { margin: 4px 0 3px; font: 700 29px/1.2 Arial, sans-serif; color: #1a2d44; }.stat-value small { margin-left: 5px; font: 400 12px "Microsoft YaHei"; color: #7b8795; }.stat-detail { color: #8792a1; font-size: 11px; }.stat-detail.up { color: #24805a; }
.content-grid { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr); gap: 16px; }.card { min-width: 0; background: #fff; border: 1px solid #e0e6ed; border-radius: 4px; box-shadow: 0 2px 7px rgba(25,51,79,.04); }.card-header { height: 73px; padding: 17px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #edf1f5; }.card-header h3 { font-size: 16px; }.card-header h3::before { content: ""; display: inline-block; width: 3px; height: 15px; margin-right: 9px; vertical-align: -2px; background: #1559a6; }.card-header p { margin: 5px 0 0 12px; color: #8a96a5; font-size: 11px; }.text-button { border: 0; background: none; color: #1559a6; cursor: pointer; font-size: 12px; }.text-button span { font-size: 18px; vertical-align: -1px; }.chart-unit { color: #8a96a5; font-size: 11px; }
.task-card { grid-row: span 2; }.task-tabs { display: flex; gap: 26px; height: 53px; padding: 0 20px; align-items: center; border-bottom: 1px solid #edf1f5; }.tab-btn { height: 100%; border: 0; border-bottom: 2px solid transparent; background: none; color: #687589; cursor: pointer; font-size: 13px; }.tab-btn span { margin-left: 5px; padding: 1px 6px; background: #f0f3f6; border-radius: 8px; color: #8994a2; font-size: 10px; }.tab-btn.active { border-color: #1559a6; color: #1559a6; font-weight: 600; }.tab-btn.active span { background: #eaf2fb; color: #1559a6; }.task-list { padding: 4px 20px 16px; }.task-item { min-height: 65px; display: grid; grid-template-columns: minmax(230px, 1fr) minmax(150px, .6fr) 66px; align-items: center; gap: 20px; border-bottom: 1px solid #edf1f5; }.task-item:last-child { border-bottom: 0; }.task-main { display: flex; align-items: center; gap: 11px; min-width: 0; }.task-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: #9aa5b1; }.task-dot.in_progress { background: #2a74bd; box-shadow: 0 0 0 4px #e8f1fa; }.task-dot.completed { background: #35a16a; }.task-main div { min-width: 0; display: flex; flex-direction: column; gap: 5px; }.task-main strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }.task-main span { color: #8b96a4; font-size: 10px; }.task-progress { display: flex; align-items: center; gap: 8px; }.task-progress > div { flex: 1; height: 5px; overflow: hidden; background: #edf1f4; border-radius: 3px; }.task-progress i { display: block; height: 100%; background: #3479bd; border-radius: 3px; }.task-progress span { width: 30px; color: #718094; font-size: 10px; text-align: right; }.status-tag { justify-self: end; width: 57px; padding: 4px 0; border: 1px solid; border-radius: 2px; font-size: 11px; text-align: center; }.status-tag.completed { color: #27815a; background: #f0faf5; border-color: #c8e8d8; }.status-tag.in_progress { color: #1559a6; background: #f0f6fc; border-color: #cbdff3; }.status-tag.pending { color: #707c8b; background: #f7f8f9; border-color: #dde2e7; }
.chart { width: 100%; height: 260px; }.distribution-card .chart { height: 250px; }.log-card { grid-column: 1 / -1; min-height: 310px; }.live-label { display: flex; align-items: center; gap: 7px; color: #34815f; font-size: 11px; }.log-container { height: 237px; padding: 4px 20px 12px; overflow-y: auto; }.log-item { display: grid; grid-template-columns: 40px 1fr; gap: 10px; padding: 12px 0; border-bottom: 1px solid #edf1f5; }.log-level { align-self: start; padding: 3px 0; border-radius: 2px; text-align: center; font-size: 10px; background: #eef3f8; color: #48627c; }.log-level.warning { background: #fff5df; color: #99660a; }.log-level.error { background: #fff0f0; color: #b63535; }.log-level.success { background: #eaf7f0; color: #27815a; }.log-item p { line-height: 1.55; color: #3f4d60; font-size: 12px; }.log-item time { display: block; margin-top: 5px; color: #99a3af; font-size: 10px; }
@media (max-width: 1100px) { .header { grid-template-columns: 1fr auto; }.nav { display: none; }.stats-grid { grid-template-columns: repeat(2, 1fr); }.content-grid { grid-template-columns: 1fr; }.task-card { grid-row: auto; }.service-bar, .header { padding-left: 22px; padding-right: 22px; } }
@media (max-width: 680px) { .service-bar { display: none; }.header { height: 66px; padding: 0 16px; }.brand h1 { font-size: 16px; }.brand p, .user-meta { display: none; }.workspace { padding: 16px; }.page-heading { align-items: flex-start; gap: 16px; }.heading-actions { flex-direction: column; align-items: flex-end; }.update-time { display: none; }.stats-grid { grid-template-columns: 1fr; }.task-item { grid-template-columns: 1fr 55px; }.task-progress { display: none; }.task-tabs { gap: 12px; overflow-x: auto; } }
</style>
