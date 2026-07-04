'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
  const supabase = createClient()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (!/^\+?[0-9]{7,15}$/.test(mobile)) {
      setError('Enter a valid mobile number (digits only, optional leading +).')
      return
    }

    setLoading(true)
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, mobile_number: mobile },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    })
    setLoading(false)

    if (signUpError) {
      setError(signUpError.message)
      return
    }
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="ticket-card p-8 max-w-md w-full text-center">
          <p className="stage-divider mb-4 justify-center">Check your inbox</p>
          <h1 className="font-display text-3xl mb-3">Verify your email</h1>
          <p className="text-chalk/70">
            We sent a verification link to <span className="text-gold-400">{email}</span>.
            Confirm it to activate your account, then come back and log in.
          </p>
          <Link href="/login" className="btn-secondary inline-block mt-6">
            Back to login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="ticket-card p-8 max-w-md w-full">
        <p className="stage-divider mb-2">Join the competition</p>
        <h1 className="font-display text-4xl mb-6">Create your account</h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-chalk/70 mb-1.5" htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5 focus:border-gold-500 transition-colors"
              placeholder="Ahmed Hassan"
            />
          </div>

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

          <div>
            <label className="block text-sm text-chalk/70 mb-1.5" htmlFor="mobile">Mobile number</label>
            <input
              id="mobile"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5 focus:border-gold-500 transition-colors"
              placeholder="+201234567890"
            />
          </div>

          <div>
            <label className="block text-sm text-chalk/70 mb-1.5" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5 focus:border-gold-500 transition-colors"
              placeholder="At least 8 characters"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/30 border border-red-900/50 rounded-sm px-3 py-2">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-chalk/60 mt-6">
          Already registered?{' '}
          <Link href="/login" className="text-gold-400 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  )
}
