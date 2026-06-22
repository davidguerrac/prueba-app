'use client'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Card } from './Card'

interface HistoryPoint { date: string; weight: number; bodyFat: number }

interface BodyCompositionProps {
  weight: number
  bodyFat: number
  waist: number
  weightTrend: number
  bodyFatTrend: number
  waistTrend: number
  history: HistoryPoint[]
}

function TrendBadge({ value, unit }: { value: number; unit: string }) {
  const positive = value > 0
  // For weight/body fat, negative = good; for waist, negative = good
  const isGood = value <= 0
  return (
    <span
      className="text-xs font-medium"
      style={{ color: isGood ? 'var(--color-success)' : 'var(--color-critical)' }}
    >
      {positive ? '+' : ''}{value}{unit}
    </span>
  )
}

function StatItem({
  label, value, unit, trend, trendUnit,
}: {
  label: string; value: number; unit: string; trend: number; trendUnit: string
}) {
  return (
    <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--color-bg)' }}>
      <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>{label}</p>
      <p className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
        {value}<span className="text-xs font-normal ml-0.5" style={{ color: 'var(--color-text-muted)' }}>{unit}</span>
      </p>
      <TrendBadge value={trend} unit={trendUnit} />
    </div>
  )
}

export function BodyCompositionCard({
  weight, bodyFat, waist, weightTrend, bodyFatTrend, waistTrend, history,
}: BodyCompositionProps) {
  const tickIndices = new Set([0, 9, 19, 29])

  return (
    <Card title="Composición Corporal" accent="var(--color-data-composition)">
      <div className="grid grid-cols-3 gap-2 mb-4">
        <StatItem label="Peso" value={weight} unit="kg" trend={weightTrend} trendUnit="kg" />
        <StatItem label="Grasa" value={bodyFat} unit="%" trend={bodyFatTrend} trendUnit="%" />
        <StatItem label="Cintura" value={waist} unit="cm" trend={waistTrend} trendUnit="cm" />
      </div>

      {/* Weight trend chart */}
      <div className="h-24 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history} margin={{ top: 4, right: 4, left: -32, bottom: 0 }}>
            <defs>
              <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="var(--color-data-composition)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-data-composition)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
              tickLine={false}
              axisLine={false}
              interval={0}
              tickFormatter={(_, i) => (tickIndices.has(i) ? history[i]?.date ?? '' : '')}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-subtle)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                fontSize: 12,
                color: 'var(--color-text)',
              }}
              formatter={(v: number) => [`${v} kg`, 'Peso']}
              labelStyle={{ color: 'var(--color-text-muted)' }}
            />
            <Area
              type="monotone"
              dataKey="weight"
              stroke="var(--color-data-composition)"
              strokeWidth={2}
              fill="url(#weightGrad)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
