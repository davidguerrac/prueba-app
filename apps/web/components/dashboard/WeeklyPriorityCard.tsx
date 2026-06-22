import { Card } from './Card'

interface Priority {
  component: string
  action: string
  impact: 'high' | 'medium' | 'low'
  color: string
}

interface WeeklyPriorityProps {
  focus: string
  priorities: Priority[]
}

const IMPACT_LABEL: Record<Priority['impact'], string> = {
  high: 'Alto',
  medium: 'Medio',
  low: 'Bajo',
}

export function WeeklyPriorityCard({ focus, priorities }: WeeklyPriorityProps) {
  return (
    <Card title="Prioridad Semanal" accent="var(--color-brand-accent)">
      <p className="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
        ¿Qué debe mejorar Victor esta semana?
      </p>

      <div
        className="rounded-xl px-3 py-2 mb-4 inline-flex items-center gap-2"
        style={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)' }}
      >
        <span className="text-base">🎯</span>
        <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
          Foco: {focus}
        </span>
      </div>

      <div className="space-y-3">
        {priorities.map((p, i) => (
          <div
            key={i}
            className="rounded-xl p-3 flex gap-3 items-start"
            style={{ backgroundColor: 'var(--color-bg)' }}
          >
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 mt-0.5"
              style={{ backgroundColor: p.color }}
            >
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-semibold" style={{ color: p.color }}>
                  {p.component}
                </span>
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: p.impact === 'high' ? 'rgba(21,128,61,0.15)' : 'rgba(180,83,9,0.15)',
                    color: p.impact === 'high' ? 'var(--color-success)' : 'var(--color-warning)',
                  }}
                >
                  {IMPACT_LABEL[p.impact]}
                </span>
              </div>
              <p className="text-sm" style={{ color: 'var(--color-text)' }}>
                {p.action}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
