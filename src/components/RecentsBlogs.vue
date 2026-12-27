<script setup>
import { ref, computed } from "vue"
import {
  formatEntryNumber,
  formatEditorialDate,
  estimateReadTime,
  buildExcerpt,
  normalizeCategory,
  getFallbackCover
} from "../utils/editorial.js"

const props = defineProps({
  article: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    default: 0
  },
  showImage: {
    type: Boolean,
    default: false
  }
})

const imageFailed = ref(false)
const hasArticleImage = computed(() => {
  const url = props.article?.image?.trim()
  return Boolean(url && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")))
})
const displayImage = computed(() => {
  if (!hasArticleImage.value || imageFailed.value) return getFallbackCover(props.article?.id ?? props.index)
  return props.article.image.trim()
})

const entryNumber = computed(() => formatEntryNumber(props.index))
const formattedDate = computed(() =>
  formatEditorialDate(props.article?.created_at || props.article?.date)
)
const readMinutes = computed(() => estimateReadTime(props.article?.content))
const excerpt = computed(() => buildExcerpt(props.article?.content, 165))
const categoryLabel = computed(() => normalizeCategory(props.article?.category))
</script>

<template>
  <article class="library-entry">
    <RouterLink
      :to="`/article/${article.id}`"
      class="entry-row"
      :class="{ 'has-thumb': showImage && hasArticleImage }"
    >
      <span class="entry-number font-mono tabular-nums" aria-hidden="true">
        {{ entryNumber }}
      </span>

      <div class="entry-content">
        <div class="meta-line">
          <span class="meta-category">{{ categoryLabel }}</span>
          <span class="meta-sep" aria-hidden="true">/</span>
          <time>{{ formattedDate }}</time>
          <span class="meta-sep" aria-hidden="true">/</span>
          <span>{{ readMinutes }} min read</span>
        </div>

        <h3 class="entry-title font-display">
          {{ article.title || "Untitled entry" }}
        </h3>

        <p v-if="excerpt" class="entry-excerpt">
          {{ excerpt }}
        </p>

        <span class="entry-read">
          Read entry
          <span class="entry-arrow" aria-hidden="true">→</span>
        </span>
      </div>

      <div v-if="showImage && hasArticleImage" class="entry-thumb">
        <img
          :src="displayImage"
          :alt="article.title || 'Article illustration'"
          referrerpolicy="no-referrer"
          loading="lazy"
          @error="imageFailed = true"
        />
      </div>
    </RouterLink>
  </article>
</template>

<style scoped>
.library-entry {
  border-bottom: 1px solid var(--border);
}

.entry-row {
  display: grid;
  grid-template-columns: 56px 1fr;
  align-items: start;
  gap: 1.5rem;
  padding: 2rem 0;
  transition: background-color 180ms var(--ease-editorial);
}

.entry-row.has-thumb {
  grid-template-columns: 56px 1fr 220px;
  gap: 2rem;
}

.entry-number {
  font-size: 0.85rem;
  color: var(--accent);
  padding-top: 0.15rem;
}

.entry-content {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.entry-title {
  margin: 0;
  font-size: clamp(1.35rem, 2.2vw, 1.75rem);
  font-weight: 500;
  line-height: 1.24;
  letter-spacing: -0.012em;
  color: var(--text);
  transition: color 180ms var(--ease-editorial);
}

.entry-row:hover .entry-title {
  color: var(--accent);
}

.entry-excerpt {
  margin: 0;
  font-size: 0.96rem;
  line-height: 1.65;
  color: var(--text-secondary);
  max-width: 64ch;
}

.entry-read {
  margin-top: 0.35rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--muted);
  transition: color 180ms var(--ease-editorial);
}

.entry-arrow {
  display: inline-block;
  transition: transform 180ms var(--ease-editorial);
}

.entry-row:hover .entry-read {
  color: var(--text);
}

.entry-row:hover .entry-arrow {
  transform: translateX(4px);
}

.entry-thumb {
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border);
  background-color: var(--bg-subtle);
}

.entry-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.88);
  transition: transform 420ms var(--ease-editorial), filter 300ms var(--ease-editorial);
}

.entry-row:hover .entry-thumb img {
  transform: scale(1.03);
  filter: saturate(1);
}

@media (max-width: 820px) {
  .entry-row.has-thumb {
    grid-template-columns: 44px 1fr;
  }

  .entry-thumb {
    grid-column: 2 / -1;
    max-width: 340px;
    margin-top: 0.5rem;
  }
}

@media (max-width: 560px) {
  .entry-row,
  .entry-row.has-thumb {
    grid-template-columns: 1fr;
    gap: 0.65rem;
    padding: 1.65rem 0;
  }

  .entry-thumb {
    grid-column: 1 / -1;
    max-width: 100%;
  }
}
</style>