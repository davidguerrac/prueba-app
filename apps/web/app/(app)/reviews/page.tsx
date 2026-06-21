import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Revisión semanal' }

export const revalidate = 300 // 5 minutes

export default function ReviewsPage() {
  return (
    <div className="px-4 pt-6 pb-4">
      <h1 className="text-2xl font-bold">Revisión semanal</h1>
      <p className="mt-2 text-[var(--color-text-muted)] text-sm">
        Próximamente en Sprint 4.
      </p>
    </div>
  )
}
