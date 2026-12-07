<script setup>
defineProps({
  index: { type: String, required: true },
  zh: { type: String, required: true },
  en: { type: String, required: true },
  desc: { type: String, required: true },
})
</script>

<template>
  <header class="head" data-reveal>
    <div class="title">
      <span class="idx">{{ index }}</span>
      <h2>{{ zh }}</h2>
      <span class="en">{{ en }}</span>
    </div>
    <p class="desc">{{ desc }}</p>
  </header>
</template>

<style scoped>
.head {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 28px;
  align-items: end;
  margin-bottom: 26px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--line);
}

.title {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.idx {
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: 0.18em;
  color: var(--lime);
}

h2 {
  margin: 0;
  font-size: clamp(28px, 4vw, 44px);
  font-weight: 680;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: var(--text);
}

.en {
  font-family: var(--serif);
  font-style: italic;
  font-size: 18px;
  color: var(--text-mute);
}

.desc {
  margin: 0;
  font-size: 15.5px;
  line-height: 1.75;
  color: var(--text-dim);
}

@media (max-width: 900px) {
  .head {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
}
</style>
