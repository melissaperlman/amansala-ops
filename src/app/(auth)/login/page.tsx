'use client'

import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/callback`,
      },
    })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    setSent(true)
    setLoading(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f3ef] px-4">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-[#e8e5df] bg-white px-8 py-10 shadow-sm">
          {/* Logo */}
          <div className="mb-8 text-center">
            <h1
              className="text-3xl tracking-tight text-[#1a1a1a]"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              Amansala
            </h1>
            <p className="mt-1 text-sm text-[#8a857d]">Room Schedule</p>
          </div>

          {sent ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f5f3ef]">
                <svg
                  className="h-6 w-6 text-[#1a1a1a]"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                  />
                </svg>
              </div>
              <p className="text-sm font-medium text-[#1a1a1a]">
                Check your email for a login link
              </p>
              <p className="mt-1 text-xs text-[#8a857d]">
                We sent a magic link to{' '}
                <span className="font-medium text-[#1a1a1a]">{email}</span>
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-[#6b665e]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@amansala.com"
                  required
                  autoFocus
                  className="w-full rounded-lg border border-[#e8e5df] bg-[#faf9f7] px-3 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#c4bfb6] outline-none transition-colors focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a]"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !email}
                className="w-full rounded-lg bg-[#1a1a1a] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="h-4 w-4 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Sending...
                  </span>
                ) : (
                  'Send Magic Link'
                )}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-[#b0aa9f]">
          Staff access only
        </p>
      </div>
    </div>
  )
}
