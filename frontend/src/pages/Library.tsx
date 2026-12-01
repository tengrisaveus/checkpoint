import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import api from "../api"
import { GAME_STATUSES } from "../types"
import type { LibraryEntry } from "../types"
import useTitle from "../hooks/useTitle"
import Cover from "../components/Cover"
import StatusChip from "../components/StatusChip"
import { shortDate, STATUS_COLORS, STATUS_LABEL, statusColor } from "../utils"

type SortMode = "recent" | "rating" | "name" | "status"
type ViewMode = "grid" | "table" | "columns"

interface LibraryEntryWithGame extends LibraryEntry {
  game_name: string
  game_cover_url: string | null
  release_year?: number | null
  developer?: string | null
  genre?: string | null
}

const VIEW_KEY = "library-view"

const VIEWS: { mode: ViewMode; icon: string; label: string }[] = [
  { mode: "grid", icon: "⊞", label: "Grid" },
  { mode: "table", icon: "≡", label: "Table" },
  { mode: "columns", icon: "▦", label: "Columns" },
]

function readView(): ViewMode {
  const v = localStorage.getItem(VIEW_KEY)
  if (v === "grid" || v === "table" || v === "columns") return v
  return "grid"
}

function monthKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth()).padStart(2, "0")}`
}

function monthLabel(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" })
}

function SortHeader({
  label,
  field,
  current,
  onClick,
}: {
  label: string
  field: SortMode
  current: SortMode
  onClick: (next: SortMode) => void
}) {
  const active = current === field
  return (
    <button
      onClick={() => onClick(field)}
      className={`uppercase tracking-[.04em] text-[12px] font-semibold transition flex items-center gap-1 justify-start ${
        active ? "text-[var(--cp-text)]" : "text-[var(--cp-text-dim)] hover:text-[var(--cp-text)]"
      }`}
    >
      {label}
      {active && <span className="text-[10px]">↓</span>}
    </button>
  )
}

export default function Library() {
  useTitle("My Library")
  const navigate = useNavigate()
  const [entries, setEntries] = useState<LibraryEntryWithGame[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [query, setQuery] = useState("")
  const [sortMode, setSortMode] = useState<SortMode>("recent")
  const [view, setView] = useState<ViewMode>(readView)
  const [isNarrow, setIsNarrow] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  )

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view)
  }, [view])

  useEffect(() => {
    const handler = () => setIsNarrow(window.innerWidth < 768)
    window.addEventListener("resize", handler)
    return () => window.removeEventListener("resize", handler)
  }, [])

  useEffect(() => {
    api.get("/library")
      .then((res) => setEntries(res.data))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false))
  }, [])

  const total = entries.length
  const statusCounts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const e of entries) c[e.status] = (c[e.status] || 0) + 1
    return c
  }, [entries])

  const filtered = useMemo(() => {
    let list = entries
    if (statusFilter) list = list.filter((e) => e.status === statusFilter)
    if (query.trim()) {
      const q = query.toLowerCase()
      list = list.filter((e) => e.game_name.toLowerCase().includes(q))
    }
    const copy = [...list]
    const statusOrder = ["Playing", "Completed", "Want to Play", "Dropped"]
    if (sortMode === "recent") {
      copy.sort((a, b) =>
        new Date(b.updated_at || b.created_at).getTime() -
        new Date(a.updated_at || a.created_at).getTime()
      )
    } else if (sortMode === "rating") {
      copy.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    } else if (sortMode === "name") {
      copy.sort((a, b) => a.game_name.localeCompare(b.game_name))
    } else if (sortMode === "status") {
      copy.sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status))
    }
    return copy
  }, [entries, statusFilter, query, sortMode])

  const grouped = useMemo(() => {
    if (sortMode !== "recent" || view !== "grid") {
      return [{ key: "all", label: null, items: filtered }]
    }
    const groups: { key: string; label: string; items: LibraryEntryWithGame[] }[] = []
    const byKey: Record<string, { label: string; items: LibraryEntryWithGame[] }> = {}
    for (const e of filtered) {
      const iso = e.updated_at || e.created_at
      const k = monthKey(iso)
      if (!byKey[k]) {
        byKey[k] = { label: monthLabel(iso), items: [] }
        groups.push({ key: k, label: byKey[k].label, items: byKey[k].items })
      }
      byKey[k].items.push(e)
    }
    return groups
  }, [filtered, sortMode, view])

  const handleUpdateStatus = async (entryId: number, nextStatus: string) => {
    const prev = entries
    setEntries(entries.map((e) => (e.id === entryId ? { ...e, status: nextStatus } : e)))
    try {
      const target = entries.find((e) => e.id === entryId)
      if (!target) return
      await api.put(`/library/${target.game_id}`, {
        status: nextStatus,
        rating: target.rating,
        review: target.review || null,
      })
    } catch {
      setEntries(prev)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen max-w-[1280px] mx-auto px-[18px] md:px-8 pt-7">
        <div className="h-14 w-56 bg-[var(--cp-glass)] rounded-2xl mb-8 animate-pulse" />
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 md:gap-3.5">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-[var(--cp-glass)] rounded-[12px] animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const showEmpty = filtered.length === 0
  const effectiveView: ViewMode = view === "table" && isNarrow ? "grid" : view

  return (
    <div className="min-h-screen">
      <div className="max-w-[1280px] mx-auto">
        {/* Header + view switch */}
        <div className="flex items-end justify-between gap-6 px-[18px] md:px-8 pt-3.5 md:pt-7">
          <h1 className="display text-[52px] md:text-[76px] leading-[.9] tracking-[-.03em]">
            Library{" "}
            <span className="font-mono text-[16px] md:text-[20px] text-[var(--cp-text-dimmer)] tracking-normal align-baseline">
              {total}
            </span>
          </h1>
          <div className="segmented shrink-0" role="group" aria-label="Library view">
            {VIEWS.map((v) => (
              <button
                key={v.mode}
                onClick={() => setView(v.mode)}
                title={v.label}
                aria-pressed={effectiveView === v.mode}
                className={`${v.mode === "table" ? "hidden md:flex" : "flex"} items-center justify-center gap-1.5 w-10 h-[38px] md:w-auto md:h-auto md:px-3.5 md:py-2 text-[14px] md:text-[13px]`}
              >
                <span aria-hidden>{v.icon}</span>
                <span className="hidden md:inline">{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 px-[18px] md:px-8 pt-4 md:pt-[22px] pb-4 md:pb-5">
          <div className="flex items-center gap-1.5 md:gap-2 overflow-x-auto no-scrollbar flex-nowrap md:flex-1 min-w-0 -mx-[18px] px-[18px] md:mx-0 md:px-0">
            <button
              onClick={() => setStatusFilter("")}
              aria-pressed={statusFilter === ""}
              className="chip h-9 md:h-auto px-3 md:px-3.5 text-[11px] md:text-[12px]"
            >
              All · {total}
            </button>
            {GAME_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                aria-pressed={statusFilter === s}
                className="chip h-9 md:h-auto px-3 md:px-3.5 text-[11px] md:text-[12px] gap-1.5 md:gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s] }} />
                {STATUS_LABEL[s]} · {statusCounts[s] || 0}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Filter…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="glass flex-1 md:flex-none md:w-[150px] rounded-full px-3.5 py-2 text-[13px] text-[var(--cp-text)] placeholder-[var(--cp-text-dimmer)] outline-none focus:border-[rgba(233,78,194,.5)] transition backdrop-blur-none"
            />
            {effectiveView !== "columns" && (
              <div className="relative shrink-0">
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Sort"
                  className="glass appearance-none rounded-full pl-3.5 pr-8 py-2 text-[12px] uppercase tracking-[.04em] font-semibold text-[var(--cp-text-dim)] outline-none cursor-pointer hover:text-[var(--cp-text)] transition backdrop-blur-none"
                >
                  <option value="recent">Recent</option>
                  <option value="rating">Rating</option>
                  <option value="name">A–Z</option>
                  <option value="status">Status</option>
                </select>
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-[var(--cp-text-dim)]">
                  ▾
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="px-3.5 md:px-8 pb-9">
          {showEmpty ? (
            <div className="rounded-[20px] border border-dashed border-[rgba(236,230,245,.12)] py-16 text-center">
              <div className="font-display italic text-2xl text-[var(--cp-text-dim)]">
                {entries.length === 0 ? "Nothing here yet." : "No games match these filters."}
              </div>
              <Link
                to="/search"
                className="mt-4 inline-block text-[13px] font-semibold text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition"
              >
                Add your first game →
              </Link>
            </div>
          ) : effectiveView === "grid" ? (
            <GridView grouped={grouped} onNavigate={(gid) => navigate(`/game/${gid}`)} />
          ) : effectiveView === "table" ? (
            <TableView
              items={filtered}
              sortMode={sortMode}
              onSort={setSortMode}
              onNavigate={(gid) => navigate(`/game/${gid}`)}
              onUpdateStatus={handleUpdateStatus}
            />
          ) : (
            <ColumnsView
              items={filtered}
              onNavigate={(gid) => navigate(`/game/${gid}`)}
              onAdd={() => navigate("/search")}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function GridView({
  grouped,
  onNavigate,
}: {
  grouped: { key: string; label: string | null; items: LibraryEntryWithGame[] }[]
  onNavigate: (gameId: number) => void
}) {
  return (
    <div className="flex flex-col gap-3.5 md:gap-[22px]">
      {grouped.map((group) => (
        <section
          key={group.key}
          className="rounded-[20px] p-3 md:p-[18px] bg-[rgba(30,20,48,.35)] border border-[var(--cp-hairline-2)] flex flex-col gap-3 md:gap-3.5"
        >
          {group.label && <h2 className="font-display font-normal text-[20px] md:text-[24px] leading-tight">{group.label}</h2>}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 md:gap-3.5">
            {group.items.map((entry) => {
              const color = statusColor(entry.status)
              return (
                <button
                  key={entry.id}
                  onClick={() => onNavigate(entry.game_id)}
                  className="group flex flex-col gap-[5px] md:gap-1.5 min-w-0 text-left"
                >
                  <Cover
                    url={entry.game_cover_url}
                    name={entry.game_name}
                    seed={entry.game_id}
                    hover
                    className="w-full rounded-[12px] cover-shadow"
                    labelClassName="text-[12px]"
                  >
                    {/* status: dot on mobile, glass pill on desktop */}
                    <span
                      className="md:hidden absolute top-1.5 left-1.5 w-2 h-2 rounded-full shadow-[0_0_0_2px_rgba(10,6,16,.6)]"
                      style={{ background: color }}
                    />
                    <span
                      className="hidden md:inline-flex cover-badge absolute top-2 left-2 px-2 py-1 bg-[rgba(10,6,16,.6)] uppercase tracking-[.04em] text-[10px] font-semibold"
                      style={{ color }}
                    >
                      <span className="w-[5px] h-[5px] rounded-full" style={{ background: color }} />
                      {STATUS_LABEL[entry.status] || entry.status}
                    </span>
                    {entry.rating != null && (
                      <span className="cover-badge absolute right-1.5 bottom-1.5 md:right-2 md:bottom-2 px-1.5 md:px-2 py-0.5 md:py-[3px] bg-[rgba(10,6,16,.7)] font-mono font-semibold text-[11px] md:text-[12px] text-[var(--cp-star)]">
                        ★ {entry.rating}
                      </span>
                    )}
                  </Cover>
                  <span className="text-[12px] md:text-[13.5px] font-medium truncate group-hover:text-[var(--cp-accent)] transition">
                    {entry.game_name}
                  </span>
                  <span className="font-mono text-[11px] md:text-[12px] text-[var(--cp-text-dim)]">
                    {shortDate(entry.updated_at || entry.created_at)}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function TableView({
  items,
  sortMode,
  onSort,
  onNavigate,
  onUpdateStatus,
}: {
  items: LibraryEntryWithGame[]
  sortMode: SortMode
  onSort: (next: SortMode) => void
  onNavigate: (gameId: number) => void
  onUpdateStatus: (entryId: number, status: string) => void
}) {
  const gridCols = "grid-cols-[56px_minmax(0,1fr)_160px_110px_90px]"
  return (
    <div className="rounded-[20px] overflow-hidden bg-[rgba(30,20,48,.35)] border border-[var(--cp-hairline)]">
      <div className={`grid ${gridCols} gap-3.5 items-center px-[18px] py-3 border-b border-[var(--cp-hairline)]`}>
        <div />
        <SortHeader label="GAME" field="name" current={sortMode} onClick={onSort} />
        <SortHeader label="STATUS" field="status" current={sortMode} onClick={onSort} />
        <SortHeader label="RATING" field="rating" current={sortMode} onClick={onSort} />
        <SortHeader label="UPDATED" field="recent" current={sortMode} onClick={onSort} />
      </div>

      {items.map((entry, idx) => {
        const sub = [entry.developer || entry.genre, entry.release_year].filter(Boolean).join(" · ")
        return (
          <div
            key={entry.id}
            onClick={() => onNavigate(entry.game_id)}
            className={`grid ${gridCols} gap-3.5 items-center px-[18px] py-2.5 border-b border-[rgba(236,230,245,.05)] last:border-b-0 cursor-pointer hover:bg-[rgba(30,20,48,.6)] transition ${
              idx % 2 === 1 ? "bg-[rgba(20,11,31,.4)]" : ""
            }`}
          >
            <Cover url={entry.game_cover_url} name={entry.game_name} seed={entry.game_id} label={false} className="w-10 rounded-[6px]" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium truncate">{entry.game_name}</div>
              {sub && <div className="mt-0.5 text-[12px] text-[var(--cp-text-dim)] truncate">{sub}</div>}
            </div>
            <div>
              <StatusChip status={entry.status} onChange={(s) => onUpdateStatus(entry.id, s)} />
            </div>
            <div
              className="font-mono text-[12.5px]"
              style={{ color: entry.rating != null ? "var(--cp-star)" : "var(--cp-text-dimmer)" }}
            >
              {entry.rating != null ? `★ ${entry.rating}/10` : "—"}
            </div>
            <div className="font-mono text-[12px] text-[var(--cp-text-dim)]">
              {shortDate(entry.updated_at || entry.created_at)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ColumnsView({
  items,
  onNavigate,
  onAdd,
}: {
  items: LibraryEntryWithGame[]
  onNavigate: (gameId: number) => void
  onAdd: () => void
}) {
  const grouped = useMemo(() => {
    const out: Record<string, LibraryEntryWithGame[]> = {
      Playing: [],
      Completed: [],
      "Want to Play": [],
      Dropped: [],
    }
    for (const e of items) {
      if (out[e.status]) out[e.status].push(e)
    }
    for (const k of Object.keys(out)) {
      out[k].sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at).getTime() -
          new Date(a.updated_at || a.created_at).getTime()
      )
    }
    return out
  }, [items])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {GAME_STATUSES.map((key) => {
        const color = STATUS_COLORS[key]
        const all = grouped[key] || []
        const entries = all.slice(0, 50)
        return (
          <div
            key={key}
            className="rounded-[20px] overflow-hidden bg-[rgba(30,20,48,.45)] border border-[var(--cp-hairline)] flex flex-col min-h-[240px] md:min-h-[480px]"
          >
            <div
              className="flex items-center justify-between px-4 py-3.5"
              style={{ background: `linear-gradient(180deg, ${color}22, transparent)` }}
            >
              <span className="flex items-center gap-2 text-[12px] uppercase tracking-[.04em] font-semibold" style={{ color }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                {STATUS_LABEL[key]}
              </span>
              <span className="font-mono text-[12px] text-[var(--cp-text-dim)]">{all.length}</span>
            </div>
            <div className="flex-1 flex flex-col gap-2 p-2.5">
              {entries.length === 0 && (
                <div className="font-display italic text-[var(--cp-text-dimmer)] text-sm py-4 text-center">Nothing here.</div>
              )}
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => onNavigate(entry.game_id)}
                  className="flex gap-2.5 items-center p-2 rounded-[12px] bg-[rgba(10,6,16,.55)] border border-[var(--cp-hairline-2)] text-left hover:border-[rgba(233,78,194,.3)] transition"
                >
                  <Cover url={entry.game_cover_url} name={entry.game_name} seed={entry.game_id} label={false} className="w-9 rounded-[6px]" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium truncate">{entry.game_name}</div>
                    <div
                      className="font-mono text-[12px] truncate"
                      style={{ color: entry.rating != null ? "var(--cp-star)" : "var(--cp-text-dimmer)" }}
                    >
                      {entry.rating != null ? `★ ${entry.rating}/10` : "Not started"}
                    </div>
                  </div>
                </button>
              ))}
              <button
                onClick={onAdd}
                className="mt-auto w-full py-2.5 rounded-[12px] border border-dashed border-[rgba(236,230,245,.12)] text-[var(--cp-text-dim)] hover:border-[rgba(233,78,194,.4)] hover:text-[var(--cp-accent)] transition text-[12px] uppercase tracking-[.04em] font-semibold"
              >
                + Add
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
