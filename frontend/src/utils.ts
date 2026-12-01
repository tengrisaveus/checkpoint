import type { Game } from "./types"

export function getCoverUrl(game?: Game | null): string | null {
  if (!game?.cover?.url) return null
  return `https:${game.cover.url.replace("t_thumb", "t_cover_big")}`
}

/**
 * Normalises a stored IGDB image url ("//images.igdb.com/.../t_cover_big/x.jpg")
 * into an absolute https url, optionally swapping the size segment.
 */
export function coverSrc(url?: string | null, size?: string): string | null {
  if (!url) return null
  const abs = url.startsWith("http") ? url : `https:${url}`
  return size ? abs.replace(/\/t_[a-z0-9_]+\//, `/${size}/`) : abs
}

export function getYear(timestamp?: number): string {
  if (!timestamp) return ""
  return new Date(timestamp * 1000).getFullYear().toString()
}

export function fallbackGradient(gameId: number): string {
  const palettes = [
    "linear-gradient(165deg,#5a1a3a,#1a0a2e)",
    "linear-gradient(160deg,#2a1a5a,#5a1a3a)",
    "linear-gradient(180deg,#4c1d95,#831843)",
    "linear-gradient(200deg,#1e3a8a,#4c1d95)",
    "linear-gradient(175deg,#6b21a8,#312e81)",
    "linear-gradient(195deg,#831843,#4c1d95)",
  ]
  return palettes[gameId % palettes.length]
}

export const STATUS_COLORS: Record<string, string> = {
  Playing: "#3b82f6",
  Completed: "#22c55e",
  "Want to Play": "#eab308",
  Dropped: "#ef4444",
}

export const STATUS_LABEL: Record<string, string> = {
  Playing: "Playing",
  Completed: "Completed",
  "Want to Play": "Backlog",
  Dropped: "Dropped",
}

export function statusColor(status: string): string {
  return STATUS_COLORS[status] || "#6b7280"
}

/** 9 → "★★★★½" (a 10-point rating shown as five stars). */
export function starString(rating: number): string {
  const r = Math.max(0, Math.min(10, rating))
  return "★".repeat(Math.floor(r / 2)) + (r % 2 ? "½" : "")
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

/** Parses "YYYY-MM-DD" (or an ISO datetime) as a local calendar day. */
export function parseDay(s: string): Date {
  const [y, m, d] = s.split("T")[0].split("-").map(Number)
  return new Date(y, m - 1, d)
}

export const isMac =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent)
