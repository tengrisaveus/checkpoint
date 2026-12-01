import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import api from "../api"
import { useAuth } from "../AuthContext"
import { GAME_STATUSES } from "../types"
import type { Game, LibraryEntry, DiaryEntry } from "../types"
import { getCoverUrl, getYear, STATUS_COLORS } from "../utils"
import Cover from "../components/Cover"
import Toast from "../components/Toast"
import { DetailSkeleton } from "../components/Skeleton"
import PlatformIcon from "../components/PlatformIcon"
import StoreLink from "../components/StoreLink"
import AddToList from "../components/AddToList"
import useTitle from "../hooks/useTitle"

const RAIL_LABEL =
  "text-[12px] uppercase tracking-[.06em] font-semibold text-[var(--cp-text-dim)]"
const RAIL_HINT = "text-[12px] text-[var(--cp-text-dimmer)]"

function titleSize(name: string) {
  if (name.length > 40) return "text-[38px] md:text-[56px] lg:text-[64px]"
  if (name.length > 22) return "text-[44px] md:text-[64px] lg:text-[76px]"
  return "text-[52px] md:text-[80px] lg:text-[96px]"
}

function getBackdropUrl(game: Game): string | null {
  const source = game.artworks?.[0] || game.screenshots?.[0]
  if (!source?.url) return null
  return `https:${source.url.replace("t_thumb", "t_1080p")}`
}

function formatSessionDate(iso: string): string {
  const [y, m, d] = iso.split("T")[0].split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })
}

export default function GameDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [game, setGame] = useState<Game | null>(null)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState("")
  const [rating, setRating] = useState<number | null>(null)
  const [review, setReview] = useState("")
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")
  const [existingEntry, setExistingEntry] = useState<LibraryEntry | null>(null)
  const [expandSummary, setExpandSummary] = useState(false)
  const [similarGames, setSimilarGames] = useState<Game[]>([])
  const [saving, setSaving] = useState(false)
  const [sessions, setSessions] = useState<DiaryEntry[]>([])
  const [listModalOpen, setListModalOpen] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [playedAt, setPlayedAt] = useState<string>(
    new Date().toISOString().split("T")[0]
  )

  useTitle(game?.name || "Loading...")

  useEffect(() => {
    api
      .get(`/games/${id}`)
      .then((res) => setGame(res.data))
      .catch(() => navigate("/"))
      .finally(() => setLoading(false))
  }, [id, navigate])

  useEffect(() => {
    if (!user) return
    api
      .get("/library")
      .then((res) => {
        const found = res.data.find(
          (e: LibraryEntry) => e.game_id === Number(id),
        )
        if (found) {
          setExistingEntry(found)
          setStatus(found.status)
          setRating(found.rating)
          setReview(found.review || "")
        }
      })
      .catch(() => {})
  }, [user, id])

  useEffect(() => {
    if (!user || !id) return
    api
      .get(`/diary?game_id=${id}`)
      .then((res) => setSessions(res.data))
      .catch(() => {})
  }, [user, id])

  useEffect(() => {
    if (!id) return
    api
      .get(`/games/${id}/similar`)
      .then((res) => setSimilarGames(res.data))
      .catch(() => {})
  }, [id])

  // Rating + review only persist when the entry is Completed. If the user
  // toggles to a non-Completed status, drop the in-memory values so the UI
  // matches what would be saved.
  useEffect(() => {
    if (status && status !== "Completed") {
      setRating(null)
      setReview("")
    }
  }, [status])

  // Reset the "Saved ✓" affordance whenever the user edits anything.
  useEffect(() => {
    setJustSaved(false)
  }, [status, rating, review])

  const willCreateDiaryEntry =
    (status === "Playing" || status === "Completed") &&
    (!existingEntry || existingEntry.status !== status)

  const handleSave = async () => {
    if (!status) {
      setError("Pick a status first")
      return
    }
    setSaving(true)
    const payloadRating = status === "Completed" ? rating : null
    const payloadReview = status === "Completed" ? review || null : null
    // Only send played_at when the save will trigger a diary entry — otherwise
    // the backend would ignore it anyway, but sending it would be misleading.
    const payloadPlayedAt = willCreateDiaryEntry ? playedAt : undefined
    try {
      if (existingEntry) {
        await api.put(`/library/${id}`, {
          status,
          rating: payloadRating,
          review: payloadReview,
          played_at: payloadPlayedAt,
        })
        setExistingEntry({
          ...existingEntry,
          status,
          rating: payloadRating,
          review: payloadReview,
        })
      } else {
        const res = await api.post("/library", {
          game_id: Number(id),
          status,
          rating: payloadRating,
          review: payloadReview,
          played_at: payloadPlayedAt,
        })
        setExistingEntry(res.data)
      }
      setJustSaved(true)
      api
        .get(`/diary?game_id=${id}`)
        .then((res) => setSessions(res.data))
        .catch(() => {})
      setSuccess(existingEntry ? "Updated" : "Added to library")
    } catch {
      setError("Something went wrong")
    } finally {
      setSaving(false)
    }
  }

  if (loading)
    return (
      <div className="min-h-screen px-[18px] md:px-8 pt-[96px] md:pt-[120px]">
        <div className="max-w-[1280px] mx-auto">
          <DetailSkeleton />
        </div>
      </div>
    )
  if (!game) return null

  const backdrop = getBackdropUrl(game)
  const storeLinks =
    game.websites?.filter((w) => [1, 13, 16, 17].includes(w.category)) || []
  const summaryLong = (game.summary?.length || 0) > 300
  const developer = game.involved_companies?.find((c) => c.company)?.company
    .name
  const statusColor = status ? STATUS_COLORS[status] : null
  const ratingUnlocked = status === "Completed"
  const recentSessions = sessions.slice(0, 3)
  const cover = getCoverUrl(game)
  const critic = game.aggregated_rating
  const criticStyle =
    critic == null
      ? null
      : critic >= 75
        ? { bg: "rgba(34,197,94,.15)", fg: "#4ade80", bd: "rgba(34,197,94,.3)" }
        : critic >= 50
          ? { bg: "rgba(234,179,8,.15)", fg: "#facc15", bd: "rgba(234,179,8,.3)" }
          : { bg: "rgba(239,68,68,.15)", fg: "#f87171", bd: "rgba(239,68,68,.3)" }

  const saveLabel = saving
    ? "Saving…"
    : justSaved
      ? "Saved ✓"
      : willCreateDiaryEntry
        ? "Save · creates diary entry"
        : "Save"

  return (
    <div className="relative min-h-screen bg-[var(--cp-bg)]">
      {success && (
        <Toast
          message={success}
          type="success"
          onClose={() => setSuccess("")}
        />
      )}
      {error && (
        <Toast message={error} type="error" onClose={() => setError("")} />
      )}

      {/* BACKDROP — the top bar floats over it */}
      <div className="absolute inset-x-0 top-0 h-[320px] md:h-[420px] overflow-hidden">
        {backdrop ? (
          <img src={backdrop} alt="" className="w-full h-full object-cover scale-105" />
        ) : (
          <div
            className="w-full h-full"
            style={{ background: "linear-gradient(200deg,#1e3a8a,#4c1d95 45%,#831843)" }}
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(0deg,#0a0610 0%,rgba(10,6,16,.75) 45%,rgba(10,6,16,.2) 100%)",
          }}
        />
      </div>

      <div className="relative max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-7 items-start px-3.5 md:px-8 pt-[96px] md:pt-[120px] pb-10">
        {/* LEFT: identity + content */}
        <div className="flex flex-col gap-6 md:gap-7 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="self-start px-1 md:px-0 text-[12px] font-semibold tracking-[.04em] text-white/60 hover:text-white transition"
          >
            ← BACK
          </button>

          <div className="flex flex-col md:flex-row gap-5 md:gap-7 md:items-end px-1 md:px-0">
            {cover ? (
              <img
                src={cover}
                alt={game.name}
                className="w-[140px] md:w-[200px] aspect-[3/4] object-cover rounded-[16px] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,.8)] shrink-0"
              />
            ) : (
              <div className="w-[140px] md:w-[200px] aspect-[3/4] rounded-[16px] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,.8)] shrink-0 flex items-center justify-center p-4 text-center cover-placeholder text-[20px] text-[var(--cp-text-dim)] bg-[linear-gradient(160deg,#2a1a5a,#5a1a3a)]">
                {game.name}
              </div>
            )}

            <div className="flex flex-col gap-3.5 md:pb-1.5 min-w-0">
              <span className="text-[13px] text-[var(--cp-text-soft)]">
                <span className="font-mono">{getYear(game.first_release_date) || "—"}</span>
                {developer && <> · {developer}</>}
              </span>
              <h1 className={`display leading-[.9] tracking-[-.035em] break-words ${titleSize(game.name)}`}>
                {game.name}
              </h1>
              <div className="flex items-center gap-2 flex-wrap">
                {game.genres?.slice(0, 4).map((g) => (
                  <span
                    key={g.name}
                    className="px-3 py-1.5 rounded-full text-[12px] font-medium text-[var(--cp-accent-soft)] bg-[rgba(233,78,194,.12)] border border-[rgba(233,78,194,.3)]"
                  >
                    {g.name}
                  </span>
                ))}
                {criticStyle && (
                  <>
                    {game.genres && game.genres.length > 0 && (
                      <span className="w-px h-5 bg-[rgba(236,230,245,.15)] mx-1.5" aria-hidden />
                    )}
                    <span className="flex items-center gap-2">
                      <span
                        className="w-10 h-10 rounded-[12px] flex items-center justify-center font-mono font-bold text-[14px] border"
                        style={{ background: criticStyle.bg, color: criticStyle.fg, borderColor: criticStyle.bd }}
                      >
                        {critic!.toFixed(0)}
                      </span>
                      <span className="text-[12px] font-semibold tracking-[.04em] text-[var(--cp-text-dim)]">CRITIC</span>
                    </span>
                  </>
                )}
                {game.platforms && (
                  <span className="flex gap-1.5 flex-wrap md:ml-2">
                    {game.platforms.slice(0, 4).map((p) => (
                      <PlatformIcon key={p.name} name={p.name} abbreviation={p.abbreviation} />
                    ))}
                  </span>
                )}
              </div>
            </div>
          </div>

          {game.summary && (
            <div className="tile p-4 md:p-5 flex flex-col gap-2.5">
              <p
                className={`text-[15px] leading-[1.65] text-[var(--cp-text-soft)] max-w-[70ch] [text-wrap:pretty] ${
                  !expandSummary && summaryLong ? "line-clamp-5" : ""
                }`}
              >
                {game.summary}
              </p>
              {summaryLong && (
                <button
                  onClick={() => setExpandSummary(!expandSummary)}
                  className="self-start text-[12px] font-medium text-[var(--cp-accent)] hover:text-[var(--cp-accent-soft)] transition"
                >
                  {expandSummary ? "Show less" : "Read more →"}
                </button>
              )}
            </div>
          )}

          {storeLinks.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {storeLinks.map((w, i) => (
                <StoreLink key={i} url={w.url} category={w.category} />
              ))}
            </div>
          )}

          {similarGames.length > 0 && (
            <div className="tile p-4 md:p-[18px] flex flex-col gap-3.5">
              <div className="flex justify-between text-[13px]">
                <span className="text-[var(--cp-text-dim)]">More like this</span>
                <Link
                  to={`/search?similar=${id}`}
                  className="text-[12px] text-[var(--cp-text-dim)] hover:text-[var(--cp-accent)] transition"
                >
                  See all →
                </Link>
              </div>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-2.5 md:gap-3">
                {similarGames.slice(0, 5).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => navigate(`/game/${g.id}`)}
                    className="group flex flex-col gap-1.5 min-w-0 text-left"
                  >
                    <Cover
                      url={g.cover?.url}
                      size="t_cover_big"
                      name={g.name}
                      seed={g.id}
                      hover
                      className="w-full rounded-[12px]"
                      labelClassName="text-[12px]"
                    />
                    <span className="text-[12px] text-[var(--cp-text-dim)] truncate group-hover:text-[var(--cp-text)] transition">
                      {g.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: track rail */}
        <aside className="lg:mt-14 rounded-[22px] overflow-hidden border border-[rgba(236,230,245,.10)] shadow-[0_30px_60px_rgba(0,0,0,.45)] backdrop-blur-[24px] bg-[var(--cp-glass-strong)]">
          {!user ? (
            <div className="p-6 text-center flex flex-col gap-4">
              <div className="font-display text-[22px]">Sign in to track</div>
              <button onClick={() => navigate("/login")} className="btn-primary h-[46px] text-[14px] font-semibold">
                Sign in
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 px-[18px] py-3.5 border-b border-[var(--cp-hairline)] min-h-11">
                {status && statusColor ? (
                  <>
                    <span className="w-2 h-2 rounded-full" style={{ background: statusColor }} />
                    <span
                      className="text-[12px] uppercase tracking-[.06em] font-semibold"
                      style={{ color: statusColor }}
                    >
                      {status}
                    </span>
                  </>
                ) : (
                  <span className={RAIL_LABEL}>Track</span>
                )}
              </div>

              <div className="p-[18px] flex flex-col gap-5">
                <div className="grid grid-cols-2 gap-2">
                  {GAME_STATUSES.map((s) => {
                    const active = status === s
                    const color = STATUS_COLORS[s]
                    return (
                      <button
                        key={s}
                        onClick={() => setStatus(s)}
                        aria-pressed={active}
                        className="flex items-center gap-2 px-3 py-[11px] rounded-[12px] text-[12.5px] text-left border transition hover:brightness-125"
                        style={{
                          background: active ? `${color}1f` : "rgba(10,6,16,.35)",
                          borderColor: active ? color : "var(--cp-hairline)",
                          color: active ? color : "var(--cp-text-dim)",
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />
                        <span className="truncate">{s}</span>
                      </button>
                    )
                  })}
                </div>

                {/* SCORE — gated on Completed */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex justify-between">
                    <span className={RAIL_LABEL}>Score</span>
                    {ratingUnlocked && rating ? (
                      <span className="font-mono text-[12px] text-[var(--cp-star)]">{rating} / 10</span>
                    ) : null}
                  </div>
                  <div
                    className={`grid grid-cols-10 gap-1 ${ratingUnlocked ? "" : "opacity-40 pointer-events-none select-none"}`}
                    aria-hidden={!ratingUnlocked}
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                      const active = ratingUnlocked && rating !== null && n <= rating
                      return (
                        <button
                          key={n}
                          disabled={!ratingUnlocked}
                          onClick={() => setRating(rating === n ? null : n)}
                          className="aspect-square rounded-[8px] font-mono font-semibold text-[12px] flex items-center justify-center border transition"
                          style={{
                            background: active ? "var(--cp-star)" : "transparent",
                            color: active ? "var(--cp-bg)" : "var(--cp-text-dimmer)",
                            borderColor: active ? "var(--cp-star)" : "rgba(236,230,245,.10)",
                          }}
                        >
                          {n}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* REVIEW — gated on Completed */}
                {ratingUnlocked && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between">
                      <span className={RAIL_LABEL}>Review</span>
                      <span className={RAIL_HINT}>optional</span>
                    </div>
                    <textarea
                      value={review}
                      onChange={(e) => setReview(e.target.value)}
                      rows={3}
                      maxLength={2000}
                      className="field min-h-[72px] px-3 py-2.5 font-display italic text-[15px] leading-[1.5] text-[var(--cp-text-soft)] resize-none"
                    />
                  </div>
                )}

                {/* PLAYED ON — only relevant when this save will create a diary entry */}
                {willCreateDiaryEntry && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between">
                      <span className={RAIL_LABEL}>Played on</span>
                      <span className={RAIL_HINT}>defaults to today</span>
                    </div>
                    <input
                      type="date"
                      value={playedAt}
                      max={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setPlayedAt(e.target.value)}
                      onKeyDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        try {
                          (e.currentTarget as HTMLInputElement).showPicker?.()
                        } catch {
                          // showPicker can throw if not triggered by a user gesture
                        }
                      }}
                      className="field w-full px-3 py-2 text-sm cursor-pointer [color-scheme:dark]"
                    />
                  </div>
                )}

                <button
                  onClick={handleSave}
                  disabled={!status || saving}
                  className="btn-primary h-[46px] text-[14px] font-semibold"
                >
                  {saveLabel}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setListModalOpen((v) => !v)}
                    aria-expanded={listModalOpen}
                    className="h-10 rounded-full border border-[rgba(236,230,245,.12)] text-[12.5px] text-[var(--cp-text-dim)] hover:text-[var(--cp-text)] hover:border-[rgba(236,230,245,.25)] transition"
                  >
                    + Add to list
                  </button>
                  <button
                    onClick={() => {
                      const url = window.location.href
                      if (navigator.share) {
                        navigator.share({ title: game.name, url }).catch(() => {})
                      } else {
                        navigator.clipboard?.writeText(url)
                        setSuccess("Link copied")
                      }
                    }}
                    className="h-10 rounded-full border border-[rgba(236,230,245,.12)] text-[12.5px] text-[var(--cp-text-dim)] hover:text-[var(--cp-text)] hover:border-[rgba(236,230,245,.25)] transition"
                  >
                    Share
                  </button>
                </div>

                {listModalOpen && <AddToList gameId={Number(id)} />}
              </div>

              {/* SESSIONS — read-only history; entries are auto-created on save */}
              {status && (
                <div className="border-t border-[var(--cp-hairline)] px-[18px] py-4 flex flex-col gap-2.5">
                  <span className={RAIL_LABEL}>
                    Sessions{" "}
                    {sessions.length > 0 && (
                      <span className="font-mono text-[var(--cp-text-dimmer)] normal-case tracking-normal">{sessions.length}</span>
                    )}
                  </span>
                  {sessions.length > 0 ? (
                    recentSessions.map((s) => (
                      <div key={s.id} className="flex items-center gap-2.5 text-[12.5px]">
                        <span className="w-14 font-mono text-[12px] text-[var(--cp-text-dimmer)] shrink-0">
                          {formatSessionDate(s.played_at)}
                        </span>
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ background: STATUS_COLORS[s.status] || "var(--cp-text-dimmer)" }}
                          aria-hidden
                        />
                        <span className="text-[var(--cp-text-dim)] truncate">{s.status}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[12px] text-[var(--cp-text-dimmer)] leading-relaxed">
                      Sessions appear automatically when you mark this game as Playing or Completed.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
