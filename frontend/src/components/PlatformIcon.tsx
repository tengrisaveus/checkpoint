interface PlatformIconProps {
  name: string
  abbreviation?: string
}

/** Mono platform tag ("PC", "PS5"…) in the glass pill style. */
export default function PlatformIcon({ name, abbreviation }: PlatformIconProps) {
  const label = abbreviation || (name.includes("PC") ? "PC" : name)
  return (
    <span
      title={name}
      className="px-[9px] py-[5px] rounded-[8px] font-mono font-medium text-[11px] text-[var(--cp-text-dim)] bg-[rgba(30,20,48,.6)] border border-[var(--cp-hairline)] whitespace-nowrap"
    >
      {label}
    </span>
  )
}
