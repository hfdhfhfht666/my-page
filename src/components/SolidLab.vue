<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useInView } from '../composables/useInView.js'

// 三维实验室：没有用任何 3D 库，纯手写。
// 顶点 → 绕 Y 轴转 → 绕 X 轴转 → 透视投影 → 按深度排序 → 画。
// 这四步就是所有 3D 引擎的最小骨架。

function makeCube() {
  const verts = [
    [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1],
    [-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1],
  ]
  const faces = [
    [0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4],
    [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5],
  ]
  return { name: '立方体', verts, faces }
}

function makeOcta() {
  const verts = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  const faces = [
    [0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4],
    [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5],
  ]
  return { name: '八面体', verts, faces }
}

function makeIcosa() {
  const p = (1 + Math.sqrt(5)) / 2
  const verts = [
    [-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0],
    [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p],
    [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1],
  ]
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ]
  return { name: '二十面体', verts, faces }
}

function makeTorus() {
  const R = 1
  const r = 0.44
  const U = 24
  const V = 10
  const verts = []
  const faces = []
  for (let i = 0; i < U; i++) {
    const u = (i / U) * Math.PI * 2
    for (let j = 0; j < V; j++) {
      const v = (j / V) * Math.PI * 2
      verts.push([
        (R + r * Math.cos(v)) * Math.cos(u),
        r * Math.sin(v),
        (R + r * Math.cos(v)) * Math.sin(u),
      ])
    }
  }
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const a = i * V + j
      const b = ((i + 1) % U) * V + j
      const c = ((i + 1) % U) * V + ((j + 1) % V)
      const d = i * V + ((j + 1) % V)
      faces.push([a, b, c, d])
    }
  }
  return { name: '环面', verts, faces }
}

function countEdges(faces) {
  const set = new Set()
  faces.forEach((f) => {
    for (let i = 0; i < f.length; i++) {
      const a = f[i]
      const b = f[(i + 1) % f.length]
      set.add(a < b ? a + '-' + b : b + '-' + a)
    }
  })
  return set.size
}

const SHAPES = {
  cube: makeCube(),
  octa: makeOcta(),
  icosa: makeIcosa(),
  torus: makeTorus(),
}

// 每个形状量一下包围球半径，后面按它统一缩放，保证再大的模型也不会被画布裁掉
Object.values(SHAPES).forEach((s) => {
  s.radius = Math.max(
    ...s.verts.map((v) => Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]))
  )
})

const shapeId = ref('icosa')
const filled = ref(true)
const autoSpin = ref(true)
const wrap = ref(null)
const canvas = ref(null)
const visible = useInView(wrap, 0.05, true)

const shape = computed(() => SHAPES[shapeId.value])
const stats = computed(() => ({
  verts: shape.value.verts.length,
  faces: shape.value.faces.length,
  edges: countEdges(shape.value.faces),
}))

const angle = ref({ x: 0, y: 0 })

let raf = 0
let ctx = null
let w = 0
let h = 0
let rot = { x: 0.45, y: 0.7 }
let dragging = false
let last = { x: 0, y: 0 }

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

function render() {
  ctx.clearRect(0, 0, w, h)
  const s = shape.value
  const cx = w / 2
  const cy = h / 2
  const scale = (Math.min(w, h) * 0.44) / (s.radius * 1.75)
  const cam = 4.4
  const fov = cam * 1.15

  const cosY = Math.cos(rot.y)
  const sinY = Math.sin(rot.y)
  const cosX = Math.cos(rot.x)
  const sinX = Math.sin(rot.x)

  const proj = s.verts.map((v) => {
    const x1 = v[0] * cosY + v[2] * sinY
    const z1 = -v[0] * sinY + v[2] * cosY
    const y2 = v[1] * cosX - z1 * sinX
    const z2 = v[1] * sinX + z1 * cosX
    const k = fov / (cam + z2)
    return { x: cx + x1 * k * scale, y: cy - y2 * k * scale, z: z2 }
  })

  const list = s.faces.map((f) => {
    let z = 0
    for (let i = 0; i < f.length; i++) z += proj[f[i]].z
    return { f, z: z / f.length }
  })
  // 画家算法：离相机远的先画，近的后画盖在上面
  list.sort((a, b) => b.z - a.z)

  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    ctx.beginPath()
    for (let j = 0; j < item.f.length; j++) {
      const p = proj[item.f[j]]
      if (j === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.closePath()
    const depth = Math.min(1, Math.max(0, (item.z + 1.4) / 2.8))
    const near = 1 - depth
    if (filled.value) {
      ctx.fillStyle = 'rgba(200,255,77,' + (0.015 + near * 0.06).toFixed(3) + ')'
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(200,255,77,' + (0.16 + near * 0.5).toFixed(3) + ')'
    ctx.lineWidth = 0.6 + near * 1.2
    ctx.stroke()
  }

  for (let i = 0; i < proj.length; i++) {
    const p = proj[i]
    const near = 1 - Math.min(1, Math.max(0, (p.z + 1.4) / 2.8))
    ctx.fillStyle = 'rgba(255,106,61,' + (0.25 + near * 0.6).toFixed(3) + ')'
    ctx.beginPath()
    ctx.arc(p.x, p.y, 1.2 + near * 1.6, 0, Math.PI * 2)
    ctx.fill()
  }

  angle.value = { x: Math.round((rot.x * 180) / Math.PI) % 360, y: Math.round((rot.y * 180) / Math.PI) % 360 }
}

function step() {
  if (!dragging && autoSpin.value) {
    rot.y += 0.006
    rot.x += 0.0022
  }
  render()
  raf = requestAnimationFrame(step)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(step)
}

function onDown(e) {
  dragging = true
  last = { x: e.clientX, y: e.clientY }
  e.currentTarget.setPointerCapture(e.pointerId)
}

function onMove(e) {
  if (!dragging) return
  rot.y += (e.clientX - last.x) * 0.008
  rot.x += (e.clientY - last.y) * 0.008
  last = { x: e.clientX, y: e.clientY }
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
  // step() 末尾会自己预约下一帧，循环随之启动；先 cancel 掉 setup 阶段可能预约的那一帧，
  // 避免出现两个并行的循环。
  cancelAnimationFrame(raf)
  step()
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
  <div class="lab">
    <div ref="wrap" class="viewport">
      <canvas ref="canvas"></canvas>
      <div class="hud">
        <span>顶点 {{ stats.verts }}</span>
        <span>面 {{ stats.faces }}</span>
        <span>边 {{ stats.edges }}</span>
      </div>
      <div class="hint">拖拽旋转</div>
    </div>

    <div class="panel">
      <div class="seg">
        <button
          v-for="(item, key) in SHAPES"
          :key="key"
          type="button"
          :class="{ on: shapeId === key }"
          @click="shapeId = key"
        >
          {{ item.name }}
        </button>
      </div>

      <div class="toggles">
        <button class="toggle" type="button" :class="{ on: autoSpin }" @click="autoSpin = !autoSpin">
          <i></i> 自动旋转
        </button>
        <button class="toggle" type="button" :class="{ on: filled }" @click="filled = !filled">
          <i></i> 填充面片
        </button>
      </div>

      <dl class="readout">
        <div>
          <dt>投影</dt>
          <dd>透视 · 相机距离 4.4</dd>
        </div>
        <div>
          <dt>绕 X 轴</dt>
          <dd>{{ angle.x }}°</dd>
        </div>
        <div>
          <dt>绕 Y 轴</dt>
          <dd>{{ angle.y }}°</dd>
        </div>
        <div>
          <dt>排序</dt>
          <dd>画家算法（远 → 近）</dd>
        </div>
      </dl>

    </div>
  </div>
</template>

<style scoped>
.lab {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 18px;
}

.viewport {
  position: relative;
  min-height: 380px;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: radial-gradient(circle at 50% 40%, rgba(200, 255, 77, 0.07), transparent 62%), var(--panel);
  overflow: hidden;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
}

canvas:active {
  cursor: grabbing;
}

.hud {
  position: absolute;
  left: 16px;
  top: 16px;
  display: flex;
  gap: 8px;
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--text-dim);
  pointer-events: none;
}

.hud span {
  padding: 5px 9px;
  border-radius: 999px;
  background: rgba(8, 9, 12, 0.6);
  border: 1px solid var(--line);
}

.hint {
  position: absolute;
  right: 16px;
  bottom: 16px;
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--text-mute);
  pointer-events: none;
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

.toggles {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--line);
  background: var(--bg-soft);
  color: var(--text-dim);
  font-size: 13px;
  padding: 8px 12px;
  border-radius: 999px;
  cursor: pointer;
}

.toggle i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(233, 237, 245, 0.25);
  transition: background-color 0.16s;
}

.toggle.on {
  color: var(--text);
  border-color: var(--line-strong);
}

.toggle.on i {
  background: var(--lime);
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
  font-size: 13px;
  color: var(--text);
}

.note {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: var(--text-dim);
}

@media (max-width: 900px) {
  .lab {
    grid-template-columns: minmax(0, 1fr);
  }

  .viewport {
    min-height: 300px;
  }
}
</style>
