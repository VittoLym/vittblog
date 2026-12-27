<script setup>
defineProps({
  count: {
    type: Number,
    default: 4
  },
  variant: {
    type: String,
    default: "list"
  }
})
</script>

<template>
  <div v-if="variant === 'featured'" class="skel-featured" aria-hidden="true">
    <div class="skel-block skel-featured-img"></div>
    <div class="skel-featured-copy">
      <div class="skel-line short"></div>
      <div class="skel-line h1"></div>
      <div class="skel-line h1 mid"></div>
      <div class="skel-line"></div>
      <div class="skel-line mid"></div>
    </div>
  </div>

  <div v-else class="skel-list" aria-hidden="true">
    <div v-for="n in count" :key="n" class="skel-row">
      <div class="skel-num skel-block"></div>
      <div class="skel-row-body">
        <div class="skel-line short"></div>
        <div class="skel-line title"></div>
        <div class="skel-line mid"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.skel-featured {
  display: grid;
  grid-template-columns: 1.1fr 1fr;
  gap: 3rem;
  align-items: center;
  padding: 2.5rem 0;
  border-bottom: 1px solid var(--border);
}

.skel-featured-img {
  aspect-ratio: 4 / 3;
}

.skel-featured-copy {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.skel-list {
  display: flex;
  flex-direction: column;
}

.skel-row {
  display: grid;
  grid-template-columns: 56px 1fr;
  gap: 1.5rem;
  padding: 1.85rem 0;
  border-bottom: 1px solid var(--border);
}

.skel-num {
  width: 28px;
  height: 16px;
}

.skel-row-body {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.skel-block,
.skel-line {
  background: linear-gradient(90deg, var(--bg-subtle) 25%, var(--bg-elevated) 50%, var(--bg-subtle) 75%);
  background-size: 200% 100%;
  animation: skel-sweep 1.5s ease-in-out infinite;
}

.skel-line {
  height: 13px;
  width: 100%;
}

.skel-line.h1 {
  height: 28px;
}

.skel-line.title {
  height: 22px;
  width: 70%;
}

.skel-line.mid {
  width: 62%;
}

.skel-line.short {
  width: 28%;
  height: 11px;
}

@keyframes skel-sweep {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

@media (max-width: 860px) {
  .skel-featured {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
}
</style>
