<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import HeroField from './components/HeroField.vue'
import WorkPreview from './components/WorkPreview.vue'
import Prism from './components/Prism.vue'
import ParticleField from './components/ParticleField.vue'
import ColorLab from './components/ColorLab.vue'
import EasingLab from './components/EasingLab.vue'
import SolidLab from './components/SolidLab.vue'
import WaveLab from './components/WaveLab.vue'
import { works } from './data/works.js'
import { useReveal } from './composables/useReveal.js'

// 页面骨架：导航 + 标题区 + 作品卡片网格 + 详情演示区 + 关于 + 页脚。
// 卡片负责「看见有什么」，详情区负责「上手玩」，两者读同一份 works 数据。
const root = ref(null)
const stage = ref(null)
const progress = ref(0)
const glow = ref(null)
const active = ref('prism')
useReveal(root)

const registry = {
  prism: Prism,
  particles: ParticleField,
  color: ColorLab,
  easing: EasingLab,
  solid: SolidLab,
  wave: WaveLab,
}

const current = computed(() => works.find((w) => w.id === active.value))
const currentComponent = computed(() => registry[active.value])
const currentIndex = computed(() => works.findIndex((w) => w.id === active.value) + 1)

const stack = ['Vue 3', 'Vite', 'Canvas 2D', 'SVG', 'GitHub Pages', 'GitHub Actions']

function open(id) {
  active.value = id
  if (stage.value) stage.value.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function step(delta) {
  const i = works.findIndex((w) => w.id === active.value)
  const next = (i + delta + works.length) % works.length
  active.value = works[next].id
}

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
        <a href="#works">作品</a>
        <a href="#stage">演示</a>
        <a href="#about">关于</a>
      </nav>
      <span class="nav-status"><i></i>{{ works.length }} 个作品</span>
    </header>

    <section id="top" class="hero">
      <HeroField />
      <div class="hero-inner">
        <p class="eyebrow">DIGITAL MEDIA TECHNOLOGY · 交互实验收藏</p>
        <h1>把<em>光</em>、色彩、<br />帧与声音写进浏览器</h1>
        <p class="lead">
          六个可以直接上手的交互实验：光学、粒子、色彩、动效、三维、音频。
          全部用 Canvas 和 SVG 实时绘制，没有一张图片。
        </p>
        <div class="cta">
          <a class="btn primary" href="#works">浏览作品</a>
          <a class="btn" href="#stage">直接玩</a>
        </div>
      </div>
    </section>

    <section id="works" class="section">
      <header class="section-head" data-reveal>
        <span class="idx">WORKS</span>
        <h2>六个交互实验</h2>
        <p>点任意一张卡片，下方会换成它的完整演示。</p>
      </header>

      <div class="grid">
        <!-- 卡片故意用 div[role=button] 而不是 button：
             button 的内容模型只允许短语内容，里面放 div/h3/p/ul 是无效 HTML。
             role=button + tabindex=0 + 键盘事件可以补回 button 的可访问性。 -->
        <div
          v-for="w in works"
          :key="w.id"
          class="card"
          :class="{ on: active === w.id }"
          role="button"
          tabindex="0"
          :aria-pressed="active === w.id"
          data-reveal
          @click="open(w.id)"
          @keydown.enter.prevent="open(w.id)"
          @keydown.space.prevent="open(w.id)"
        >
          <WorkPreview :kind="w.id" />
          <div class="card-body">
            <div class="card-title">
              <h3>{{ w.title }}</h3>
              <span>{{ w.en }}</span>
            </div>
            <p class="card-desc">{{ w.desc }}</p>
            <ul class="card-tags">
              <li v-for="t in w.tags" :key="t">{{ t }}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section id="stage" ref="stage" class="section stage">
      <header class="stage-head">
        <div class="stage-title">
          <span class="idx">0{{ currentIndex }} / {{ current.en }}</span>
          <h2>{{ current.title }}</h2>
        </div>
        <p class="stage-desc">{{ current.desc }}</p>
        <p class="stage-hint">{{ current.hint }}</p>
      </header>

      <component :is="currentComponent" :key="active" />

      <div class="stage-nav">
        <button type="button" @click="step(-1)">上一个</button>
        <span>0{{ currentIndex }} / 0{{ works.length }}</span>
        <button type="button" @click="step(1)">下一个</button>
      </div>
    </section>

    <section id="about" class="section about">
      <header class="section-head" data-reveal>
        <span class="idx">ABOUT</span>
        <h2>关于这个页面</h2>
      </header>
      <div class="about-grid">
        <div data-reveal>
          <h3>全是算出来的</h3>
          <p>
            页面里没有图片、字体和第三方脚本。棱镜按斯涅尔定律算折射，线框按矩阵算投影，
            波形按傅里叶级数合成 —— 你看到的每个像素都是代码算出来的结果。
          </p>
        </div>
        <div data-reveal>
          <h3>只在看得见时运行</h3>
          <p>
            每个 Canvas 都用 IntersectionObserver 盯着，滚出屏幕就停掉动画循环。
            所以六个作品同时存在也不会让风扇转起来。
          </p>
        </div>
        <div data-reveal>
          <h3>一次构建，自动发布</h3>
          <p>
            源码用 Vite 打包成静态文件，推到 GitHub 后由 Actions 自动构建并发布到 Pages，
            线上跑的就是 dist 里的那几份文件。
          </p>
        </div>
      </div>
    </section>

    <footer class="foot">
      <div class="foot-inner">
        <div class="foot-brand">
          <span class="brand-mark"></span>
          <div>
            <p class="foot-title">DMT LAB · 数字媒体技术交互实验收藏</p>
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
