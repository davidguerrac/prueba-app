'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { Card } from './Card'
import type { mockIriComponents } from '@/lib/mock/dashboard'

interface IriHistoryPoint { date: string; iri: number }

interface IriOverviewProps {
  current: number
  previousWeek: number
  trend: number
  history: IriHistoryPoint[]
  components: typeof mockIriComponents
}

export function IriOverviewCard({ current, previousWeek, trend, history, components }: IriOverviewProps) {
  const trendPositive = trend >= 0
  // Show only every 5th label to avoid crowding
  const tickIndices = new Set([0, 6, 13, 20, 27, history.length - 1])

  return (
    <Card title="Índice de Rendimiento Integral" accent="var(--color-brand-primary)">
      {/* Score row */}
      <div className="flex items-end gap-4 mb-4">
        <div>
          <p className="text-5xl font-bold" style={{ color: 'var(--color-text)' }}>
            {current}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
            IRI actual
          </p>
        </div>
        <div className="pb-1">
          <p
            className="text-xl font-semibold"
            style={{ color: trendPositive ? 'var(--color-success)' : 'var(--color-critical)' }}
          >
            {trendPositive ? '+' : ''}{trend}
          </p>
          <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
            vs sem. ant. ({previousWeek})
          </p>
        </div>
      </div>

      {/* 30-day trend chart */}
      <div className="h-28 mb-5 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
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
              itemStyle={{ color: 'var(--color-brand-primary)' }}
              labelStyle={{ color: 'var(--color-text-muted)', marginBottom: 2 }}
            />
            <ReferenceLine y={previousWeek} stroke="var(--color-border)" strokeDasharray="3 3" />
            <Line
              type="monotone"
              dataKey="iri"
              stroke="var(--color-brand-primary)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: 'var(--color-brand-primary)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Component breakdown */}
      <div className="space-y-2.5">
        {components.map((c) => (
          <div key={c.key}>
            <div className="flex justify-between text-xs mb-1">
              <span style={{ color: 'var(--color-text-muted)' }}>{c.name}</span>
              <span className="font-semibold" style={{ color: c.color }}>
                {c.score}
              </span>
            </div>
            <div className="h-1.5 rounded-full" style={{ backgroundColor: 'var(--color-border)' }}>
              <div
                className="h-1.5 rounded-full"
                style={{ width: `${c.score}%`, backgroundColor: c.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
