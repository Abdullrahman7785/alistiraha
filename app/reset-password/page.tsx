'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function ResetPasswordPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password/confirm`,
    })
    setLoading(false)

    if (resetError) {
      setError(resetError.message)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="ticket-card p-8 max-w-md w-full text-center">
          <p className="stage-divider mb-4 justify-center">Check your inbox</p>
          <h1 className="font-display text-3xl mb-3">Reset link sent</h1>
          <p className="text-chalk/70">
            If an account exists for <span className="text-gold-400">{email}</span>, a password reset
            link is on its way.
          </p>
          <Link href="/login" className="btn-secondary inline-block mt-6">Back to login</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="ticket-card p-8 max-w-md w-full">
        <p className="stage-divider mb-2">Matchday Predictor</p>
        <h1 className="font-display text-4xl mb-6">Reset password</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-chalk/70 mb-1.5" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5 focus:border-gold-500 transition-colors"
              placeholder="you@example.com"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-sm px-3 py-2">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>

        <p className="text-center text-sm text-chalk/60 mt-6">
          <Link href="/login" className="text-gold-400 hover:underline">Back to login</Link>
        </p>
      </div>
    </div>
  )
}
