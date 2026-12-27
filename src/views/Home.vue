<script setup>
import { ref, computed, onMounted } from "vue"
import { useHead } from "@vueuse/head"
import { API_BASE } from "../stores/auth.js"
import RecentsBlogs from "../components/RecentsBlogs.vue"
import SkeletonBlog from "../components/SkeletonBlog.vue"
import {
  EDITORIAL_HERO_IMAGE,
  JOURNAL_CATEGORIES,
  getArticleImage,
  getFallbackCover,
  formatEditorialDate,
  estimateReadTime,
  buildExcerpt,
  normalizeCategory
} from "../utils/editorial.js"

useHead({
  title: "Vitto Journal — Engineering, Research & Notes",
  meta: [
    {
      name: "description",
      content: "Build with intention. Understand with depth. Document the journey."
    }
  ]
})

const articles = ref([])
const loading = ref(true)
const error = ref("")
const featuredImgFailed = ref(false)

async function loadArticles() {
  loading.value = true
  error.value = ""
  try {
    const res = await fetch(`${API_BASE}/articles`)
    if (!res.ok) throw new Error("Unable to load entries.")
    const data = await res.json()
    articles.value = Array.isArray(data)
      ? [...data].sort((a, b) => {
          const da = new Date(a.created_at || a.date || 0).getTime()
          const db = new Date(b.created_at || b.date || 0).getTime()
          return db - da
        })
      : []
  } catch {
    error.value = "Could not retrieve entries from the archive right now."
  } finally {
    loading.value = false
  }
}

onMounted(loadArticles)

const featuredArticle = computed(() => articles.value[0] || null)
const recentArticles = computed(() => articles.value.slice(1, 6))

const featuredImageSrc = computed(() => {
  if (!featuredArticle.value) return getFallbackCover(0)
  if (featuredImgFailed.value) return getFallbackCover(featuredArticle.value.id)
  return getArticleImage(featuredArticle.value, 0)
})

const categoryCounts = computed(() => {
  const counts = {}
  for (const cat of JOURNAL_CATEGORIES) counts[cat.key] = 0
  for (const item of articles.value) {
    const raw = normalizeCategory(item.category).toLowerCase()
    const match = JOURNAL_CATEGORIES.find((c) => c.key.toLowerCase() === raw)
    if (match) counts[match.key] += 1
  }
  return counts
})
</script>

<template>
  <div class="journal-home">
    <!-- Hero: The Journal -->
    <section class="hero-section">
      <div class="journal-container hero-grid">
        <div class="hero-copy">
          <p class="hero-kicker font-mono">Volume I — Personal Research Journal</p>
          <h1 class="hero-title font-display">
            Build with intention. Understand with depth. Document the journey.
          </h1>
          <p class="hero-intro">
            Welcome to <strong>Vitto Journal</strong>, the editorial companion to
            <strong>The Atelier</strong>. A quiet archive of essays, engineering decisions,
            experiments and field notes on software systems.
          </p>

          <div class="hero-actions">
            <RouterLink
              v-if="featuredArticle"
              :to="`/article/${featuredArticle.id}`"
              class="btn-primary"
            >
              Read featured entry
            </RouterLink>
            <RouterLink v-else to="/blogs" class="btn-primary">
              Enter the library
            </RouterLink>
            <RouterLink to="/blogs" class="editorial-link">
              Browse all entries
              <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>

        <figure class="hero-plate">
          <div class="plate-frame">
            <img
              :src="EDITORIAL_HERO_IMAGE"
              alt="Minimalist technical illustration of backend systems architecture, API routing, event queues and distributed database schemas on warm ivory paper"
            />
          </div>
          <figcaption class="plate-caption font-mono">
            Fig. 01 — Systems architecture: routing, event queues &amp; database topology
          </figcaption>
        </figure>
      </div>
    </section>

    <div class="journal-container">
      <hr class="hairline-rule" />
    </div>

    <!-- Featured Entry -->
    <section class="journal-container featured-section" aria-label="Featured article">
      <div class="section-head">
        <span class="section-index font-mono">Featured Entry</span>
        <span v-if="!loading && articles.length" class="section-aside font-mono tabular-nums">
          {{ articles.length }} published {{ articles.length === 1 ? "entry" : "entries" }}
        </span>
      </div>

      <SkeletonBlog v-if="loading" variant="featured" />

      <div v-else-if="error" class="state-box">
        <h2 class="font-display state-title">Archive unavailable</h2>
        <p class="state-copy">{{ error }}</p>
        <button type="button" class="btn-secondary" @click="loadArticles">
          Retry
        </button>
      </div>

      <div v-else-if="!featuredArticle" class="state-box">
        <h2 class="font-display state-title">The first page awaits</h2>
        <p class="state-copy">New essays and research notes will be recorded here soon.</p>
      </div>

      <article v-else class="featured-entry">
        <RouterLink :to="`/article/${featuredArticle.id}`" class="featured-grid">
          <div class="featured-media">
            <img
              :src="featuredImageSrc"
              :alt="featuredArticle.title || 'Featured article'"
              referrerpolicy="no-referrer"
              @error="featuredImgFailed = true"
            />
          </div>

          <div class="featured-body">
            <div class="meta-line">
              <span class="font-mono entry-code">NO. 01</span>
              <span class="meta-sep" aria-hidden="true">/</span>
              <span class="meta-category">{{ normalizeCategory(featuredArticle.category) }}</span>
              <span class="meta-sep" aria-hidden="true">/</span>
              <time>{{ formatEditorialDate(featuredArticle.created_at || featuredArticle.date) }}</time>
            </div>

            <h2 class="featured-title font-display">
              {{ featuredArticle.title }}
            </h2>

            <p class="featured-excerpt">
              {{ buildExcerpt(featuredArticle.content, 240) }}
            </p>

            <div class="featured-footer">
              <span class="font-mono featured-time">
                {{ estimateReadTime(featuredArticle.content) }} min read
              </span>
              <span class="featured-cta">
                Open on The Desk
                <span class="cta-arrow" aria-hidden="true">→</span>
              </span>
            </div>
          </div>
        </RouterLink>
      </article>
    </section>

    <!-- Recent Publications List -->
    <section v-if="recentArticles.length" class="journal-container recent-section" aria-label="Recent publications">
      <div class="section-head">
        <h2 class="section-heading font-display">Recent Publications</h2>
        <RouterLink to="/blogs" class="editorial-link">
          Full library
          <span aria-hidden="true">→</span>
        </RouterLink>
      </div>

      <div class="entries-list">
        <RecentsBlogs
          v-for="(article, idx) in recentArticles"
          :key="article.id"
          :article="article"
          :index="idx + 1"
          :show-image="false"
        />
      </div>
    </section>

    <!-- Categories Navigation -->
    <section id="categories" class="journal-container categories-section" aria-label="Categories">
      <div class="section-head">
        <h2 class="section-heading font-display">Index by Discipline</h2>
        <span class="section-aside font-mono">04 sections</span>
      </div>

      <div class="categories-grid">
        <RouterLink
          v-for="cat in JOURNAL_CATEGORIES"
          :key="cat.key"
          :to="{ path: '/blogs', query: { category: cat.key } }"
          class="category-cell"
        >
          <div class="category-top font-mono">
            <span class="category-index">{{ cat.index }}</span>
            <span class="category-count tabular-nums">
              {{ categoryCounts[cat.key] }}
              {{ categoryCounts[cat.key] === 1 ? "entry" : "entries" }}
            </span>
          </div>
          <h3 class="category-name font-display">{{ cat.key }}</h3>
          <p class="category-desc">{{ cat.description }}</p>
        </RouterLink>
      </div>
    </section>

    <!-- The Atelier Relationship Band -->
    <section class="journal-container atelier-section" aria-label="About The Atelier">
      <div class="atelier-grid">
        <div class="atelier-diagram" aria-hidden="true">
          <svg viewBox="0 0 180 120" fill="none" stroke="currentColor" stroke-width="0.9">
            <rect x="12" y="16" width="70" height="88" stroke="var(--text)" stroke-opacity="0.35" />
            <rect x="98" y="16" width="70" height="88" stroke="var(--accent)" />
            <line x1="82" y1="60" x2="98" y2="60" stroke="var(--text)" stroke-opacity="0.55" stroke-dasharray="2 2" />
            <circle cx="47" cy="52" r="14" stroke="var(--accent-sage)" />
            <line x1="25" y1="82" x2="69" y2="82" stroke="var(--text)" stroke-opacity="0.35" />
            <line x1="112" y1="40" x2="154" y2="40" stroke="var(--text)" stroke-opacity="0.55" />
            <line x1="112" y1="52" x2="148" y2="52" stroke="var(--text)" stroke-opacity="0.35" />
            <line x1="112" y1="64" x2="154" y2="64" stroke="var(--text)" stroke-opacity="0.35" />
            <line x1="112" y1="76" x2="138" y2="76" stroke="var(--accent)" />
          </svg>
        </div>

        <div class="atelier-copy">
          <span class="font-mono section-index">Personal Brand Architecture</span>
          <h2 class="atelier-title font-display">Two halves of the same craft.</h2>
          <div class="atelier-pair">
            <div class="pair-item">
              <span class="pair-label font-mono">01 / The Atelier</span>
              <p>What I build — engineered systems, products and interfaces.</p>
            </div>
            <div class="pair-item">
              <span class="pair-label font-mono">02 / The Journal</span>
              <p>What I think, research and learn — documented clearly for future readers.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Hero */
.hero-section {
  padding-top: 4rem;
  padding-bottom: 4.5rem;
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  gap: 4rem;
  align-items: center;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.hero-kicker {
  margin: 0;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  color: var(--accent);
}

.hero-title {
  margin: 0;
  font-size: clamp(2.2rem, 3.8vw, 3.45rem);
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--text);
}

.hero-intro {
  margin: 0;
  font-size: 1.04rem;
  line-height: 1.72;
  color: var(--text-secondary);
  max-width: 52ch;
}

.hero-intro strong {
  font-weight: 600;
  color: var(--text);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.75rem;
  padding-top: 0.5rem;
}

.hero-plate {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.plate-frame {
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-subtle);
  padding: 6px;
}

.plate-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.plate-caption {
  font-size: 0.74rem;
  color: var(--muted);
  letter-spacing: 0.02em;
}

/* Section Headers */
.section-head {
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

.section-aside {
  font-size: 0.78rem;
  color: var(--muted);
}

.section-heading {
  margin: 0;
  font-size: clamp(1.45rem, 2.2vw, 1.9rem);
  font-weight: 500;
  letter-spacing: -0.015em;
  color: var(--text);
}

/* Featured Section */
.featured-section {
  padding-top: 4rem;
}

.featured-entry {
  padding: 2.75rem 0;
  border-bottom: 1px solid var(--border);
}

.featured-grid {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 3.25rem;
  align-items: center;
}

.featured-media {
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  background-color: var(--bg-subtle);
}

.featured-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.9);
  transition: transform 450ms var(--ease-editorial), filter 320ms var(--ease-editorial);
}

.featured-grid:hover .featured-media img {
  transform: scale(1.025);
  filter: saturate(1);
}

.featured-body {
  display: flex;
  flex-direction: column;
  gap: 1.05rem;
}

.entry-code {
  color: var(--accent);
}

.featured-title {
  margin: 0;
  font-size: clamp(1.8rem, 2.8vw, 2.45rem);
  font-weight: 500;
  line-height: 1.16;
  letter-spacing: -0.018em;
  color: var(--text);
  transition: color 180ms var(--ease-editorial);
}

.featured-grid:hover .featured-title {
  color: var(--accent);
}

.featured-excerpt {
  margin: 0;
  font-size: 1.02rem;
  line-height: 1.72;
  color: var(--text-secondary);
}

.featured-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--border);
}

.featured-time {
  font-size: 0.78rem;
  color: var(--muted);
}

.featured-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text);
  transition: color 180ms var(--ease-editorial);
}

.cta-arrow {
  display: inline-block;
  transition: transform 180ms var(--ease-editorial);
}

.featured-grid:hover .featured-cta {
  color: var(--accent);
}

.featured-grid:hover .cta-arrow {
  transform: translateX(4px);
}

/* Recent List */
.recent-section {
  padding-top: 4.5rem;
}

.entries-list {
  display: flex;
  flex-direction: column;
}

/* Categories */
.categories-section {
  padding-top: 4.5rem;
}

.categories-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-bottom: 1px solid var(--border);
}

.category-cell {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 2rem 1.5rem 2rem 0;
  border-right: 1px solid var(--border);
  transition: color 180ms var(--ease-editorial);
}

.category-cell:not(:first-child) {
  padding-left: 1.5rem;
}

.category-cell:last-child {
  border-right: none;
  padding-right: 0;
}

.category-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.76rem;
}

.category-index {
  color: var(--accent);
}

.category-count {
  color: var(--muted);
}

.category-name {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 500;
  color: var(--text);
  transition: color 180ms var(--ease-editorial);
}

.category-cell:hover .category-name {
  color: var(--accent);
}

.category-desc {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--text-secondary);
}

/* The Atelier Relation */
.atelier-section {
  padding-top: 4.5rem;
}

.atelier-grid {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 3rem;
  align-items: center;
  padding: 2.5rem 2.75rem;
  border: 1px solid var(--border);
  background-color: var(--bg-elevated);
}

.atelier-diagram svg {
  width: 100%;
  height: auto;
  display: block;
}

.atelier-copy {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.atelier-title {
  margin: 0;
  font-size: clamp(1.45rem, 2.2vw, 1.9rem);
  font-weight: 500;
}

.atelier-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--border);
}

.pair-item {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.pair-label {
  font-size: 0.76rem;
  color: var(--accent-sage);
}

.pair-item p {
  margin: 0;
  font-size: 0.93rem;
  line-height: 1.55;
  color: var(--text-secondary);
}

/* States */
.state-box {
  padding: 4rem 1.5rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
}

.state-title {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 500;
}

.state-copy {
  margin: 0;
  color: var(--muted);
}

@media (max-width: 980px) {
  .hero-grid,
  .featured-grid {
    grid-template-columns: 1fr;
    gap: 2.25rem;
  }

  .categories-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .category-cell:nth-child(2) {
    border-right: none;
    padding-right: 0;
  }

  .category-cell:nth-child(3) {
    padding-left: 0;
    border-top: 1px solid var(--border);
  }

  .category-cell:nth-child(4) {
    border-top: 1px solid var(--border);
  }

  .atelier-grid {
    grid-template-columns: 1fr;
    padding: 2rem;
  }

  .atelier-diagram {
    max-width: 180px;
  }
}

@media (max-width: 600px) {
  .hero-section {
    padding-top: 2.5rem;
    padding-bottom: 3rem;
  }

  .categories-grid {
    grid-template-columns: 1fr;
  }

  .category-cell,
  .category-cell:not(:first-child) {
    padding: 1.5rem 0;
    border-right: none;
    border-top: 1px solid var(--border);
  }

  .category-cell:first-child {
    border-top: none;
  }

  .atelier-pair {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
}
</style>
