interface StoreLinkProps {
  url: string
  category: number
}

const STORE_INFO: Record<number, { name: string }> = {
  1: { name: "Official" },
  13: { name: "Steam" },
  16: { name: "Epic" },
  17: { name: "GOG" },
}

export default function StoreLink({ url, category }: StoreLinkProps) {
  const store = STORE_INFO[category]
  if (!store) return null

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="glass backdrop-blur-none inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-full text-[12.5px] text-[var(--cp-text-soft)] hover:text-[var(--cp-text)] hover:border-[rgba(233,78,194,.4)] transition"
    >
      {store.name} ↗
    </a>
  )
}
