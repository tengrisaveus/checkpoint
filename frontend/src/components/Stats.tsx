import { STATUS_COLORS } from "../utils"

// Same order as the breakdown rows under the bar.
const SEGMENT_ORDER = ["Completed", "Playing", "Want to Play", "Dropped"]

/** Completion ring: conic-gradient track with a solid centre. */
export function Donut({
  percent,
  size = 84,
  ring = 8,
  textClassName = "text-[15px]",
}: {
  percent: number
  size?: number
  ring?: number
  textClassName?: string
}) {
  const p = Math.max(0, Math.min(100, Math.round(percent)))
  return (
    <div
      className="rounded-full flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(#22c55e 0 ${p}%, rgba(10,6,16,.55) ${p}% 100%)`,
      }}
      role="img"
      aria-label={`${p}% completed`}
    >
      <div
        className={`rounded-full bg-[var(--cp-surf-2)] flex items-center justify-center font-mono font-medium ${textClassName}`}
        style={{ width: size - ring * 2, height: size - ring * 2 }}
      >
        {p}%
      </div>
    </div>
  )
}

/** One status per segment, widths proportional to the library. */
export function StatusSegments({ byStatus, total }: { byStatus: Record<string, number>; total: number }) {
  return (
    <div className="flex h-[10px] gap-[3px] rounded-full overflow-hidden">
      {SEGMENT_ORDER.map((s) => {
        const c = byStatus[s] || 0
        if (!c || !total) return null
        return <div key={s} style={{ width: `${(c / total) * 100}%`, backgroundColor: STATUS_COLORS[s] }} />
      })}
    </div>
  )
}
