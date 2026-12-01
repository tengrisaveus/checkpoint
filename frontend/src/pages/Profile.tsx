import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api"
import { useAuth } from "../AuthContext"
import type { LibraryEntry, DiaryEntry } from "../types"
import FavoritePicker from "../components/FavoritePicker"
import Toast from "../components/Toast"
import Cover from "../components/Cover"
import { Donut, StatusSegments } from "../components/Stats"
import useTitle from "../hooks/useTitle"
import { shortDate, starString, STATUS_COLORS, statusColor } from "../utils"

interface LibraryEntryWithGame extends LibraryEntry {
  game_name: string
  game_cover_url: string | null
  is_favorite: boolean
}

interface StatsData {
  total_games: number
  by_status: Record<string, number>
  average_rating: number | null
  rated_count: number
  reviewed_count: number
  completion_ratio: number
  top_genres: { name: string; count: number }[]
}

const BREAKDOWN_ORDER = ["Completed", "Playing", "Want to Play", "Dropped"]

function monthsBetween(iso: string) {
  const then = new Date(iso)
  const now = new Date()
  return (now.getFullYear() - then.getFullYear()) * 12 + (now.getMonth() - then.getMonth())
}

function activityNote(e: DiaryEntry) {
  if (e.note?.trim()) return `"${e.note}"`
  if (e.rating) return `Rated ${starString(e.rating)}`
  return e.status
}

export default function Profile() {
  useTitle("Profile")
  const { user } = useAuth()
  const navigate = useNavigate()
  const [library, setLibrary] = useState<LibraryEntryWithGame[]>([])
  const [favorites, setFavorites] = useState<LibraryEntryWithGame[]>([])
  const [stats, setStats] = useState<StatsData | null>(null)
  const [diary, setDiary] = useState<DiaryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    Promise.all([api.get("/library"), api.get("/library/favorites"), api.get("/library/stats"), api.get("/diary/")])
      .then(([libRes, favRes, statsRes, diaryRes]) => {
        setLibrary(libRes.data)
        setFavorites(favRes.data)
        setStats(statsRes.data)
        setDiary(diaryRes.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleAddFavorite = async (gameId: number) => {
    const newFavIds = [...favorites.map((f) => f.game_id), gameId]
    try {
      await api.put("/library/favorites", newFavIds)
      const added = library.find((e) => e.game_id === gameId)
      if (added) setFavorites([...favorites, added])
      setPickerOpen(false)
      setSuccess("Favorite added!")
    } catch {
      setError("Failed to update favorites")
    }
  }

  const handleRemoveFavorite = async (gameId: number) => {
    const newFavIds = favorites.filter((f) => f.game_id !== gameId).map((f) => f.game_id)
    try {
      await api.put("/library/favorites", newFavIds)
      setFavorites(favorites.filter((f) => f.game_id !== gameId))
      setSuccess("Favorite removed!")
    } catch {
      setError("Failed to update favorites")
    }
  }

  const openPicker = () => {
    if (favorites.length >= 4) {
      setError("Four is the limit — remove one first")
      return
    }
    setPickerOpen(true)
  }

  const shareProfile = () => {
    const url = `${window.location.origin}/u/${user?.username}`
    navigator.clipboard.writeText(url)
    setSuccess("Profile link copied!")
  }

  if (loading) return <div className="min-h-screen text-[var(--cp-text-dim)] p-8">Loading...</div>

  const joinedIso = user?.created_at || ""
  const joinedLabel = joinedIso
    ? new Date(joinedIso).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : ""
  const monthsMember = joinedIso ? monthsBetween(joinedIso) : 0
  const total = stats?.total_games ?? 0
  const completed = stats?.by_status["Completed"] ?? 0
  const recentActivity = diary.slice(0, 6)
  const maxGenre = stats?.top_genres[0]?.count || 1

  return (
    <div className="min-h-screen">
      {success && <Toast message={success} type="success" onClose={() => setSuccess("")} />}
      {error && <Toast message={error} type="error" onClose={() => setError("")} />}

      <div className="max-w-[1280px] mx-auto">
        {/* Identity header */}
        <div className="flex flex-col md:flex-row items-center md:items-end md:justify-between gap-6 px-[18px] md:px-8 pt-[18px] md:pt-8 pb-1.5 md:pb-2">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-2.5 md:gap-6 text-center md:text-left">
            <div
              className="w-[88px] h-[88px] md:w-[120px] md:h-[120px] rounded-full flex items-center justify-center display text-[48px] md:text-[64px] text-white shrink-0 shadow-[0_16px_40px_rgba(233,78,194,.3)] md:shadow-[0_20px_50px_rgba(233,78,194,.3)]"
              style={{ background: "linear-gradient(160deg,#e94ec2,#8b5cf6)", lineHeight: 1 }}
            >
              {user?.username?.[0]?.toLowerCase()}
            </div>
            <div className="flex flex-col gap-2 md:pb-1.5 min-w-0">
              <h1 className="display text-[48px] md:text-[76px] leading-[.9] break-words">
                {user?.username}
                <em className="text-[var(--cp-accent)]">.</em>
              </h1>
              <span className="text-[12px] md:text-[13px] text-[var(--cp-text-dim)]">
                @{user?.username?.toLowerCase()}
                {joinedLabel && ` · Joined ${joinedLabel}`}
                {monthsMember > 0 && <span className="hidden md:inline"> · {monthsMember} months</span>}
              </span>
            </div>
          </div>
          <div className="flex gap-2 md:gap-2.5 md:pb-2.5">
            <button onClick={shareProfile} className="btn-secondary h-11 md:h-auto px-[18px] md:px-4 md:py-2.5 text-[13px] font-normal">
              Share profile
            </button>
            <button onClick={openPicker} className="btn-primary h-11 md:h-auto px-[18px] md:px-4 md:py-2.5 text-[13px]">
              Edit favorites
            </button>
          </div>
        </div>

        {/* Bento */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 md:gap-3.5 px-3.5 md:px-8 pt-4 md:pt-6 pb-8">
          {/* Four favorites */}
          <div className="lg:col-span-8 tile p-3.5 md:p-[18px] flex flex-col gap-2.5 md:gap-3.5">
            <div className="flex justify-between text-[13px]">
              <span className="text-[var(--cp-text-dim)]">Four favorites</span>
              <span className="hidden md:inline text-[var(--cp-text-dimmer)]">All-time</span>
            </div>
            <div className="grid grid-cols-4 gap-2 md:gap-3">
              {[0, 1, 2, 3].map((i) => {
                const fav = favorites[i]
                if (!fav) {
                  return (
                    <button
                      key={`empty-${i}`}
                      onClick={openPicker}
                      className="aspect-[3/4] rounded-[10px] md:rounded-[14px] border-2 border-dashed border-[var(--cp-border)] flex items-center justify-center text-2xl text-[var(--cp-text-dimmer)] hover:border-[var(--cp-accent)] hover:text-[var(--cp-accent)] transition"
                      aria-label="Add favorite"
                    >
                      +
                    </button>
                  )
                }
                return (
                  <div key={fav.game_id} className="relative group">
                    <button onClick={() => navigate(`/game/${fav.game_id}`)} className="block w-full">
                      <Cover
                        url={fav.game_cover_url}
                        name={fav.game_name}
                        seed={fav.game_id}
                        hover
                        label={false}
                        className="w-full rounded-[10px] md:rounded-[14px] border border-[var(--cp-hairline)]"
                      >
                        <span className="hidden md:block absolute top-2.5 left-3 font-mono font-medium text-[11px] text-[rgba(236,230,245,.75)] [text-shadow:0_1px_4px_rgba(0,0,0,.6)]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="absolute left-1.5 right-1.5 bottom-1.5 md:left-2 md:right-2 md:bottom-2 glass-caption rounded-[8px] md:rounded-[10px] px-1.5 py-1 md:px-2.5 md:py-2 text-[10px] md:text-[12px] font-medium truncate text-left">
                          {fav.game_name}
                        </span>
                      </Cover>
                    </button>
                    <button
                      onClick={() => handleRemoveFavorite(fav.game_id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-sm text-[var(--cp-accent)] bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
                      aria-label="Remove favorite"
                    >
                      ✕
                    </button>
                  </div>
                )
              })}
            </div>
          </div>

          {stats && total > 0 ? (
            <>
              {/* Completion · avg · diary */}
              <div className="lg:col-span-4 grid grid-cols-[1.3fr_1fr_1fr] lg:grid-cols-2 gap-2.5 md:gap-3.5">
                <div className="lg:col-span-2 tile-accent rounded-[18px] md:rounded-[20px] p-3 md:p-[18px] flex items-center gap-2.5 md:gap-[18px]">
                  <div className="md:hidden">
                    <Donut percent={stats.completion_ratio} size={52} ring={6} textClassName="text-[11px]" />
                  </div>
                  <div className="hidden md:block">
                    <Donut percent={stats.completion_ratio} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="hidden md:block font-display text-[22px] leading-[1.1]">Completion rate</span>
                    <span className="text-[11px] md:text-[12px] leading-[1.3]">
                      {completed} of {total}
                      <span className="md:hidden">
                        <br />
                        completed
                      </span>
                      <span className="hidden md:inline"> games</span>
                    </span>
                  </div>
                </div>
                <div className="tile rounded-[18px] md:rounded-[20px] p-3 md:p-4 flex flex-col justify-between gap-1 md:gap-2.5">
                  <span className="text-[11px] md:text-[12px] text-[var(--cp-text-dim)]">Avg rating</span>
                  <span className="font-display text-[28px] md:text-[40px] leading-none text-[var(--cp-star)]">
                    {stats.average_rating ?? "—"}
                  </span>
                </div>
                <div className="tile rounded-[18px] md:rounded-[20px] p-3 md:p-4 flex flex-col justify-between gap-1 md:gap-2.5">
                  <span className="text-[11px] md:text-[12px] text-[var(--cp-text-dim)]">Diary</span>
                  <span className="font-display text-[28px] md:text-[40px] leading-none">{diary.length}</span>
                </div>
              </div>

              {/* Library breakdown */}
              <div className="lg:col-span-4 tile px-4 py-3.5 md:p-[18px] flex flex-col gap-2.5 md:gap-3.5">
                <span className="text-[13px] text-[var(--cp-text-dim)]">Library · {total} games</span>
                <StatusSegments byStatus={stats.by_status} total={total} />
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-1.5 md:hidden">
                  {BREAKDOWN_ORDER.map((s) => (
                    <div key={s} className="flex items-center gap-2 text-[12px]">
                      <span className="status-dot" style={{ background: STATUS_COLORS[s] }} />
                      <span className="flex-1 text-[var(--cp-text-dim)]">{s}</span>
                      <span className="font-mono">{stats.by_status[s] || 0}</span>
                    </div>
                  ))}
                </div>
                <div className="hidden md:flex flex-col gap-0.5">
                  {BREAKDOWN_ORDER.map((s) => (
                    <div key={s} className="tile-row flex items-center gap-2.5 py-[7px]">
                      <span className="status-dot" style={{ background: STATUS_COLORS[s] }} />
                      <span className="flex-1 text-[13px] text-[var(--cp-text-dim)]">{s}</span>
                      <span className="font-mono text-[12px]">{stats.by_status[s] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent activity */}
              {recentActivity.length > 0 && (
                <div className="lg:col-span-5 tile px-4 py-3.5 md:p-[18px] flex flex-col">
                  <div className="flex justify-between text-[13px] mb-1 md:mb-1.5">
                    <span className="text-[var(--cp-text-dim)]">Recent activity</span>
                    <button onClick={() => navigate("/diary")} className="tile-action">
                      Diary →
                    </button>
                  </div>
                  {recentActivity.map((e) => (
                    <button
                      key={e.id}
                      onClick={() => navigate(`/game/${e.game_id}`)}
                      className="tile-row group grid grid-cols-[24px_1fr_auto] md:grid-cols-[48px_26px_1fr_auto] gap-2.5 items-center py-[9px] md:py-2 min-h-11 md:min-h-0 text-left"
                    >
                      <span className="hidden md:block font-mono text-[12px] text-[var(--cp-text-dim)]">
                        {shortDate(e.played_at)}
                      </span>
                      <Cover url={e.game_cover_url} name={e.game_name} seed={e.game_id} label={false} className="w-6 rounded-[4px]" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate group-hover:text-[var(--cp-accent)] transition">
                          {e.game_name}
                        </div>
                        <div className="text-[11px] text-[var(--cp-text-dim)] truncate">
                          <span className="md:hidden">{shortDate(e.played_at)} · </span>
                          {activityNote(e)}
                        </div>
                      </div>
                      <span
                        className="hidden md:inline text-[10.5px] tracking-[.04em] uppercase font-semibold"
                        style={{ color: statusColor(e.status) }}
                      >
                        {e.status}
                      </span>
                      <span className="md:hidden w-2 h-2 rounded-full" style={{ background: statusColor(e.status) }} />
                    </button>
                  ))}
                </div>
              )}

              {/* Top genres */}
              {stats.top_genres.length > 0 && (
                <div
                  className={`${recentActivity.length > 0 ? "lg:col-span-3" : "lg:col-span-8"} tile p-4 md:p-[18px] flex flex-col gap-3.5`}
                >
                  <span className="text-[13px] text-[var(--cp-text-dim)]">Top genres</span>
                  {stats.top_genres.slice(0, 4).map((g) => (
                    <div key={g.name} className="flex flex-col gap-1.5">
                      <div className="flex justify-between gap-3 text-[13px]">
                        <span className="truncate">{g.name}</span>
                        <span className="font-mono text-[12px] text-[var(--cp-text-dim)]">{g.count}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[rgba(10,6,16,.6)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(g.count / maxGenre) * 100}%`,
                            background: "linear-gradient(90deg,#8b5cf6,#e94ec2)",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            stats && (
              <div className="lg:col-span-4 tile p-6 flex flex-col justify-center gap-3">
                <p className="font-display italic text-[22px] text-[var(--cp-text-dim)]">No games in library yet.</p>
                <button
                  onClick={() => navigate("/search")}
                  className="self-start text-[13px] text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition"
                >
                  Search for games →
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {pickerOpen && (
        <FavoritePicker
          library={library}
          currentFavorites={favorites.map((f) => f.game_id)}
          onSelect={handleAddFavorite}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}
