<script setup>
import { reactive, computed, ref } from 'vue'
import {
  clamp,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  rgbToOklch,
  rgbToCmyk,
  contrastRatio,
  harmony,
} from '../utils/color.js'

// 色彩实验室：只存 HSL 三个数，其他格式全部由 computed 推导。
// 这是 Vue 的核心思想 —— 数据是唯一真相，界面只是数据的投影。
const hsl = reactive({ h: 74, s: 88, l: 58 })
const harmonyType = ref('analogous')
const copied = ref('')

const rgb = computed(() => hslToRgb(hsl))
const hex = computed(() => rgbToHex(rgb.value))
const oklch = computed(() => rgbToOklch(rgb.value))
const cmyk = computed(() => rgbToCmyk(rgb.value))

const formats = computed(() => [
  { id: 'hex', name: 'HEX', value: hex.value.toUpperCase() },
  { id: 'rgb', name: 'RGB', value: 'rgb(' + rgb.value.r + ', ' + rgb.value.g + ', ' + rgb.value.b + ')' },
  { id: 'hsl', name: 'HSL', value: 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)' },
  {
    id: 'oklch',
    name: 'OKLCH',
    value: 'oklch(' + oklch.value.l + '% ' + oklch.value.c + ' ' + oklch.value.h + ')',
  },
  {
    id: 'cmyk',
    name: 'CMYK',
    value: 'cmyk(' + cmyk.value.c + '%, ' + cmyk.value.m + '%, ' + cmyk.value.y + '%, ' + cmyk.value.k + '%)',
  },
])

// 同一色相拉出一条明度阶梯
const shades = computed(() => {
  const { h, s } = hsl
  return [30, 42, 54, 66, 78].map((l) => rgbToHex(hslToRgb({ h, s, l })))
})

const harmonyColors = computed(() => harmony(hsl, harmonyType.value).map(rgbToHex))

const onDark = computed(() => contrastRatio(rgb.value, { r: 8, g: 9, b: 12 }))
const onLight = computed(() => contrastRatio(rgb.value, { r: 255, g: 255, b: 255 }))

const types = [
  { id: 'analogous', label: '邻近色' },
  { id: 'complementary', label: '互补色' },
  { id: 'triadic', label: '三角色' },
  { id: 'split', label: '分裂互补' },
]

const presets = ['#c8ff4d', '#ff6a3d', '#5ee7ff', '#ff4d8d', '#ffd24d', '#3ddc97', '#8f7bff', '#f4f4f5']

function setHex(value) {
  Object.assign(hsl, rgbToHsl(hexToRgb(value)))
}

async function copy(text, id) {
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
  copied.value = id
  setTimeout(() => {
    if (copied.value === id) copied.value = ''
  }, 1200)
}

const trackHue = 'linear-gradient(90deg, hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%))'
const trackSat = computed(
  () => 'linear-gradient(90deg, hsl(' + hsl.h + ' 0% ' + hsl.l + '%), hsl(' + hsl.h + ' 100% ' + hsl.l + '%))'
)
const trackLight = computed(
  () => 'linear-gradient(90deg, hsl(' + hsl.h + ' ' + hsl.s + '% 8%), hsl(' + hsl.h + ' ' + hsl.s + '% 50%), hsl(' + hsl.h + ' ' + hsl.s + '% 95%))'
)
</script>

<template>
  <div class="lab">
    <div class="stage" :style="{ background: hex }">
      <div class="stage-top">
        <span class="stage-tag">当前颜色</span>
        <span class="stage-hex">{{ hex.toUpperCase() }}</span>
      </div>
      <div class="stage-bottom">
        <span class="chip" :class="{ ok: onDark >= 4.5 }">对深底 {{ onDark.toFixed(2) }} : 1</span>
        <span class="chip" :class="{ ok: onLight >= 4.5 }">对白底 {{ onLight.toFixed(2) }} : 1</span>
      </div>
    </div>

    <div class="panel">
      <div class="sliders">
        <label class="slider">
          <span class="slider-head">
            <span>色相 H</span>
            <b>{{ hsl.h }}°</b>
          </span>
          <input v-model.number="hsl.h" type="range" min="0" max="360" :style="{ '--track': trackHue }" />
        </label>
        <label class="slider">
          <span class="slider-head">
            <span>饱和度 S</span>
            <b>{{ hsl.s }}%</b>
          </span>
          <input v-model.number="hsl.s" type="range" min="0" max="100" :style="{ '--track': trackSat }" />
        </label>
        <label class="slider">
          <span class="slider-head">
            <span>明度 L</span>
            <b>{{ hsl.l }}%</b>
          </span>
          <input v-model.number="hsl.l" type="range" min="0" max="100" :style="{ '--track': trackLight }" />
        </label>
      </div>

      <div class="row">
        <span class="row-label">明度阶梯</span>
        <div class="swatches">
          <button
            v-for="s in shades"
            :key="s"
            class="swatch"
            :style="{ background: s }"
            :title="s.toUpperCase()"
            :aria-label="'切换到 ' + s"
            @click="setHex(s)"
          ></button>
        </div>
      </div>

      <div class="row">
        <span class="row-label">预设</span>
        <div class="swatches">
          <button
            v-for="p in presets"
            :key="p"
            class="swatch"
            :style="{ background: p }"
            :title="p.toUpperCase()"
            :aria-label="'切换到 ' + p"
            @click="setHex(p)"
          ></button>
        </div>
      </div>

      <div class="row">
        <span class="row-label">配色方案</span>
        <div class="seg">
          <button
            v-for="t in types"
            :key="t.id"
            type="button"
            :class="{ on: harmonyType === t.id }"
            @click="harmonyType = t.id"
          >
            {{ t.label }}
          </button>
        </div>
      </div>

      <div class="harmony">
        <button
          v-for="c in harmonyColors"
          :key="c"
          class="harmony-item"
          :style="{ background: c }"
          @click="setHex(c)"
        >
          <span>{{ c.toUpperCase() }}</span>
        </button>
      </div>
    </div>

    <div class="formats">
      <button v-for="f in formats" :key="f.id" class="fmt" type="button" @click="copy(f.value, f.id)">
        <span class="fmt-name">{{ f.name }}</span>
        <code class="fmt-value">{{ f.value }}</code>
        <span class="fmt-copy">{{ copied === f.id ? '已复制' : '复制' }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.lab {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.stage {
  position: relative;
  min-height: 300px;
  border-radius: var(--radius);
  padding: 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: background-color 0.18s linear;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.stage-top,
.stage-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.stage-tag {
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.08em;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(8, 9, 12, 0.55);
  color: #fff;
  backdrop-filter: blur(6px);
}

.stage-hex {
  font-family: var(--mono);
  font-size: 22px;
  font-weight: 600;
  color: #08090c;
  background: rgba(255, 255, 255, 0.55);
  padding: 4px 12px;
  border-radius: 999px;
}

.chip {
  font-family: var(--mono);
  font-size: 12px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(8, 9, 12, 0.6);
  color: #fff;
}

.chip.ok {
  background: rgba(8, 9, 12, 0.82);
  color: var(--lime);
}

.panel {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.sliders {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.slider-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--text-dim);
  margin-bottom: 8px;
}

.slider-head b {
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
  height: 10px;
  border-radius: 999px;
  background: var(--track);
  outline: none;
  cursor: pointer;
}

input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  border: 3px solid #08090c;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.5);
}

input[type='range']::-moz-range-thumb {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #fff;
  border: 3px solid #08090c;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.row-label {
  font-size: 13px;
  color: var(--text-dim);
}

.swatches {
  display: flex;
  gap: 8px;
}

.swatch {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  cursor: pointer;
  transition: transform 0.16s var(--ease-out);
}

.swatch:hover {
  transform: translateY(-3px) scale(1.06);
}

.seg {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--bg-soft);
  border: 1px solid var(--line);
  flex-wrap: wrap;
}

.seg button {
  border: 0;
  background: transparent;
  color: var(--text-dim);
  font-size: 13px;
  padding: 6px 12px;
  border-radius: 999px;
  cursor: pointer;
  transition: color 0.16s, background-color 0.16s;
}

.seg button.on {
  background: var(--lime);
  color: #08090c;
  font-weight: 600;
}

.harmony {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.harmony-item {
  height: 56px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  cursor: pointer;
  display: grid;
  place-items: end start;
  padding: 8px;
  transition: transform 0.16s var(--ease-out);
}

.harmony-item:hover {
  transform: translateY(-3px);
}

.harmony-item span {
  font-family: var(--mono);
  font-size: 11px;
  background: rgba(8, 9, 12, 0.6);
  color: #fff;
  padding: 3px 6px;
  border-radius: 6px;
}

.formats {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.fmt {
  text-align: left;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 12px 14px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: border-color 0.16s, transform 0.16s var(--ease-out);
}

.fmt:hover {
  border-color: var(--line-strong);
  transform: translateY(-2px);
}

.fmt-name {
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--text-mute);
}

.fmt-value {
  font-family: var(--mono);
  font-size: 12.5px;
  color: var(--text);
  word-break: break-all;
  line-height: 1.5;
}

.fmt-copy {
  font-size: 11px;
  color: var(--lime);
}

@media (max-width: 900px) {
  .lab {
    grid-template-columns: minmax(0, 1fr);
  }

  .formats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stage {
    min-height: 220px;
  }
}
</style>
