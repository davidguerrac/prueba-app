import Link from 'next/link'

export function CoachAccessButton() {
  return (
    <Link
      href="/coach"
      className="flex items-center justify-center gap-3 w-full rounded-2xl py-4 font-semibold text-white transition-opacity active:opacity-80"
      style={{ backgroundColor: 'var(--color-brand-primary)' }}
    >
      <span className="text-xl">🤖</span>
      <span className="text-base">Preguntar a AthleteOS</span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="w-4 h-4 opacity-70"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  )
}
