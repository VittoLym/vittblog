<script setup>
import RecentsBlogs from "./RecentsBlogs.vue"

defineProps({
  articles: {
    type: Array,
    required: true
  }
})
</script>

<template>
  <section v-if="articles.length" class="related-section" aria-label="Related entries">
    <div class="journal-container">
      <div class="related-head">
        <span class="font-mono section-index">Continue Reading</span>
        <RouterLink to="/blogs" class="editorial-link">
          Full library
          <span aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <div class="related-list">
        <RecentsBlogs
          v-for="(item, idx) in articles"
          :key="item.id"
          :article="item"
          :index="idx"
          :show-image="false"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
.related-section {
  margin-top: 5rem;
  padding-top: 3.5rem;
  border-top: 1px solid var(--border);
}

.related-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border-strong);
}

.section-index {
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
}

.related-list {
  display: flex;
  flex-direction: column;
}
</style>