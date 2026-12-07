<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { cubicBezier, EASINGS, bezierCss } from '../utils/easing.js'
import { useInView } from '../composables/useInView.js'

// 动效实验室：四个控制点决定一条三次贝塞尔曲线。
// 曲线画在 SVG 上（矢量、放大不糊），同时把同一组参数交给 CSS 动画去跑那个方块 ——
// 这样你看到的曲线和浏览器真实执行的缓动是同一个东西。
const points = ref([0.16, 1, 0.3, 1])
const active = ref('easeOut')
const stage = ref(null)
const rail = ref(null)
const ball = ref(null)
const visible = useInView(stage, 0.05, true)
const copied = ref(false)

// 方块的位置由我们自己的 cubicBezier 函数逐帧算出来，
// 所以「看到的曲线」和「方块的运动」一定来自同一组数字。
let raf = 0
let startAt = 0
const DURATION = 1900

function tick(now) {
  if (!startAt) startAt = now
  const t = ((now - startAt) % (DURATION * 2)) / DURATION
  const p = t <= 1 ? t : 2 - t
  const eased = curve.value(p)
  const max = rail.value ? rail.value.clientWidth - 38 : 0
  if (ball.value) {
    ball.value.style.transform = 'translateX(' + (eased * max).toFixed(2) + 'px)'
  }
  raf = requestAnimationFrame(tick)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}

// 同步跑第一帧：方块在挂载完成的同一刻就位，不等下一次动画帧。
// tick 末尾会自己预约下一帧，循环随之启动；先 cancel 掉 setup 阶段可能预约的那一帧。
onMounted(() => {
  cancelAnimationFrame(raf)
  tick(performance.now())
})
onBeforeUnmount(() => cancelAnimationFrame(raf))

// 动画循环只由「是否在视口内」驱动：滚出屏幕就 cancel，省电。
// immediate 必须加：useInView 的初始值是 null（还没测过），
// 只有让第一次观察结果也触发一次，屏幕外的元素才不会从一开始就空跑。
watch(
  visible,
  (v) => {
    if (v) loop()
    else cancelAnimationFrame(raf)
  },
  { immediate: true },
)

const curve = computed(() => cubicBezier(points.value[0], points.value[1], points.value[2], points.value[3]))
const css = computed(() => bezierCss(points.value))
const current = computed(() => EASINGS.find((e) => e.id === active.value))

const Y0 = 90
const YK = 46
const yToPx = (y) => +(Y0 - y * YK).toFixed(2)

const path = computed(() => {
  const f = curve.value
  let d = ''
  for (let i = 0; i <= 72; i++) {
    const x = i / 72
    d += (i === 0 ? 'M' : 'L') + (x * 100).toFixed(2) + ' ' + yToPx(f(x))
  }
  return d
})

const areaPath = computed(() => path.value + ' L100 ' + Y0 + ' L0 ' + Y0 + ' Z')

const handles = computed(() => [
  { id: 'p1', x: +(points.value[0] * 100).toFixed(2), y: yToPx(points.value[1]) },
  { id: 'p2', x: +(points.value[2] * 100).toFixed(2), y: yToPx(points.value[3]) },
])

const fields = [
  { key: 0, label: 'x1', min: 0, max: 1, step: 0.01 },
  { key: 1, label: 'y1', min: -0.2, max: 1.6, step: 0.01 },
  { key: 2, label: 'x2', min: 0, max: 1, step: 0.01 },
  { key: 3, label: 'y2', min: -0.2, max: 1.6, step: 0.01 },
]

function pick(item) {
  active.value = item.id
  points.value = item.p.slice()
}

function manual() {
  active.value = 'custom'
}

async function copyCode() {
  const text = 'transition: transform 480ms ' + css.value + ';'
  try {
    await navigator.clipboard.writeText(text)
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1300)
}
</script>

<template>
  <div class="lab">
    <div ref="stage" class="chart">
      <svg viewBox="-12 -12 124 114" preserveAspectRatio="xMidYMid meet" role="img" aria-label="缓动曲线">
        <defs>
          <linearGradient id="ez-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#c8ff4d" stop-opacity="0.22" />
            <stop offset="1" stop-color="#c8ff4d" stop-opacity="0" />
          </linearGradient>
        </defs>

        <g class="grid">
          <line v-for="n in 5" :key="'v' + n" :x1="n * 20" y1="-6" :x2="n * 20" y2="96" />
          <line v-for="n in 5" :key="'h' + n" x1="0" :y1="yToPx(n * 0.25)" x2="100" :y2="yToPx(n * 0.25)" />
        </g>

        <line class="axis" x1="0" :y1="Y0" x2="100" :y2="Y0" />
        <line class="axis" x1="0" :y1="yToPx(1)" x2="100" :y2="yToPx(1)" />
        <text class="tick" x="102" :y="Y0 + 3">0</text>
        <text class="tick" x="102" :y="yToPx(1) + 3">1</text>
        <text class="tick" x="-4" :y="Y0 + 3" text-anchor="end">时间</text>
        <text class="tick" x="-4" :y="yToPx(1) + 3" text-anchor="end">进度</text>

        <path class="area" :d="areaPath" fill="url(#ez-fill)" />
        <path class="line" :d="path" />

        <line class="handle-line" x1="0" :y1="Y0" :x2="handles[0].x" :y2="handles[0].y" />
        <line class="handle-line" x1="100" :y1="yToPx(1)" :x2="handles[1].x" :y2="handles[1].y" />
        <circle class="handle" :cx="handles[0].x" :cy="handles[0].y" r="3.2" />
        <circle class="handle" :cx="handles[1].x" :cy="handles[1].y" r="3.2" />
      </svg>

      <div class="runner">
        <div ref="rail" class="rail">
          <div ref="ball" class="ball"></div>
        </div>
        <div class="runner-note">
          <span>方块位置由同一条 {{ css }} 逐帧算出</span>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="seg">
        <button
          v-for="item in EASINGS"
          :key="item.id"
          type="button"
          :class="{ on: active === item.id }"
          @click="pick(item)"
        >
          {{ item.label }}
        </button>
      </div>

      <p class="note">
        {{ active === 'custom' ? '手动调过控制点了，这就是你自己写出来的曲线。' : current.note }}
      </p>

      <div class="fields">
        <label v-for="f in fields" :key="f.label" class="field">
          <span class="field-head">
            <span>{{ f.label }}</span>
            <b>{{ points[f.key].toFixed(2) }}</b>
          </span>
          <input
            v-model.number="points[f.key]"
            type="range"
            :min="f.min"
            :max="f.max"
            :step="f.step"
            @input="manual"
          />
        </label>
      </div>

      <button class="code" type="button" @click="copyCode">
        <code>transition: transform 480ms {{ css }};</code>
        <span>{{ copied ? '已复制' : '复制' }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.lab {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 18px;
  align-items: stretch;
}

.chart {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 18px 18px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

svg {
  width: 100%;
  height: 380px;
  display: block;
}

.grid line {
  stroke: rgba(233, 237, 245, 0.07);
  stroke-width: 0.5;
}

.axis {
  stroke: rgba(233, 237, 245, 0.22);
  stroke-width: 0.6;
  stroke-dasharray: 2 2;
}

.tick {
  font-family: var(--mono);
  font-size: 5px;
  fill: #6b7387;
}

.line {
  fill: none;
  stroke: var(--lime);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.handle-line {
  stroke: rgba(255, 106, 61, 0.55);
  stroke-width: 0.6;
}

.handle {
  fill: #ff6a3d;
}

.runner {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.rail {
  position: relative;
  height: 38px;
  border-radius: 999px;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  padding: 0 6px;
  display: flex;
  align-items: center;
  overflow: hidden;
}

.ball {
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: linear-gradient(135deg, var(--lime), #8fd11f);
  will-change: transform;
}

.runner-note {
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--text-mute);
  word-break: break-all;
}

.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.seg {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.seg button {
  border: 1px solid var(--line);
  background: var(--bg-soft);
  color: var(--text-dim);
  font-size: 13px;
  padding: 7px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.16s, background-color 0.16s, border-color 0.16s;
}

.seg button.on {
  background: var(--lime);
  border-color: var(--lime);
  color: #08090c;
  font-weight: 600;
}

.note {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-dim);
  min-height: 44px;
}

.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 16px;
}

.field-head {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  color: var(--text-dim);
  margin-bottom: 6px;
}

.field-head b {
  font-family: var(--mono);
  font-weight: 500;
  color: var(--text);
}

input[type='range'] {
  -webkit-appearance: none;
  appearance: none;
  /* 浏览器 UA 样式给 range 默认加了 margin: 2px。
     不清掉的话 width: 100% 会比容器宽出 4px，滑块右侧溢出面板。 */
  margin: 0;
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: rgba(233, 237, 245, 0.14);
  outline: none;
  cursor: pointer;
}

input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--lime);
  border: 2px solid #08090c;
}

input[type='range']::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--lime);
  border: 2px solid #08090c;
}

.code {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  text-align: left;
  background: var(--bg-soft);
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  cursor: pointer;
  transition: border-color 0.16s;
}

.code:hover {
  border-color: var(--lime);
}

.code code {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--text);
  word-break: break-all;
}

.code span {
  font-size: 12px;
  color: var(--lime);
  white-space: nowrap;
}

@media (max-width: 900px) {
  .lab {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
