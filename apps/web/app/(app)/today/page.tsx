import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Hoy' }

// Revalidate on every request — Morning Brief must always be fresh
export const revalidate = 0

export default function TodayPage() {
  return (
    <div className="px-4 pt-6 pb-4">
      <h1 className="text-2xl font-bold">Buenos días</h1>
      <p className="mt-2 text-[var(--color-text-muted)] text-sm">
        Tu resumen de rendimiento del día está siendo preparado.
      </p>
      {/* Morning Brief UI components are added in Sprint 4 */}
    </div>
  )
}
