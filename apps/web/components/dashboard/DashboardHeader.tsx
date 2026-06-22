interface DashboardHeaderProps {
  name: string
  iri: number
  iriTrend: number
}

export function DashboardHeader({ name, iri, iriTrend }: DashboardHeaderProps) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const hour = now.getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'

  const trendPositive = iriTrend >= 0

  return (
    <div className="px-4 pt-6 pb-2">
      <p className="text-sm capitalize" style={{ color: 'var(--color-text-muted)' }}>
        {dateStr}
      </p>
      <h1 className="text-2xl font-bold mt-0.5" style={{ color: 'var(--color-text)' }}>
        {greeting}, {name}
      </h1>

      {/* IRI badge */}
      <div className="mt-3 flex items-center gap-3">
        <div
          className="flex items-center gap-2 rounded-xl px-4 py-2"
          style={{ backgroundColor: 'var(--color-brand-primary)' }}
        >
          <span className="text-white text-sm font-medium">IRI</span>
          <span className="text-white text-2xl font-bold">{iri}</span>
          <span
            className="text-sm font-semibold px-1.5 py-0.5 rounded-lg"
            style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: 'white',
            }}
          >
            {trendPositive ? '+' : ''}{iriTrend}
          </span>
        </div>
        <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
          vs semana anterior
        </span>
      </div>
    </div>
  )
}
