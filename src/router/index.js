import { createRouter, createWebHistory } from "vue-router"
import Home from "../views/Home.vue"
import Blogs from "../views/Blogs.vue"
import Article from "../views/Article.vue"
import Login from "../views/Login.vue"
import AdminDashboard from "../views/AdminDashboard.vue"
import NewArticle from "../views/NewArticle.vue"
import EditArticle from "../views/EditArticle.vue"

const routes = [
  {
    path: "/",
    name: "home",
    component: Home
  },
  {
    path: "/blogs",
    name: "blogs",
    component: Blogs
  },
  {
    path: "/article/:id",
    name: "article",
    component: Article
  },
  {
    path: "/login",
    name: "login",
    component: Login
  },
  {
    path: "/admin",
    name: "admin",
    component: AdminDashboard,
    meta: { requiresAuth: true }
  },
  {
    path: "/article/new",
    name: "new-article",
    component: NewArticle,
    meta: { requiresAuth: true }
  },
  {
    path: "/article/edit/:id",
    name: "edit-article",
    component: EditArticle,
    props: true,
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: "smooth" }
    return { top: 0 }
  }
})

router.beforeEach((to, _from, next) => {
  const token = localStorage.getItem("token")

  if (to.meta.requiresAuth && !token) {
    next({ path: "/login", query: { redirect: to.fullPath } })
  } else {
    next()
  }
})

export default router
