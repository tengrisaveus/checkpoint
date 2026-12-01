import type { CSSProperties, ReactNode } from "react"
import { coverSrc, fallbackGradient } from "../utils"

interface CoverProps {
  /** Stored IGDB url (protocol-relative or absolute). */
  url: string | null | undefined
  name: string
  /** Seeds the placeholder gradient when there is no image. */
  seed: number
  /** Sizing + radius, e.g. "w-11 rounded-[6px]". Aspect is 3/4 unless overridden. */
  className?: string
  /** Show the game name inside the placeholder. */
  label?: boolean
  labelClassName?: string
  /** Scale + pink glow when the parent `.group` is hovered. */
  hover?: boolean
  size?: string
  style?: CSSProperties
  children?: ReactNode
}

export default function Cover({
  url,
  name,
  seed,
  className = "",
  label = true,
  labelClassName = "text-[11px]",
  hover = false,
  size,
  style,
  children,
}: CoverProps) {
  const src = coverSrc(url, size)
  return (
    <div
      className={`relative overflow-hidden aspect-[3/4] shrink-0 ${hover ? "cover-hover" : ""} ${className}`}
      style={{ background: src ? "var(--cp-surf-2)" : fallbackGradient(seed), ...style }}
    >
      {src ? (
        <img src={src} alt={name} loading="lazy" className="w-full h-full object-cover" />
      ) : (
        label && (
          <div
            className={`absolute inset-0 flex items-center justify-center p-2 text-center cover-placeholder text-[var(--cp-text-dim)] leading-tight ${labelClassName}`}
          >
            {name}
          </div>
        )
      )}
      {children}
    </div>
  )
}
