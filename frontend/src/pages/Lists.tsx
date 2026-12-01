import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api"
import type { GameList, GameListItem } from "../types"
import Toast from "../components/Toast"
import Cover from "../components/Cover"
import useTitle from "../hooks/useTitle"

type SortMode = "recent" | "name" | "size"

interface ListWithItems extends GameList {
  items: GameListItem[]
}

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  const now = Date.now()
  const diff = Math.max(0, now - then)
  const s = Math.floor(diff / 1000)
  if (s < 60) return "just now"
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

function CoverStack({ items }: { items: GameListItem[] }) {
  const slice = items.slice(0, 5)
  const count = slice.length

  if (count === 0) {
    return (
      <div className="relative w-[150px] md:w-[190px] h-[110px] md:h-[130px] flex items-center justify-center">
        <div className="w-[82px] aspect-[3/4] rounded-[10px] border border-dashed border-[rgba(236,230,245,.16)] flex items-center justify-center">
          <span className="font-display italic text-[var(--cp-text-dimmer)] text-xs">empty</span>
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-[150px] md:w-[190px] h-[110px] md:h-[130px]">
      {slice.map((item, i) => {
        const rotate = (i - count / 2) * 1.5
        return (
          <Cover
            key={item.id}
            url={item.game_cover_url}
            name={item.game_name}
            seed={item.game_id}
            labelClassName="text-[10px]"
            className="absolute! w-[66px] md:w-[82px] rounded-[10px] border border-[var(--cp-hairline)] shadow-[0_8px_20px_rgba(0,0,0,.5)] transition-transform duration-200 group-hover:-translate-y-0.5"
            style={{ left: `${i * 18}px`, top: `${i}px`, transform: `rotate(${rotate}deg)`, zIndex: i }}
          />
        )
      })}
    </div>
  )
}

export default function Lists() {
  useTitle("My Lists")
  const navigate = useNavigate()
  const [lists, setLists] = useState<ListWithItems[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [sortMode, setSortMode] = useState<SortMode>("recent")
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    api.get("/lists")
      .then(async (res) => {
        const metas: GameList[] = res.data
        const detailed = await Promise.all(
          metas.map((m) =>
            api.get(`/lists/${m.id}`)
              .then((r) => ({ ...m, ...r.data, items: r.data.items || [] }) as ListWithItems)
              .catch(() => ({ ...m, items: [] }) as ListWithItems)
          )
        )
        if (!cancelled) setLists(detailed)
      })
      .catch(() => { if (!cancelled) setLists([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const sorted = useMemo(() => {
    const copy = [...lists]
    if (sortMode === "recent") {
      copy.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    } else if (sortMode === "name") {
      copy.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortMode === "size") {
      copy.sort((a, b) => (b.items?.length || 0) - (a.items?.length || 0))
    }
    return copy
  }, [lists, sortMode])

  const handleCreate = async () => {
    if (!newName.trim()) return
    try {
      const res = await api.post("/lists", {
        name: newName,
        description: newDesc || null,
      })
      setLists([{ ...res.data, items: [] }, ...lists])
      setNewName("")
      setNewDesc("")
      setShowCreate(false)
      setSuccess("List created!")
    } catch {
      setError("Failed to create list")
    }
  }

  const handleDelete = async (e: React.MouseEvent, listId: number) => {
    e.stopPropagation()
    if (!confirm("Delete this list? This can't be undone.")) return
    try {
      await api.delete(`/lists/${listId}`)
      setLists(lists.filter((l) => l.id !== listId))
      setSuccess("List deleted!")
    } catch {
      setError("Failed to delete list")
    }
  }

  if (loading) return <div className="min-h-screen text-[var(--cp-text-dim)] p-8">Loading...</div>

  return (
    <div className="min-h-screen">
      {success && <Toast message={success} type="success" onClose={() => setSuccess("")} />}
      {error && <Toast message={error} type="error" onClose={() => setError("")} />}

      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 md:gap-6 px-[18px] md:px-8 pt-3.5 md:pt-7 pb-6">
          <h1 className="display text-[64px] md:text-[96px] leading-[.9] tracking-[-.035em]">
            Lists{" "}
            <span className="font-mono text-[16px] md:text-[20px] text-[var(--cp-text-dimmer)] tracking-normal">{lists.length}</span>
          </h1>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort lists"
                className="glass appearance-none h-11 md:h-10 rounded-full pl-4 pr-9 text-[12px] uppercase tracking-[.04em] font-semibold text-[var(--cp-text-dim)] outline-none cursor-pointer hover:text-[var(--cp-text)] transition"
              >
                <option value="recent">Recent</option>
                <option value="name">A–Z</option>
                <option value="size">Most games</option>
              </select>
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-[var(--cp-text-dim)]">▾</span>
            </div>
            <button
              onClick={() => setShowCreate(!showCreate)}
              className={`${showCreate ? "btn-secondary" : "btn-primary"} h-11 md:h-10 px-[18px] text-[13px] font-semibold`}
            >
              {showCreate ? "Cancel" : "+ New list"}
            </button>
          </div>
        </div>

        <div className="px-3.5 md:px-8 pb-10">
          {showCreate && (
            <div className="tile rounded-[22px] p-5 md:p-[22px] mb-3.5">
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="A new list…"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="field w-full px-4 py-3 text-[24px] font-display"
                />
                <textarea
                  placeholder="What's it about?"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  rows={2}
                  className="field w-full px-4 py-3 text-[16px] italic font-display resize-none"
                />
                <button onClick={handleCreate} className="btn-primary px-6 py-2.5 text-[13px] font-semibold">
                  Create list
                </button>
              </div>
            </div>
          )}

          {sorted.length === 0 && !showCreate && (
            <div className="rounded-[22px] border border-dashed border-[rgba(236,230,245,.12)] p-16 text-center">
              <p className="font-display italic text-2xl text-[var(--cp-text-dim)] mb-4">No lists yet.</p>
              <button
                onClick={() => setShowCreate(true)}
                className="text-[13px] font-semibold text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition"
              >
                + Create your first list
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {sorted.map((list) => (
              <div
                key={list.id}
                onClick={() => navigate(`/lists/${list.id}`)}
                className="group relative tile tile-link rounded-[22px] p-4 md:p-[22px] flex items-center gap-5 md:gap-7"
              >
                <div className="shrink-0">
                  <CoverStack items={list.items} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <h3 className="font-display font-normal text-[24px] md:text-[30px] leading-[1.05] tracking-[-.015em] truncate">
                    {list.name}
                  </h3>
                  {list.description && (
                    <p className="font-display italic text-[15px] md:text-[16px] leading-[1.4] text-[var(--cp-text-dim)] line-clamp-2">
                      {list.description}
                    </p>
                  )}
                  <p className="text-[12px] text-[var(--cp-text-dimmer)] mt-1.5">
                    {list.items.length} {list.items.length === 1 ? "game" : "games"} · updated {timeAgo(list.updated_at)}
                  </p>
                </div>
                <button
                  onClick={(e) => handleDelete(e, list.id)}
                  aria-label="Delete list"
                  className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full bg-black/40 text-[var(--cp-accent)] text-xs opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/60 transition"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
