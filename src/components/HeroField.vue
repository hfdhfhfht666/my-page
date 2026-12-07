<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useInView } from '../composables/useInView.js'

// Hero 背景：一个「流场」。每个点沿着当前位置决定的流向漂移，
// 鼠标靠近时被推开，点与点之间距离够近就连线。全部用 Canvas 2D 画，没有一张图片。
const wrap = ref(null)
const canvas = ref(null)
const visible = useInView(wrap, 0.01)

let raf = 0
let ctx = null
let w = 0
let h = 0
let dots = []
const pointer = { x: -9999, y: -9999 }
const COUNT = 96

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

function seed() {
  dots = []
  for (let i = 0; i < COUNT; i++) {
    dots.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: 0,
      vy: 0,
      r: Math.random() * 1.5 + 0.6,
      warm: Math.random() < 0.22,
    })
  }
}

function step(now) {
  const t = now * 0.001
  ctx.clearRect(0, 0, w, h)

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i]
    let angle = (Math.sin(d.x * 0.0035 + t * 0.35) + Math.cos(d.y * 0.0035 - t * 0.28)) * Math.PI
    let speed = 0.35
    const dx = d.x - pointer.x
    const dy = d.y - pointer.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < 170) {
      const push = (170 - dist) / 170
      angle = Math.atan2(dy, dx)
      speed = 0.35 + push * 2.4
    }
    // 速度向目标速度靠拢，而不是直接赋值 —— 这样转向有惯性，不会抖
    d.vx += (Math.cos(angle) * speed - d.vx) * 0.08
    d.vy += (Math.sin(angle) * speed - d.vy) * 0.08
    d.x += d.vx
    d.y += d.vy
    if (d.x < -20) d.x = w + 20
    if (d.x > w + 20) d.x = -20
    if (d.y < -20) d.y = h + 20
    if (d.y > h + 20) d.y = -20
  }

  for (let i = 0; i < dots.length; i++) {
    const a = dots[i]
    for (let j = i + 1; j < dots.length; j++) {
      const b = dots[j]
      const dx = a.x - b.x
      const dy = a.y - b.y
      const d2 = dx * dx + dy * dy
      if (d2 < 15000) {
        const alpha = (1 - d2 / 15000) * 0.2
        ctx.strokeStyle = 'rgba(200,255,77,' + alpha.toFixed(3) + ')'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
  }

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i]
    ctx.fillStyle = d.warm ? 'rgba(255,106,61,0.78)' : 'rgba(200,255,77,0.78)'
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    ctx.fill()
  }

  raf = requestAnimationFrame(step)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(step)
}

function onMove(e) {
  const rect = canvas.value.getBoundingClientRect()
  pointer.x = e.clientX - rect.left
  pointer.y = e.clientY - rect.top
}

function onLeave() {
  pointer.x = -9999
  pointer.y = -9999
}

onMounted(() => {
  const el = canvas.value
  ctx = el.getContext('2d')
  resize()
  seed()
  window.addEventListener('resize', resize)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', onLeave)
  // 同步画出第一帧：画布在挂载完成的同一刻就有内容，不等下一次动画帧，
  // 所以从点击卡片到出现画面之间没有任何空白期。
  // step(performance.now()) 末尾会自己预约下一帧，循环随之启动；先 cancel 掉 setup 阶段可能预约的那一帧，
  // 避免出现两个并行的循环。
  cancelAnimationFrame(raf)
  step(performance.now())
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
  <div ref="wrap" class="field" aria-hidden="true">
    <canvas ref="canvas"></canvas>
  </div>
</template>

<style scoped>
.field {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
