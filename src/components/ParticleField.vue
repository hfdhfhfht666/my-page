<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useInView } from '../composables/useInView.js'

// 粒子引力场：每个粒子都受鼠标的引力（或斥力），并带一点阻尼，
// 所以聚拢之后会散开、散开之后又会回来 —— 这是最简单的「物理模拟」。
const count = ref(200)
const mode = ref('attract')
const wrap = ref(null)
const canvas = ref(null)
const visible = useInView(wrap, 0.05, true)

let raf = 0
let ctx = null
let w = 0
let h = 0
let parts = []
let bursts = []
const pointer = { x: -9999, y: -9999, active: false }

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
  parts = []
  for (let i = 0; i < count.value; i++) {
    parts.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 1.4,
      vy: (Math.random() - 0.5) * 1.4,
      warm: Math.random() < 0.18,
    })
  }
}

function step() {
  const R = 190
  const strength = mode.value === 'attract' ? 0.28 : -0.5

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    if (pointer.active) {
      const dx = pointer.x - p.x
      const dy = pointer.y - p.y
      const d2 = dx * dx + dy * dy
      if (d2 < R * R && d2 > 4) {
        const d = Math.sqrt(d2)
        const f = (1 - d / R) * strength
        p.vx += (dx / d) * f
        p.vy += (dy / d) * f
      }
    }
    for (let j = 0; j < bursts.length; j++) {
      const b = bursts[j]
      const dx = p.x - b.x
      const dy = p.y - b.y
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const band = Math.abs(d - b.r)
      if (band < 46) {
        const f = (1 - band / 46) * 1.5
        p.vx += (dx / d) * f
        p.vy += (dy / d) * f
      }
    }
    p.vx *= 0.986
    p.vy *= 0.986
    p.x += p.vx
    p.y += p.vy
    if (p.x < 0) {
      p.x = 0
      p.vx *= -1
    }
    if (p.x > w) {
      p.x = w
      p.vx *= -1
    }
    if (p.y < 0) {
      p.y = 0
      p.vy *= -1
    }
    if (p.y > h) {
      p.y = h
      p.vy *= -1
    }
  }

  for (let i = bursts.length - 1; i >= 0; i--) {
    bursts[i].r += 7
    if (bursts[i].r > Math.max(w, h)) bursts.splice(i, 1)
  }
}

function draw() {
  ctx.clearRect(0, 0, w, h)
  step()

  for (let i = 0; i < bursts.length; i++) {
    const b = bursts[i]
    ctx.strokeStyle = 'rgba(255,106,61,' + Math.max(0, 0.5 - b.r / 900).toFixed(3) + ')'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    ctx.stroke()
  }

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
    // 拖尾长度和线宽都要够：1.4px 宽、3 倍速度长的短线在 648×399 的画布上
    // 合计只占 0.24% 的像素，肉眼几乎是空的 —— 加长拖尾并把线宽提到 2.2。
    ctx.strokeStyle = p.warm ? 'rgba(255,106,61,0.85)' : 'rgba(200,255,77,0.85)'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(p.x - p.vx * 7, p.y - p.vy * 7)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    if (sp > 2.2) {
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  raf = requestAnimationFrame(draw)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(draw)
}

function local(e) {
  const rect = canvas.value.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function onMove(e) {
  const p = local(e)
  pointer.x = p.x
  pointer.y = p.y
  pointer.active = true
}

function onLeave() {
  pointer.active = false
}

function onDown(e) {
  const p = local(e)
  pointer.x = p.x
  pointer.y = p.y
  pointer.active = true
  bursts.push({ x: p.x, y: p.y, r: 6 })
}

onMounted(() => {
  const el = canvas.value
  ctx = el.getContext('2d')
  resize()
  seed()
  window.addEventListener('resize', resize)
  el.addEventListener('pointermove', onMove)
  el.addEventListener('pointerleave', onLeave)
  el.addEventListener('pointerdown', onDown)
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

watch(count, () => seed())
</script>

<template>
  <div class="work">
    <div ref="wrap" class="stage">
      <canvas ref="canvas"></canvas>
      <span class="badge">移动鼠标牵引粒子 · 点击释放冲击波</span>
    </div>

    <div class="controls">
      <div class="seg">
        <button type="button" :class="{ on: mode === 'attract' }" @click="mode = 'attract'">吸引</button>
        <button type="button" :class="{ on: mode === 'repel' }" @click="mode = 'repel'">排斥</button>
      </div>

      <label class="field">
        <span class="field-head">
          <span>粒子数量</span>
          <b>{{ count }}</b>
        </span>
        <input v-model.number="count" type="range" min="40" max="260" step="10" />
      </label>

      <dl class="readout">
        <div>
          <dt>作用力</dt>
          <dd>{{ mode === 'attract' ? '引力' : '斥力' }}</dd>
        </div>
        <div>
          <dt>影响半径</dt>
          <dd>190 px</dd>
        </div>
        <div>
          <dt>阻尼</dt>
          <dd>0.986</dd>
        </div>
        <div>
          <dt>冲击波</dt>
          <dd>{{ bursts.length }}</dd>
        </div>
      </dl>

      <button class="reset" type="button" @click="seed">重新撒点</button>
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
  background: radial-gradient(circle at 50% 40%, rgba(200, 255, 77, 0.06), transparent 60%), var(--panel);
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

.seg {
  display: flex;
  gap: 6px;
}

.seg button {
  flex: 1;
  border: 1px solid var(--line);
  background: var(--bg-soft);
  color: var(--text-dim);
  font-size: 13px;
  padding: 8px 12px;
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
  font-size: 14px;
  color: var(--text);
}

.reset {
  margin-top: auto;
  align-self: flex-start;
  border: 1px solid var(--line);
  background: transparent;
  color: var(--text-dim);
  font-size: 13px;
  padding: 8px 14px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.16s, border-color 0.16s;
}

.reset:hover {
  color: var(--text);
  border-color: var(--line-strong);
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
