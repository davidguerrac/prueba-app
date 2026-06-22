'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getSupabaseBrowserClient } from '@/lib/supabase/client'

function SignInForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect') ?? '/today'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setError(null)

    const supabase = getSupabaseBrowserClient()
    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    })

    if (authError) {
      setStatus('error')
      setError(authError.message)
      return
    }

    setStatus('sent')
  }

  if (status === 'sent') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm text-center">
          <h1 className="text-2xl font-semibold mb-3">Revisa tu correo</h1>
          <p className="text-[var(--color-text-muted)]">
            Enviamos un enlace de acceso a{' '}
            <span className="font-medium text-[var(--color-text)]">{email}</span>.
            Abre el enlace para continuar.
          </p>
          <button
            type="button"
            className="mt-6 text-sm text-[var(--color-brand-primary)] underline"
            onClick={() => setStatus('idle')}
          >
            Usar otro correo
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">AthleteOS</h1>
          <p className="mt-2 text-[var(--color-text-muted)]">
            Ingresa tu correo para recibir un enlace de acceso.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="victor@example.com"
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-[var(--color-critical)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={status === 'loading' || !email}
            className="w-full rounded-lg bg-[var(--color-brand-primary)] px-4 py-3 text-base font-semibold text-white transition-opacity disabled:opacity-50"
          >
            {status === 'loading' ? 'Enviando…' : 'Continuar con enlace mágico'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  )
}
