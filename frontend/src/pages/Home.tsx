import { useNavigate } from "react-router-dom"
import { useAuth } from "../AuthContext"
import useTitle from "../hooks/useTitle"
import { useEffect, useState } from "react"
import api from "../api"
import type { DiaryEntry, Game } from "../types"
import Cover from "../components/Cover"
import DiaryEntryModal from "../components/DiaryEntryModal"
import { coverSrc, fallbackGradient, shortDate, starString, STATUS_COLORS, statusColor } from "../utils"

interface LibraryEntryWithGame {
  game_id: number
  game_name: string
  game_cover_url: string | null
  status: string
  rating: number | null
}

interface StatsData {
  total_games: number
  by_status: Record<string, number>
  average_rating: number | null
  completion_ratio: number
}

function ratingLine(rating: number | null) {
  return rating ? `${starString(rating)} · ${rating}/10` : null
}

export default function Home() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [recentGames, setRecentGames] = useState<LibraryEntryWithGame[]>([])
  const [recentDiary, setRecentDiary] = useState<DiaryEntry[]>([])
  const [stats, setStats] = useState<StatsData | null>(null)
  const [demoLoading, setDemoLoading] = useState(false)
  const [popularGames, setPopularGames] = useState<Game[]>([])
  const [upcomingGames, setUpcomingGames] = useState<Game[]>([])
  const [communityTab, setCommunityTab] = useState<"popular" | "upcoming">("popular")
  const [heroArt, setHeroArt] = useState<{ id: number; url: string | null } | null>(null)
  const [logOpen, setLogOpen] = useState(false)
  // Set when the hero image turns out to be portrait (a cover, not artwork).
  const [portraitSrc, setPortraitSrc] = useState<string | null>(null)

  useTitle(user ? "Home" : "Checkpoint — Track Your Games")

  useEffect(() => {
    if (!user) return
    api.get("/library").then((res) => setRecentGames(res.data)).catch(() => {})
    api.get("/diary").then((res) => setRecentDiary(res.data.slice(0, 6))).catch(() => {})
    api.get("/library/stats").then((res) => setStats(res.data)).catch(() => {})
    api.get("/games/upcoming").then((res) => setUpcomingGames(res.data)).catch(() => {})
  }, [user])

  // Popular feeds both the dashboard and the landing page.
  useEffect(() => {
    api.get("/games/popular").then((res) => setPopularGames(res.data)).catch(() => {})
  }, [])

  const playingGames = recentGames.filter((g) => g.status === "Playing")
  const hero = playingGames[0]
  const heroId = hero?.game_id

  // Wide artwork for the "Continue playing" tile; falls back to the cover.
  useEffect(() => {
    if (!heroId) return
    api
      .get(`/games/${heroId}`)
      .then((res) => {
        const g: Game = res.data
        const source = g.artworks?.[0] || g.screenshots?.[0]
        setHeroArt({ id: heroId, url: source?.url ? coverSrc(source.url, "t_1080p") : null })
      })
      .catch(() => setHeroArt({ id: heroId, url: null }))
  }, [heroId])

  const handleDemo = async () => {
    setDemoLoading(true)
    try {
      await login("demo@checkpoint.app", "demo123456")
    } catch {
      setDemoLoading(false)
    }
  }

  if (loading) return null

  // ====== LOGGED OUT — LANDING ======
  if (!user) {
    const showcase = popularGames[0]
    const showcaseCover = coverSrc(showcase?.cover?.url, "t_1080p")
    return (
      <div className="min-h-screen">
        <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-10 items-center px-[18px] md:px-8 pt-10 md:pt-14 pb-10">
          <div className="flex flex-col gap-6">
            <h1 className="display text-[64px] md:text-[96px] xl:text-[112px] leading-[.9] tracking-[-.035em]">
              Save your
              <br />
              <em className="text-[var(--cp-accent)]">progress.</em>
            </h1>
            <p className="text-[17px] leading-[1.6] text-[var(--cp-text-dim)] max-w-[46ch]">
              Checkpoint is a quiet place to keep track of the games you play — what you finished, what you
              bounced off of, and what's waiting.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button onClick={() => navigate("/register")} className="btn-primary px-[22px] py-[13px] text-[14px]">
                Create an account
              </button>
              <button
                onClick={handleDemo}
                disabled={demoLoading}
                className="btn-secondary px-[22px] py-[13px] text-[14px]"
              >
                {demoLoading ? "Signing in…" : "Try the demo"}
              </button>
            </div>
          </div>

          {/* Showcase bento */}
          <div className="grid grid-cols-6 gap-3">
            <div
              className="col-span-3 row-span-2 relative rounded-[20px] overflow-hidden aspect-[3/4] border border-[var(--cp-hairline)]"
              style={{ background: showcase ? fallbackGradient(showcase.id) : fallbackGradient(1) }}
            >
              {showcaseCover && (
                <img src={showcaseCover} alt="" className="absolute inset-0 w-full h-full object-cover" />
              )}
              <div className="glass-caption absolute left-2.5 right-2.5 bottom-2.5 px-3 py-2.5 md:px-3.5 md:py-3 flex flex-col gap-1 rounded-[12px]">
                <span className="flex items-center gap-1.5 text-[10.5px] tracking-[.04em] uppercase font-semibold text-[var(--cp-text-dim)]">
                  <span className="status-dot" style={{ background: STATUS_COLORS.Playing }} />
                  Playing
                </span>
                <span className="font-display text-[17px] md:text-[20px] leading-tight line-clamp-2">{showcase?.name ?? "Your next favorite"}</span>
                <span className="font-mono font-medium text-[12px] text-[var(--cp-star)]">★★★★½ · 9/10</span>
              </div>
            </div>
            <div className="col-span-3 tile rounded-[16px] p-3.5 md:p-4 flex flex-col justify-between gap-2 bg-[rgba(30,20,48,.55)]">
              <span className="text-[11px] text-[var(--cp-text-dim)]">Rate</span>
              <span className="font-display text-[40px] md:text-[56px] leading-none">
                9<span className="text-[16px] text-[var(--cp-text-dimmer)]">/10</span>
              </span>
            </div>
            <div className="col-span-3 tile-accent rounded-[16px] p-3.5 md:p-4 flex flex-col justify-between gap-2">
              <span className="text-[11px]">Diary</span>
              <span className="text-[12px] leading-[1.4]">
                <span className="font-mono text-[var(--cp-text-dim)]">{shortDate(new Date().toISOString())}</span>
                <br />
                Completed ✓
              </span>
            </div>
            <div className="col-span-6 tile rounded-[16px] px-3.5 py-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 bg-[rgba(30,20,48,.55)]">
              <span className="text-[12px] text-[var(--cp-text-dim)] shrink-0">Four statuses</span>
              {Object.entries(STATUS_COLORS).map(([s, c]) => (
                <span key={s} className="flex items-center gap-[5px] text-[12px]">
                  <span className="status-dot" style={{ background: c }} />
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-3.5 md:px-8 pt-5 pb-8">
          <div className="tile p-5 flex flex-col gap-4">
            <div className="flex items-baseline justify-between">
              <span className="font-display font-normal text-[28px]">Popular right now</span>
              <button
                onClick={() => navigate("/browse")}
                className="text-[13px] text-[var(--cp-text-dim)] hover:text-[var(--cp-text)] transition"
              >
                Browse all →
              </button>
            </div>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3.5">
              {popularGames.slice(0, 12).map((game) => (
                <button
                  key={game.id}
                  onClick={() => navigate(`/game/${game.id}`)}
                  className="group flex flex-col gap-2 min-w-0 text-left"
                >
                  <Cover
                    url={game.cover?.url}
                    size="t_cover_big"
                    name={game.name}
                    seed={game.id}
                    hover
                    className="w-full rounded-[12px]"
                    labelClassName="text-[13px]"
                  />
                  <span className="text-[14px] truncate group-hover:text-[var(--cp-accent)] transition">
                    {game.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-1 pt-7 text-[13px] text-[var(--cp-text-dimmer)]">
            <span>© Checkpoint</span>
            <div className="flex gap-5">
              <a
                href="https://checkpoint-api-a06342829980.herokuapp.com/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--cp-text-dim)] transition"
              >
                API
              </a>
              <a
                href="https://github.com/tengrisaveus/checkpoint"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--cp-text-dim)] transition"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ====== LOGGED IN — BENTO DASHBOARD ======
  const queueGames = recentGames.filter((g) => g.status === "Want to Play")
  const alsoPlaying = playingGames.slice(1, 3)
  const morePlaying = Math.max(0, playingGames.length - 3)
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const thisWeekDiary = recentDiary.filter((e) => new Date(e.played_at) >= weekAgo)
  const communityGames = communityTab === "popular" ? popularGames : upcomingGames
  const heroArtReady = !!hero && heroArt?.id === hero.game_id
  const heroImage = heroArtReady ? (heroArt?.url ?? coverSrc(hero.game_cover_url, "t_1080p")) : null
  const heroPortrait = !!heroImage && heroImage === portraitSrc

  const counts = {
    playing: stats?.by_status["Playing"] ?? playingGames.length,
    completed: stats?.by_status["Completed"] ?? recentGames.filter((g) => g.status === "Completed").length,
    queue: stats?.by_status["Want to Play"] ?? queueGames.length,
  }

  const pickRandom = () => {
    const random = queueGames[Math.floor(Math.random() * queueGames.length)]
    navigate(`/game/${random.game_id}`)
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-[1280px] mx-auto">
        {/* Hero row */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3.5 md:gap-6 px-[18px] md:px-8 pt-4 md:pt-7 pb-1.5 md:pb-3">
          <h1 className="display text-[46px] md:text-[64px] lg:text-[76px] leading-[.95]">
            Welcome back,
            <br />
            <em className="text-[var(--cp-accent)]">{user.username}.</em>
          </h1>
          <div className="flex gap-[22px] md:gap-7 md:pb-2">
            {[
              [counts.playing, "playing"],
              [counts.completed, "completed"],
              [counts.queue, "in queue"],
            ].map(([n, label]) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="font-display text-[26px] md:text-[40px] leading-none">{n}</span>
                <span className="text-[11px] md:text-[12px] text-[var(--cp-text-dim)]">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 md:gap-3.5 px-3.5 md:px-8 pt-3.5 md:pt-5 pb-8">
          {/* Continue playing */}
          {hero ? (
            <div
              onClick={() => navigate(`/game/${hero.game_id}`)}
              className="group lg:col-span-7 lg:row-span-2 relative rounded-[20px] overflow-hidden h-[240px] md:h-auto md:min-h-[360px] border border-[var(--cp-hairline)] cursor-pointer"
              style={{ background: fallbackGradient(hero.game_id) }}
            >
              {heroImage ? (
                <img
                  src={heroImage}
                  alt=""
                  onLoad={(e) => {
                    const img = e.currentTarget
                    if (img.naturalHeight > img.naturalWidth) setPortraitSrc(heroImage)
                  }}
                  className={`absolute inset-0 w-full h-full object-cover transition duration-500 ${
                    heroPortrait ? "blur-2xl scale-125 opacity-50" : "group-hover:scale-[1.02]"
                  }`}
                />
              ) : (
                heroArtReady && <div className="absolute inset-0 flex items-center justify-center p-10 text-center font-display italic font-normal text-[40px] md:text-[64px] text-[rgba(236,230,245,.14)]">
                  {hero.game_name}
                </div>
              )}
              {heroPortrait ? (
                // Portrait cover: show it whole next to the caption, over its own blurred fill.
                <div className="absolute inset-0 p-2.5 md:p-4 flex flex-col md:flex-row-reverse items-center md:items-stretch gap-2.5 md:gap-4">
                  <img
                    src={heroImage!}
                    alt={hero.game_name}
                    className="h-[104px] md:h-full aspect-[3/4] shrink-0 object-cover rounded-[10px] md:rounded-[14px] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,.6)] transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="flex-1 min-w-0 w-full flex items-end">
                    <div className="glass-caption w-full p-3.5 md:px-5 md:py-[18px] flex items-end justify-between md:flex-col md:items-start gap-2.5 md:gap-4">
                <div className="flex flex-col gap-1 md:gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 text-[10.5px] md:text-[11px] tracking-[.04em] uppercase font-semibold text-[var(--cp-text-dim)]">
                    <span className="status-dot" style={{ background: STATUS_COLORS.Playing }} />
                    Continue playing
                  </span>
                  <span className="font-display text-[22px] md:text-[30px] leading-[1.05] truncate md:whitespace-normal md:line-clamp-3">{hero.game_name}</span>
                  {ratingLine(hero.rating) && (
                    <span className="font-mono font-medium text-[12px] text-[var(--cp-star)]">
                      {ratingLine(hero.rating)}
                    </span>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setLogOpen(true)
                  }}
                  className="btn-primary px-3.5 py-3 md:px-4 md:py-2.5 text-[13px]"
                >
                  <span className="md:hidden">Log</span>
                  <span className="hidden md:inline">Log session</span>
                </button>
              </div>
                  </div>
                </div>
              ) : (
              <div className="glass-caption absolute left-2.5 right-2.5 bottom-2.5 md:left-4 md:right-4 md:bottom-4 p-3.5 md:px-5 md:py-[18px] flex items-end justify-between gap-2.5 md:gap-4">
                <div className="flex flex-col gap-1 md:gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 text-[10.5px] md:text-[11px] tracking-[.04em] uppercase font-semibold text-[var(--cp-text-dim)]">
                    <span className="status-dot" style={{ background: STATUS_COLORS.Playing }} />
                    Continue playing
                  </span>
                  <span className="font-display text-[22px] md:text-[30px] leading-[1.05] truncate">{hero.game_name}</span>
                  {ratingLine(hero.rating) && (
                    <span className="font-mono font-medium text-[12px] text-[var(--cp-star)]">
                      {ratingLine(hero.rating)}
                    </span>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setLogOpen(true)
                  }}
                  className="btn-primary px-3.5 py-3 md:px-4 md:py-2.5 text-[13px]"
                >
                  <span className="md:hidden">Log</span>
                  <span className="hidden md:inline">Log session</span>
                </button>
              </div>
              )}
            </div>
          ) : (
            <div className="lg:col-span-7 lg:row-span-2 tile-accent min-h-[240px] md:min-h-[360px] p-6 md:p-8 flex flex-col justify-end gap-3">
              <span className="text-[11px] tracking-[.04em] uppercase font-semibold text-[var(--cp-text-dim)]">
                Continue playing
              </span>
              <span className="font-display text-[30px] leading-[1.05]">Nothing in progress.</span>
              <p className="text-[14px] text-[var(--cp-text-dim)] max-w-[40ch]">
                Mark a game as Playing and it will wait for you here.
              </p>
              <button onClick={() => navigate("/browse")} className="btn-primary self-start px-4 py-2.5 text-[13px] mt-1">
                Find something to play
              </button>
            </div>
          )}

          {/* Also playing — list on desktop, two tiles on mobile */}
          <div className="hidden md:flex lg:col-span-5 tile p-[18px] flex-col gap-3 backdrop-blur-[16px]">
            <div className="flex justify-between text-[13px]">
              <span className="text-[var(--cp-text-dim)]">Also playing</span>
              {morePlaying > 0 && (
                <button onClick={() => navigate("/library")} className="text-[var(--cp-text-dimmer)] hover:text-[var(--cp-text-dim)] transition">
                  +{morePlaying} more
                </button>
              )}
            </div>
            {alsoPlaying.length > 0 ? (
              alsoPlaying.map((g) => (
                <button
                  key={g.game_id}
                  onClick={() => navigate(`/game/${g.game_id}`)}
                  className="group flex gap-3 items-center text-left"
                >
                  <Cover url={g.game_cover_url} name={g.game_name} seed={g.game_id} label={false} className="w-11 rounded-[6px]" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-medium truncate group-hover:text-[var(--cp-accent)] transition">{g.game_name}</div>
                    <div className="font-mono font-medium text-[12px] text-[var(--cp-star)] mt-[3px]">
                      {ratingLine(g.rating) ?? <span className="text-[var(--cp-text-dimmer)]">Not rated</span>}
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <p className="text-[13px] text-[var(--cp-text-dimmer)]">Nothing else in progress.</p>
            )}
          </div>
          {alsoPlaying.length > 0 && (
            <div className="grid md:hidden grid-cols-2 gap-2.5">
              {alsoPlaying.map((g) => (
                <button
                  key={g.game_id}
                  onClick={() => navigate(`/game/${g.game_id}`)}
                  className="tile rounded-[16px] p-3 flex flex-col gap-2 min-w-0 text-left bg-[rgba(30,20,48,.55)]"
                >
                  <Cover url={g.game_cover_url} name={g.game_name} seed={g.game_id} label={false} className="w-10 rounded-[6px]" />
                  <span className="text-[13px] font-medium truncate">{g.game_name}</span>
                  <span className="font-mono font-medium text-[11px] text-[var(--cp-star)]">
                    {g.rating ? `${g.rating}/10` : <span className="text-[var(--cp-text-dimmer)]">—</span>}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Diary · this week */}
          <div className="lg:col-span-5 tile px-4 py-3.5 md:p-[18px] flex flex-col">
            <div className="flex justify-between text-[13px] mb-1 md:mb-1.5">
              <span className="text-[var(--cp-text-dim)]">Diary · this week</span>
              <button onClick={() => navigate("/diary")} className="tile-action">
                View all →
              </button>
            </div>
            {thisWeekDiary.length > 0 ? (
              thisWeekDiary.slice(0, 4).map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => navigate(`/game/${entry.game_id}`)}
                  className="tile-row grid grid-cols-[50px_1fr_auto] md:grid-cols-[52px_1fr_auto] gap-2.5 items-center py-2.5 md:py-2 min-h-11 text-left group"
                >
                  <span className="font-mono text-[12px] text-[var(--cp-text-dim)]">{shortDate(entry.played_at)}</span>
                  <div className="min-w-0">
                    <div className="text-[13px] truncate group-hover:text-[var(--cp-accent)] transition">{entry.game_name}</div>
                    <div className="flex items-center gap-[5px] text-[11px] text-[var(--cp-text-dim)]">
                      <span className="status-dot" style={{ background: statusColor(entry.status) }} />
                      {entry.status}
                    </div>
                  </div>
                  <span className="font-mono text-[12px] text-[var(--cp-star)]">
                    {entry.rating ? starString(entry.rating) : "—"}
                  </span>
                </button>
              ))
            ) : (
              <p className="tile-row pt-3 text-[13px] text-[var(--cp-text-dimmer)]">No entries this week.</p>
            )}
          </div>

          {/* Your queue — mobile strip */}
          {queueGames.length > 0 && (
            <div className="flex md:hidden tile-accent px-4 py-3.5 items-center justify-between gap-3">
              <div className="flex">
                {queueGames.slice(0, 4).map((g) => (
                  <Cover
                    key={g.game_id}
                    url={g.game_cover_url}
                    name={g.game_name}
                    seed={g.game_id}
                    label={false}
                    className="w-10 rounded-[6px] -mr-2.5 border-2 border-[var(--cp-surf-2)]"
                  />
                ))}
              </div>
              <div className="flex flex-col items-end gap-0.5">
                <span className="text-[12px]">Queue · {queueGames.length}</span>
                {queueGames.length > 1 && (
                  <button onClick={pickRandom} className="text-[13px] font-semibold text-[var(--cp-accent)] min-h-11 md:min-h-0">
                    Pick one for me →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* From the community */}
          {(popularGames.length > 0 || upcomingGames.length > 0) && (
            <div className="lg:col-span-8 tile p-4 md:p-[18px] flex flex-col gap-3 min-w-0">
              <div className="flex items-center gap-3 text-[13px]">
                <span className="text-[var(--cp-text-dim)]">From the community</span>
                {(
                  [
                    ["popular", "HOT"],
                    ["upcoming", "UPCOMING"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setCommunityTab(key)}
                    aria-pressed={communityTab === key}
                    className={`text-[11px] tracking-[.04em] font-semibold px-2.5 py-1 rounded-full transition ${
                      communityTab === key
                        ? "bg-[rgba(233,78,194,.15)] text-[var(--cp-accent)]"
                        : "text-[var(--cp-text-dimmer)] hover:text-[var(--cp-text-dim)]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex lg:grid lg:grid-cols-7 gap-2.5 overflow-x-auto no-scrollbar -mx-1 px-1 lg:mx-0 lg:px-0">
                {communityGames.slice(0, 7).map((game) => (
                  <button
                    key={game.id}
                    onClick={() => navigate(`/game/${game.id}`)}
                    className="group flex flex-col gap-1.5 min-w-0 w-[96px] lg:w-auto shrink-0 text-left"
                  >
                    <Cover url={game.cover?.url} size="t_cover_big" name={game.name} seed={game.id} hover className="w-full rounded-[10px]" />
                    <span className="text-[11px] text-[var(--cp-text-dim)] truncate group-hover:text-[var(--cp-text)] transition">
                      {game.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* Your queue (accent tile) — desktop */}
          <div className="hidden md:flex lg:col-span-4 tile-accent p-[18px] flex-col justify-between gap-3.5">
            <div className="flex justify-between text-[13px]">
              <span>
                Your queue · {queueGames.length} {queueGames.length === 1 ? "game" : "games"}
              </span>
              <button onClick={() => navigate("/library")} className="hover:text-[var(--cp-accent-soft)] transition">
                View all →
              </button>
            </div>
            {queueGames.length > 0 ? (
              <>
                <div className="flex">
                  {queueGames.slice(0, 4).map((g) => (
                    <button key={g.game_id} onClick={() => navigate(`/game/${g.game_id}`)} className="-mr-3.5 transition-transform hover:-translate-y-1">
                      <Cover
                        url={g.game_cover_url}
                        name={g.game_name}
                        seed={g.game_id}
                        label={false}
                        className="w-[70px] rounded-[8px] border-2 border-[var(--cp-surf-2)] shadow-[0_8px_20px_rgba(0,0,0,.4)]"
                      />
                    </button>
                  ))}
                </div>
                {queueGames.length > 1 && (
                  <div className="flex items-center justify-between px-3.5 py-3 rounded-[12px] bg-[rgba(10,6,16,.5)]">
                    <span className="text-[13px]">Can't decide?</span>
                    <button onClick={pickRandom} className="text-[13px] font-semibold text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition">
                      Pick one for me →
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[13px] text-[var(--cp-text-dim)]">
                No games in your queue.{" "}
                <button onClick={() => navigate("/search")} className="text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition">
                  Search for games
                </button>
              </p>
            )}
          </div>
        </div>
      </div>

      {logOpen && hero && (
        <DiaryEntryModal
          initialGame={{ id: hero.game_id, name: hero.game_name, cover: hero.game_cover_url ? { url: hero.game_cover_url } : null }}
          initialStatus="Playing"
          onClose={() => setLogOpen(false)}
          onCreated={(entry) => setRecentDiary((prev) => [entry, ...prev].slice(0, 6))}
        />
      )}
    </div>
  )
}
