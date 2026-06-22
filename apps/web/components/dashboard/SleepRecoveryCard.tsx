'use client'

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { Card } from './Card'

interface SleepPoint { date: string; hours: number; recovery: number }

interface SleepRecoveryProps {
  avgSleep: string
  recoveryScore: number
  restingHeartRate: number
  hrvTrend: number
  history: SleepPoint[]
}

export function SleepRecoveryCard({
  avgSleep, recoveryScore, restingHeartRate, hrvTrend, history,
}: SleepRecoveryProps) {
  const recoveryColor =
    recoveryScore >= 80 ? 'var(--color-success)' :
    recoveryScore >= 60 ? 'var(--color-warning)' :
    'var(--color-critical)'

  return (
    <Card title="Sueño y Recuperación" accent="var(--color-data-recovery)">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--color-bg)' }}>
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>Sueño</p>
          <p className="text-base font-bold" style={{ color: 'var(--color-data-recovery)' }}>
            {avgSleep}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>prom. semanal</p>
        </div>
        <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--color-bg)' }}>
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>Recuperación</p>
          <p className="text-2xl font-bold" style={{ color: recoveryColor }}>
            {recoveryScore}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>/ 100</p>
        </div>
        <div className="rounded-xl p-3 text-center" style={{ backgroundColor: 'var(--color-bg)' }}>
          <p className="text-xs mb-1" style={{ color: 'var(--color-text-muted)' }}>FC reposo</p>
          <p className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
            {restingHeartRate}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>bpm</p>
        </div>
      </div>

      {/* 7-day chart */}
      <div className="h-28 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={history} margin={{ top: 4, right: 4, left: -32, bottom: 0 }}>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="hours"
              domain={[4, 10]}
              tick={{ fontSize: 10, fill: 'var(--color-text-muted)' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              yAxisId="recovery"
              orientation="right"
              domain={[0, 100]}
              hide
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-subtle)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                fontSize: 12,
                color: 'var(--color-text)',
              }}
              labelStyle={{ color: 'var(--color-text-muted)' }}
            />
            <Bar
              yAxisId="hours"
              dataKey="hours"
              name="Sueño (h)"
              fill="var(--color-data-recovery)"
              opacity={0.4}
              radius={[3, 3, 0, 0]}
            />
            <Line
              yAxisId="recovery"
              type="monotone"
              dataKey="recovery"
              name="Recuperación"
              stroke="var(--color-success)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--color-success)' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
