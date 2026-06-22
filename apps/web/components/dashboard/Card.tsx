import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
  accent?: string
}

export function Card({ title, children, className = '', accent }: CardProps) {
  return (
    <div
      className={`rounded-2xl border p-4 ${className}`}
      style={{
        backgroundColor: 'var(--color-bg-subtle)',
        borderColor: 'var(--color-border)',
      }}
    >
      {title && (
        <div className="flex items-center gap-2 mb-3">
          {accent && (
            <span
              className="w-1 h-4 rounded-full"
              style={{ backgroundColor: accent }}
            />
          )}
          <h2
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {title}
          </h2>
        </div>
      )}
      {children}
    </div>
  )
}

interface StatRowProps {
  label: string
  value: string | number
  unit?: string
  trend?: number
  accent?: string
}

export function StatRow({ label, value, unit, trend, accent }: StatRowProps) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
        {label}
      </span>
      <div className="flex items-center gap-1.5">
        {accent && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />}
        <span className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>
          {value}
          {unit && <span className="text-xs ml-0.5" style={{ color: 'var(--color-text-muted)' }}>{unit}</span>}
        </span>
        {trend !== undefined && (
          <span
            className="text-xs font-medium"
            style={{ color: trend >= 0 ? 'var(--color-success)' : 'var(--color-critical)' }}
          >
            {trend >= 0 ? '+' : ''}{trend}
          </span>
        )}
      </div>
    </div>
  )
}

interface ProgressBarProps {
  label: string
  value: number
  max: number
  unit: string
  color?: string
}

export function ProgressBar({ label, value, max, unit, color = 'var(--color-brand-primary)' }: ProgressBarProps) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span style={{ color: 'var(--color-text-muted)' }}>{label}</span>
        <span style={{ color: 'var(--color-text)' }}>
          <span className="font-medium">{value}</span>
          <span style={{ color: 'var(--color-text-muted)' }}>/{max} {unit}</span>
          <span className="ml-1 font-medium" style={{ color: pct >= 90 ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
            {pct}%
          </span>
        </span>
      </div>
      <div
        className="h-1.5 rounded-full"
        style={{ backgroundColor: 'var(--color-border)' }}
      >
        <div
          className="h-1.5 rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}
