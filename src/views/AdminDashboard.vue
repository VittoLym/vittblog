<script setup>
import { ref, computed, onMounted } from "vue"
import { useRouter } from "vue-router"
import { useHead } from "@vueuse/head"
import { API_BASE, currentUser, logout, refresh_token } from "../stores/auth.js"
import {
  formatEntryNumber,
  formatEditorialDate,
  estimateReadTime,
  normalizeCategory
} from "../utils/editorial.js"

useHead({
  title: "Author Panel — Vitto Journal"
})

const router = useRouter()
const articles = ref([])
const loading = ref(true)
const error = ref("")
const actionNotice = ref("")
const searchQuery = ref("")
const pendingDelete = ref(null)
const deleting = ref(false)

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
    error.value = "Failed to load journal entries."
  } finally {
    loading.value = false
  }
}

onMounted(loadArticles)

const filteredArticles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return articles.value
  return articles.value.filter((a) => {
    const title = String(a.title || "").toLowerCase()
    const cat = normalizeCategory(a.category).toLowerCase()
    return title.includes(q) || cat.includes(q)
  })
})

const totalReadMinutes = computed(() =>
  articles.value.reduce((acc, item) => acc + estimateReadTime(item.content), 0)
)

const latestDate = computed(() => {
  if (!articles.value.length) return "—"
  return formatEditorialDate(articles.value[0].created_at || articles.value[0].date)
})

function requestDelete(article) {
  pendingDelete.value = article
}

function cancelDelete() {
  if (!deleting.value) pendingDelete.value = null
}

async function confirmDelete() {
  if (!pendingDelete.value) return
  deleting.value = true
  error.value = ""
  actionNotice.value = ""

  const targetId = pendingDelete.value.id
  let token = localStorage.getItem("token")

  try {
    let res = await fetch(`${API_BASE}/articles/${targetId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    })

    if (res.status === 401) {
      const refreshed = await refresh_token()
      if (!refreshed) {
        router.push("/login")
        return
      }
      token = refreshed
      res = await fetch(`${API_BASE}/articles/${targetId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
    }

    if (!res.ok) {
      error.value = "Unauthorized or unable to remove this entry."
      return
    }

    articles.value = articles.value.filter((a) => a.id !== targetId)
    actionNotice.value = "Entry removed from the archive."
    pendingDelete.value = null
  } catch {
    error.value = "Connection error while removing the entry."
  } finally {
    deleting.value = false
  }
}

function handleLogout() {
  logout()
  router.push("/")
}
</script>

<template>
  <section class="journal-container admin-page">
    <header class="admin-header">
      <div class="header-copy">
        <span class="font-mono section-kicker">Author Management</span>
        <h1 class="admin-title font-display">Author Panel</h1>
        <p class="admin-subtitle">
          Signed in{{ currentUser ? ` as ${currentUser}` : "" }}. Only you can create, revise or delete entries.
        </p>
      </div>

      <div class="admin-actions">
        <RouterLink to="/article/new" class="btn-primary">
          New entry
        </RouterLink>
        <button type="button" class="btn-secondary" @click="handleLogout">
          Sign out
        </button>
      </div>
    </header>

    <div class="metrics-strip">
      <div class="metric">
        <span class="metric-label font-mono">Published Entries</span>
        <span class="metric-val font-display tabular-nums">{{ articles.length }}</span>
      </div>
      <div class="metric">
        <span class="metric-label font-mono">Total Reading Time</span>
        <span class="metric-val font-display tabular-nums">{{ totalReadMinutes }} min</span>
      </div>
      <div class="metric">
        <span class="metric-label font-mono">Latest Entry</span>
        <span class="metric-val font-display tabular-nums">{{ latestDate }}</span>
      </div>
    </div>

    <p v-if="actionNotice" class="notice-banner font-mono" role="status">{{ actionNotice }}</p>
    <p v-if="error" class="error-banner font-mono" role="alert">{{ error }}</p>

    <div class="toolbar">
      <label for="admin-search" class="sr-only">Filter entries</label>
      <input
        id="admin-search"
        v-model="searchQuery"
        type="search"
        placeholder="Filter by title or discipline…"
        class="toolbar-input font-mono"
      />
      <RouterLink to="/blogs" class="editorial-link">
        View public Library
        <span aria-hidden="true">→</span>
      </RouterLink>
    </div>

    <div v-if="loading" class="state-box">
      <p class="state-copy font-mono">Loading entries…</p>
    </div>

    <div v-else-if="articles.length === 0" class="state-box">
      <h2 class="font-display state-title">No entries yet</h2>
      <p class="state-copy">Draft your first note when you are ready.</p>
      <RouterLink to="/article/new" class="btn-primary">
        Write first entry
      </RouterLink>
    </div>

    <div v-else-if="filteredArticles.length === 0" class="state-box">
      <p class="state-copy font-mono">No entries match "{{ searchQuery }}".</p>
    </div>

    <div v-else class="table-wrap">
      <table class="entries-table">
        <thead>
          <tr class="font-mono">
            <th>No.</th>
            <th>Title</th>
            <th>Discipline</th>
            <th>Date</th>
            <th>Read</th>
            <th class="col-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, idx) in filteredArticles" :key="item.id">
            <td class="cell-num font-mono tabular-nums">{{ formatEntryNumber(idx) }}</td>
            <td class="cell-title">
              <RouterLink :to="`/article/${item.id}`" class="row-title font-display">
                {{ item.title || "Untitled" }}
              </RouterLink>
            </td>
            <td class="cell-mono font-mono">{{ normalizeCategory(item.category) }}</td>
            <td class="cell-mono font-mono tabular-nums">
              {{ formatEditorialDate(item.created_at || item.date) }}
            </td>
            <td class="cell-mono font-mono tabular-nums">
              {{ estimateReadTime(item.content) }} min
            </td>
            <td class="cell-actions font-mono">
              <RouterLink :to="`/article/${item.id}`" class="row-act">View</RouterLink>
              <RouterLink :to="`/article/edit/${item.id}`" class="row-act act-edit">Edit</RouterLink>
              <button type="button" class="row-act act-del" @click="requestDelete(item)">
                Delete
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- In-app confirmation dialog -->
    <transition name="page-fade">
      <div
        v-if="pendingDelete"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="del-title"
        @click.self="cancelDelete"
      >
        <div class="modal-card">
          <span class="font-mono modal-kicker">Confirm Action</span>
          <h2 id="del-title" class="modal-title font-display">Delete entry</h2>
          <p class="modal-copy">
            Remove <strong>{{ pendingDelete.title }}</strong> from Vitto Journal? This action cannot be undone.
          </p>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" :disabled="deleting" @click="cancelDelete">
              Cancel
            </button>
            <button type="button" class="btn-danger" :disabled="deleting" @click="confirmDelete">
              {{ deleting ? "Deleting…" : "Delete entry" }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </section>
</template>

<style scoped>
.admin-page {
  padding-top: 3.5rem;
  padding-bottom: 3.5rem;
}

.admin-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  padding-bottom: 2rem;
  border-bottom: 1px solid var(--border-strong);
}

.section-kicker {
  display: block;
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 0.4rem;
}

.admin-title {
  margin: 0 0 0.4rem;
  font-size: clamp(2rem, 3.2vw, 2.8rem);
  font-weight: 500;
  line-height: 1.12;
}

.admin-subtitle {
  margin: 0;
  font-size: 0.95rem;
  color: var(--text-secondary);
}

.admin-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.metrics-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-bottom: 1px solid var(--border);
}

.metric {
  padding: 1.65rem 1.5rem 1.65rem 0;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.metric:not(:first-child) {
  padding-left: 1.5rem;
}

.metric:last-child {
  border-right: none;
}

.metric-label {
  font-size: 0.74rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
}

.metric-val {
  font-size: 1.8rem;
  font-weight: 500;
  color: var(--text);
}

.notice-banner {
  margin: 1.5rem 0 0;
  padding: 0.75rem 1rem;
  background-color: var(--success-soft);
  border: 1px solid var(--accent-sage);
  color: var(--success);
  font-size: 0.8rem;
}

.error-banner {
  margin: 1.5rem 0 0;
  padding: 0.75rem 1rem;
  background-color: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 0.8rem;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.75rem 0 1.25rem;
}

.toolbar-input {
  width: 100%;
  max-width: 320px;
  min-height: 40px;
  padding: 0.5rem 0.8rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-elevated);
  color: var(--text);
  font-size: 0.8rem;
}

.toolbar-input:focus {
  outline: none;
  border-color: var(--accent);
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.entries-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 680px;
}

.entries-table th {
  text-align: left;
  padding: 0.8rem 0.75rem;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-weight: 500;
  color: var(--muted);
  border-bottom: 1px solid var(--border-strong);
}

.entries-table td {
  padding: 1.15rem 0.75rem;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

.col-right {
  text-align: right !important;
}

.cell-num {
  width: 52px;
  font-size: 0.78rem;
  color: var(--accent);
}

.cell-title {
  max-width: 360px;
}

.row-title {
  font-size: 1.1rem;
  font-weight: 500;
  color: var(--text);
  transition: color 150ms var(--ease-editorial);
}

.row-title:hover {
  color: var(--accent);
}

.cell-mono {
  font-size: 0.78rem;
  color: var(--text-secondary);
  white-space: nowrap;
}

.cell-actions {
  text-align: right;
  white-space: nowrap;
}

.row-act {
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0.25rem 0.6rem;
  margin-left: 0.25rem;
  font-size: 0.76rem;
  color: var(--text-secondary);
  transition: color 150ms var(--ease-editorial);
}

.row-act:hover {
  color: var(--text);
}

.act-edit {
  color: var(--accent);
}

.act-del {
  color: var(--danger);
}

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
  font-size: 1.5rem;
  font-weight: 500;
}

.state-copy {
  margin: 0;
  color: var(--muted);
}

/* Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background-color: rgba(32, 37, 34, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
}

.modal-card {
  width: 100%;
  max-width: 440px;
  padding: 2.25rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-elevated);
}

.modal-kicker {
  display: block;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 0.4rem;
}

.modal-title {
  margin: 0 0 0.6rem;
  font-size: 1.6rem;
  font-weight: 500;
}

.modal-copy {
  margin: 0 0 1.75rem;
  font-size: 0.94rem;
  line-height: 1.6;
  color: var(--text-secondary);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

@media (max-width: 720px) {
  .metrics-strip {
    grid-template-columns: 1fr;
  }

  .metric,
  .metric:not(:first-child) {
    padding: 1.15rem 0;
    border-right: none;
    border-bottom: 1px solid var(--border);
  }

  .metric:last-child {
    border-bottom: none;
  }

  .toolbar-input {
    max-width: 100%;
  }
}
</style>
