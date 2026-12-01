import { GAME_STATUSES } from "../types"
import { STATUS_LABEL, statusColor } from "../utils"

/** Pill status chip. Passing `onChange` overlays an invisible native select. */
export default function StatusChip({
  status,
  onChange,
  size = "md",
}: {
  status: string
  onChange?: (next: string) => void
  size?: "sm" | "md"
}) {
  const color = statusColor(status)
  const label = STATUS_LABEL[status] || status
  return (
    <div className="relative inline-flex">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border uppercase font-semibold whitespace-nowrap ${
          size === "sm" ? "px-2.5 py-[3px] text-[10.5px] tracking-[.04em]" : "px-2.5 py-1 text-[11px] tracking-[.05em]"
        }`}
        style={{ backgroundColor: `${color}1a`, borderColor: `${color}40`, color }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </span>
      {onChange && (
        <select
          value={status}
          onChange={(e) => onChange(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 opacity-0 cursor-pointer"
          aria-label="Change status"
        >
          {GAME_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
