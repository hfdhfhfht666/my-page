<script setup>
import { modules } from '../data/modules.js'

// 卡片上的光斑：把鼠标位置写进 CSS 变量，伪元素用径向渐变去画。
// 不用 JS 逐帧算，所以不会掉帧。
function onMove(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', e.clientX - rect.left + 'px')
  e.currentTarget.style.setProperty('--my', e.clientY - rect.top + 'px')
}
</script>

<template>
  <div class="grid">
    <article v-for="m in modules" :key="m.id" class="card" data-reveal @pointermove="onMove">
      <span class="num">{{ m.id }}</span>
      <h3>{{ m.zh }}</h3>
      <p class="en">{{ m.en }}</p>
      <p class="desc">{{ m.desc }}</p>
      <ul class="tags">
        <li v-for="t in m.tags" :key="t">{{ t }}</li>
      </ul>
    </article>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.card {
  position: relative;
  overflow: hidden;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 24px 22px 20px;
  transition: border-color 0.2s, transform 0.3s var(--ease-out);
}

.card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(320px circle at var(--mx, 50%) var(--my, 0%), rgba(200, 255, 77, 0.12), transparent 70%);
  opacity: 0;
  transition: opacity 0.25s;
  pointer-events: none;
}

.card:hover {
  border-color: var(--line-strong);
  transform: translateY(-4px);
}

.card:hover::before {
  opacity: 1;
}

.num {
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.14em;
  color: var(--lime);
}

h3 {
  margin: 14px 0 4px;
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.01em;
  color: var(--text);
}

.en {
  margin: 0 0 14px;
  font-family: var(--serif);
  font-style: italic;
  font-size: 15px;
  color: var(--text-mute);
}

.desc {
  margin: 0 0 18px;
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--text-dim);
}

.tags {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tags li {
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--text-dim);
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--bg-soft);
}

@media (max-width: 980px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
