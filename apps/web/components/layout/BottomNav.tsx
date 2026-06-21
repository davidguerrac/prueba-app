'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  {
    href: '/today',
    label: 'Hoy',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3 12L12 3L21 12V20C21 20.55 20.55 21 20 21H15V16H9V21H4C3.45 21 3 20.55 3 20V12Z"
          stroke="currentColor"
          strokeWidth={active ? 2.5 : 2}
          fill={active ? 'currentColor' : 'none'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: '/coach',
    label: 'Coach',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth={active ? 2.5 : 2}
          fill={active ? 'currentColor' : 'none'}
        />
        <path
          d="M9 10C9 8.34 10.34 7 12 7C13.66 7 15 8.34 15 10C15 11.66 12 13 12 13"
          stroke={active ? 'white' : 'currentColor'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="16" r="1" fill={active ? 'white' : 'currentColor'} />
      </svg>
    ),
  },
  {
    href: '/reviews',
    label: 'Revisión',
    icon: (active: boolean) => (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect
          x="3"
          y="4"
          width="18"
          height="17"
          rx="2"
          stroke="currentColor"
          strokeWidth={active ? 2.5 : 2}
          fill={active ? 'currentColor' : 'none'}
        />
        <path
          d="M7 8H17M7 12H13"
          stroke={active ? 'white' : 'currentColor'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="3" cy="4" r="0" />
      </svg>
    ),
  },
] as const

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 safe-bottom border-t border-[var(--color-border)] bg-[var(--color-bg)]"
      aria-label="Navegación principal"
    >
      <ul className="flex">
        {NAV_ITEMS.map(({ href, label, icon }) => {
          const active = pathname.startsWith(href)
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center gap-1 py-3 transition-colors"
                style={{ color: active ? 'var(--color-brand-primary)' : 'var(--color-text-muted)' }}
              >
                {icon(active)}
                <span className="text-[11px] font-medium leading-none">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
