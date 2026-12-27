import atelierHeroImg from "../assets/images/systems_architect_plate_1798332254272.jpg"
import codeCraftImg from "../assets/images/cover_code_craft_1798331172908.jpg"
import systemsDesignImg from "../assets/images/cover_systems_design_1798331173150.jpg"
import essaysThoughtsImg from "../assets/images/cover_essays_thoughts_1798331173634.jpg"

export const EDITORIAL_HERO_IMAGE = atelierHeroImg
export const FALLBACK_COVERS = [systemsDesignImg, codeCraftImg, essaysThoughtsImg]

export const JOURNAL_CATEGORIES = [
  {
    key: "Engineering",
    index: "01",
    description: "Backend, architecture, distributed systems and programming."
  },
  {
    key: "Research",
    index: "02",
    description: "AI, data science and structured experimentation."
  },
  {
    key: "Development",
    index: "03",
    description: "Projects, technical decisions and lessons learned."
  },
  {
    key: "Notes",
    index: "04",
    description: "Personal reflections, reading notes and observations."
  }
]

export function formatEntryNumber(index) {
  return String(index + 1).padStart(2, "0")
}

export function getArticleImage(article, fallbackIndex = 0) {
  const url = article?.image?.trim()
  if (url && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/"))) {
    return url
  }
  const idNum = Number(article?.id)
  const idx = Number.isFinite(idNum) ? Math.abs(idNum) : Math.abs(fallbackIndex)
  return FALLBACK_COVERS[idx % FALLBACK_COVERS.length]
}

export function getFallbackCover(seed = 0) {
  const num = Number(seed)
  const idx = Number.isFinite(num) ? Math.abs(num) : 0
  return FALLBACK_COVERS[idx % FALLBACK_COVERS.length]
}

export function formatEditorialDate(raw) {
  if (!raw) return "Undated"
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    return String(raw).split("T")[0]
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(parsed)
}

export function estimateReadTime(content = "") {
  const text = String(content || "").trim()
  if (!text) return 1
  const words = text.split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

export function buildExcerpt(content = "", maxLength = 165) {
  const clean = String(content || "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^>\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim()
  if (!clean) return ""
  if (clean.length <= maxLength) return clean
  const sliced = clean.slice(0, maxLength)
  const lastSpace = sliced.lastIndexOf(" ")
  return (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim() + "…"
}

export function slugifyHeading(text = "") {
  return String(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

/**
 * Parses article content into safe structured blocks with stable heading IDs
 * so The Desk can render a sticky table of contents without raw HTML injection.
 */
export function parseArticleBlocks(rawContent = "") {
  const text = String(rawContent || "").replace(/\r\n/g, "\n").trim()
  if (!text) return []

  const blocks = []
  const codeRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match
  let headingCounter = 0

  const pushProse = (chunk) => {
    const parts = chunk
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)

    for (const part of parts) {
      if (part.startsWith("### ")) {
        headingCounter += 1
        const headingText = part.slice(4).trim()
        blocks.push({
          type: "h3",
          id: `${slugifyHeading(headingText) || "section"}-${headingCounter}`,
          text: headingText
        })
      } else if (part.startsWith("## ")) {
        headingCounter += 1
        const headingText = part.slice(3).trim()
        blocks.push({
          type: "h2",
          id: `${slugifyHeading(headingText) || "section"}-${headingCounter}`,
          text: headingText
        })
      } else if (part.startsWith("# ")) {
        headingCounter += 1
        const headingText = part.slice(2).trim()
        blocks.push({
          type: "h2",
          id: `${slugifyHeading(headingText) || "section"}-${headingCounter}`,
          text: headingText
        })
      } else if (part.startsWith("> ")) {
        blocks.push({ type: "quote", text: part.replace(/^>\s?/gm, "").trim() })
      } else if (part.split("\n").every((line) => /^[-*]\s+/.test(line.trim()))) {
        blocks.push({
          type: "list",
          items: part.split("\n").map((line) => line.trim().replace(/^[-*]\s+/, ""))
        })
      } else {
        blocks.push({ type: "p", text: part })
      }
    }
  }

  while ((match = codeRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      pushProse(text.slice(lastIndex, match.index))
    }
    blocks.push({
      type: "code",
      lang: match[1] || "text",
      text: match[2].replace(/\n$/, "")
    })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    pushProse(text.slice(lastIndex))
  }

  return blocks
}

export function extractHeadings(blocks = []) {
  return blocks
    .filter((b) => b.type === "h2" || b.type === "h3")
    .map((b) => ({ id: b.id, text: b.text, level: b.type }))
}

export function extractReferences(rawContent = "") {
  const urlRegex = /https?:\/\/[^\s)>\]]+/g
  const matches = String(rawContent || "").match(urlRegex) || []
  const seen = new Set()
  const refs = []
  for (const raw of matches) {
    const clean = raw.replace(/[.,;:]+$/, "")
    if (seen.has(clean)) continue
    seen.add(clean)
    try {
      const parsed = new URL(clean)
      refs.push({ url: clean, host: parsed.hostname.replace(/^www\./, "") })
    } catch {
      // ignore invalid
    }
  }
  return refs.slice(0, 8)
}

export function normalizeCategory(category) {
  const value = String(category || "").trim()
  if (!value) return "Notes"
  return value
}
