<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue"
import { useRoute } from "vue-router"
import { useHead } from "@vueuse/head"
import { API_BASE, isLogged } from "../stores/auth.js"
import RelatedArticles from "../components/RelatedArticles.vue"
import {
  getArticleImage,
  getFallbackCover,
  formatEditorialDate,
  estimateReadTime,
  buildExcerpt,
  parseArticleBlocks,
  extractHeadings,
  extractReferences,
  normalizeCategory
} from "../utils/editorial.js"

const route = useRoute()

const article = ref(null)
const relatedArticles = ref([])
const loading = ref(true)
const error = ref("")
const imageFailed = ref(false)
const copied = ref(false)
const copiedCodeIndex = ref(null)
const readingProgress = ref(0)
const activeHeadingId = ref("")
const fontScale = ref("md") // sm | md | lg

const contentBlocks = computed(() => parseArticleBlocks(article.value?.content || ""))
const tocHeadings = computed(() => extractHeadings(contentBlocks.value))
const references = computed(() => extractReferences(article.value?.content || ""))
const firstParagraphIdx = computed(() => contentBlocks.value.findIndex((b) => b.type === "p"))
const readMinutes = computed(() => estimateReadTime(article.value?.content || ""))
const formattedDate = computed(() =>
  formatEditorialDate(article.value?.created_at || article.value?.date)
)
const categoryLabel = computed(() => normalizeCategory(article.value?.category))
const authorName = computed(() => article.value?.owner_name || article.value?.owner || "Vitto")

const heroSrc = computed(() => {
  if (!article.value) return getFallbackCover(0)
  if (imageFailed.value) return getFallbackCover(article.value.id)
  return getArticleImage(article.value, 0)
})

const pageTitle = computed(() =>
  article.value?.title ? `${article.value.title} — Vitto Journal` : "The Desk — Vitto Journal"
)
const pageDescription = computed(() =>
  article.value?.content ? buildExcerpt(article.value.content, 155) : "Article on Vitto Journal."
)

useHead({
  title: pageTitle,
  meta: [{ name: "description", content: pageDescription }]
})

async function fetchEntry(id) {
  loading.value = true
  error.value = ""
  imageFailed.value = false
  article.value = null
  relatedArticles.value = []
  activeHeadingId.value = ""

  try {
    const res = await fetch(`${API_BASE}/articles/${id}`)
    if (!res.ok) {
      error.value = "This entry could not be found in the archive."
      return
    }
    article.value = await res.json()

    try {
      const listRes = await fetch(`${API_BASE}/articles`)
      if (listRes.ok) {
        const all = await listRes.json()
        if (Array.isArray(all)) {
          relatedArticles.value = all
            .filter((item) => String(item.id) !== String(id))
            .sort((a, b) => {
              const da = new Date(a.created_at || a.date || 0).getTime()
              const db = new Date(b.created_at || b.date || 0).getTime()
              return db - da
            })
            .slice(0, 3)
        }
      }
    } catch {
      // non-blocking
    }
  } catch {
    error.value = "Unable to connect to the journal archive."
  } finally {
    loading.value = false
    updateScrollState()
  }
}

function updateScrollState() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  readingProgress.value = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0

  if (!tocHeadings.value.length) return
  let current = tocHeadings.value[0].id
  for (const h of tocHeadings.value) {
    const el = document.getElementById(h.id)
    if (el && el.getBoundingClientRect().top <= 140) {
      current = h.id
    }
  }
  activeHeadingId.value = current
}

async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}

async function copyCode(text, idx) {
  try {
    await navigator.clipboard.writeText(text)
    copiedCodeIndex.value = idx
    setTimeout(() => {
      copiedCodeIndex.value = null
    }, 1800)
  } catch {
    copiedCodeIndex.value = null
  }
}

function cycleFontSize(delta) {
  const sizes = ["sm", "md", "lg"]
  const next = sizes.indexOf(fontScale.value) + delta
  if (next >= 0 && next < sizes.length) fontScale.value = sizes[next]
}

onMounted(() => {
  fetchEntry(route.params.id)
  window.addEventListener("scroll", updateScrollState, { passive: true })
})

watch(
  () => route.params.id,
  (newId) => {
    if (newId) {
      window.scrollTo({ top: 0 })
      fetchEntry(newId)
    }
  }
)

onUnmounted(() => {
  window.removeEventListener("scroll", updateScrollState)
})
</script>

<template>
  <div class="desk-page">
    <!-- Bronze reading progress hairline -->
    <div class="progress-track" aria-hidden="true">
      <div class="progress-bar" :style="{ transform: `scaleX(${readingProgress})` }"></div>
    </div>

    <div v-if="loading" class="journal-container desk-loading">
      <div class="skel-stack" aria-hidden="true">
        <div class="skel-line short"></div>
        <div class="skel-line title"></div>
        <div class="skel-line title narrow"></div>
        <div class="skel-plate"></div>
        <div class="skel-line"></div>
        <div class="skel-line"></div>
        <div class="skel-line narrow"></div>
      </div>
    </div>

    <div v-else-if="error" class="journal-container state-box">
      <h1 class="font-display state-title">Entry unavailable</h1>
      <p class="state-copy">{{ error }}</p>
      <RouterLink to="/blogs" class="btn-secondary">Return to The Library</RouterLink>
    </div>

    <article v-else-if="article" class="desk-article">
      <!-- Editorial Header -->
      <header class="journal-container desk-header">
        <div class="desk-top-row">
          <RouterLink to="/blogs" class="back-link font-mono">
            <span aria-hidden="true">←</span>
            The Library
          </RouterLink>

          <RouterLink
            v-if="isLogged"
            :to="`/article/edit/${article.id}`"
            class="editorial-link"
          >
            Edit entry
          </RouterLink>
        </div>

        <div class="meta-line desk-meta">
          <span class="meta-category">{{ categoryLabel }}</span>
          <span class="meta-sep" aria-hidden="true">/</span>
          <time>{{ formattedDate }}</time>
          <span class="meta-sep" aria-hidden="true">/</span>
          <span>{{ readMinutes }} min read</span>
        </div>

        <h1 class="desk-title font-display">
          {{ article.title }}
        </h1>

        <div class="byline-bar">
          <p class="byline">
            By <strong>{{ authorName }}</strong>
            <span class="meta-sep" aria-hidden="true"> · </span>
            <span class="font-mono byline-loc">The Desk</span>
          </p>

          <div class="desk-controls">
            <div class="size-group" role="group" aria-label="Text size">
              <button
                type="button"
                class="size-btn font-mono"
                :disabled="fontScale === 'sm'"
                @click="cycleFontSize(-1)"
                aria-label="Decrease reading text size"
              >
                A−
              </button>
              <button
                type="button"
                class="size-btn font-mono"
                :disabled="fontScale === 'lg'"
                @click="cycleFontSize(1)"
                aria-label="Increase reading text size"
              >
                A+
              </button>
            </div>

            <button type="button" class="copy-btn font-mono" @click="copyShareLink">
              {{ copied ? "Copied" : "Copy link" }}
            </button>
          </div>
        </div>
      </header>

      <!-- Architectural Figure Plate -->
      <figure class="journal-container desk-plate">
        <div class="plate-frame">
          <img
            :src="heroSrc"
            :alt="article.title || 'Article plate'"
            referrerpolicy="no-referrer"
            @error="imageFailed = true"
          />
        </div>
        <figcaption class="plate-caption font-mono">
          Plate — {{ categoryLabel }} / {{ formattedDate }}
        </figcaption>
      </figure>

      <!-- Reading Grid (optional sticky TOC on desktop) -->
      <div
        class="journal-container desk-grid"
        :class="{ 'has-toc': tocHeadings.length > 0 }"
      >
        <aside v-if="tocHeadings.length" class="toc-rail" aria-label="Table of contents">
          <div class="toc-sticky">
            <span class="toc-title font-mono">Contents</span>
            <ol class="toc-list">
              <li
                v-for="(h, i) in tocHeadings"
                :key="h.id"
                class="toc-item"
                :class="[h.level, { 'is-active': activeHeadingId === h.id }]"
              >
                <a :href="`#${h.id}`" class="toc-link">
                  <span class="toc-num font-mono">{{ String(i + 1).padStart(2, "0") }}</span>
                  <span>{{ h.text }}</span>
                </a>
              </li>
            </ol>
          </div>
        </aside>

        <div class="prose-column">
          <div class="desk-prose" :class="`scale-${fontScale}`">
            <template v-for="(block, idx) in contentBlocks" :key="idx">
              <h2
                v-if="block.type === 'h2'"
                :id="block.id"
                class="prose-h2 font-display"
              >
                {{ block.text }}
              </h2>
              <h3
                v-else-if="block.type === 'h3'"
                :id="block.id"
                class="prose-h3 font-display"
              >
                {{ block.text }}
              </h3>
              <blockquote v-else-if="block.type === 'quote'" class="prose-quote font-display">
                {{ block.text }}
              </blockquote>
              <div v-else-if="block.type === 'code'" class="code-panel">
                <div class="code-head font-mono">
                  <span class="code-lang">{{ block.lang || "text" }}</span>
                  <button
                    type="button"
                    class="code-copy"
                    @click="copyCode(block.text, idx)"
                  >
                    {{ copiedCodeIndex === idx ? "Copied" : "Copy" }}
                  </button>
                </div>
                <pre class="prose-code"><code>{{ block.text }}</code></pre>
              </div>
              <ul v-else-if="block.type === 'list'" class="prose-list">
                <li v-for="(item, i) in block.items" :key="i">{{ item }}</li>
              </ul>
              <p
                v-else
                class="prose-p"
                :class="{ 'is-opening': idx === firstParagraphIdx && block.text.length > 90 }"
              >
                {{ block.text }}
              </p>
            </template>
          </div>

          <!-- References (auto-detected from article URLs) -->
          <section v-if="references.length" class="references-block" aria-label="References">
            <h2 class="ref-heading font-mono">References</h2>
            <ol class="ref-list font-mono">
              <li v-for="(refItem, rIdx) in references" :key="refItem.url" class="ref-item">
                <span class="ref-num">[{{ rIdx + 1 }}]</span>
                <a :href="refItem.url" target="_blank" rel="noopener noreferrer" class="ref-link">
                  {{ refItem.host }}
                </a>
              </li>
            </ol>
          </section>

          <!-- End of Entry Colophon -->
          <footer class="desk-colophon">
            <hr class="hairline-rule" />
            <div class="colophon-row">
              <p class="colophon-note font-mono">
                Recorded by {{ authorName }} / {{ formattedDate }}
              </p>
              <button type="button" class="copy-btn font-mono" @click="copyShareLink">
                {{ copied ? "Copied" : "Share entry" }}
              </button>
            </div>
          </footer>
        </div>
      </div>

      <!-- Related Entries -->
      <RelatedArticles :articles="relatedArticles" />
    </article>
  </div>
</template>

<style scoped>
.desk-page {
  position: relative;
}

.progress-track {
  position: fixed;
  top: var(--header-height);
  left: 0;
  right: 0;
  height: 2px;
  z-index: 48;
  pointer-events: none;
}

.progress-bar {
  width: 100%;
  height: 100%;
  background-color: var(--accent);
  transform-origin: left;
  transition: transform 80ms linear;
}

/* Header */
.desk-header {
  max-width: 820px;
  padding-top: 3.25rem;
  padding-bottom: 2rem;
}

.desk-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2.25rem;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.78rem;
  color: var(--muted);
  transition: color 160ms var(--ease-editorial);
}

.back-link:hover {
  color: var(--accent);
}

.desk-meta {
  margin-bottom: 0.85rem;
}

.desk-title {
  margin: 0 0 1.65rem;
  font-size: clamp(2.1rem, 4.4vw, 3.35rem);
  font-weight: 500;
  line-height: 1.12;
  letter-spacing: -0.022em;
  color: var(--text);
}

.byline-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
}

.byline {
  margin: 0;
  font-size: 0.92rem;
  color: var(--text-secondary);
}

.byline strong {
  color: var(--text);
  font-weight: 600;
}

.byline-loc {
  font-size: 0.78rem;
  color: var(--muted);
}

.desk-controls {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.size-group {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
}

.size-btn {
  min-width: 38px;
  min-height: 34px;
  padding: 0 0.55rem;
  font-size: 0.76rem;
  color: var(--text-secondary);
  transition: background-color 150ms var(--ease-editorial), color 150ms var(--ease-editorial);
}

.size-btn:first-child {
  border-right: 1px solid var(--border);
}

.size-btn:hover:not(:disabled) {
  background-color: var(--bg-subtle);
  color: var(--text);
}

.size-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.copy-btn {
  min-height: 36px;
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  font-size: 0.76rem;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: border-color 160ms var(--ease-editorial), color 160ms var(--ease-editorial);
}

.copy-btn:hover {
  border-color: var(--accent);
  color: var(--text);
}

/* Plate Image */
.desk-plate {
  max-width: 960px;
  margin-bottom: 3.5rem;
}

.plate-frame {
  aspect-ratio: 16 / 9;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  padding: 6px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.plate-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.plate-caption {
  margin-top: 0.65rem;
  font-size: 0.74rem;
  color: var(--muted);
}

/* Reading Grid */
.desk-grid {
  display: flex;
  justify-content: center;
}

.desk-grid.has-toc {
  display: grid;
  grid-template-columns: 220px minmax(0, 720px);
  gap: 3.5rem;
  align-items: start;
  justify-content: center;
}

.toc-rail {
  position: relative;
}

.toc-sticky {
  position: sticky;
  top: calc(var(--header-height) + 2rem);
  padding-right: 1.25rem;
  border-right: 1px solid var(--border);
}

.toc-title {
  display: block;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 1rem;
}

.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.toc-item.h3 {
  padding-left: 0.75rem;
}

.toc-link {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 0.84rem;
  line-height: 1.4;
  color: var(--muted);
  transition: color 150ms var(--ease-editorial);
}

.toc-num {
  font-size: 0.72rem;
  color: var(--border-strong);
  flex-shrink: 0;
}

.toc-link:hover,
.toc-item.is-active .toc-link {
  color: var(--text);
}

.toc-item.is-active .toc-num {
  color: var(--accent);
}

/* Prose Column (680-740px) */
.prose-column {
  width: 100%;
  max-width: 720px;
}

.desk-prose {
  font-size: 1.07rem;
  line-height: 1.78;
  color: var(--text-secondary);
}

.desk-prose.scale-sm {
  font-size: 0.96rem;
  line-height: 1.72;
}

.desk-prose.scale-lg {
  font-size: 1.18rem;
  line-height: 1.82;
}

.prose-p {
  margin: 0 0 1.65em;
  white-space: pre-line;
}

.prose-p.is-opening::first-letter {
  font-family: var(--font-display);
  font-size: 3.35em;
  font-weight: 500;
  line-height: 0.84;
  float: left;
  padding-right: 0.14em;
  padding-top: 0.06em;
  color: var(--text);
}

.prose-h2 {
  margin: 2.35em 0 0.7em;
  padding-top: 0.5rem;
  scroll-margin-top: calc(var(--header-height) + 1.5rem);
  font-size: 1.65em;
  font-weight: 500;
  line-height: 1.24;
  letter-spacing: -0.015em;
  color: var(--text);
}

.prose-h3 {
  margin: 1.9em 0 0.55em;
  scroll-margin-top: calc(var(--header-height) + 1.5rem);
  font-size: 1.28em;
  font-weight: 500;
  line-height: 1.32;
  color: var(--text);
}

.prose-quote {
  margin: 2.4em 0;
  padding: 1.5rem 1.25rem;
  border-top: 1px solid var(--accent);
  border-bottom: 1px solid var(--border-strong);
  font-size: 1.32em;
  font-style: italic;
  font-weight: 400;
  line-height: 1.55;
  color: var(--text);
  text-align: center;
  text-wrap: balance;
}

/* Dark Charcoal Code Blocks with JetBrains Mono */
.code-panel {
  margin: 2.1em 0;
  background-color: var(--code-bg);
  border: 1px solid var(--code-border);
  border-radius: var(--radius-xs);
  overflow: hidden;
}

.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 1rem;
  background-color: var(--code-bar);
  border-bottom: 1px solid var(--code-border);
  font-size: 0.74rem;
  color: var(--code-muted);
}

.code-lang {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.code-copy {
  color: var(--code-muted);
  font-size: 0.74rem;
  transition: color 150ms var(--ease-editorial);
}

.code-copy:hover {
  color: var(--ivory);
}

.prose-code {
  margin: 0;
  padding: 1.25rem 1.3rem;
  font-family: var(--font-mono);
  font-size: 0.85em;
  line-height: 1.7;
  color: var(--code-text);
  overflow-x: auto;
}

.prose-list {
  margin: 0 0 1.65em;
  padding-left: 1.35em;
}

.prose-list li {
  margin-bottom: 0.55em;
}

/* References */
.references-block {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
}

.ref-heading {
  margin: 0 0 0.85rem;
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent-sage);
}

.ref-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  font-size: 0.82rem;
}

.ref-item {
  display: flex;
  gap: 0.6rem;
  color: var(--muted);
}

.ref-num {
  color: var(--accent);
}

.ref-link {
  color: var(--text-secondary);
  border-bottom: 1px solid var(--border-strong);
  transition: color 150ms var(--ease-editorial), border-color 150ms var(--ease-editorial);
}

.ref-link:hover {
  color: var(--accent);
  border-bottom-color: var(--accent);
}

/* Colophon */
.desk-colophon {
  margin-top: 3.5rem;
}

.colophon-row {
  padding-top: 1.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.colophon-note {
  margin: 0;
  font-size: 0.78rem;
  color: var(--muted);
}

/* Skeleton & states */
.desk-loading {
  max-width: 760px;
  padding-top: 3.5rem;
}

.skel-stack {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.skel-line,
.skel-plate {
  background: linear-gradient(90deg, var(--bg-subtle) 25%, var(--bg-elevated) 50%, var(--bg-subtle) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}

.skel-line {
  height: 15px;
}

.skel-line.short {
  width: 28%;
  height: 12px;
}

.skel-line.title {
  height: 36px;
}

.skel-line.narrow {
  width: 68%;
}

.skel-plate {
  aspect-ratio: 16 / 9;
  margin: 1rem 0;
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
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
  font-size: 1.75rem;
  font-weight: 500;
}

.state-copy {
  margin: 0 0 0.5rem;
  color: var(--muted);
}

@media (max-width: 1024px) {
  .desk-grid.has-toc {
    grid-template-columns: 1fr;
    gap: 2.25rem;
  }

  .toc-sticky {
    position: static;
    border-right: none;
    border-bottom: 1px solid var(--border);
    padding: 0 0 1.5rem;
  }
}
</style>