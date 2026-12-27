<script setup>
import { ref } from "vue"
import { useRouter, useRoute } from "vue-router"
import { useHead } from "@vueuse/head"
import { API_BASE, login } from "../stores/auth.js"

useHead({
  title: "Author Access — Vitto Journal"
})

const router = useRouter()
const route = useRoute()

const username = ref("")
const password = ref("")
const error = ref("")
const loading = ref(false)

async function onLogin() {
  error.value = ""
  if (!username.value.trim() || !password.value) {
    error.value = "Please enter both username and password."
    return
  }

  loading.value = true
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username.value.trim(),
        password: password.value
      })
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data?.token) {
      error.value = data?.error || "Invalid credentials."
      return
    }

    login(data.token, username.value.trim())
    const redirect = typeof route.query.redirect === "string" ? route.query.redirect : "/admin"
    router.push(redirect)
  } catch {
    error.value = "Unable to connect to the server. Please try again."
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="login-page journal-container">
    <div class="login-frame">
      <RouterLink to="/" class="back-link font-mono">
        <span aria-hidden="true">←</span>
        Return to The Journal
      </RouterLink>

      <header class="login-header">
        <span class="font-mono login-kicker">Private Access</span>
        <h1 class="login-title font-display">Author Desk</h1>
        <p class="login-subtitle">
          Sign in to draft, revise and manage entries published in Vitto Journal.
        </p>
      </header>

      <form class="login-form" @submit.prevent="onLogin" novalidate>
        <div class="field">
          <label for="login-username" class="font-mono">Username</label>
          <input
            id="login-username"
            v-model="username"
            type="text"
            autocomplete="username"
            placeholder="author"
            :disabled="loading"
          />
        </div>

        <div class="field">
          <label for="login-password" class="font-mono">Password</label>
          <input
            id="login-password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="••••••••"
            :disabled="loading"
          />
        </div>

        <p v-if="error" class="form-error font-mono" role="alert">{{ error }}</p>

        <button type="submit" class="btn-primary submit-btn" :disabled="loading">
          {{ loading ? "Signing in…" : "Enter Author Panel" }}
        </button>
      </form>
    </div>
  </section>
</template>

<style scoped>
.login-page {
  min-height: calc(100vh - var(--header-height) - 220px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 3.5rem;
  padding-bottom: 3.5rem;
}

.login-frame {
  width: 100%;
  max-width: 430px;
  padding: 2.75rem 2.5rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg-elevated);
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.76rem;
  color: var(--muted);
  margin-bottom: 2rem;
  transition: color 160ms var(--ease-editorial);
}

.back-link:hover {
  color: var(--accent);
}

.login-header {
  margin-bottom: 2rem;
}

.login-kicker {
  display: block;
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 0.4rem;
}

.login-title {
  margin: 0 0 0.5rem;
  font-size: 2.1rem;
  font-weight: 500;
  line-height: 1.15;
}

.login-subtitle {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.55;
  color: var(--text-secondary);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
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

input {
  width: 100%;
  min-height: 44px;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--bg);
  color: var(--text);
  font-size: 0.95rem;
  transition: border-color 160ms var(--ease-editorial);
}

input:focus {
  outline: none;
  border-color: var(--accent);
}

.form-error {
  margin: 0;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--danger-border);
  background-color: var(--danger-soft);
  color: var(--danger);
  font-size: 0.78rem;
}

.submit-btn {
  width: 100%;
  min-height: 44px;
  margin-top: 0.35rem;
}

@media (max-width: 480px) {
  .login-frame {
    padding: 2rem 1.4rem;
  }
}
</style>
