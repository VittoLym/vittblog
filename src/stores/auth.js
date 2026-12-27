import { ref } from "vue"

export const API_BASE = "https://vittblog-backend-1.onrender.com"

export const isLogged = ref(!!localStorage.getItem("token"))
export const currentUser = ref(localStorage.getItem("user") || "")

export function login(token, username = "") {
  localStorage.setItem("token", token)
  if (username) {
    localStorage.setItem("user", username)
    currentUser.value = username
  }
  isLogged.value = true
}

export function logout() {
  localStorage.removeItem("token")
  localStorage.removeItem("user")
  currentUser.value = ""
  isLogged.value = false
}

export async function refresh_token() {
  const token = localStorage.getItem("token")
  const user = localStorage.getItem("user")
  if (!token || !user) {
    logout()
    return null
  }
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ username: user })
    })
    if (!res.ok) {
      logout()
      return null
    }
    const data = await res.json()
    if (data?.token) {
      localStorage.setItem("token", data.token)
      isLogged.value = true
      return data.token
    }
  } catch {
    // Keep existing state on transient network errors
  }
  return null
}