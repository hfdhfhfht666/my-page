<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useInView } from '../composables/useInView.js'

// 声音实验室：把「傅里叶级数」变成能玩的东西。
// 任何周期波形都能写成若干个正弦波的叠加 —— 这里 8 个谐波滑块就是 8 个正弦分量，
// 上半屏的波形由它们实时相加得到，下半屏的柱子就是各分量的幅度。
const PRESETS = {
  sine: { name: '正弦波', amps: [1, 0, 0, 0, 0, 0, 0, 0] },
  triangle: { name: '三角波', amps: [1, 0, -0.11, 0, 0.04, 0, -0.02, 0] },
  saw: { name: '锯齿波', amps: [1, 0.5, 0.33, 0.25, 0.2, 0.17, 0.14, 0.12] },
  square: { name: '方波', amps: [1, 0, 0.33, 0, 0.2, 0, 0.14, 0] },
  noise: { name: '噪声', amps: [0.5, 0.42, 0.6, 0.3, 0.55, 0.25, 0.48, 0.35] },
}

const amps = ref(PRESETS.sine.amps.slice())
const preset = ref('sine')
const cycles = ref(3)
const gain = ref(0.9)
const wrap = ref(null)
const canvas = ref(null)
const visible = useInView(wrap, 0.05, true)

let raf = 0
let ctx = null
let w = 0
let h = 0
let phase = 0
let dragging = false

const PAD = 18
const TOP = 0.1
const WAVE_MID = 0.3
const BAR_TOP = 0.62
const BAR_BOTTOM = 0.9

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

function apply(key) {
  preset.value = key
  amps.value = PRESETS[key].amps.slice()
}

function draw() {
  ctx.clearRect(0, 0, w, h)

  // 示波器网格
  ctx.strokeStyle = 'rgba(233,237,245,0.06)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 8; i++) {
    const x = PAD + ((w - PAD * 2) * i) / 8
    ctx.beginPath()
    ctx.moveTo(x, h * TOP)
    ctx.lineTo(x, h * BAR_BOTTOM)
    ctx.stroke()
  }
  for (let i = 0; i <= 4; i++) {
    const y = h * TOP + ((h * BAR_BOTTOM - h * TOP) * i) / 4
    ctx.beginPath()
    ctx.moveTo(PAD, y)
    ctx.lineTo(w - PAD, y)
    ctx.stroke()
  }

  const midY = h * WAVE_MID
  const ampPx = h * 0.15 * gain.value
  const list = amps.value
  let norm = 0
  for (let i = 0; i < list.length; i++) norm += Math.abs(list[i])
  norm = Math.max(norm, 1)

  // 波形：8 个正弦分量逐点相加
  ctx.beginPath()
  for (let i = 0; i <= w - PAD * 2; i++) {
    const t = (i / (w - PAD * 2)) * cycles.value
    let v = 0
    for (let n = 1; n <= 8; n++) {
      const a = list[n - 1]
      if (a) v += a * Math.sin(n * t * Math.PI * 2 + phase * n)
    }
    const y = midY - (v / norm) * ampPx * 1.5
    if (i === 0) ctx.moveTo(PAD + i, y)
    else ctx.lineTo(PAD + i, y)
  }
  ctx.strokeStyle = '#c8ff4d'
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(200,255,77,0.55)'
  ctx.shadowBlur = 12
  ctx.stroke()
  ctx.shadowBlur = 0

  // 频谱柱：每一根就是一个谐波的幅度
  const barW = (w - PAD * 2) / 8
  const top = h * BAR_TOP
  const bottom = h * BAR_BOTTOM
  const maxA = Math.max(0.0001, ...list.map((a) => Math.abs(a)))
  for (let i = 0; i < 8; i++) {
    const a = Math.abs(list[i])
    const ratio = a / maxA
    const bh = (bottom - top) * ratio
    const x = PAD + i * barW + barW * 0.18
    const bw = barW * 0.64
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    ctx.fillRect(x, top, bw, bottom - top)
    ctx.fillStyle = i === 0 ? '#c8ff4d' : '#ff6a3d'
    ctx.fillRect(x, bottom - bh, bw, bh)
  }

  ctx.fillStyle = '#6b7387'
  ctx.font = '11px ui-monospace, Consolas, monospace'
  ctx.textAlign = 'center'
  for (let i = 0; i < 8; i++) {
    ctx.fillText('n=' + (i + 1), PAD + i * barW + barW / 2, h * 0.965)
  }

  phase += 0.02
  raf = requestAnimationFrame(draw)
}

function loop() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(draw)
}

function setFromPointer(e) {
  const rect = canvas.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const barW = (w - PAD * 2) / 8
  const idx = Math.floor((x - PAD) / barW)
  if (idx < 0 || idx > 7) return
  const top = h * BAR_TOP
  const bottom = h * BAR_BOTTOM
  const v = Math.min(1, Math.max(0, (bottom - y) / (bottom - top)))
  const next = amps.value.slice()
  next[idx] = +v.toFixed(2)
  amps.value = next
  preset.value = 'custom'
}

function onDown(e) {
  dragging = true
  e.currentTarget.setPointerCapture(e.pointerId)
  setFromPointer(e)
}

function onMove(e) {
  if (dragging) setFromPointer(e)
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

function clearAll() {
  amps.value = [0, 0, 0, 0, 0, 0, 0, 0]
  preset.value = 'custom'
}
</script>

<template>
  <div class="lab">
    <div ref="wrap" class="scope">
      <canvas ref="canvas"></canvas>
    </div>

    <div class="panel">
      <div class="seg">
        <button
          v-for="(item, key) in PRESETS"
          :key="key"
          type="button"
          :class="{ on: preset === key }"
          @click="apply(key)"
        >
          {{ item.name }}
        </button>
      </div>


      <div class="fields">
        <label class="field">
          <span class="field-head">
            <span>显示周期数</span>
            <b>{{ cycles }}</b>
          </span>
          <input v-model.number="cycles" type="range" min="1" max="8" step="1" />
        </label>
        <label class="field">
          <span class="field-head">
            <span>总增益</span>
            <b>{{ gain.toFixed(2) }}</b>
          </span>
          <input v-model.number="gain" type="range" min="0.2" max="1.2" step="0.05" />
        </label>
      </div>

      <div class="chips">
        <span v-for="(a, i) in amps" :key="i" class="chip">
          n={{ i + 1 }} · {{ Math.abs(a).toFixed(2) }}
        </span>
      </div>

      <button class="reset" type="button" @click="clearAll">全部清零</button>
    </div>
  </div>
</template>

<style scoped>
.lab {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
  gap: 18px;
}

.scope {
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
  cursor: ns-resize;
}

.hint {
  position: absolute;
  left: 18px;
  top: 14px;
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

.note {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: var(--text-dim);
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

.chips {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.chip {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--text-dim);
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  text-align: center;
  white-space: nowrap;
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
  .lab {
    grid-template-columns: minmax(0, 1fr);
  }

  .scope {
    min-height: 320px;
  }

  .chips {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
