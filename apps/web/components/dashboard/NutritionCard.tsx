import { Card, ProgressBar } from './Card'

interface Macro { target: number; consumed: number }

interface NutritionProps {
  calories: Macro
  protein: Macro
  carbs: Macro
  fat: Macro
}

export function NutritionCard({ calories, protein, carbs, fat }: NutritionProps) {
  const calPct = Math.round((calories.consumed / calories.target) * 100)

  return (
    <Card title="Nutrición" accent="var(--color-data-habits)">
      {/* Calorie headline */}
      <div className="flex items-end justify-between mb-4">
        <div>
          <p className="text-3xl font-bold" style={{ color: 'var(--color-text)' }}>
            {calories.consumed}
            <span className="text-base font-normal ml-1" style={{ color: 'var(--color-text-muted)' }}>
              / {calories.target} kcal
            </span>
          </p>
          <div className="mt-1.5 h-2 rounded-full w-48 max-w-full" style={{ backgroundColor: 'var(--color-border)' }}>
            <div
              className="h-2 rounded-full"
              style={{
                width: `${Math.min(100, calPct)}%`,
                backgroundColor: calPct > 100 ? 'var(--color-critical)' : 'var(--color-data-habits)',
              }}
            />
          </div>
        </div>
        <span
          className="text-xl font-bold"
          style={{ color: calPct >= 90 ? 'var(--color-success)' : 'var(--color-text-muted)' }}
        >
          {calPct}%
        </span>
      </div>

      {/* Macros */}
      <div className="space-y-3">
        <ProgressBar
          label="Proteína"
          value={protein.consumed}
          max={protein.target}
          unit="g"
          color="var(--color-data-strength)"
        />
        <ProgressBar
          label="Carbohidratos"
          value={carbs.consumed}
          max={carbs.target}
          unit="g"
          color="var(--color-data-cardio)"
        />
        <ProgressBar
          label="Grasa"
          value={fat.consumed}
          max={fat.target}
          unit="g"
          color="var(--color-data-composition)"
        />
      </div>
    </Card>
  )
}
