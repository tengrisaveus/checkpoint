import { useEffect, useRef, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "./AuthContext"
import { useCommandPalette } from "./CommandPaletteContext"
import { isMac } from "./utils"

const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/browse", label: "Browse" },
  { to: "/library", label: "Library" },
  { to: "/diary", label: "Diary" },
  { to: "/lists", label: "Lists" },
]

const TAB_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/browse", label: "Browse" },
  { to: "/library", label: "Library" },
  { to: "/diary", label: "Diary" },
  { to: "/profile", label: "Me" },
]

function isActive(pathname: string, to: string) {
  return to === "/" ? pathname === "/" : pathname.startsWith(to)
}

function AvatarMenu({ size, onProfile }: { size: number; onProfile: boolean }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  if (!user) return null
  const go = (to: string) => {
    setOpen(false)
    navigate(to)
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="rounded-full flex items-center justify-center font-semibold text-white transition hover:brightness-110"
        style={{
          width: size,
          height: size,
          fontSize: size > 36 ? 14 : 13,
          background: "linear-gradient(160deg,#e94ec2,#8b5cf6)",
          boxShadow: onProfile ? "0 0 0 2px #0a0610, 0 0 0 3px #e94ec2" : undefined,
        }}
      >
        {user.username[0]?.toUpperCase()}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-48 p-1.5 rounded-2xl glass shadow-[0_20px_40px_rgba(0,0,0,.5)]"
          style={{ background: "rgba(20,11,31,.92)" }}
        >
          <div className="px-3 py-2 text-[12px] text-[var(--cp-text-dimmer)] truncate">
            @{user.username}
          </div>
          {[
            { to: "/profile", label: "Profile" },
            { to: "/lists", label: "Lists" },
          ].map((item) => (
            <button
              key={item.to}
              role="menuitem"
              onClick={() => go(item.to)}
              className="w-full text-left px-3 py-2 rounded-xl text-[13px] text-[var(--cp-text)] hover:bg-[rgba(236,230,245,.08)] transition"
            >
              {item.label}
            </button>
          ))}
          <div className="my-1 h-px bg-[var(--cp-hairline)]" />
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              logout()
              navigate("/")
            }}
            className="w-full text-left px-3 py-2 rounded-xl text-[13px] text-[var(--cp-text-dim)] hover:text-[var(--cp-text)] hover:bg-[rgba(236,230,245,.08)] transition"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

export default function Navbar() {
  const { user, loading } = useAuth()
  const { open: openPalette } = useCommandPalette()
  const { pathname } = useLocation()

  // On game pages the bar floats over the artwork backdrop.
  const overBackdrop = pathname.startsWith("/game/")
  const pillStyle = overBackdrop
    ? { background: "rgba(10,6,16,.45)", borderColor: "rgba(236,230,245,.10)" }
    : undefined
  const idleText = overBackdrop ? "text-[var(--cp-text-soft)]" : "text-[var(--cp-text-dim)]"

  return (
    <>
      <nav
        className={`${overBackdrop ? "absolute inset-x-0 top-0" : "relative"} z-30`}
        aria-label="Main"
      >
        {/* Desktop */}
        <div className="hidden md:flex items-center justify-between gap-4 max-w-[1280px] mx-auto px-8 py-4">
          <Link to="/" className="flex items-center shrink-0">
            <img src="/checkpoint-logo-navbar.png" alt="Checkpoint" className="h-7" />
          </Link>

          <div className="segmented" style={pillStyle}>
            {user ? (
              NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive(pathname, item.to) ? "page" : undefined}
                  className={`px-3.5 py-[7px] text-[13px] ${isActive(pathname, item.to) ? "" : idleText}`}
                >
                  {item.label}
                </Link>
              ))
            ) : (
              <>
                <Link
                  to="/browse"
                  aria-current={isActive(pathname, "/browse") ? "page" : undefined}
                  className={`px-3.5 py-[7px] text-[13px] ${isActive(pathname, "/browse") ? "" : idleText}`}
                >
                  Browse
                </Link>
                <button onClick={openPalette} className={`px-3.5 py-[7px] text-[13px] ${idleText}`}>
                  ⌕ Search
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {loading ? null : user ? (
              <>
                <button
                  onClick={openPalette}
                  className={`glass flex items-center gap-2.5 rounded-full py-2 pl-3.5 pr-2.5 text-[13px] ${idleText} hover:text-[var(--cp-text)] transition lg:w-[220px]`}
                  style={pillStyle}
                  aria-label="Search games"
                >
                  <span aria-hidden>⌕</span>
                  <span className="flex-1 text-left hidden lg:inline">Search games…</span>
                  <span className="font-mono font-medium text-[11px] px-1.5 py-0.5 rounded-[4px] bg-[rgba(236,230,245,.08)]">
                    {isMac ? "⌘K" : "Ctrl K"}
                  </span>
                </button>
                <AvatarMenu size={34} onProfile={pathname.startsWith("/profile")} />
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`px-3.5 py-2 text-[13px] ${idleText} hover:text-[var(--cp-text)] transition`}
                >
                  Login
                </Link>
                <Link to="/register" className="btn-primary px-4 py-[9px] text-[13px]">
                  Create an account
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile header */}
        <div className="flex md:hidden items-center justify-between px-[18px] pt-[18px] pb-2">
          <Link to="/" className="flex items-center shrink-0">
            <img src="/checkpoint-logo-navbar.png" alt="Checkpoint" className="h-6" />
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={openPalette}
              aria-label="Search games"
              className={`glass w-11 h-11 rounded-full flex items-center justify-center ${idleText}`}
              style={pillStyle}
            >
              ⌕
            </button>
            {loading ? null : user ? (
              <AvatarMenu size={44} onProfile={pathname.startsWith("/profile")} />
            ) : (
              <Link to="/login" className="btn-primary h-11 px-4 text-[13px]">
                Login
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Mobile floating tab bar */}
      {user && (
        <nav
          aria-label="Tabs"
          className="md:hidden fixed left-3.5 right-3.5 bottom-[18px] z-40 grid grid-cols-5 p-1.5 rounded-full border border-[rgba(236,230,245,.10)] shadow-[0_12px_30px_rgba(0,0,0,.5)] backdrop-blur-[20px]"
          style={{ background: "rgba(30,20,48,.7)" }}
        >
          {TAB_ITEMS.map((item) => {
            const active = isActive(pathname, item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`h-11 rounded-full flex items-center justify-center text-[12px] transition ${
                  active ? "bg-[rgba(236,230,245,.10)] text-[var(--cp-text)]" : "text-[var(--cp-text-dim)]"
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      )}
    </>
  )
}
