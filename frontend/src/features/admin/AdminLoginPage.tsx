import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { loginUser } from '../../services/service'
import type { LoginResponse } from '../../services/service'

const inputClass = 'w-full rounded-xl border border-techbay-line bg-white px-4 py-3 text-techbay-ink outline-none transition placeholder:text-techbay-muted/60 focus:border-techbay-teal'

export default function AdminLoginPage({ onSignIn }: { onSignIn: (session: LoginResponse) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setError('')
    setBusy(true)
    try {
      const session = await loginUser(email, password)
      if (session.user.role !== 'admin') throw new Error('This account does not have Techbay admin access.')
      onSignIn(session)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Sign-in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto grid min-h-[calc(100vh-5rem)] w-[calc(100%-2rem)] max-w-6xl place-items-center py-10">
      <section className="w-full max-w-md rounded-3xl border border-techbay-line bg-white p-6 shadow-sm sm:p-9">
        <a href="/" className="text-sm font-bold text-techbay-teal">← Back to Techbay</a>
        <p className="mt-8 text-xs font-extrabold tracking-[0.18em] text-techbay-teal">TECHBAY ADMIN</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-techbay-ink">Sign in to manage products</h1>
        <p className="mt-2 text-sm leading-relaxed text-techbay-muted">Use your Techbay admin account to add products to the catalog.</p>
        <form className="mt-7 grid gap-5" onSubmit={submit} aria-busy={busy}>
          <label className="grid gap-2 text-sm font-semibold">Email
            <input className={inputClass} type="email" name="email" autoComplete="username" required />
          </label>
          <label className="grid gap-2 text-sm font-semibold">Password
            <input className={inputClass} type="password" name="password" autoComplete="current-password" required />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          <button className="rounded-xl bg-techbay-green px-4 py-3 font-bold text-white transition hover:bg-techbay-teal disabled:cursor-wait disabled:opacity-60" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}
