import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'AI Coach' }

export default function CoachPage() {
  return (
    <div className="px-4 pt-6 pb-4">
      <h1 className="text-2xl font-bold">AI Coach</h1>
      <p className="mt-2 text-[var(--color-text-muted)] text-sm">
        Próximamente en Sprint 5.
      </p>
    </div>
  )
}
