import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import api from "../api"
import { useAuth } from "../AuthContext"
import useTitle from "../hooks/useTitle"
import Cover from "../components/Cover"
import { Donut, StatusSegments } from "../components/Stats"
import { coverSrc, fallbackGradient, shortDate, STATUS_COLORS, statusColor } from "../utils"

interface PublicProfileData {
  user: {
    username: string
    created_at: string
  }
  stats: {
    total_games: number
    by_status: Record<string, number>
    average_rating: number | null
    rated_count: number
    completion_ratio: number
    top_genres: { name: string; count: number }[]
  }
  favorites: {
    game_id: number
    game_name: string
    game_cover_url: string | null
  }[]
  monthly: {
    month: string
    label: string
    count: number
  }[]
  recent_diary: {
    game_id: number
    game_name: string
    game_cover_url: string | null
    played_at: string
    status: string
    rating: number | null
    note: string | null
  }[]
  lists: {
    id: number
    name: string
    description: string | null
    item_count: number
    preview_covers: string[]
  }[]
}

const BREAKDOWN_ORDER = ["Completed", "Playing", "Want to Play", "Dropped"]

export default function PublicProfile() {
  const { username } = useParams()
  const navigate = useNavigate()
  const { user: viewer } = useAuth()
  const [data, setData] = useState<PublicProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useTitle(data ? `${data.user.username}'s Profile` : "Profile")

  useEffect(() => {
    api
      .get(`/profile/${username}`)
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true)
      })
      .finally(() => setLoading(false))
  }, [username])

  if (loading)
    return (
      <div className="min-h-screen text-[var(--cp-text-dim)] p-8 flex items-center justify-center">
        <div className="animate-pulse text-lg">Loading profile...</div>
      </div>
    )

  if (notFound)
    return (
      <div className="min-h-screen text-[var(--cp-text-dim)] p-8 text-center">
        <p className="font-display text-xl mb-2">User not found</p>
        <button onClick={() => navigate("/")} className="text-[var(--cp-accent)] hover:brightness-110 transition">
          ← Back to home
        </button>
      </div>
    )

  if (!data) return null

  const { user, stats, favorites, monthly, recent_diary, lists } = data
  const maxMonthly = Math.max(...monthly.map((m) => m.count), 1)
  const hasMonthly = monthly.some((m) => m.count > 0)
  const maxGenre = stats.top_genres[0]?.count || 1
  const joined = new Date(user.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })
  const completed = stats.by_status["Completed"] || 0
  const showCta = !viewer

  return (
    <div className="min-h-screen">
      <div className="max-w-[1280px] mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6 px-[18px] md:px-8 pt-6 md:pt-8 pb-2">
          <div className="w-[88px] h-[88px] md:w-[120px] md:h-[120px] rounded-full bg-[var(--cp-surf-2)] border border-[rgba(236,230,245,.10)] flex items-center justify-center display text-[48px] md:text-[64px] text-[var(--cp-accent)] shrink-0" style={{ lineHeight: 1 }}>
            {user.username[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col gap-2 md:pb-1.5 min-w-0">
            <span className="font-mono font-medium text-[11px] tracking-[.08em] text-[var(--cp-text-dim)] uppercase truncate">
              {window.location.host}/u/{user.username}
            </span>
            <h1 className="display text-[48px] md:text-[76px] leading-[.9] break-words">
              {user.username}
              <em className="text-[var(--cp-accent)]">'s</em> games
            </h1>
            <span className="text-[13px] text-[var(--cp-text-dim)]">
              {stats.total_games} games · {completed} completed · avg ★ {stats.average_rating || "—"} · joined {joined}
            </span>
          </div>
        </div>

        {/* Bento */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 md:gap-3.5 px-3.5 md:px-8 pt-5 md:pt-6 pb-8">
          {favorites.length > 0 && (
            <div className={`${hasMonthly ? "lg:col-span-7" : "lg:col-span-12"} tile p-4 md:p-[18px] flex flex-col gap-3.5`}>
              <span className="text-[13px] text-[var(--cp-text-dim)]">Favorite games</span>
              <div className="grid grid-cols-4 gap-2 md:gap-3">
                {favorites.map((fav) => (
                  <button
                    key={fav.game_id}
                    onClick={() => navigate(`/game/${fav.game_id}`)}
                    className="group flex flex-col gap-2 min-w-0 text-left"
                  >
                    <Cover
                      url={fav.game_cover_url}
                      name={fav.game_name}
                      seed={fav.game_id}
                      hover
                      className="w-full rounded-[10px] md:rounded-[14px] border border-[var(--cp-hairline)]"
                      labelClassName="text-[14px]"
                    />
                    <span className="text-[11px] md:text-[12px] text-[var(--cp-text-dim)] truncate group-hover:text-[var(--cp-text)] transition">
                      {fav.game_name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {stats.total_games > 0 && hasMonthly && (
            <div className={`${favorites.length > 0 ? "lg:col-span-5" : "lg:col-span-12"} tile p-4 md:p-[18px] flex flex-col gap-3.5`}>
              <div className="flex justify-between text-[13px]">
                <span className="text-[var(--cp-text-dim)]">Monthly activity</span>
                <span className="font-mono text-[12px] text-[var(--cp-text-dimmer)]">last {monthly.length} mo</span>
              </div>
              <div className="flex-1 flex items-end gap-1.5 md:gap-2 min-h-[160px]">
                {monthly.map((m) => {
                  const peak = m.count === maxMonthly
                  return (
                    <div key={m.month} className="flex-1 flex flex-col items-center gap-1.5 min-w-0" title={`${m.label} · ${m.count}`}>
                      <div
                        className="w-full rounded-t-[6px] rounded-b-[2px]"
                        style={{
                          height: m.count > 0 ? `${Math.round((m.count / maxMonthly) * 120)}px` : "4px",
                          opacity: m.count > 0 ? (peak ? 1 : 0.55) : 0.2,
                          background: "linear-gradient(180deg,#e94ec2,#8b5cf6)",
                        }}
                      />
                      <span className="font-mono text-[10px] md:text-[11px] text-[var(--cp-text-dim)] truncate">{m.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {stats.total_games > 0 && (
            <>
              <div className="lg:col-span-4 tile-accent p-[18px] flex items-center gap-[18px]">
                <Donut percent={stats.completion_ratio} />
                <div className="flex flex-col gap-1">
                  <span className="font-display text-[22px] leading-[1.1]">Completion rate</span>
                  <span className="text-[12px]">
                    {completed} of {stats.total_games} games completed
                  </span>
                </div>
              </div>

              <div className="lg:col-span-4 tile p-[18px] flex flex-col gap-2.5">
                <span className="text-[13px] text-[var(--cp-text-dim)]">Status</span>
                <StatusSegments byStatus={stats.by_status} total={stats.total_games} />
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {BREAKDOWN_ORDER.map((s) => (
                    <div key={s} className="flex items-center gap-2 text-[12px]">
                      <span className="status-dot" style={{ background: STATUS_COLORS[s] }} />
                      <span className="flex-1 text-[var(--cp-text-dim)] truncate">{s}</span>
                      <span className="font-mono">{stats.by_status[s] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 tile p-[18px] flex flex-col gap-3">
                <span className="text-[13px] text-[var(--cp-text-dim)]">Top genres</span>
                {stats.top_genres.length > 0 ? (
                  stats.top_genres.slice(0, 4).map((g) => (
                    <div key={g.name} className="flex items-center gap-2.5 text-[12px]">
                      <span className="w-[110px] text-[var(--cp-text-dim)] truncate">{g.name}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-[rgba(10,6,16,.6)] overflow-hidden">
                        <div className="h-full rounded-full bg-[var(--cp-accent-2)]" style={{ width: `${(g.count / maxGenre) * 100}%` }} />
                      </div>
                      <span className="font-mono text-[var(--cp-text-dim)]">{g.count}</span>
                    </div>
                  ))
                ) : (
                  <span className="text-[12px] text-[var(--cp-text-dimmer)]">Not enough data yet.</span>
                )}
              </div>
            </>
          )}

          {recent_diary.length > 0 && (
            <div className={`${lists.length > 0 || showCta ? "lg:col-span-6" : "lg:col-span-12"} tile p-4 md:p-[18px] flex flex-col`}>
              <span className="text-[13px] text-[var(--cp-text-dim)] mb-1.5">Recent diary</span>
              {recent_diary.map((entry, i) => (
                <button
                  key={i}
                  onClick={() => navigate(`/game/${entry.game_id}`)}
                  className="tile-row group grid grid-cols-[28px_1fr_auto] gap-3 items-center py-[9px] text-left"
                >
                  <Cover url={entry.game_cover_url} name={entry.game_name} seed={entry.game_id} label={false} className="w-7 rounded-[4px]" />
                  <div className="min-w-0">
                    <div className="text-[14px] truncate group-hover:text-[var(--cp-accent)] transition">{entry.game_name}</div>
                    <div className="flex items-center gap-[5px] text-[11px] text-[var(--cp-text-dim)] min-w-0">
                      <span className="status-dot" style={{ background: statusColor(entry.status) }} />
                      <span className="truncate">
                        {entry.status}
                        {entry.note ? ` · "${entry.note}"` : entry.rating ? ` · ★ ${entry.rating}` : ""}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-[12px] text-[var(--cp-text-dim)]">{shortDate(entry.played_at)}</span>
                </button>
              ))}
            </div>
          )}

          {(lists.length > 0 || showCta) && (
            <div className={`${recent_diary.length > 0 ? "lg:col-span-6" : "lg:col-span-12"} flex flex-col gap-2.5 md:gap-3.5`}>
              {lists.map((list) => (
                <div key={list.id} className="tile px-[18px] py-4 flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="font-display font-normal text-[24px] leading-[1.1] truncate">{list.name}</span>
                    <span className="text-[12px] text-[var(--cp-text-dim)]">
                      {list.item_count} game{list.item_count !== 1 ? "s" : ""}
                    </span>
                  </div>
                  {list.preview_covers.length > 0 && (
                    <div className="flex pl-3 shrink-0">
                      {list.preview_covers.slice(0, 4).map((cover, i) => (
                        <div
                          key={i}
                          className="w-11 h-[60px] -ml-3 rounded-[6px] overflow-hidden border-2 border-[var(--cp-surf-2)] shadow-[0_6px_14px_rgba(0,0,0,.4)]"
                          style={{ background: fallbackGradient(list.id + i) }}
                        >
                          <img src={coverSrc(cover) ?? undefined} alt="" loading="lazy" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {showCta && (
                <div className="rounded-[20px] px-[18px] py-4 border border-dashed border-[rgba(233,78,194,.4)] flex flex-wrap items-center justify-between gap-4">
                  <span className="text-[14px]">Keep a profile like this one.</span>
                  <button onClick={() => navigate("/register")} className="btn-primary px-4 py-2.5 text-[13px]">
                    Create an account
                  </button>
                </div>
              )}
            </div>
          )}

          {stats.total_games === 0 && (
            <p className="lg:col-span-12 text-[var(--cp-text-dimmer)] text-center font-display text-xl italic py-10">
              This user hasn't added any games yet.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
