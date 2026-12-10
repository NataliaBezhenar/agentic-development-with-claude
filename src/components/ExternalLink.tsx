import type { ReactNode } from 'react'

interface ExternalLinkProps {
  href: string
  /** Accessible name; the visible text can be shorter. */
  label: string
  children: ReactNode
}

/** A small pill link that opens in a new tab, used over image previews. */
export function ExternalLink({ href, label, children }: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} (opens in a new tab)`}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 shadow-sm transition-colors hover:bg-amber-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    >
      {children}
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 3h4v4M13 3 7 9M11 9.5V13H3V5h3.5" />
      </svg>
    </a>
  )
}
