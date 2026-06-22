import { Card } from './Card'

interface StrengthLift { lift: string; current: number; previous: number; unit: string }

interface TrainingProps {
  weeklyWorkouts: { completed: number; target: number }
  weeklyRunning: { km: number; targetKm: number }
  footballSessions: { completed: number; target: number }
  strengthProgress: StrengthLift[]
}

function WorkoutDots({ completed, target }: { completed: number; target: number }) {
  return (
    <div className="flex gap-1 mt-1">
      {Array.from({ length: target }).map((_, i) => (
        <span
          key={i}
          className="w-3 h-3 rounded-full"
          style={{
            backgroundColor: i < completed ? 'var(--color-data-strength)' : 'var(--color-border)',
          }}
        />
      ))}
    </div>
  )
}

export function TrainingCard({ weeklyWorkouts, weeklyRunning, footballSessions, strengthProgress }: TrainingProps) {
  const runPct = Math.round((weeklyRunning.km / weeklyRunning.targetKm) * 100)

  return (
    <Card title="Entrenamiento" accent="var(--color-data-strength)">
      {/* Weekly summary grid */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {/* Workouts */}
        <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--color-bg)' }}>
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>Sesiones</p>
          <p className="text-xl font-bold" style={{ color: 'var(--color-data-strength)' }}>
            {weeklyWorkouts.completed}
            <span className="text-xs font-normal" style={{ color: 'var(--color-text-muted)' }}>
              /{weeklyWorkouts.target}
            </span>
          </p>
          <WorkoutDots completed={weeklyWorkouts.completed} target={weeklyWorkouts.target} />
        </div>

        {/* Running */}
        <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--color-bg)' }}>
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>Running</p>
          <p className="text-xl font-bold" style={{ color: 'var(--color-data-cardio)' }}>
            {weeklyRunning.km}
            <span className="text-xs font-normal" style={{ color: 'var(--color-text-muted)' }}>km</span>
          </p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            meta {weeklyRunning.targetKm} km · {runPct}%
          </p>
        </div>

        {/* Football */}
        <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--color-bg)' }}>
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>Fútbol</p>
          <p className="text-xl font-bold" style={{ color: 'var(--color-data-habits)' }}>
            {footballSessions.completed}
            <span className="text-xs font-normal" style={{ color: 'var(--color-text-muted)' }}>
              /{footballSessions.target}
            </span>
          </p>
          <WorkoutDots completed={footballSessions.completed} target={footballSessions.target} />
        </div>
      </div>

      {/* Strength progress */}
      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
        Progreso de fuerza
      </p>
      <div className="space-y-2">
        {strengthProgress.map((lift) => {
          const delta = lift.current - lift.previous
          return (
            <div key={lift.lift} className="flex items-center justify-between">
              <span className="text-sm" style={{ color: 'var(--color-text)' }}>{lift.lift}</span>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
                  {lift.current} {lift.unit}
                </span>
                <span
                  className="text-xs font-medium"
                  style={{ color: delta > 0 ? 'var(--color-success)' : delta < 0 ? 'var(--color-critical)' : 'var(--color-text-muted)' }}
                >
                  {delta > 0 ? '+' : ''}{delta}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
