<script setup>
import { ref, computed, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useHead } from "@vueuse/head"
import { API_BASE, isLogged } from "../stores/auth.js"
import RecentsBlogs from "../components/RecentsBlogs.vue"
import SkeletonBlog from "../components/SkeletonBlog.vue"
import { JOURNAL_CATEGORIES, normalizeCategory } from "../utils/editorial.js"

useHead({
  title: "The Library — Vitto Journal",
  meta: [
    {
      name: "description",
      content: "Complete chronological index of essays, technical studies and notes."
    }
  ]
})

const route = useRoute()
const router = useRouter()

const articles = ref([])
const loading = ref(true)
const error = ref("")
const searchQuery = ref("")
const activeCategory = ref(typeof route.query.category === "string" ? route.query.category : "All")
const showThumbnails = ref(true)

watch(
  () => route.query.category,
  (cat) => {
    activeCategory.value = typeof cat === "string" && cat ? cat : "All"
  }
)

function selectCategory(cat) {
  activeCategory.value = cat
  router.replace({
    path: "/blogs",
    query: cat === "All" ? {} : { category: cat }
  })
}

async function loadArticles() {
  loading.value = true
  error.value = ""
  try {
    const res = await fetch(`${API_BASE}/articles`)
    if (!res.ok) throw new Error("Unable to load library.")
    const data = await res.json()
    articles.value = Array.isArray(data)
      ? [...data].sort((a, b) => {
          const da = new Date(a.created_at || a.date || 0).getTime()
          const db = new Date(b.created_at || b.date || 0).getTime()
          return db - da
        })
      : []
  } catch {
    error.value = "Could not load the library right now. Please try again."
  } finally {
    loading.value = false
  }
}

onMounted(loadArticles)

const filterCategories = computed(() => {
  const base = JOURNAL_CATEGORIES.map((c) => c.key)
  const extra = new Set()
  for (const item of articles.value) {
    const cat = normalizeCategory(item.category)
    if (!base.some((b) => b.toLowerCase() === cat.toLowerCase())) {
      extra.add(cat)
    }
  }
  return ["All", ...base, ...Array.from(extra)]
})

const filteredArticles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const active = activeCategory.value.toLowerCase()

  return articles.value.filter((item) => {
    const cat = normalizeCategory(item.category)
    const matchesCat = active === "all" || cat.toLowerCase() === active
    if (!matchesCat) return false
    if (!q) return true
    const title = String(item.title || "").toLowerCase()
    const content = String(item.content || "").toLowerCase()
    return title.includes(q) || content.includes(q) || cat.toLowerCase().includes(q)
  })
})

function resetFilters() {
  searchQuery.value = ""
  selectCategory("All")
}
</script>

<template>
  <section class="journal-container library-page">
    <header class="library-header">
      <div class="header-copy">
        <span class="font-mono section-kicker">Archive Index</span>
        <h1 class="library-title font-display">The Library</h1>
        <p class="library-subtitle">
          Essays, engineering records and notes arranged in chronological sequence.
          <span v-if="!loading && !error" class="font-mono tabular-nums count-inline">
            — {{ filteredArticles.length }} of {{ articles.length }}
          </span>
        </p>
      </div>

      <RouterLink v-if="isLogged" to="/admin" class="editorial-link">
        Author panel
        <span aria-hidden="true">→</span>
      </RouterLink>
    </header>

    <!-- Editorial Filter Toolbar -->
    <div v-if="!loading && !error" class="filter-bar">
      <nav class="category-tabs" role="tablist" aria-label="Filter by discipline">
        <button
          v-for="cat in filterCategories"
          :key="cat"
          type="button"
          role="tab"
          :aria-selected="activeCategory.toLowerCase() === cat.toLowerCase()"
          class="cat-tab"
          :class="{ 'is-active': activeCategory.toLowerCase() === cat.toLowerCase() }"
          @click="selectCategory(cat)"
        >
          {{ cat }}
        </button>
      </nav>

      <div class="toolbar-right">
        <div class="search-wrap">
          <label for="library-search" class="sr-only">Search library</label>
          <input
            id="library-search"
            v-model="searchQuery"
            type="search"
            placeholder="Search archive…"
            class="search-input font-mono"
          />
        </div>

        <button
          type="button"
          class="view-toggle font-mono"
          @click="showThumbnails = !showThumbnails"
          :aria-pressed="showThumbnails"
        >
          {{ showThumbnails ? "Hide plates" : "Show plates" }}
        </button>
      </div>
    </div>

    <div v-if="loading">
      <SkeletonBlog :count="5" variant="list" />
    </div>

    <div v-else-if="error" class="state-box">
      <h2 class="font-display state-title">Unable to reach archive</h2>
      <p class="state-copy">{{ error }}</p>
      <button type="button" class="btn-secondary" @click="loadArticles">
        Retry
      </button>
    </div>

    <div v-else-if="articles.length === 0" class="state-box">
      <h2 class="font-display state-title">No entries published yet</h2>
      <p class="state-copy">Published research notes and essays will appear here.</p>
    </div>

    <div v-else-if="filteredArticles.length === 0" class="state-box">
      <h2 class="font-display state-title">No matching entries</h2>
      <p class="state-copy">Try adjusting the discipline filter or search term.</p>
      <button type="button" class="btn-secondary" @click="resetFilters">
        Clear filters
      </button>
    </div>

    <div v-else class="library-list">
      <RecentsBlogs
        v-for="(article, idx) in filteredArticles"
        :key="article.id"
        :article="article"
        :index="idx"
        :show-image="showThumbnails"
      />
    </div>
  </section>
</template>

<style scoped>
.library-page {
  padding-top: 3.75rem;
  padding-bottom: 3rem;
}

.library-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  padding-bottom: 2.25rem;
  border-bottom: 1px solid var(--border-strong);
}

.header-copy {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.section-kicker {
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
}

.library-title {
  margin: 0;
  font-size: clamp(2.15rem, 3.8vw, 3.1rem);
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.library-subtitle {
  margin: 0;
  font-size: 1rem;
  color: var(--text-secondary);
}

.count-inline {
  font-size: 0.82rem;
  color: var(--muted);
}

/* Filter Bar */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 1.35rem 0;
  border-bottom: 1px solid var(--border);
}

.category-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem;
}

.cat-tab {
  position: relative;
  min-height: 36px;
  padding: 0.25rem 0;
  font-size: 0.9rem;
  color: var(--muted);
  white-space: nowrap;
  transition: color 160ms var(--ease-editorial);
}

.cat-tab::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1.5px;
  background-color: var(--accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 180ms var(--ease-editorial);
}

.cat-tab:hover,
.cat-tab.is-active {
  color: var(--text);
}

.cat-tab.is-active {
  font-weight: 500;
}

.cat-tab.is-active::after {
  transform: scaleX(1);
}

.toolbar-right {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.search-input {
  width: 220px;
  min-height: 38px;
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-elevated);
  color: var(--text);
  font-size: 0.8rem;
}

.search-input::placeholder {
  color: var(--muted);
}

.search-input:focus {
  outline: none;
  border-color: var(--accent);
}

.view-toggle {
  min-height: 38px;
  padding: 0.4rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  font-size: 0.76rem;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: border-color 160ms var(--ease-editorial), color 160ms var(--ease-editorial);
}

.view-toggle:hover {
  border-color: var(--text);
  color: var(--text);
}

.library-list {
  display: flex;
  flex-direction: column;
}

.state-box {
  padding: 5rem 1.5rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.85rem;
}

.state-title {
  margin: 0;
  font-size: 1.55rem;
  font-weight: 500;
}

.state-copy {
  margin: 0;
  color: var(--muted);
}

@media (max-width: 720px) {
  .search-input {
    width: 100%;
    flex: 1;
  }

  .toolbar-right {
    width: 100%;
  }
}
</style>
