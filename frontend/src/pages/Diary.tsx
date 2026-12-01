import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api"
import type { DiaryEntry } from "../types"
import useTitle from "../hooks/useTitle"
import DiaryEntryModal from "../components/DiaryEntryModal"
import Cover from "../components/Cover"
import StatusChip from "../components/StatusChip"
import { parseDay } from "../utils"

type FilterMode = "all" | "rating" | "note"

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function isoDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function heatColor(count: number) {
  if (count === 0) return "rgba(30,20,48,.7)"
  return `rgba(233, 78, 194, ${0.18 + Math.min(count / 3, 1) * 0.62})`
}

export default function Diary() {
  useTitle("Diary")
  const navigate = useNavigate()
  const [entries, setEntries] = useState<DiaryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState<Date>(startOfMonth(new Date()))
  const [filter, setFilter] = useState<FilterMode>("all")
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    api.get("/diary")
      .then((res) => {
        setEntries(res.data)
        if (res.data.length > 0) {
          const newest = res.data.reduce((max: DiaryEntry, e: DiaryEntry) =>
            new Date(e.played_at) > new Date(max.played_at) ? e : max,
          )
          setCurrentMonth(startOfMonth(parseDay(newest.played_at)))
        }
      })
      .catch(() => setEntries([]))
      .finally(() => setLoading(false))
  }, [])

  const handleDelete = async (entryId: number) => {
    const prev = entries
    setEntries(entries.filter((e) => e.id !== entryId))
    try {
      await api.delete(`/diary/${entryId}`)
    } catch {
      setEntries(prev)
    }
  }

  const heatmap = useMemo(() => {
    const today = startOfDay(new Date())
    const todayWeekday = today.getDay()
    const end = new Date(today)
    end.setDate(end.getDate() + (6 - todayWeekday))
    const start = new Date(end)
    start.setDate(start.getDate() - 12 * 7 + 1)

    const counts: Record<string, number> = {}
    for (const e of entries) {
      const k = isoDayKey(parseDay(e.played_at))
      counts[k] = (counts[k] || 0) + 1
    }

    const weeks: { date: Date; count: number; key: string }[][] = []
    const cursor = new Date(start)
    for (let w = 0; w < 12; w++) {
      const week: { date: Date; count: number; key: string }[] = []
      for (let d = 0; d < 7; d++) {
        const dt = new Date(cursor)
        const k = isoDayKey(dt)
        week.push({ date: new Date(dt), count: counts[k] || 0, key: k })
        cursor.setDate(cursor.getDate() + 1)
      }
      weeks.push(week)
    }
    return weeks
  }, [entries])

  const monthEntries = useMemo(() => {
    return entries.filter((e) => {
      const d = parseDay(e.played_at)
      return (
        d.getFullYear() === currentMonth.getFullYear() &&
        d.getMonth() === currentMonth.getMonth()
      )
    })
  }, [entries, currentMonth])

  const filterCounts = useMemo(() => ({
    all: monthEntries.length,
    rating: monthEntries.filter((e) => e.rating).length,
    note: monthEntries.filter((e) => e.note?.trim()).length,
  }), [monthEntries])

  const filteredEntries = useMemo(() => {
    if (filter === "rating") return monthEntries.filter((e) => e.rating)
    if (filter === "note") return monthEntries.filter((e) => e.note?.trim())
    return monthEntries
  }, [monthEntries, filter])

  const byDay = useMemo(() => {
    const map: Record<string, DiaryEntry[]> = {}
    for (const e of filteredEntries) {
      const k = isoDayKey(parseDay(e.played_at))
      if (!map[k]) map[k] = []
      map[k].push(e)
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredEntries])

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }
  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  if (loading) {
    return (
      <div className="min-h-screen max-w-[1280px] mx-auto px-[18px] md:px-8 pt-7 space-y-3">
        <div className="h-20 w-64 bg-[var(--cp-glass)] rounded-2xl animate-pulse mb-6" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 bg-[var(--cp-glass)] rounded-[20px] animate-pulse" />
        ))}
      </div>
    )
  }

  const monthLabel = currentMonth.toLocaleDateString("en-US", { month: "short", year: "numeric" })
  const monthLongName = currentMonth.toLocaleDateString("en-US", { month: "long" })

  return (
    <div className="min-h-screen">
      <div className="max-w-[1280px] mx-auto">
        {/* Header: title + stepper | heatmap */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch px-[18px] md:px-8 pt-3.5 md:pt-7 pb-5">
          <div className="lg:col-span-5 flex flex-col justify-end gap-4">
            <h1 className="display text-[64px] md:text-[96px] leading-[.9] tracking-[-.035em]">
              Diary<em className="text-[var(--cp-accent)]">.</em>
            </h1>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="glass flex items-center rounded-full backdrop-blur-none">
                <button
                  onClick={prevMonth}
                  className="w-11 h-11 md:w-10 md:h-10 flex items-center justify-center rounded-full text-[var(--cp-text-dim)] hover:text-[var(--cp-text)] transition"
                  aria-label="Previous month"
                >
                  ←
                </button>
                <span className="px-2.5 text-[13px] font-semibold min-w-[80px] text-center">{monthLabel}</span>
                <button
                  onClick={nextMonth}
                  className="w-11 h-11 md:w-10 md:h-10 flex items-center justify-center rounded-full text-[var(--cp-text-dim)] hover:text-[var(--cp-text)] transition"
                  aria-label="Next month"
                >
                  →
                </button>
              </div>
              <button onClick={() => setModalOpen(true)} className="btn-primary h-11 md:h-10 px-[18px] text-[13px] font-semibold">
                + New entry
              </button>
            </div>
          </div>

          <div className="hidden md:flex lg:col-span-7 tile px-5 py-[18px] flex-col gap-3">
            <div className="flex justify-between text-[13px]">
              <span className="text-[var(--cp-text-dim)]">Last 12 weeks</span>
              <span className="font-mono text-[12px] text-[var(--cp-text-dimmer)]">
                {monthEntries.length} {monthEntries.length === 1 ? "entry" : "entries"} in {monthLongName}
              </span>
            </div>
            <div className="flex gap-[5px]">
              {heatmap.map((week, wi) => (
                <div key={wi} className="flex-1 flex flex-col gap-[5px]">
                  {week.map((cell) => (
                    <div
                      key={cell.key}
                      title={`${cell.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${cell.count} ${
                        cell.count === 1 ? "entry" : "entries"
                      }`}
                      className="aspect-square rounded-[5px]"
                      style={{ backgroundColor: heatColor(cell.count) }}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-[5px] text-[11px] text-[var(--cp-text-dimmer)]">
              Less
              {[0, 1, 2, 3].map((c) => (
                <span key={c} className="w-2.5 h-2.5 rounded-[3px]" style={{ background: heatColor(c) }} />
              ))}
              More
            </div>
          </div>
        </div>

        {/* Filter chips */}
        {monthEntries.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-[18px] md:px-8 pt-1.5 pb-6">
            {(
              [
                ["all", "All"],
                ["rating", "With rating"],
                ["note", "With note"],
              ] as const
            ).map(([key, label]) => (
              <button key={key} onClick={() => setFilter(key)} aria-pressed={filter === key} className="chip">
                {label} · {filterCounts[key]}
              </button>
            ))}
          </div>
        )}

        <div className="px-3.5 md:px-8 pb-10">
          {byDay.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[rgba(236,230,245,.12)] py-16 text-center">
              <p className="text-[13px] text-[var(--cp-text-dim)]">
                {monthEntries.length === 0 ? `Nothing in ${monthLongName}.` : "No entries match this filter."}
              </p>
              <button
                onClick={() => setModalOpen(true)}
                className="mt-3 inline-block text-[13px] font-medium text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition"
              >
                Log a session →
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-6 md:gap-3">
              {byDay.map(([dayKey, dayEntries]) => {
                const date = parseDay(dayKey)
                return (
                  <div key={dayKey} className="grid md:grid-cols-[120px_minmax(0,1fr)] gap-2.5 md:gap-6 items-start">
                    <div className="md:sticky md:top-4 md:pt-2 px-1 md:px-0">
                      <div className="hidden md:flex flex-col gap-0.5">
                        <span className="text-[12px] font-semibold uppercase tracking-[.04em] text-[var(--cp-text-dim)]">
                          {date.toLocaleDateString("en-US", { weekday: "short" })}
                        </span>
                        <span className="display text-[64px] leading-[.9]">{date.getDate()}</span>
                        <span className="text-[12px] text-[var(--cp-text-dimmer)]">
                          {date.toLocaleDateString("en-US", { month: "short" })} ·{" "}
                          <span className="font-mono">{date.getFullYear()}</span>
                        </span>
                      </div>
                      <h3 className="md:hidden flex items-baseline gap-2">
                        <span className="display text-[40px] leading-none">{date.getDate()}</span>
                        <span className="text-[12px] font-semibold uppercase tracking-[.04em] text-[var(--cp-text-dim)]">
                          {date.toLocaleDateString("en-US", { weekday: "short", month: "short" })}
                        </span>
                      </h3>
                    </div>

                    <div className="flex flex-col gap-3">
                      {dayEntries.map((entry) => (
                        <EntryCard
                          key={entry.id}
                          entry={entry}
                          onDelete={handleDelete}
                          onNavigate={(gid) => navigate(`/game/${gid}`)}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {modalOpen && (
          <DiaryEntryModal
            onClose={() => setModalOpen(false)}
            onCreated={(entry) => {
              setEntries((prev) => [entry, ...prev])
              setCurrentMonth(startOfMonth(parseDay(entry.played_at)))
            }}
          />
        )}
      </div>
    </div>
  )
}

function EntryCard({
  entry,
  onDelete,
  onNavigate,
}: {
  entry: DiaryEntry
  onDelete: (id: number) => void
  onNavigate: (gameId: number) => void
}) {
  return (
    <div className="group relative flex gap-3.5 md:gap-[18px] p-3.5 md:p-4 tile hover:border-[rgba(233,78,194,.3)] transition">
      <button onClick={() => onNavigate(entry.game_id)} className="shrink-0" aria-label={entry.game_name}>
        <Cover
          url={entry.game_cover_url}
          name={entry.game_name}
          seed={entry.game_id}
          className="w-14 md:w-16 rounded-[10px]"
          labelClassName="text-[10px]"
        />
      </button>

      <div className="flex-1 min-w-0 flex flex-col gap-2 pr-8">
        <h3
          onClick={() => onNavigate(entry.game_id)}
          className="font-display font-normal text-[21px] md:text-[26px] leading-[1.1] tracking-[-.01em] cursor-pointer hover:text-[var(--cp-accent)] transition"
        >
          {entry.game_name}
        </h3>
        <div className="flex gap-2.5 items-center flex-wrap">
          <StatusChip status={entry.status} />
          {entry.rating != null && (
            <span className="font-mono text-[13px] text-[var(--cp-star)]">★ {entry.rating}/10</span>
          )}
        </div>
        {entry.note?.trim() && (
          <p className="font-display italic text-[15px] md:text-[16px] leading-[1.55] text-[var(--cp-text-soft)] max-w-[64ch] line-clamp-3">
            {entry.note}
          </p>
        )}
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete(entry.id)
        }}
        className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center text-[var(--cp-text-dimmer)] hover:text-[var(--cp-accent)] hover:bg-[rgba(10,6,16,.6)] opacity-50 hover:opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 transition text-xs"
        aria-label="Delete entry"
      >
        ✕
      </button>
    </div>
  )
}
