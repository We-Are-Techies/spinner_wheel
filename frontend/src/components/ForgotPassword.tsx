import { useState } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE } from '../lib/auth'

export const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const validate = (): boolean => {
    if (!email.trim()) {
      setFieldError('Email is required')
      return false
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('Enter a valid email address')
      return false
    }
    setFieldError('')
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setApiError('')
    setSuccess('')
    if (!validate()) return

    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setSuccess(
          data.message ||
            'If an account with that email exists, a password reset link has been sent.'
        )
        setEmail('')
      } else {
        const msg = Array.isArray(data.message) ? data.message[0] : data.message
        setApiError(msg || 'Unable to process the request. Please try again.')
      }
    } catch {
      setApiError('Unable to reach the server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-shell">
      <aside className="auth-brand">
        <div className="auth-brand__inner">
          <div className="auth-logo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2 2 7l10 5 10-5-10-5Z" />
              <path d="m2 17 10 5 10-5" />
              <path d="m2 12 10 5 10-5" />
            </svg>
          </div>
          <h1 className="auth-brand__title">Forgot your password?</h1>
          <p className="auth-brand__text">
            No problem. Enter the email address linked to your account and we&apos;ll
            send you a secure link to reset your password.
          </p>
          <ul className="auth-brand__points">
            <li><span className="dot" aria-hidden="true">1</span> Links expire after 15 minutes</li>
            <li><span className="dot" aria-hidden="true">2</span> Secure, single-use reset tokens</li>
            <li><span className="dot" aria-hidden="true">3</span> Your data stays private</li>
          </ul>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-card__title">Reset your password</h2>
          <p className="auth-card__subtitle">
            Enter your email and we&apos;ll send you a reset link.
          </p>

          {apiError && (
            <div className="alert alert--error" role="alert">{apiError}</div>
          )}
          {success && (
            <div className="alert alert--success" role="status">{success}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="forgot-email">Email address</label>
              <div className="input-wrap">
                <input
                  id="forgot-email"
                  className={`form-input${fieldError ? ' is-error' : ''}`}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  aria-invalid={!!fieldError}
                  aria-describedby={fieldError ? 'forgot-email-error' : undefined}
                  required
                />
              </div>
              {fieldError && <p className="field-error" id="forgot-email-error">{fieldError}</p>}
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? 'Sending link…' : 'Send reset link'}
            </button>
          </form>

          <p className="auth-switch">
            Remembered your password? <Link to="/login">Back to login</Link>
          </p>
        </div>
      </section>
    </main>
  )
}
