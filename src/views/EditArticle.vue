<script setup>
import { ref, computed, onMounted } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useHead } from "@vueuse/head"
import { API_BASE, refresh_token } from "../stores/auth.js"
import {
  JOURNAL_CATEGORIES,
  estimateReadTime,
  parseArticleBlocks,
  getFallbackCover,
  formatEditorialDate
} from "../utils/editorial.js"

useHead({
  title: "Edit Entry — Vitto Journal"
})

const route = useRoute()
const router = useRouter()
const id = route.params.id

const title = ref("")
const category = ref("Engineering")
const imageUrl = ref("")
const content = ref("")
const date = ref("")
const dateInput = ref("")
const mode = ref("write")
const loading = ref(true)
const saving = ref(false)
const error = ref("")
const previewImgFailed = ref(false)

const categoryOptions = computed(() => {
  const base = JOURNAL_CATEGORIES.map((c) => c.key)
  if (category.value && !base.includes(category.value)) {
    return [category.value, ...base]
  }
  return base
})

const wordCount = computed(() => {
  const clean = content.value.trim()
  if (!clean) return 0
  return clean.split(/\s+/).filter(Boolean).length
})

const readMinutes = computed(() => estimateReadTime(content.value))
const previewBlocks = computed(() => parseArticleBlocks(content.value))
const hasValidImage = computed(
  () => !previewImgFailed.value && /^https?:\/\//.test(imageUrl.value.trim())
)
const fallbackCover = computed(() => getFallbackCover(id))

onMounted(async () => {
  try {
    const res = await fetch(`${API_BASE}/articles/${id}`)
    if (!res.ok) throw new Error("Entry not found.")
    const article = await res.json()
    title.value = article.title || ""
    content.value = article.content || ""
    category.value = article.category || "Notes"
    imageUrl.value = article.image || ""
    date.value = article.date || article.created_at || new Date().toISOString()
    dateInput.value = String(date.value).split("T")[0]
  } catch (err) {
    error.value = err?.message || "Unable to load entry."
  } finally {
    loading.value = false
  }
})

async function save() {
  error.value = ""
  if (!title.value.trim() || !content.value.trim()) {
    error.value = "Title and content are required."
    return
  }

  saving.value = true
  let token = localStorage.getItem("token")
  if (!token) {
    router.push("/login")
    return
  }

  const finalDate = dateInput.value ? `${dateInput.value}T12:00:00.000Z` : date.value
  const payload = {
    title: title.value.trim(),
    content: content.value,
    category: category.value.trim() || "Notes",
    date: finalDate,
    image: imageUrl.value.trim()
  }

  try {
    let res = await fetch(`${API_BASE}/articles/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    })

    if (res.status === 401) {
      const refreshed = await refresh_token()
      if (!refreshed) {
        error.value = "Session expired. Please sign in again."
        setTimeout(() => router.push("/login"), 1200)
        return
      }
      token = refreshed
      res = await fetch(`${API_BASE}/articles/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })
    }

    if (!res.ok) {
      error.value = "Could not save changes."
      return
    }

    router.push(`/article/${id}`)
  } catch {
    error.value = "Connection error while saving changes."
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="journal-container editor-page">
    <div v-if="loading" class="state-box">
      <p class="font-mono state-copy">Loading manuscript…</p>
    </div>

    <form v-else class="editor-shell" @submit.prevent="save" novalidate>
      <header class="editor-header">
        <div class="header-left">
          <RouterLink to="/admin" class="back-link font-mono">
            <span aria-hidden="true">←</span>
            Author Panel
          </RouterLink>
          <span class="meta-line">
            <span>{{ wordCount }} words</span>
            <span class="meta-sep" aria-hidden="true">/</span>
            <span>{{ readMinutes }} min read</span>
          </span>
        </div>

        <div class="header-right">
          <div class="mode-tabs" role="tablist" aria-label="Editor mode">
            <button
              type="button"
              role="tab"
              :aria-selected="mode === 'write'"
              class="mode-tab font-mono"
              :class="{ 'is-active': mode === 'write' }"
              @click="mode = 'write'"
            >
              Edit
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="mode === 'preview'"
              class="mode-tab font-mono"
              :class="{ 'is-active': mode === 'preview' }"
              @click="mode = 'preview'"
            >
              Preview
            </button>
          </div>

          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? "Saving…" : "Save changes" }}
          </button>
        </div>
      </header>

      <p v-if="error" class="error-banner font-mono" role="alert">{{ error }}</p>

      <div v-if="mode === 'write'" class="write-canvas">
        <div class="title-field">
          <label for="edit-title" class="sr-only">Entry title</label>
          <input
            id="edit-title"
            v-model="title"
            type="text"
            placeholder="Entry title…"
            class="title-input font-display"
          />
        </div>

        <div class="meta-fields">
          <div class="field">
            <label for="edit-category" class="font-mono">Discipline</label>
            <select id="edit-category" v-model="category" class="text-input">
              <option v-for="opt in categoryOptions" :key="opt" :value="opt">{{ opt }}</option>
            </select>
          </div>

          <div class="field">
            <label for="edit-date" class="font-mono">Date</label>
            <input
              id="edit-date"
              v-model="dateInput"
              type="date"
              class="text-input font-mono tabular-nums"
            />
          </div>

          <div class="field field-full">
            <label for="edit-image" class="font-mono">Plate image URL (optional)</label>
            <input
              id="edit-image"
              v-model="imageUrl"
              type="url"
              placeholder="https://…"
              class="text-input"
              @input="previewImgFailed = false"
            />
          </div>
        </div>

        <div v-if="hasValidImage" class="plate-preview">
          <img
            :src="imageUrl"
            alt="Plate preview"
            referrerpolicy="no-referrer"
            @error="previewImgFailed = true"
          />
        </div>

        <div class="body-field">
          <div class="body-label-row">
            <label for="edit-content" class="font-mono">Manuscript</label>
            <span class="format-hint font-mono">
              Supports ## heading, &gt; quote, - list, ```lang code```
            </span>
          </div>
          <textarea
            id="edit-content"
            v-model="content"
            rows="16"
            placeholder="Revise your entry…"
            class="body-textarea"
          ></textarea>
        </div>
      </div>

      <div v-else class="preview-canvas">
        <div class="meta-line">
          <span class="meta-category">{{ category }}</span>
          <span class="meta-sep" aria-hidden="true">/</span>
          <time>{{ formatEditorialDate(dateInput || date) }}</time>
          <span class="meta-sep" aria-hidden="true">/</span>
          <span>{{ readMinutes }} min read</span>
        </div>

        <h1 class="preview-title font-display">
          {{ title.trim() || "Untitled entry" }}
        </h1>

        <div class="preview-plate">
          <img :src="hasValidImage ? imageUrl : fallbackCover" alt="Preview plate" referrerpolicy="no-referrer" />
        </div>

        <div v-if="previewBlocks.length" class="preview-prose">
          <template v-for="(block, idx) in previewBlocks" :key="idx">
            <h2 v-if="block.type === 'h2'" class="prose-h2 font-display">{{ block.text }}</h2>
            <h3 v-else-if="block.type === 'h3'" class="prose-h3 font-display">{{ block.text }}</h3>
            <blockquote v-else-if="block.type === 'quote'" class="prose-quote font-display">{{ block.text }}</blockquote>
            <div v-else-if="block.type === 'code'" class="code-panel">
              <div class="code-head font-mono">{{ block.lang || "text" }}</div>
              <pre class="prose-code"><code>{{ block.text }}</code></pre>
            </div>
            <ul v-else-if="block.type === 'list'" class="prose-list">
              <li v-for="(item, i) in block.items" :key="i">{{ item }}</li>
            </ul>
            <p v-else class="prose-p">{{ block.text }}</p>
          </template>
        </div>
        <p v-else class="preview-empty">No content to preview yet.</p>
      </div>
    </form>
  </section>
</template>

<style scoped>
.editor-page {
  padding-top: 2.75rem;
  padding-bottom: 4rem;
}

.editor-shell {
  max-width: 820px;
  margin: 0 auto;
}

.editor-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--border-strong);
  margin-bottom: 2.25rem;
}

.header-left {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.78rem;
  color: var(--muted);
}

.back-link:hover {
  color: var(--accent);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 0.85rem;
}

.mode-tabs {
  display: inline-flex;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
}

.mode-tab {
  min-height: 36px;
  padding: 0.35rem 0.9rem;
  font-size: 0.76rem;
  color: var(--muted);
}

.mode-tab:first-child {
  border-right: 1px solid var(--border);
}

.mode-tab.is-active {
  background-color: var(--bg-elevated);
  color: var(--text);
}

.error-banner {
  margin: 0 0 1.5rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--danger-border);
  background-color: var(--danger-soft);
  color: var(--danger);
  font-size: 0.8rem;
}

.write-canvas {
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
}

.title-input {
  width: 100%;
  padding: 0.45rem 0;
  border: none;
  border-bottom: 1px solid var(--border-strong);
  background: transparent;
  font-size: clamp(1.9rem, 3.2vw, 2.65rem);
  font-weight: 500;
  color: var(--text);
}

.title-input:focus {
  outline: none;
  border-bottom-color: var(--accent);
}

.meta-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
}

.field-full {
  grid-column: 1 / -1;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

label {
  font-size: 0.74rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.text-input {
  width: 100%;
  min-height: 42px;
  padding: 0.55rem 0.85rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-elevated);
  color: var(--text);
  font-size: 0.94rem;
}

.text-input:focus {
  outline: none;
  border-color: var(--accent);
}

.plate-preview {
  aspect-ratio: 16 / 9;
  max-height: 300px;
  border: 1px solid var(--border-strong);
  padding: 5px;
  background-color: var(--bg-subtle);
  overflow: hidden;
}

.plate-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.body-field {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.body-label-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}

.format-hint {
  font-size: 0.72rem;
  color: var(--muted);
}

.body-textarea {
  width: 100%;
  min-height: 420px;
  padding: 1.25rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-elevated);
  color: var(--text);
  font-size: 1.02rem;
  line-height: 1.78;
  resize: vertical;
}

.body-textarea:focus {
  outline: none;
  border-color: var(--accent);
}

.preview-canvas {
  max-width: 720px;
  margin: 0 auto;
}

.preview-title {
  margin: 0.75rem 0 1.75rem;
  font-size: clamp(2rem, 3.5vw, 2.85rem);
  font-weight: 500;
  line-height: 1.14;
}

.preview-plate {
  aspect-ratio: 16 / 9;
  border: 1px solid var(--border-strong);
  padding: 6px;
  background-color: var(--bg-subtle);
  margin-bottom: 2.25rem;
  overflow: hidden;
}

.preview-plate img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-prose {
  font-size: 1.07rem;
  line-height: 1.78;
  color: var(--text-secondary);
}

.prose-p {
  margin: 0 0 1.5em;
  white-space: pre-line;
}

.prose-h2 {
  margin: 2em 0 0.6em;
  font-size: 1.6em;
  font-weight: 500;
  color: var(--text);
}

.prose-h3 {
  margin: 1.75em 0 0.5em;
  font-size: 1.25em;
  font-weight: 500;
  color: var(--text);
}

.prose-quote {
  margin: 2em 0;
  padding: 1.35rem 1rem;
  border-top: 1px solid var(--accent);
  border-bottom: 1px solid var(--border-strong);
  font-size: 1.25em;
  font-style: italic;
  text-align: center;
  color: var(--text);
}

.code-panel {
  margin: 1.8em 0;
  background-color: var(--code-bg);
  border: 1px solid var(--code-border);
  overflow: hidden;
}

.code-head {
  padding: 0.45rem 1rem;
  background-color: var(--code-bar);
  border-bottom: 1px solid var(--code-border);
  font-size: 0.72rem;
  text-transform: uppercase;
  color: var(--code-muted);
}

.prose-code {
  margin: 0;
  padding: 1.15rem 1.25rem;
  font-family: var(--font-mono);
  font-size: 0.85em;
  color: var(--code-text);
  overflow-x: auto;
}

.prose-list {
  margin: 0 0 1.5em;
  padding-left: 1.35em;
}

.preview-empty {
  color: var(--muted);
  font-style: italic;
}

.state-box {
  padding: 4.5rem 1.5rem;
  text-align: center;
}

.state-copy {
  color: var(--muted);
}

@media (max-width: 680px) {
  .meta-fields {
    grid-template-columns: 1fr;
  }

  .header-right {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
