<template>
  <div class="dashboard">
    <!-- 背景：极淡经纬网格（航空感，低透明度） -->
    <div class="bg-grid" aria-hidden="true"></div>

    <!-- 顶部导航（64px，内容与 workspace 对齐） -->
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <img :src="dashboardLogo" alt="" />
          </div>
          <div class="brand-copy">
            <h1>疆理无人机调空系统</h1>
            <p>低空运行控制中心</p>
          </div>
        </div>
        <nav class="nav" aria-label="主导航">
          <button
            class="nav-item active"
            aria-current="page"
            @click="$router.push('/')"
          >
            综合态势
          </button>
          <button class="nav-item" @click="$router.push('/map')">
            三维航路
          </button>
          <button class="nav-item">任务中心</button>
          <button class="nav-item">空域管理</button>
          <button class="nav-item">安全预警</button>
        </nav>
        <div class="topbar-right">
          <span class="sys-state"><i></i>系统运行正常</span>
          <div class="sys-clock">
            <span>{{ currentDate }}</span>
            <strong>{{ currentTime }}</strong>
          </div>
          <span class="v-divider" aria-hidden="true"></span>
          <div class="user">
            <div class="user-avatar">管</div>
            <div class="user-meta">
              <strong>平台管理员</strong><span>运行管理中心</span>
            </div>
          </div>
        </div>
      </div>
    </header>

    <main class="workspace">
      <!-- 页面标题区 -->
      <div class="page-heading">
        <div>
          <h2 class="page-title">综合运行态势</h2>
          <p class="page-sub">
            全域无人机运行 · 任务 · 空域 · 安全事件统一监测
          </p>
        </div>
        <div class="heading-actions">
          <div class="range-tabs" role="tablist" aria-label="时间范围">
            <button
              :class="{ active: range === 'today' }"
              @click="range = 'today'"
            >
              今日
            </button>
            <button :class="{ active: range === '24h' }" @click="range = '24h'">
              近24h
            </button>
            <button :class="{ active: range === '7d' }" @click="range = '7d'">
              近7日
            </button>
          </div>
          <span class="update-time">数据更新时间 {{ currentTime }}</span>
          <button class="primary-action" @click="$router.push('/map')">
            进入三维指挥中心
          </button>
        </div>
      </div>

      <!-- 核心 KPI（大数字驱动 · 各自指标色） -->
      <section class="stats-grid" aria-label="核心运行指标">
        <article
          v-for="item in metricCards"
          :key="item.key"
          class="kpi-card"
          :class="{ 'is-focus': item.key === 'flying' }"
          :style="{ '--tone': item.color, '--tone-soft': item.glow }"
        >
          <div class="kpi-head">
            <span class="kpi-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path :d="item.icon" /></svg>
            </span>
            <span class="kpi-label">{{ item.label }}</span>
          </div>
          <div class="kpi-value">
            {{ item.value }}<small>{{ item.unit }}</small>
          </div>
          <div class="kpi-foot">
            <svg
              class="spark"
              viewBox="0 0 120 40"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  :id="'spark-' + item.key"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0"
                    :stop-color="item.color"
                    stop-opacity=".24"
                  />
                  <stop offset="1" :stop-color="item.color" stop-opacity="0" />
                </linearGradient>
              </defs>
              <polygon
                :points="sparkArea(item.spark)"
                :fill="'url(#spark-' + item.key + ')'"
              />
              <polyline :points="sparkLine(item.spark)" :stroke="item.color" />
            </svg>
            <span :class="['kpi-delta', item.trend]">{{ item.detail }}</span>
          </div>
        </article>
      </section>

      <!-- 主视觉区：飞行架次趋势（视觉中心） + 实时运行态势摘要 -->
      <div class="hero-grid">
        <section class="panel trend-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>飞行架次趋势</h3>
              <p>近 24 小时运行数据</p>
            </div>
            <div class="panel-tools">
              <span class="chart-legend"
                ><i class="lg lg-actual"></i>实际架次</span
              >
              <span class="chart-legend"
                ><i class="lg lg-plan"></i>计划架次</span
              >
            </div>
          </div>
          <div ref="trendChart" class="chart chart-lg"></div>
        </section>

        <section class="panel summary-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>实时运行态势</h3>
              <p>当前低空运行概况</p>
            </div>
            <span class="live-tag"><i></i>实时</span>
          </div>
          <div class="summary-body">
            <div class="summary-overview">
              <div class="summary-ring" :style="ringStyle">
                <div class="summary-ring-inner">
                  <strong>{{ statistics.totalDrones.toLocaleString() }}</strong>
                  <span>设备总量</span>
                </div>
              </div>
              <div class="summary-legend">
                <div
                  v-for="st in deviceStatus"
                  :key="st.label"
                  class="summary-legend-row"
                  :style="{ '--status-color': st.color }"
                >
                  <i :style="{ background: st.color }"></i>
                  <span>{{ st.label }}</span>
                  <em :style="{ color: st.color }">{{ st.value.toLocaleString() }}</em>
                  <small>{{ st.pct }}%</small>
                </div>
              </div>
            </div>
            <div class="summary-metrics">
              <div
                v-for="m in summaryMetrics"
                :key="m.label"
                class="sum-metric"
              >
                <strong :style="{ color: m.color }"
                  >{{ m.value }}<small>{{ m.unit }}</small></strong
                >
                <span>{{ m.label }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- 业务区 -->
      <div class="content-grid">
        <section class="panel task-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>任务运行监管</h3>
              <p>今日任务执行进度与状态</p>
            </div>
            <button class="text-button">查看全部 <span>›</span></button>
          </div>
          <div class="task-tabs" role="tablist" aria-label="任务状态筛选">
            <button
              v-for="tab in taskTabs"
              :key="tab.key"
              :class="['tab-btn', { active: activeTab === tab.key }]"
              @click="activeTab = tab.key"
            >
              {{ tab.label }}<span>{{ tab.count }}</span>
            </button>
          </div>
          <div class="task-list">
            <div
              v-for="task in filteredTasks"
              :key="task.id"
              :class="['task-item', task.status]"
            >
              <span :class="['task-dot', task.status]"></span>
              <div class="task-main">
                <strong class="task-name">{{ task.name }}</strong>
                <span class="task-id"
                  >任务编号 WH-2026-{{ String(task.id).padStart(4, "0") }}</span
                >
              </div>
              <div class="task-progress">
                <div class="progress-track">
                  <i
                    :class="task.status"
                    :style="{ width: task.progress + '%' }"
                  ></i>
                </div>
                <span>{{ task.progress }}%</span>
              </div>
              <span :class="['status-tag', task.status]">{{
                statusText[task.status]
              }}</span>
            </div>
          </div>
        </section>

        <section class="panel region-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>区域运行态势</h3>
              <p>各辖区当前飞行架次</p>
            </div>
          </div>
          <div class="region-list">
            <div
              v-for="(r, i) in regionList"
              :key="r.name"
              :class="['region-row', { top: i < 3 }]"
            >
              <span class="region-rank">{{
                String(i + 1).padStart(2, "0")
              }}</span>
              <span class="region-name">{{ r.name }}</span>
              <div class="region-bar">
                <i :style="{ width: (r.count / regionMax) * 100 + '%' }"></i>
              </div>
              <div class="region-count">
                <strong>{{ r.count }}</strong
                ><span>{{ r.pct }}</span>
              </div>
              <span :class="['region-change', r.change >= 0 ? 'up' : 'down']"
                >{{ r.change >= 0 ? "↑" : "↓" }}{{ Math.abs(r.change) }}%</span
              >
            </div>
          </div>
        </section>

        <section class="panel airspace-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>空域占用</h3>
              <p>实时空域状态</p>
            </div>
          </div>
          <div class="airspace-body">
            <div class="airspace-head">
              <strong class="airspace-rate">{{ airspace.rate }}%</strong>
              <span>当前空域占用率</span>
            </div>
            <div class="airspace-bar">
              <i :style="{ width: airspace.rate + '%' }"></i>
            </div>
            <div class="airspace-zones">
              <div v-for="z in airspace.zones" :key="z.label" class="zone-row">
                <i class="dot" :style="{ background: z.color }"></i
                ><span>{{ z.label }}</span
                ><em>{{ z.value }}</em>
              </div>
            </div>
            <div class="airspace-peak">
              <span>今日峰值占用</span><strong>{{ airspace.peak }}%</strong>
            </div>
            <svg
              class="airspace-spark"
              viewBox="0 0 120 40"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                :points="sparkArea(airspace.trend)"
                fill="rgba(76,141,255,.12)"
              />
              <polyline :points="sparkLine(airspace.trend)" stroke="#4C8DFF" />
            </svg>
            <div class="airspace-spark-label">
              <span>近 6 小时占用趋势</span>
            </div>
          </div>
        </section>

        <section class="panel gauge-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>设备在线率</h3>
              <p>全网设备接入质量</p>
            </div>
          </div>
          <div ref="gaugeChart" class="chart chart-md"></div>
        </section>

        <section class="panel signal-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>通信链路</h3>
              <p>链路质量监测</p>
            </div>
          </div>
          <div class="signal-list">
            <div v-for="sig in signalLinks" :key="sig.name" class="signal-row">
              <span class="signal-name">{{ sig.name }}</span>
              <span class="signal-bars"
                ><i v-for="n in 5" :key="n" :class="{ on: n <= sig.level }"></i
              ></span>
              <em>{{ sig.value }}%</em>
            </div>
          </div>
          <div class="signal-foot">
            <span class="weather-cell"
              ><span>风速</span><strong>3.2<small>m/s</small></strong></span
            >
            <span class="weather-cell"
              ><span>风向</span><strong>东南</strong></span
            >
            <span class="weather-cell"
              ><span>能见度</span><strong>8.6<small>km</small></strong></span
            >
            <span class="weather-cell"
              ><span>温度</span><strong>24<small>℃</small></strong></span
            >
          </div>
        </section>

        <section class="panel type-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>任务类型分布</h3>
              <p>本周任务类型构成</p>
            </div>
          </div>
          <div ref="typeChart" class="chart chart-md"></div>
        </section>

        <section class="panel log-card">
          <div class="panel-header">
            <div class="panel-title">
              <h3>实时事件动态</h3>
              <p>告警、任务与设备消息</p>
            </div>
            <div class="panel-tools">
              <span class="alert-summary"
                ><i class="dot" style="background: #ff6b6b"></i>今日告警
                {{ alarmCount }} 条</span
              >
              <span class="live-tag"><i></i>实时</span>
            </div>
          </div>
          <div class="log-container">
            <div v-for="log in logs" :key="log.id" class="log-item">
              <span :class="['log-level', log.type]">{{
                logTypeText[log.type]
              }}</span>
              <div>
                <p>{{ log.message }}</p>
                <time>{{ log.timestamp }}</time>
              </div>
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
import dashboardLogo from "../../参考/logo.jpg";

const droneStore = useDroneStore();
const {
  tasks,
  logs,
  statistics,
  completedTasks,
  inProgressTasks,
  pendingTasks,
} = storeToRefs(droneStore);

const activeTab = ref("all");
const range = ref("24h");
const currentTime = ref("");
const currentDate = ref("");
const alarmCount = ref(3);
const statusText = {
  completed: "已完成",
  in_progress: "执行中",
  pending: "待执行",
};
const logTypeText = {
  warning: "预警",
  error: "告警",
  info: "通知",
  success: "完成",
};

/* ---------- 主题色 ---------- */
const PALETTE = {
  blue: "#4C8DFF", // 主强调蓝
  cyan: "#33D6FF", // 电光青（辅助）
  green: "#58D68D", // 正常/完成
  amber: "#F6C453", // 注意
  red: "#FF6B6B", // 异常/危险
  text: "#F2F6FB",
  muted: "#A7B4C6", // 次级文字
  dim: "#728199", // 弱化文字
  axis: "#728199",
  splitLine: "rgba(130,165,210,0.06)",
  axisLine: "rgba(130,165,210,0.16)",
  plan: "rgba(255,255,255,0.35)",
};

/* ---------- 指标卡 ---------- */
const FEATHER = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z",
  wifi: "M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01",
  trend: "M23 6l-9.5 9.5-5-5L1 18M17 6h6v6",
};
const sparkLine = (data) => {
  const w = 120,
    h = 40,
    pad = 4;
  const min = Math.min(...data),
    max = Math.max(...data),
    range = max - min || 1;
  return data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - pad - ((v - min) / range) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
};
const sparkArea = (data) => `0,40 ${sparkLine(data).join(" ")} 120,40`;

const metricCards = computed(() => {
  const s = statistics.value;
  return [
    {
      key: "total",
      label: "纳管无人机",
      value: s.totalDrones.toLocaleString(),
      unit: "架",
      detail: "较昨日 +26",
      trend: "up",
      color: PALETTE.blue,
      glow: "rgba(76,141,255,.14)",
      icon: FEATHER.grid,
      spark: [42, 45, 44, 48, 51, 50, 55, 58, 62, 66, 70, 74],
    },
    {
      key: "flying",
      label: "当前在飞",
      value: s.flyingDrones.toLocaleString(),
      unit: "架",
      detail: "占纳管总量 67.8%",
      trend: "normal",
      color: PALETTE.cyan,
      glow: "rgba(51,214,255,.16)",
      icon: FEATHER.send,
      spark: [58, 62, 55, 60, 66, 63, 61, 68, 71, 65, 72, 70],
    },
    {
      key: "online",
      label: "在线设备",
      value: s.onlineDrones.toLocaleString(),
      unit: "架",
      detail: "在线率保持稳定",
      trend: "normal",
      color: PALETTE.green,
      glow: "rgba(88,214,141,.14)",
      icon: FEATHER.wifi,
      spark: [40, 43, 42, 47, 49, 52, 54, 53, 58, 61, 63, 66],
    },
    {
      key: "rate",
      label: "设备在线率",
      value: s.onlineRate,
      unit: "%",
      detail: "较昨日 +1.2%",
      trend: "up",
      color: PALETTE.green,
      glow: "rgba(88,214,141,.14)",
      icon: FEATHER.trend,
      spark: [88, 89, 88.5, 90, 91, 90.5, 92, 92.5, 93, 93.5, 94, 94.9],
    },
  ];
});

/* ---------- 设备状态分布（飞行中 / 待命中 / 维护中） ---------- */
const deviceStatus = computed(() => {
  const s = statistics.value;
  const flying = s.flyingDrones;
  const standby = Math.max(0, s.onlineDrones - s.flyingDrones);
  const maintenance = Math.max(0, s.totalDrones - s.onlineDrones);
  const total = s.totalDrones;
  const pct = (v) => Math.round((v / total) * 1000) / 10;
  return [
    { label: "飞行中", value: flying, pct: pct(flying), color: PALETTE.blue },
    { label: "待命中", value: standby, pct: pct(standby), color: PALETTE.cyan },
    {
      label: "维护中",
      value: maintenance,
      pct: pct(maintenance),
      color: PALETTE.amber,
    },
  ];
});

/* 状态占比环（conic-gradient） */
const ringStyle = computed(() => {
  const items = deviceStatus.value;
  const total = items.reduce((sum, d) => sum + d.value, 0) || 1;
  let acc = 0;
  const stops = items.map((d) => {
    const from = (acc / total) * 100;
    acc += d.value;
    const to = (acc / total) * 100;
    return `${d.color} ${from.toFixed(2)}% ${to.toFixed(2)}%`;
  });
  return { background: `conic-gradient(${stops.join(", ")})` };
});

/* ---------- 运行摘要快捷指标 ---------- */
const summaryMetrics = computed(() => [
  {
    label: "当前告警",
    value: alarmCount.value,
    unit: "条",
    color: PALETTE.red,
  },
  { label: "空域利用率", value: 68, unit: "%", color: PALETTE.blue },
  { label: "今日任务", value: 126, unit: "项", color: PALETTE.cyan },
]);

/* ---------- 区域运行态势 ---------- */
const regionMax = 168;
const regionList = [
  { name: "江汉区", count: 168, pct: "13.4%", change: 12 },
  { name: "武昌区", count: 142, pct: "11.3%", change: 6 },
  { name: "洪山区", count: 118, pct: "9.4%", change: -2 },
  { name: "汉阳区", count: 96, pct: "7.7%", change: 3 },
  { name: "江岸区", count: 84, pct: "6.7%", change: -1 },
  { name: "硚口区", count: 71, pct: "5.7%", change: 4 },
  { name: "青山区", count: 53, pct: "4.2%", change: -3 },
];

/* ---------- 空域占用 ---------- */
const airspace = {
  rate: 68,
  peak: 82,
  zones: [
    { label: "正常空域", value: 34, color: PALETTE.blue },
    { label: "管制空域", value: 12, color: PALETTE.amber },
    { label: "禁飞区域", value: 5, color: PALETTE.red },
  ],
  trend: [46, 52, 58, 54, 63, 68],
};

const taskTabs = computed(() => [
  { key: "all", label: "全部任务", count: tasks.value.length },
  { key: "in_progress", label: "执行中", count: inProgressTasks.value.length },
  { key: "pending", label: "待执行", count: pendingTasks.value.length },
  { key: "completed", label: "已完成", count: completedTasks.value.length },
]);
const filteredTasks = computed(() =>
  activeTab.value === "all"
    ? tasks.value
    : tasks.value.filter((task) => task.status === activeTab.value),
);

/* ---------- 通信链路 / 气象 ---------- */
const signalLinks = [
  { name: "5G 主链路", value: 98, level: 5 },
  { name: "4G 备链路", value: 82, level: 4 },
  { name: "北斗定位", value: 64, level: 3 },
  { name: "地面站", value: 100, level: 5 },
];

/* ---------- ECharts 实例 ---------- */
const trendChart = ref(null);
const gaugeChart = ref(null);
const typeChart = ref(null);
const charts = [];
let logInterval;
let clockInterval;

const tipStyle = {
  backgroundColor: "rgba(16,28,43,.97)",
  borderColor: "rgba(130,165,210,.22)",
  textStyle: { color: PALETTE.text, fontSize: 12 },
  padding: [8, 12],
};
const axisBase = {
  axisLine: { lineStyle: { color: PALETTE.axisLine } },
  axisTick: { show: false },
  axisLabel: { color: PALETTE.axis, fontSize: 11 },
};

const initTrendChart = () => {
  const el = trendChart.value;
  if (!el) return;
  const chart = echarts.init(el);
  const hours = Array.from(
    { length: 24 },
    (_, i) => `${String(i).padStart(2, "0")}:00`,
  );
  const actual = [
    518, 536, 521, 498, 482, 476, 505, 568, 634, 702, 748, 786, 812, 798, 824,
    846, 819, 773, 742, 708, 681, 644, 602, 571,
  ];
  const plan = actual.map((v) =>
    Math.round(v * 0.92 + (Math.random() * 18 - 9)),
  );
  const maxIdx = actual.indexOf(Math.max(...actual));
  const curHour = new Date().getHours();
  chart.setOption({
    tooltip: { trigger: "axis", ...tipStyle },
    grid: { left: 46, right: 20, top: 44, bottom: 32 },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: hours,
      ...axisBase,
      axisLabel: { color: PALETTE.axis, fontSize: 11, interval: 3 },
    },
    yAxis: {
      type: "value",
      min: 400,
      ...axisBase,
      splitLine: { lineStyle: { color: PALETTE.splitLine } },
    },
    series: [
      {
        name: "计划架次",
        type: "line",
        data: plan,
        smooth: 0.3,
        symbol: "none",
        lineStyle: { color: PALETTE.plan, width: 1.5, type: "dashed" },
        areaStyle: { opacity: 0 },
      },
      {
        name: "实际架次",
        type: "line",
        data: actual,
        smooth: 0.3,
        symbol: "circle",
        symbolSize: 6,
        showSymbol: false,
        lineStyle: {
          color: PALETTE.blue,
          width: 2.5,
          shadowColor: "rgba(76,141,255,.30)",
          shadowBlur: 6,
        },
        itemStyle: { color: PALETTE.blue },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(76,141,255,.24)" },
            { offset: 1, color: "rgba(76,141,255,0)" },
          ]),
        },
        markPoint: {
          symbol: "circle",
          symbolSize: 7,
          itemStyle: {
            color: "#F2F6FB",
            borderColor: PALETTE.blue,
            borderWidth: 2,
            shadowColor: "rgba(76,141,255,.55)",
            shadowBlur: 10,
          },
          label: {
            show: true,
            formatter: (p) => `峰值 ${p.value} 架次`,
            color: PALETTE.muted,
            fontSize: 11,
            position: "top",
          },
          data: [
            {
              name: "峰值",
              coord: [hours[maxIdx], actual[maxIdx]],
              value: actual[maxIdx],
            },
          ],
        },
        markLine: {
          silent: true,
          symbol: "none",
          lineStyle: { color: "rgba(76,141,255,.5)", type: "dashed", width: 1 },
          label: {
            show: true,
            formatter: "当前",
            position: "end",
            color: PALETTE.blue,
            fontSize: 11,
            distance: 6,
          },
          data: [{ xAxis: `${String(curHour).padStart(2, "0")}:00` }],
        },
      },
    ],
  });
  charts.push(chart);
};

const initGaugeChart = () => {
  const el = gaugeChart.value;
  if (!el) return;
  const chart = echarts.init(el);
  const rate = statistics.value.onlineRate;
  chart.setOption({
    series: [
      {
        type: "gauge",
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        radius: "92%",
        center: ["50%", "56%"],
        pointer: { show: false },
        progress: {
          show: true,
          roundCap: true,
          width: 10,
          itemStyle: { color: PALETTE.green },
        },
        axisLine: {
          lineStyle: { width: 10, color: [[1, "rgba(130,165,210,.10)"]] },
        },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        detail: {
          valueAnimation: true,
          formatter: "{value}%",
          color: "#F2F6FB",
          fontSize: 30,
          fontWeight: 700,
          fontFamily:
            "Inter, Roboto, 'DIN', 'Helvetica Neue', Arial, sans-serif",
          offsetCenter: [0, "2%"],
        },
        title: {
          show: true,
          offsetCenter: [0, "34%"],
          color: PALETTE.dim,
          fontSize: 12,
        },
        data: [{ value: rate, name: "全网在线率" }],
      },
    ],
  });
  charts.push(chart);
};

const initTypeChart = () => {
  const el = typeChart.value;
  if (!el) return;
  const chart = echarts.init(el);
  chart.setOption({
    tooltip: { ...tipStyle },
    radar: {
      indicator: [
        { name: "巡检", max: 100 },
        { name: "监测", max: 100 },
        { name: "航拍", max: 100 },
        { name: "物流", max: 100 },
        { name: "巡逻", max: 100 },
        { name: "测绘", max: 100 },
      ],
      radius: "66%",
      center: ["50%", "52%"],
      splitNumber: 4,
      axisName: { color: PALETTE.dim, fontSize: 12 },
      splitLine: { lineStyle: { color: "rgba(130,165,210,.08)" } },
      splitArea: {
        areaStyle: {
          color: ["rgba(130,165,210,.02)", "rgba(130,165,210,.04)"],
        },
      },
      axisLine: { lineStyle: { color: "rgba(130,165,210,.08)" } },
    },
    series: [
      {
        type: "radar",
        data: [
          {
            value: [82, 74, 66, 58, 71, 47],
            name: "任务类型",
            areaStyle: { color: "rgba(76,141,255,.18)" },
            lineStyle: { color: PALETTE.blue, width: 2 },
            itemStyle: { color: PALETTE.blue },
            symbolSize: 4,
          },
        ],
      },
    ],
  });
  charts.push(chart);
};

const handleResize = () => charts.forEach((c) => c.resize());

const updateClock = () => {
  const now = new Date();
  currentTime.value = now.toLocaleTimeString("zh-CN", { hour12: false });
  currentDate.value = now.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
  });
};

const simulateLogs = () => {
  const messages = [
    {
      type: "warning",
      message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 检测到障碍物，正在自动规避`,
    },
    {
      type: "info",
      message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 已完成航线任务并返航`,
    },
    {
      type: "error",
      message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 电量低于 20%，请及时处置`,
    },
    {
      type: "success",
      message: `无人机 UAV-${Math.floor(Math.random() * 9000 + 1000)} 数据采集任务已归档`,
    },
  ];
  logInterval = setInterval(
    () =>
      droneStore.addLog(messages[Math.floor(Math.random() * messages.length)]),
    5000,
  );
};

onMounted(() => {
  droneStore.initializeTasks();
  droneStore.initializeLogs();
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
  setTimeout(() => {
    initTrendChart();
    initGaugeChart();
    initTypeChart();
  }, 80);
  simulateLogs();
  window.addEventListener("resize", handleResize);
});

onUnmounted(() => {
  charts.forEach((c) => c.dispose());
  clearInterval(logInterval);
  clearInterval(clockInterval);
  window.removeEventListener("resize", handleResize);
});
</script>

<style scoped>
/* ==========================================================================
   设计变量 · 深灰蓝 · 现代航空指挥中心
   ========================================================================== */
.dashboard {
  --bg: #07101d; /* 页面背景 */
  --bg-1: #0c1626; /* 一级区域背景 */
  --card: #101c2b; /* 普通卡片背景 */
  --card-hover: #16263a; /* Hover 卡片 */
  --card-focus: #142a42; /* 重点卡片（主视觉） */
  --text: #f2f6fb; /* 主要文字 */
  --text-2: #a7b4c6; /* 次级文字 */
  --text-3: #728199; /* 弱化文字 */
  --blue: #4c8dff; /* 主强调蓝 */
  --cyan: #33d6ff; /* 电光青 */
  --green: #58d68d; /* 正常/完成 */
  --amber: #f6c453; /* 注意 */
  --red: #ff6b6b; /* 异常/危险 */
  --border: rgba(130, 165, 210, 0.14); /* 冷蓝倾向边框 */
  --border-strong: rgba(130, 165, 210, 0.26);
  --card-shadow:
    inset 1px 1px 0 rgba(255, 255, 255, 0.1),
    inset -1px -1px 0 rgba(2, 8, 16, 0.8),
    0 8px 0 #07111d,
    0 13px 15px rgba(0, 0, 0, 0.38),
    0 25px 42px rgba(0, 0, 0, 0.3);
  --card-shadow-hover:
    inset 1px 1px 0 rgba(255, 255, 255, 0.12),
    inset -1px -1px 0 rgba(2, 8, 16, 0.76),
    0 10px 0 #060f19,
    0 16px 19px rgba(0, 0, 0, 0.42),
    0 30px 48px rgba(0, 0, 0, 0.35);
  --font-num: "Inter", "Roboto", "DIN", "Helvetica Neue", Arial, sans-serif;

  position: relative;
  min-height: 100vh;
  background:
    radial-gradient(
      120% 70% at 50% -12%,
      rgba(76, 141, 255, 0.05) 0%,
      rgba(76, 141, 255, 0) 55%
    ),
    var(--bg);
  color: var(--text);
  overflow-x: hidden;
  font-family:
    "Inter", "HarmonyOS Sans SC", "PingFang SC", "Source Han Sans SC",
    "Microsoft YaHei", sans-serif;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

/* 极淡经纬网格（航空背景信息，向上渐隐） */
.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    linear-gradient(rgba(130, 165, 210, 0.028) 1px, transparent 1px),
    linear-gradient(90deg, rgba(130, 165, 210, 0.028) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(ellipse at 50% 0%, #000 22%, transparent 76%);
}

/* ==========================================================================
   顶部导航（64px）
   ========================================================================== */
.topbar {
  position: relative;
  z-index: 2;
  height: 64px;
  background: rgba(11, 21, 36, 0.85);
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(12px);
}
.topbar-inner {
  width: min(94vw, 1920px);
  height: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 32px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: none;
}
.brand-mark {
  width: 40px;
  height: 44px;
  display: grid;
  place-items: center;
  flex: none;
  padding: 3px;
  overflow: hidden;
  background: #fff;
  border: 1px solid rgba(130, 165, 210, 0.32);
  border-radius: 7px;
  box-shadow: 0 5px 14px rgba(0, 0, 0, 0.28);
}
.brand-mark img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
}
.brand-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.brand-copy h1 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.5px;
}
.brand-copy p {
  font-size: 11px;
  color: var(--text-3);
  letter-spacing: 1px;
}

.nav {
  display: flex;
  align-items: stretch;
  height: 100%;
  gap: 4px;
  margin: 0 auto;
}
.nav-item {
  position: relative;
  padding: 0 18px;
  border: 0;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: color 0.18s;
}
.nav-item::after {
  content: "";
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 0;
  height: 2px;
  background: transparent;
  border-radius: 1px;
}
.nav-item:hover {
  color: var(--text);
}
.nav-item.active {
  color: var(--text);
  font-weight: 600;
}
.nav-item.active::after {
  background: var(--blue);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 20px;
  flex: none;
}
.sys-state {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--green);
  font-size: 12px;
}
.sys-state i,
.live-tag i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--green);
  animation: breathe 2.8s ease-in-out infinite;
}
.sys-clock {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.25;
}
.sys-clock span {
  font-size: 11px;
  color: var(--text-3);
}
.sys-clock strong {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
  font-family: var(--font-num);
  font-variant-numeric: tabular-nums;
}
.v-divider {
  width: 1px;
  height: 26px;
  background: var(--border);
}
.user {
  display: flex;
  align-items: center;
  gap: 10px;
}
.user-avatar {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  background: #1a293b;
  color: var(--text);
  border-radius: 8px;
  font-weight: 600;
  font-size: 13px;
  border: 1px solid var(--border-strong);
}
.user-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}
.user-meta strong {
  font-size: 13px;
  color: var(--text);
  font-weight: 500;
}
.user-meta span {
  color: var(--text-3);
  font-size: 11px;
}

@keyframes breathe {
  0%,
  100% {
    opacity: 1;
    box-shadow: 0 0 0 0 rgba(88, 214, 141, 0.35);
  }
  50% {
    opacity: 0.62;
    box-shadow: 0 0 0 5px rgba(88, 214, 141, 0);
  }
}

/* ==========================================================================
   工作区与页面标题
   ========================================================================== */
.workspace {
  position: relative;
  z-index: 1;
  width: min(94vw, 1920px);
  margin: 0 auto;
  padding: 28px 32px 40px;
}
.page-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 24px;
}
.page-title {
  font-size: 30px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.5px;
}
.page-sub {
  margin-top: 8px;
  color: var(--text-2);
  font-size: 13px;
}
.heading-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}
.range-tabs {
  display: flex;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 3px;
}
.range-tabs button {
  padding: 6px 14px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-2);
  cursor: pointer;
  font-size: 13px;
  transition: all 0.18s;
}
.range-tabs button.active {
  background: var(--card-hover);
  color: var(--text);
  font-weight: 500;
}
.update-time {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--text-3);
  font-size: 12px;
}
.update-time::before {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--blue);
}
.primary-action {
  height: 40px;
  padding: 0 20px;
  border: 0;
  border-radius: 8px;
  background: var(--blue);
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s;
}
.primary-action:hover {
  background: #5f99ff;
  transform: translateY(-1px);
}

/* ==========================================================================
   核心 KPI（大数字驱动 · 各自指标色）
   ========================================================================== */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}
.kpi-card {
  position: relative;
  overflow: hidden;
  padding: 18px 20px 16px;
  background: linear-gradient(145deg, #1c3149 0%, var(--card) 46%, #0e1928 100%);
  border: 1px solid var(--border);
  border-top-color: rgba(174, 202, 236, 0.34);
  border-bottom-color: rgba(4, 11, 20, 0.9);
  border-radius: 10px;
  box-shadow: var(--card-shadow);
  transition:
    background 0.18s,
    transform 0.18s,
    border-color 0.18s,
    box-shadow 0.18s;
}
.kpi-card:hover {
  background: linear-gradient(145deg, #1b3048 0%, var(--card-hover) 48%, #122236 100%);
  transform: translateY(-3px);
  border-color: var(--border-strong);
  box-shadow: var(--card-shadow-hover);
}
/* 顶部强调线 */
.kpi-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--tone), rgba(0, 0, 0, 0) 72%);
  opacity: 0.9;
}
/* 极淡背景辉光（水印） */
.kpi-card::after {
  content: "";
  position: absolute;
  top: -46%;
  right: -14%;
  width: 56%;
  height: 110%;
  background: radial-gradient(closest-side, var(--tone-soft), transparent);
  pointer-events: none;
}
.kpi-card.is-focus {
  border-color: rgba(51, 214, 255, 0.3);
}
.kpi-head {
  display: flex;
  align-items: center;
  gap: 9px;
  position: relative;
}
.kpi-icon {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 9px;
  background: var(--tone-soft);
}
.kpi-icon svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: var(--tone);
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.kpi-label {
  color: var(--text-2);
  font-size: 13px;
}
.kpi-value {
  position: relative;
  margin-top: 12px;
  font: 700 40px/1.05 var(--font-num);
  color: var(--tone);
  letter-spacing: -0.5px;
  text-shadow: 0 0 18px color-mix(in srgb, var(--tone) 22%, transparent);
}
.kpi-value small {
  margin-left: 7px;
  font:
    400 14px/1 "Inter",
    "Microsoft YaHei",
    sans-serif;
  color: var(--text-3);
  letter-spacing: 0;
}
.kpi-foot {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}
.spark {
  width: 96px;
  height: 36px;
  flex: 1;
  min-width: 0;
}
.spark polyline {
  fill: none;
  stroke-width: 2;
}
.spark polygon {
  opacity: 0.85;
}
.kpi-delta {
  color: var(--text-3);
  font-size: 12px;
  white-space: nowrap;
}
.kpi-delta.up {
  color: var(--green);
}
.kpi-delta.down {
  color: var(--red);
}

/* ==========================================================================
   主视觉区
   ========================================================================== */
.hero-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}
.trend-card {
  grid-column: span 8;
}
.summary-card {
  grid-column: span 4;
}

/* ==========================================================================
   面板通用
   ========================================================================== */
.content-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 20px;
}
.panel {
  position: relative;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: linear-gradient(145deg, #1c3149 0%, var(--card) 44%, #0e1928 100%);
  border: 1px solid var(--border);
  border-top-color: rgba(174, 202, 236, 0.34);
  border-bottom-color: rgba(4, 11, 20, 0.9);
  border-radius: 10px;
  box-shadow: var(--card-shadow);
  transform: translateZ(0);
  transition:
    border-color 0.18s,
    transform 0.18s,
    box-shadow 0.18s;
}
.panel:hover {
  border-color: var(--border-strong);
  transform: translateY(-3px);
  box-shadow: var(--card-shadow-hover);
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 14px;
  border-bottom: 1px solid var(--border);
}
.panel-title h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
  letter-spacing: 0.3px;
}
.panel-title p {
  margin-top: 4px;
  color: var(--text-3);
  font-size: 12px;
}
.panel-tools {
  display: flex;
  align-items: center;
  gap: 16px;
}
.text-button {
  border: 0;
  background: none;
  color: var(--text-2);
  cursor: pointer;
  font-size: 12px;
  transition: color 0.18s;
}
.text-button:hover {
  color: var(--text);
}
.text-button span {
  font-size: 16px;
  vertical-align: -1px;
}
.chart-legend {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--text-2);
  font-size: 12px;
}
.chart-legend i {
  width: 12px;
  height: 3px;
  border-radius: 2px;
}
.lg-actual {
  background: var(--blue);
}
.lg-plan {
  background: rgba(255, 255, 255, 0.35);
}
.live-tag {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--green);
  font-size: 12px;
}

/* 重点卡片：主视觉（克制蓝色径向渐变 + 更亮背景） */
.trend-card {
  background:
    radial-gradient(
      130% 72% at 50% -10%,
      rgba(76, 141, 255, 0.16) 0%,
      rgba(76, 141, 255, 0.045) 42%,
      rgba(20, 42, 66, 0) 72%
    ),
    linear-gradient(145deg, #19344f 0%, var(--card-focus) 46%, #102238 100%);
  border-color: rgba(130, 165, 210, 0.18);
}

/* 布局分配 */
.task-card {
  grid-column: span 5;
}
.region-card {
  grid-column: span 4;
}
.airspace-card {
  grid-column: span 3;
}
.gauge-card {
  grid-column: span 4;
}
.signal-card {
  grid-column: span 4;
}
.type-card {
  grid-column: span 4;
}
.log-card {
  grid-column: span 12;
}

.chart {
  width: 100%;
}
.chart-lg {
  height: 340px;
}
.chart-md {
  height: 240px;
}

/* ==========================================================================
   实时运行态势摘要
   ========================================================================== */
.summary-body {
  flex: 1;
  display: grid;
  grid-template-rows: minmax(152px, 1fr) auto;
  gap: 16px;
  padding: 18px 20px 20px;
}
.summary-overview {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr);
  align-items: center;
  gap: 18px;
}
.summary-ring {
  position: relative;
  width: 132px;
  height: 132px;
  flex: none;
  border-radius: 50%;
  box-shadow: 0 0 28px rgba(76, 141, 255, 0.12);
}
.summary-ring-inner {
  position: absolute;
  inset: 17px;
  border-radius: 50%;
  background: var(--card);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.summary-ring-inner strong {
  font: 700 24px/1 var(--font-num);
  color: var(--blue);
  text-shadow: 0 0 16px rgba(76, 141, 255, 0.24);
}
.summary-ring-inner span {
  font-size: 11px;
  color: var(--text-3);
  margin-top: 4px;
}
.summary-legend {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.summary-legend-row {
  display: grid;
  grid-template-columns: 8px minmax(48px, 1fr) auto 42px;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 7px 9px;
  border: 1px solid rgba(130, 165, 210, 0.09);
  border-left-color: var(--status-color);
  border-radius: 7px;
  background: rgba(130, 165, 210, 0.045);
  font-size: 13px;
}
.summary-legend-row i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}
.summary-legend-row span {
  color: var(--text-2);
}
.summary-legend-row em {
  font-style: normal;
  font-weight: 700;
  font-family: var(--font-num);
}
.summary-legend-row > small {
  color: var(--text-3);
  font-weight: 400;
  font: 400 11px/1 var(--font-num);
  text-align: right;
}
.summary-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
}
.sum-metric {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  padding: 11px 10px 10px;
  border: 1px solid rgba(130, 165, 210, 0.1);
  border-radius: 8px;
  background: linear-gradient(
    145deg,
    rgba(130, 165, 210, 0.075),
    rgba(130, 165, 210, 0.025)
  );
}
.sum-metric strong {
  font: 700 24px/1 var(--font-num);
}
.sum-metric strong small {
  font:
    400 12px/1 "Inter",
    "Microsoft YaHei",
    sans-serif;
  margin-left: 2px;
  color: var(--text-3);
}
.sum-metric span {
  color: var(--text-3);
  font-size: 12px;
}

/* ==========================================================================
   任务运行监管
   ========================================================================== */
.task-tabs {
  display: flex;
  gap: 24px;
  height: 48px;
  padding: 0 20px;
  align-items: center;
  border-bottom: 1px solid var(--border);
}
.tab-btn {
  height: 100%;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--text-2);
  cursor: pointer;
  font-size: 13px;
  transition: color 0.18s;
}
.tab-btn span {
  margin-left: 5px;
  padding: 1px 7px;
  background: rgba(130, 165, 210, 0.1);
  border-radius: 8px;
  color: var(--text-3);
  font-size: 11px;
}
.tab-btn.active {
  border-color: var(--blue);
  color: var(--text);
  font-weight: 500;
}
.tab-btn.active span {
  background: rgba(76, 141, 255, 0.16);
  color: var(--blue);
}
.task-list {
  padding: 8px 20px 14px;
}
.task-item {
  display: grid;
  grid-template-columns: 8px minmax(180px, 1fr) minmax(120px, 0.55fr) 60px;
  align-items: center;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(130, 165, 210, 0.07);
  transition: opacity 0.18s;
}
.task-item:last-child {
  border-bottom: 0;
}
.task-item.completed {
  opacity: 0.55;
}
.task-dot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: var(--text-3);
}
.task-dot.in_progress {
  background: var(--blue);
}
.task-dot.completed {
  background: var(--green);
}
.task-dot.pending {
  background: var(--text-3);
}
.task-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.task-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: var(--text);
  font-weight: 500;
}
.task-id {
  color: var(--text-3);
  font-size: 11px;
  font-family: var(--font-num);
}
.task-progress {
  display: flex;
  align-items: center;
  gap: 10px;
}
.progress-track {
  flex: 1;
  height: 5px;
  overflow: hidden;
  background: rgba(130, 165, 210, 0.1);
  border-radius: 3px;
}
.progress-track i {
  display: block;
  height: 100%;
  border-radius: 3px;
  transition: width 0.4s ease;
}
.progress-track i.in_progress {
  background: var(--blue);
}
.progress-track i.completed {
  background: var(--green);
}
.progress-track i.pending {
  background: var(--text-3);
}
.task-progress > span {
  width: 32px;
  color: var(--text-3);
  font-size: 11px;
  text-align: right;
  font-family: var(--font-num);
}
.status-tag {
  justify-self: end;
  width: 56px;
  padding: 4px 0;
  border: 1px solid;
  border-radius: 6px;
  font-size: 11px;
  text-align: center;
}
.status-tag.completed {
  color: var(--green);
  background: rgba(88, 214, 141, 0.1);
  border-color: rgba(88, 214, 141, 0.3);
}
.status-tag.in_progress {
  color: var(--blue);
  background: rgba(76, 141, 255, 0.1);
  border-color: rgba(76, 141, 255, 0.3);
}
.status-tag.pending {
  color: var(--text-2);
  background: rgba(130, 165, 210, 0.08);
  border-color: var(--border-strong);
}

/* ==========================================================================
   区域运行态势
   ========================================================================== */
.region-list {
  display: flex;
  flex-direction: column;
  padding: 8px 20px 16px;
}
.region-row {
  display: grid;
  grid-template-columns: 26px 64px 1fr 52px 48px;
  align-items: center;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid rgba(130, 165, 210, 0.07);
}
.region-row:last-child {
  border-bottom: 0;
}
.region-rank {
  color: var(--text-3);
  font-size: 12px;
  font-family: var(--font-num);
}
.region-row.top .region-rank {
  color: var(--blue);
  font-weight: 600;
}
.region-name {
  color: var(--text-2);
  font-size: 13px;
}
.region-row.top .region-name {
  color: var(--text);
  font-weight: 500;
}
.region-bar {
  height: 6px;
  border-radius: 3px;
  background: rgba(130, 165, 210, 0.1);
  overflow: hidden;
}
.region-bar i {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: var(--blue);
  opacity: 0.65;
}
.region-row.top .region-bar i {
  opacity: 1;
}
.region-count {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.2;
}
.region-count strong {
  font: 600 14px/1.2 var(--font-num);
  color: var(--text);
}
.region-count span {
  font-size: 11px;
  color: var(--text-3);
}
.region-change {
  text-align: right;
  font-size: 12px;
  font-family: var(--font-num);
}
.region-change.up {
  color: var(--green);
}
.region-change.down {
  color: var(--red);
}

/* ==========================================================================
   空域占用
   ========================================================================== */
.airspace-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 20px 18px;
}
.airspace-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.airspace-rate {
  font: 700 34px/1 var(--font-num);
  color: var(--text);
}
.airspace-head span {
  color: var(--text-3);
  font-size: 12px;
}
.airspace-bar {
  height: 8px;
  border-radius: 4px;
  background: rgba(130, 165, 210, 0.1);
  overflow: hidden;
}
.airspace-bar i {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: var(--blue);
}
.airspace-zones {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.zone-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-2);
}
.zone-row .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.zone-row em {
  margin-left: auto;
  font-style: normal;
  color: var(--text);
  font-weight: 600;
  font-family: var(--font-num);
}
.airspace-peak {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(130, 165, 210, 0.06);
  border: 1px solid var(--border);
}
.airspace-peak span {
  color: var(--text-3);
  font-size: 12px;
}
.airspace-peak strong {
  color: var(--amber);
  font: 600 16px/1 var(--font-num);
}
.airspace-spark {
  width: 100%;
  height: 40px;
  margin-top: 2px;
}
.airspace-spark polyline {
  fill: none;
  stroke-width: 1.6;
}
.airspace-spark polygon {
  opacity: 0.8;
}
.airspace-spark-label {
  color: var(--text-3);
  font-size: 11px;
}

/* ==========================================================================
   通信链路 & 气象
   ========================================================================== */
.signal-list {
  padding: 16px 20px 4px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.signal-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.signal-name {
  width: 74px;
  color: var(--text-2);
  font-size: 12px;
}
.signal-bars {
  display: flex;
  gap: 3px;
  flex: 1;
  align-items: flex-end;
}
.signal-bars i {
  width: 8px;
  height: 12px;
  background: rgba(130, 165, 210, 0.12);
  border-radius: 2px;
}
.signal-bars i.on {
  background: var(--blue);
}
.signal-row em {
  font-style: normal;
  color: var(--text);
  font-weight: 600;
  font-size: 13px;
  font-family: var(--font-num);
}
.signal-foot {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  padding: 16px 20px;
  margin-top: auto;
  border-top: 1px solid var(--border);
}
.weather-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  padding: 10px 4px;
  border-radius: 8px;
  background: rgba(130, 165, 210, 0.05);
  border: 1px solid var(--border);
}
.weather-cell span {
  color: var(--text-3);
  font-size: 11px;
}
.weather-cell strong {
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  font-family: var(--font-num);
}
.weather-cell small {
  font-size: 10px;
  color: var(--text-3);
  font-weight: 400;
}

/* ==========================================================================
   日志
   ========================================================================== */
.alert-summary {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--red);
  font-size: 12px;
}
.alert-summary .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.log-container {
  height: 250px;
  padding: 4px 20px 12px;
  overflow-y: auto;
}
.log-item {
  display: grid;
  grid-template-columns: 42px 1fr;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid rgba(130, 165, 210, 0.07);
}
.log-item:last-child {
  border-bottom: 0;
}
.log-level {
  align-self: start;
  padding: 3px 0;
  border-radius: 6px;
  text-align: center;
  font-size: 11px;
  background: rgba(130, 165, 210, 0.08);
  color: var(--text-2);
}
.log-level.warning {
  background: rgba(246, 196, 83, 0.12);
  color: var(--amber);
}
.log-level.error {
  background: rgba(255, 107, 107, 0.12);
  color: var(--red);
}
.log-level.success {
  background: rgba(88, 214, 141, 0.12);
  color: var(--green);
}
.log-level.info {
  background: rgba(76, 141, 255, 0.12);
  color: var(--blue);
}
.log-item p {
  line-height: 1.55;
  color: var(--text-2);
  font-size: 13px;
}
.log-item time {
  display: block;
  margin-top: 5px;
  color: var(--text-3);
  font-size: 11px;
  font-family: var(--font-num);
}

.log-container::-webkit-scrollbar {
  width: 6px;
}
.log-container::-webkit-scrollbar-thumb {
  background: rgba(130, 165, 210, 0.18);
  border-radius: 3px;
}

/* ==========================================================================
   响应式
   ========================================================================== */
@media (max-width: 1200px) {
  .trend-card {
    grid-column: span 7;
  }
  .summary-card {
    grid-column: span 5;
  }
  .task-card {
    grid-column: span 6;
  }
  .region-card {
    grid-column: span 6;
  }
  .airspace-card {
    grid-column: span 4;
  }
  .gauge-card,
  .signal-card,
  .type-card {
    grid-column: span 4;
  }
}
@media (max-width: 960px) {
  .topbar-inner {
    padding: 0 22px;
  }
  .nav {
    display: none;
  }
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .trend-card,
  .summary-card,
  .task-card,
  .region-card,
  .airspace-card,
  .gauge-card,
  .signal-card,
  .type-card {
    grid-column: span 6;
  }
  .log-card {
    grid-column: span 12;
  }
}
@media (max-width: 640px) {
  .topbar {
    height: 60px;
  }
  .topbar-inner {
    padding: 0 16px;
  }
  .brand-copy p,
  .user-meta,
  .sys-clock span,
  .v-divider {
    display: none;
  }
  .workspace {
    padding: 16px;
  }
  .stats-grid {
    grid-template-columns: 1fr;
  }
  .trend-card,
  .summary-card,
  .task-card,
  .region-card,
  .airspace-card,
  .gauge-card,
  .signal-card,
  .type-card {
    grid-column: span 12;
  }
  .heading-actions {
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
  }
  .update-time {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sys-state i,
  .live-tag i {
    animation: none;
  }
  .kpi-card,
  .panel,
  .primary-action,
  .nav-item,
  .tab-btn,
  .text-button,
  .range-tabs button {
    transition: none;
  }
  .kpi-card:hover {
    transform: none;
  }
}
</style>
