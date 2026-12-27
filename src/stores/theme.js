import { ref } from "vue"

const STORAGE_KEY = "vittblog-theme"

export const isDark = ref(document.documentElement.classList.contains("dark"))

export function toggleTheme() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle("dark", isDark.value)
  try {
    localStorage.setItem(STORAGE_KEY, isDark.value ? "dark" : "light")
  } catch {
    // ignore storage errors
  }
}

export function setTheme(mode) {
  isDark.value = mode === "dark"
  document.documentElement.classList.toggle("dark", isDark.value)
  try {
    localStorage.setItem(STORAGE_KEY, isDark.value ? "dark" : "light")
  } catch {
    // ignore storage errors
  }
}
