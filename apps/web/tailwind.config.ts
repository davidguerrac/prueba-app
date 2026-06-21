import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './hooks/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--color-brand-primary)',
          accent: 'var(--color-brand-accent)',
        },
        data: {
          composition: 'var(--color-data-composition)',
          strength: 'var(--color-data-strength)',
          recovery: 'var(--color-data-recovery)',
          cardio: 'var(--color-data-cardio)',
          habits: 'var(--color-data-habits)',
        },
        status: {
          success: 'var(--color-success)',
          information: 'var(--color-information)',
          warning: 'var(--color-warning)',
          critical: 'var(--color-critical)',
          neutral: 'var(--color-neutral)',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
}

export default config
