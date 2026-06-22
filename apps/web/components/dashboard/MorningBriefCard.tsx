import { Card } from './Card'

interface MorningBriefProps {
  recoveryScore: number
  sleepDuration: string
  priority: string
  decision: string
}

export function MorningBriefCard({ recoveryScore, sleepDuration, priority, decision }: MorningBriefProps) {
  const recoveryColor =
    recoveryScore >= 80 ? 'var(--color-success)' :
    recoveryScore >= 60 ? 'var(--color-warning)' :
    'var(--color-critical)'

  return (
    <Card title="Morning Brief" accent="var(--color-brand-primary)">
      {/* Quick stats row */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div
          className="rounded-xl p-3"
          style={{ backgroundColor: 'var(--color-bg)' }}
        >
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>
            Recuperación
          </p>
          <p className="text-2xl font-bold" style={{ color: recoveryColor }}>
            {recoveryScore}
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>/ 100</p>
        </div>
        <div
          className="rounded-xl p-3"
          style={{ backgroundColor: 'var(--color-bg)' }}
        >
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>
            Sueño
          </p>
          <p className="text-2xl font-bold" style={{ color: 'var(--color-data-recovery)' }}>
            {sleepDuration}
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>esta noche</p>
        </div>
      </div>

      {/* Priority */}
      <div
        className="rounded-xl p-3 mb-3 border-l-4"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderLeftColor: 'var(--color-brand-accent)',
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--color-brand-accent)' }}>
          Prioridad del día
        </p>
        <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
          {priority}
        </p>
      </div>

      {/* Decision */}
      <div
        className="rounded-xl p-3 border-l-4"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderLeftColor: 'var(--color-success)',
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--color-success)' }}>
          Decisión recomendada
        </p>
        <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
          {decision}
        </p>
      </div>
    </Card>
  )
}
