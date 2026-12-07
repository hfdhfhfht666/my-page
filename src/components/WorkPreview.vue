<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useInView } from '../composables/useInView.js'

// 卡片里的迷你预览：每个作品一个小动画，只在卡片进入视口时运行。
// 这里不做交互（交互在详情区），所以画得很轻，一屏六张卡片也不掉帧。
const props = defineProps({
  kind: { type: String, required: true },
})

const wrap = ref(null)
const canvas = ref(null)
const visible = useInView(wrap, 0.05)

let raf = 0
let ctx = null
let w = 0
let h = 0
let t = 0
let dots = []

function resize() {
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = el.clientWidth
  h = el.clientHeight
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  dots = []
}

function pill(x, y, ww, hh, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + ww, y, x + ww, y + hh, r)
  ctx.arcTo(x + ww, y + hh, x, y + hh, r)
  ctx.arcTo(x, y + hh, x, y, r)
  ctx.arcTo(x, y, x + ww, y, r)
  ctx.closePath()
}

function drawColor() {
  const barH = h * 0.3
  const y = h / 2 - barH / 2
  const grad = ctx.createLinearGradient(0, 0, w, 0)
  for (let i = 0; i <= 6; i++) grad.addColorStop(i / 6, 'hsl(' + i * 60 + ' 90% 58%)')
  ctx.fillStyle = grad
  pill(w * 0.12, y, w * 0.76, barH, barH / 2)
  ctx.fill()
  const px = w * 0.12 + ((Math.sin(t * 0.9) + 1) / 2) * w * 0.76
  ctx.fillStyle = '#08090c'
  ctx.beginPath()
  ctx.arc(px, h / 2, barH * 0.66, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(px, h / 2, barH * 0.66, 0, Math.PI * 2)
  ctx.stroke()
}

function drawEasing() {
  const pad = 18
  const x0 = pad
  const y0 = h - pad
  const ww = w - pad * 2
  const hh = h - pad * 2
  ctx.strokeStyle = 'rgba(233,237,245,0.14)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x0 + ww, y0)
  ctx.moveTo(x0, y0)
  ctx.lineTo(x0, y0 - hh)
  ctx.stroke()
  ctx.strokeStyle = '#c8ff4d'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i <= 40; i++) {
    const p = i / 40
    const e = 1 - Math.pow(1 - p, 3)
    const x = x0 + p * ww
    const y = y0 - e * hh
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  const p = (t * 0.55) % 1
  const e = 1 - Math.pow(1 - p, 3)
  ctx.fillStyle = '#ff6a3d'
  ctx.beginPath()
  ctx.arc(x0 + p * ww, y0 - e * hh, 4.5, 0, Math.PI * 2)
  ctx.fill()
}

function drawSolid() {
  const cx = w / 2
  const cy = h / 2
  const r = Math.min(w, h) * 0.3
  const verts = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0],
    [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ]
  const edges = [
    [0, 2], [2, 1], [1, 3], [3, 0],
    [0, 4], [4, 1], [1, 5], [5, 0],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ]
  const a = t * 0.7
  const b = t * 0.42
  const p = verts.map((v) => {
    const x1 = v[0] * Math.cos(a) + v[2] * Math.sin(a)
    const z1 = -v[0] * Math.sin(a) + v[2] * Math.cos(a)
    const y2 = v[1] * Math.cos(b) - z1 * Math.sin(b)
    const z2 = v[1] * Math.sin(b) + z1 * Math.cos(b)
    const k = 3 / (3 + z2)
    return [cx + x1 * k * r, cy - y2 * k * r]
  })
  ctx.strokeStyle = 'rgba(200,255,77,0.85)'
  ctx.lineWidth = 1.3
  for (let i = 0; i < edges.length; i++) {
    ctx.beginPath()
    ctx.moveTo(p[edges[i][0]][0], p[edges[i][0]][1])
    ctx.lineTo(p[edges[i][1]][0], p[edges[i][1]][1])
    ctx.stroke()
  }
}

function drawWave() {
  const mid = h * 0.36
  const amp = h * 0.17
  ctx.strokeStyle = '#c8ff4d'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i <= w; i += 2) {
    const v = Math.sin(i * 0.045 + t * 2) * 0.7 + Math.sin(i * 0.135 + t * 3) * 0.3
    const y = mid - v * amp
    if (i === 0) ctx.moveTo(i, y)
    else ctx.lineTo(i, y)
  }
  ctx.stroke()
  const n = 10
  const pad = 16
  const bw = (w - pad * 2) / n
  for (let i = 0; i < n; i++) {
    const v = 0.28 + 0.72 * Math.abs(Math.sin(i * 0.7 + t * 1.4))
    const bh = h * 0.3 * v
    ctx.fillStyle = i === 0 ? '#c8ff4d' : '#ff6a3d'
    ctx.fillRect(pad + i * bw + bw * 0.2, h - 14 - bh, bw * 0.6, bh)
  }
}

function drawPrism() {
  const cx = w / 2
  const cy = h / 2
  const s = Math.min(w, h) * 0.3
  const apex = [cx, cy - s]
  const left = [cx - s * 0.87, cy + s * 0.55]
  const right = [cx + s * 0.87, cy + s * 0.55]
  ctx.fillStyle = 'rgba(233,237,245,0.08)'
  ctx.strokeStyle = 'rgba(233,237,245,0.45)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(apex[0], apex[1])
  ctx.lineTo(left[0], left[1])
  ctx.lineTo(right[0], right[1])
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  const hit = [cx - s * 0.42, cy - s * 0.02]
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(0, cy + s * 0.22)
  ctx.lineTo(hit[0], hit[1])
  ctx.stroke()

  const colors = ['#ff3b3b', '#ff8a3d', '#ffd23d', '#5ee07a', '#3dd1ff', '#4d7cff', '#b05cff']
  for (let i = 0; i < colors.length; i++) {
    const spread = (i - 3) * s * 0.17
    ctx.strokeStyle = colors[i]
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cx + s * 0.4, cy + s * 0.02)
    ctx.lineTo(w, cy + s * 0.12 + spread + Math.sin(t + i) * 1.5)
    ctx.stroke()
  }
}

function drawParticles() {
  if (!dots.length) {
    for (let i = 0; i < 24; i++) {
      dots.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.7,
        vy: (Math.random() - 0.5) * 0.7,
      })
    }
  }
  for (let i = 0; i < dots.length; i++) {
    const d = dots[i]
    d.x += d.vx
    d.y += d.vy
    if (d.x < 0 || d.x > w) d.vx *= -1
    if (d.y < 0 || d.y > h) d.vy *= -1
  }
  for (let i = 0; i < dots.length; i++) {
    for (let j = i + 1; j < dots.length; j++) {
      const dx = dots[i].x - dots[j].x
      const dy = dots[i].y - dots[j].y
      const d2 = dx * dx + dy * dy
      if (d2 < 3600) {
        ctx.strokeStyle = 'rgba(200,255,77,' + ((1 - d2 / 3600) * 0.32).toFixed(3) + ')'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(dots[i].x, dots[i].y)
        ctx.lineTo(dots[j].x, dots[j].y)
        ctx.stroke()
      }
    }
  }
  ctx.fillStyle = '#c8ff4d'
  for (let i = 0; i < dots.length; i++) {
    ctx.beginPath()
    ctx.arc(dots[i].x, dots[i].y, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
}

function draw() {
  ctx.clearRect(0, 0, w, h)
  t += 0.016
  if (props.kind === 'color') drawColor()
  else if (props.kind === 'easing') drawEasing()
  else if (props.kind === 'solid') drawSolid()
  else if (props.kind === 'wave') drawWave()
  else if (props.kind === 'prism') drawPrism()
  else drawParticles()
  raf = requestAnimationFrame(draw)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(draw)
}

onMounted(() => {
  ctx = canvas.value.getContext('2d')
  resize()
  window.addEventListener('resize', resize)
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
  <div ref="wrap" class="preview">
    <canvas ref="canvas"></canvas>
  </div>
</template>

<style scoped>
.preview {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  background: radial-gradient(circle at 50% 35%, rgba(200, 255, 77, 0.07), transparent 65%), #0b0d13;
  overflow: hidden;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
