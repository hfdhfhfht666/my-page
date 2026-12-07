<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useInView } from '../composables/useInView.js'

// 光谱棱镜：真的按斯涅尔定律算折射，不是画个示意图。
// 白光里七种波长的折射率略有差别（正常色散：波长越短折射率越大），
// 所以穿过棱镜后每种颜色的偏折角度不同，白光就被「拆」开了。
const incident = ref(48)
const apexAngle = ref(60)
const dispersion = ref(0.03)

const wrap = ref(null)
const canvas = ref(null)
const visible = useInView(wrap, 0.05, true)

const WAVES = [
  { nm: 660, color: '#ff3b3b' },
  { nm: 620, color: '#ff8a3d' },
  { nm: 580, color: '#ffd23d' },
  { nm: 540, color: '#5ee07a' },
  { nm: 500, color: '#3dd1ff' },
  { nm: 460, color: '#4d7cff' },
  { nm: 420, color: '#b05cff' },
]
const N0 = 1.52

const nRed = computed(() => (N0 - dispersion.value * ((660 - 550) / 100)).toFixed(3))
const nViolet = computed(() => (N0 - dispersion.value * ((420 - 550) / 100)).toFixed(3))

let raf = 0
let ctx = null
let w = 0
let h = 0
let dragging = false
let geo = null

function resize() {
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = el.clientWidth
  h = el.clientHeight
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function norm(v) {
  const l = Math.sqrt(v.x * v.x + v.y * v.y) || 1
  return { x: v.x / l, y: v.y / l }
}

// 向量形式的折射定律：inc 是入射方向，n 是法线（与入射方向相对），eta 是两种介质的折射率之比
function refract(inc, n, eta) {
  const cosi = -(inc.x * n.x + inc.y * n.y)
  const k = 1 - eta * eta * (1 - cosi * cosi)
  if (k < 0) return null
  return {
    x: eta * inc.x + (eta * cosi - Math.sqrt(k)) * n.x,
    y: eta * inc.y + (eta * cosi - Math.sqrt(k)) * n.y,
  }
}

// 射线 p + t*d 与线段 a-b 求交
function hit(p, d, a, b) {
  const ex = b.x - a.x
  const ey = b.y - a.y
  const den = d.x * ey - d.y * ex
  if (Math.abs(den) < 1e-9) return null
  const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / den
  if (t <= 0) return null
  return { x: p.x + d.x * t, y: p.y + d.y * t }
}

function build() {
  const cx = w / 2
  const cy = h * 0.5
  const s = Math.min(w, h) * 0.36
  const half = (apexAngle.value / 2) * (Math.PI / 180)
  const halfBase = s * Math.sin(half)
  const height = s * Math.cos(half)
  const apex = { x: cx, y: cy - height * 0.55 }
  const left = { x: cx - halfBase, y: cy + height * 0.45 }
  const right = { x: cx + halfBase, y: cy + height * 0.45 }

  // 入射点：左侧面靠上一点
  const P = { x: apex.x + (left.x - apex.x) * 0.52, y: apex.y + (left.y - apex.y) * 0.52 }

  // 左侧面外法线（指向左上）
  const d1 = norm({ x: left.x - apex.x, y: left.y - apex.y })
  let n1 = { x: -d1.y, y: d1.x }
  if (n1.x > 0) {
    n1.x = -n1.x
    n1.y = -n1.y
  }

  // 入射方向：把「指向棱镜内部」的方向旋转一个入射角
  const base = Math.atan2(-n1.y, -n1.x)
  const ang = base - (incident.value * Math.PI) / 180
  const inc = { x: Math.cos(ang), y: Math.sin(ang) }

  return { apex, left, right, P, n1, inc }
}

function draw() {
  ctx.clearRect(0, 0, w, h)
  geo = build()

  // 棱镜
  ctx.beginPath()
  ctx.moveTo(geo.apex.x, geo.apex.y)
  ctx.lineTo(geo.left.x, geo.left.y)
  ctx.lineTo(geo.right.x, geo.right.y)
  ctx.closePath()
  ctx.fillStyle = 'rgba(233,237,245,0.06)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(233,237,245,0.4)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // 入射白光：从画面外打到入射点
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(geo.P.x - geo.inc.x * w, geo.P.y - geo.inc.y * w)
  ctx.lineTo(geo.P.x, geo.P.y)
  ctx.stroke()

  const far = Math.max(w, h) * 1.5
  for (let i = 0; i < WAVES.length; i++) {
    const wave = WAVES[i]
    const n = N0 - dispersion.value * ((wave.nm - 550) / 100)

    const inside = refract(geo.inc, geo.n1, 1 / n)
    if (!inside) continue
    const Q = hit(geo.P, inside, geo.apex, geo.right)
    if (!Q) continue

    // 右侧面法线，取与棱镜内光线相对的一侧
    const d2 = norm({ x: geo.right.x - geo.apex.x, y: geo.right.y - geo.apex.y })
    let n2 = { x: -d2.y, y: d2.x }
    if (inside.x * n2.x + inside.y * n2.y > 0) {
      n2.x = -n2.x
      n2.y = -n2.y
    }

    const out = refract(inside, n2, n)
    ctx.strokeStyle = wave.color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(geo.P.x, geo.P.y)
    ctx.lineTo(Q.x, Q.y)
    ctx.stroke()

    if (out) {
      ctx.beginPath()
      ctx.moveTo(Q.x, Q.y)
      ctx.lineTo(Q.x + out.x * far, Q.y + out.y * far)
      ctx.stroke()
    }
  }

  // 入射点标记
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(geo.P.x, geo.P.y, 3, 0, Math.PI * 2)
  ctx.fill()

  raf = requestAnimationFrame(draw)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(draw)
}

function onDown(e) {
  dragging = true
  e.currentTarget.setPointerCapture(e.pointerId)
}

function onMove(e) {
  if (!dragging || !geo) return
  const rect = canvas.value.getBoundingClientRect()
  const mx = e.clientX - rect.left
  const my = e.clientY - rect.top
  const ang = Math.atan2(my - geo.P.y, mx - geo.P.x)
  const out = Math.atan2(geo.n1.y, geo.n1.x)
  let d = Math.abs(((ang - out) * 180) / Math.PI)
  if (d > 180) d = 360 - d
  incident.value = Math.round(Math.min(75, Math.max(15, d)))
}

function onUp() {
  dragging = false
}

onMounted(() => {
  const el = canvas.value
  ctx = el.getContext('2d')
  resize()
  window.addEventListener('resize', resize)
  el.addEventListener('pointerdown', onDown)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerup', onUp)
  el.addEventListener('pointercancel', onUp)
  // 同步画出第一帧：画布在挂载完成的同一刻就有内容，不等下一次动画帧，
  // 所以从点击卡片到出现画面之间没有任何空白期。
  // draw() 末尾会自己预约下一帧，循环随之启动；先 cancel 掉 setup 阶段可能预约的那一帧，
  // 避免出现两个并行的循环。
  cancelAnimationFrame(raf)
  draw()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', resize)
})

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
</script>

<template>
  <div class="work">
    <div ref="wrap" class="stage">
      <canvas ref="canvas"></canvas>
      <span class="badge">拖动画面可以改变入射角</span>
    </div>

    <div class="controls">
      <label class="field">
        <span class="field-head">
          <span>入射角</span>
          <b>{{ incident }}°</b>
        </span>
        <input v-model.number="incident" type="range" min="15" max="75" step="1" />
      </label>
      <label class="field">
        <span class="field-head">
          <span>棱镜顶角</span>
          <b>{{ apexAngle }}°</b>
        </span>
        <input v-model.number="apexAngle" type="range" min="40" max="80" step="1" />
      </label>
      <label class="field">
        <span class="field-head">
          <span>色散强度</span>
          <b>{{ dispersion.toFixed(3) }}</b>
        </span>
        <input v-model.number="dispersion" type="range" min="0" max="0.08" step="0.005" />
      </label>

      <dl class="readout">
        <div>
          <dt>红光折射率</dt>
          <dd>{{ nRed }}</dd>
        </div>
        <div>
          <dt>紫光折射率</dt>
          <dd>{{ nViolet }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>

<style scoped>
.work {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 18px;
}

.stage {
  position: relative;
  min-height: 400px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: var(--panel);
  overflow: hidden;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: crosshair;
}

.badge {
  position: absolute;
  left: 16px;
  top: 14px;
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--text-mute);
  pointer-events: none;
}

.controls {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.field-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--text-dim);
  margin-bottom: 8px;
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

.readout {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.readout div {
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  background: var(--bg-soft);
}

.readout dt {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--text-mute);
  margin-bottom: 4px;
}

.readout dd {
  margin: 0;
  font-family: var(--mono);
  font-size: 15px;
  color: var(--text);
}

@media (max-width: 900px) {
  .work {
    grid-template-columns: minmax(0, 1fr);
  }

  .stage {
    min-height: 300px;
  }
}
</style>
