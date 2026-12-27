<script setup>
import { ref, watch } from "vue"
import { useRouter, useRoute } from "vue-router"
import { isLogged, logout } from "./stores/auth.js"
import { isDark, toggleTheme } from "./stores/theme.js"

const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)

watch(mobileOpen, (open) => {
  document.body.style.overflow = open ? "hidden" : ""
})

function handleLogout() {
  logout()
  mobileOpen.value = false
  router.push("/")
}
</script>

<template>
  <div class="site-shell">
    <!-- Minimal 3-zone top bar: VITTO / JOURNAL — Nav — 1 Action -->
    <header class="site-header">
      <div class="journal-container header-inner">
        <!-- Zone 1: Minimal Brand Wordmark -->
        <RouterLink to="/" class="brand-wordmark">
          <span class="brand-primary">VITTO</span>
          <span class="brand-slash" aria-hidden="true">/</span>
          <span class="brand-secondary">JOURNAL</span>
        </RouterLink>

        <!-- Zone 2: Concise typographic navigation -->
        <nav class="site-nav" aria-label="Primary navigation">
          <RouterLink to="/" class="nav-link" exact-active-class="is-active">Journal</RouterLink>
          <RouterLink to="/blogs" class="nav-link" active-class="is-active">Library</RouterLink>
          <RouterLink to="/#categories" class="nav-link">Categories</RouterLink>
          <RouterLink v-if="isLogged" to="/admin" class="nav-link" active-class="is-active">Panel</RouterLink>
        </nav>

        <!-- Zone 3: Theme toggle (always available) + Admin New entry when logged in -->
        <div class="header-actions">
          <button
            type="button"
            class="theme-toggle desktop-only"
            @click="toggleTheme"
            :aria-label="isDark ? 'Switch to Warm Ivory paper theme' : 'Switch to Charcoal night theme'"
            :title="isDark ? 'Switch to Warm Ivory' : 'Switch to Charcoal'"
          >
            {{ isDark ? "Ivory" : "Charcoal" }}
          </button>

          <RouterLink v-if="isLogged" to="/article/new" class="btn-primary desktop-only">
            New entry
          </RouterLink>

          <button
            type="button"
            class="mobile-toggle"
            @click="mobileOpen = !mobileOpen"
            :aria-expanded="mobileOpen"
            aria-label="Toggle navigation menu"
          >
            <svg v-if="!mobileOpen" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>
    </header>

    <!-- Mobile Navigation Overlay -->
    <transition name="page-fade">
      <div v-if="mobileOpen" class="mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu">
        <nav class="mobile-nav">
          <RouterLink to="/" class="mobile-link">Journal</RouterLink>
          <RouterLink to="/blogs" class="mobile-link">Library</RouterLink>
          <RouterLink to="/#categories" class="mobile-link">Categories</RouterLink>
          <template v-if="isLogged">
            <RouterLink to="/admin" class="mobile-link">Author Panel</RouterLink>
            <RouterLink to="/article/new" class="mobile-link mobile-bronze">New Entry</RouterLink>
            <button type="button" class="mobile-link mobile-danger" @click="handleLogout">
              Sign out
            </button>
          </template>
          <button type="button" class="mobile-link mobile-muted" @click="toggleTheme">
            Switch to {{ isDark ? "Warm Ivory" : "Charcoal" }}
          </button>
        </nav>
      </div>
    </transition>

    <!-- Main View -->
    <main class="site-main">
      <RouterView v-slot="{ Component }">
        <transition name="page-fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </RouterView>
    </main>

    <!-- Quiet Architectural Footer linking The Atelier & The Journal -->
    <footer class="site-footer">
      <div class="journal-container footer-inner">
        <div class="footer-colophon">
          <span class="footer-wordmark font-display">Vitto Journal</span>
          <p class="footer-tagline">
            An extension of <strong>The Atelier</strong> — what I think, research and learn.
          </p>
        </div>

        <div class="footer-links">
          <RouterLink to="/blogs" class="footer-link">Library</RouterLink>
          <button type="button" class="footer-link" @click="toggleTheme">
            {{ isDark ? "Ivory paper" : "Charcoal ink" }}
          </button>
          <template v-if="isLogged">
            <RouterLink to="/admin" class="footer-link">Panel</RouterLink>
            <button type="button" class="footer-link footer-danger" @click="handleLogout">
              Sign out
            </button>
          </template>
          <RouterLink v-else to="/login" class="footer-link footer-quiet">
            Author access
          </RouterLink>
        </div>
      </div>

      <div class="journal-container footer-base">
        <span class="font-mono">© {{ new Date().getFullYear() }} Vitto</span>
        <span class="footer-motto">Build with intention. Understand with depth. Document the journey.</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.site-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--header-height);
  background-color: var(--bg-header);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
}

.brand-wordmark {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-family: var(--font-mono);
  font-size: 0.88rem;
  font-weight: 500;
  letter-spacing: 0.14em;
  color: var(--text);
  white-space: nowrap;
  flex-shrink: 0;
}

.brand-slash {
  color: var(--accent);
  font-weight: 400;
}

.brand-secondary {
  color: var(--muted);
}

.site-nav {
  display: flex;
  align-items: center;
  gap: 2rem;
}

.nav-link {
  position: relative;
  font-size: 0.9rem;
  font-weight: 400;
  color: var(--muted);
  white-space: nowrap;
  flex-shrink: 0;
  padding: 0.2rem 0;
  transition: color 160ms var(--ease-editorial);
}

.nav-link::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 1px;
  background-color: var(--accent);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 180ms var(--ease-editorial);
}

.nav-link:hover,
.nav-link.is-active {
  color: var(--text);
}

.nav-link:hover::after,
.nav-link.is-active::after {
  transform: scaleX(1);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.theme-toggle {
  min-height: 36px;
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-xs);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
  white-space: nowrap;
  transition: border-color 160ms var(--ease-editorial), color 160ms var(--ease-editorial);
}

.theme-toggle:hover {
  border-color: var(--accent);
  color: var(--text);
}

.mobile-toggle {
  display: none;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  color: var(--text);
}

.mobile-drawer {
  position: fixed;
  inset: var(--header-height) 0 0 0;
  z-index: 45;
  background-color: var(--bg);
  border-top: 1px solid var(--border);
  padding: 1.5rem 1.25rem 2.5rem;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
}

.mobile-link {
  display: flex;
  align-items: center;
  min-height: 52px;
  width: 100%;
  text-align: left;
  font-family: var(--font-display);
  font-size: 1.25rem;
  color: var(--text);
  border-bottom: 1px solid var(--border);
}

.mobile-bronze {
  color: var(--accent);
}

.mobile-danger {
  color: var(--danger);
}

.mobile-muted {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: var(--muted);
  border-bottom: none;
  margin-top: 0.75rem;
}

.site-main {
  flex: 1;
  width: 100%;
}

/* Footer */
.site-footer {
  margin-top: 5rem;
  border-top: 1px solid var(--border);
  background-color: var(--bg);
}

.footer-inner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 2rem;
  padding-top: 3rem;
  padding-bottom: 2.25rem;
}

.footer-colophon {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.footer-wordmark {
  font-size: 1.3rem;
  font-weight: 500;
  color: var(--text);
}

.footer-tagline {
  margin: 0;
  font-size: 0.9rem;
  color: var(--muted);
}

.footer-tagline strong {
  color: var(--text-secondary);
  font-weight: 500;
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
}

.footer-link {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--muted);
  white-space: nowrap;
  transition: color 160ms var(--ease-editorial);
}

.footer-link:hover {
  color: var(--accent);
}

.footer-quiet {
  opacity: 0.72;
}

.footer-quiet:hover {
  opacity: 1;
}

.footer-danger:hover {
  color: var(--danger);
}

.footer-base {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 1.25rem;
  padding-bottom: 2rem;
  border-top: 1px solid var(--border);
  font-size: 0.78rem;
  color: var(--muted);
}

.footer-motto {
  font-family: var(--font-display);
  font-style: italic;
  font-size: 0.88rem;
  color: var(--text-secondary);
}

@media (max-width: 768px) {
  .site-nav,
  .desktop-only {
    display: none;
  }

  .mobile-toggle {
    display: inline-flex;
  }

  .footer-inner,
  .footer-base {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
}
</style>
