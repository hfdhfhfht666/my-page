<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import HeroField from './components/HeroField.vue'
import ColorLab from './components/ColorLab.vue'
import EasingLab from './components/EasingLab.vue'
import SolidLab from './components/SolidLab.vue'
import WaveLab from './components/WaveLab.vue'
import CurriculumGrid from './components/CurriculumGrid.vue'
import SectionHead from './components/SectionHead.vue'
import { useReveal } from './composables/useReveal.js'

// 整页骨架：导航 + 四个实验室 + 课程地图 + 页脚。
// 每个 section 只管自己那一块，App 负责把它们按顺序拼起来 —— 这就是「组件化」。
const root = ref(null)
const progress = ref(0)
const glow = ref(null)
useReveal(root)

const stats = [
  { value: '4', unit: '个', label: '可交互实验室' },
  { value: '0', unit: '张', label: '外部图片素材' },
  { value: '60', unit: 'fps', label: 'Canvas 动画帧率' },
  { value: '100', unit: '%', label: '纯静态产物' },
]

const stack = ['Vue 3', 'Vite', 'Canvas 2D', 'SVG', 'GitHub Pages', 'GitHub Actions']

function onScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  progress.value = max > 0 ? (window.scrollY / max) * 100 : 0
}

function onPointer(e) {
  if (!glow.value) return
  glow.value.style.transform = 'translate3d(' + e.clientX + 'px, ' + e.clientY + 'px, 0)'
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pointermove', onPointer, { passive: true })
  onScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('pointermove', onPointer)
})
</script>

<template>
  <div ref="root" class="app">
    <div class="progress" :style="{ transform: 'scaleX(' + progress / 100 + ')' }"></div>
    <div ref="glow" class="glow" aria-hidden="true"></div>

    <header class="nav">
      <a class="brand" href="#top">
        <span class="brand-mark"></span>
        <span class="brand-text">DMT<b>LAB</b></span>
      </a>
      <nav class="nav-links">
        <a href="#color">色彩</a>
        <a href="#motion">动效</a>
        <a href="#solid">三维</a>
        <a href="#sound">声音</a>
        <a href="#curriculum">课程</a>
      </nav>
      <span class="nav-status"><i></i>静态构建</span>
    </header>

    <section id="top" class="hero">
      <HeroField />
      <div class="hero-inner">
        <p class="eyebrow">DIGITAL MEDIA TECHNOLOGY · 交互视觉实验室</p>
        <h1>把<em>光</em>、色彩、<br />帧与声音写进浏览器</h1>
        <p class="lead">
          数字媒体技术学的是「用计算的方式做视觉和声音」。这个页面把其中四个最核心的概念
          —— 色彩空间、缓动曲线、三维投影、谐波叠加 —— 做成了可以动手拖的东西。
        </p>
        <div class="cta">
          <a class="btn primary" href="#color">开始动手</a>
          <a class="btn" href="#curriculum">专业学什么</a>
        </div>
        <dl class="stats">
          <div v-for="s in stats" :key="s.label">
            <dt>{{ s.label }}</dt>
            <dd>{{ s.value }}<small>{{ s.unit }}</small></dd>
          </div>
        </dl>
      </div>
    </section>

    <main>
      <section id="color" class="section">
        <SectionHead
          index="01 / COLOR"
          zh="色彩实验室"
          en="Color Space"
          desc="屏幕上的颜色不是一个值，而是一组坐标。拖动三个滑块，看同一个颜色在 HEX、RGB、HSL、OKLCH、CMYK 五种坐标系里分别长什么样。"
        />
        <ColorLab />
      </section>

      <section id="motion" class="section">
        <SectionHead
          index="02 / MOTION"
          zh="动效实验室"
          en="Easing Curve"
          desc="动画的「手感」几乎全由缓动曲线决定。调四个控制点，曲线和方块的运动同时改变 —— 曲线越陡，那一段就越快。"
        />
        <EasingLab />
      </section>

      <section id="solid" class="section">
        <SectionHead
          index="03 / 3D"
          zh="三维实验室"
          en="Projection"
          desc="浏览器本来是平的，把三维画到平面上靠的是投影。这里手写了一遍完整流程：旋转、透视、深度排序、绘制，没有用任何 3D 库。"
        />
        <SolidLab />
      </section>

      <section id="sound" class="section">
        <SectionHead
          index="04 / SOUND"
          zh="声音实验室"
          en="Harmonics"
          desc="任何周期波形都能拆成若干正弦波。拖动下面八根柱子改变每个谐波的幅度，上方波形会实时重新合成 —— 这就是音色的数学定义。"
        />
        <WaveLab />
      </section>

      <section id="curriculum" class="section">
        <SectionHead
          index="05 / MAP"
          zh="专业地图"
          en="Curriculum"
          desc="数字媒体技术横跨计算机图形学、设计与影视后期。下面六块内容基本覆盖了这个专业的主干，也是上面四个实验室分别对应的方向。"
        />
        <CurriculumGrid />
      </section>
    </main>

    <footer class="foot">
      <div class="foot-inner">
        <div class="foot-brand">
          <span class="brand-mark"></span>
          <div>
            <p class="foot-title">DMT LAB · 数字媒体技术交互视觉实验室</p>
            <p class="foot-sub">一个纯静态页面：没有后端、没有数据库，也没有任何外部图片和字体。</p>
          </div>
        </div>
        <ul class="stack">
          <li v-for="s in stack" :key="s">{{ s }}</li>
        </ul>
        <p class="foot-note">由 Vue 3 + Vite 构建，经 GitHub Actions 自动部署到 GitHub Pages。</p>
      </div>
    </footer>
  </div>
</template>
