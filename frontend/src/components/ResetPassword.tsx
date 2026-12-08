import { useState } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { API_BASE } from '../lib/auth'

interface ResetForm {
  password: string
  confirmPassword: string
}

interface FieldErrors {
  password?: string
  confirmPassword?: string
}

export const ResetPassword = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const [form, setForm] = useState<ResetForm>({ password: '', confirmPassword: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()

  const validate = (): boolean => {
    const next: FieldErrors = {}
    if (!form.password) {
      next.password = 'Password is required'
    } else if (form.password.length < 8) {
      next.password = 'Password must be at least 8 characters'
    } else if (!/^(?=.*[A-Za-z])(?=.*\d).*$/.test(form.password)) {
      next.password = 'Password must contain at least one letter and one number'
    }
    if (!form.confirmPassword) {
      next.confirmPassword = 'Please confirm your password'
    } else if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setApiError('')
    setSuccess('')
    if (!token) {
      setApiError('This reset link is invalid or missing its token.')
      return
    }
    if (!validate()) return

    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password: form.password })
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setSuccess(
          data.message || 'Password reset successfully. Redirecting to login…'
        )
        setTimeout(() => navigate('/login', { replace: true }), 1200)
      } else {
        const msg = Array.isArray(data.message) ? data.message[0] : data.message
        setApiError(msg || 'Invalid or expired reset link. Please request a new one.')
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
          <h1 className="auth-brand__title">Choose a new password</h1>
          <p className="auth-brand__text">
            Create a strong password you haven&apos;t used before. You&apos;ll use it
            to sign in from now on.
          </p>
          <ul className="auth-brand__points">
            <li><span className="dot" aria-hidden="true">1</span> At least 8 characters</li>
            <li><span className="dot" aria-hidden="true">2</span> Include letters and numbers</li>
            <li><span className="dot" aria-hidden="true">3</span> Reset links can only be used once</li>
          </ul>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-card__title">Set a new password</h2>
          <p className="auth-card__subtitle">
            Enter and confirm your new password below.
          </p>

          {!token && !apiError && (
            <div className="alert alert--error" role="alert">
              This reset link is invalid or missing its token. Please request a new one.
            </div>
          )}
          {apiError && (
            <div className="alert alert--error" role="alert">{apiError}</div>
          )}
          {success && (
            <div className="alert alert--success" role="status">{success}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="reset-password">New password</label>
              <div className="input-wrap">
                <input
                  id="reset-password"
                  className={`form-input has-toggle${errors.password ? ' is-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'reset-password-error' : undefined}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password && <p className="field-error" id="reset-password-error">{errors.password}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reset-confirm">Confirm new password</label>
              <div className="input-wrap">
                <input
                  id="reset-confirm"
                  className={`form-input has-toggle${errors.confirmPassword ? ' is-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={form.confirmPassword}
                  onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
                  aria-invalid={!!errors.confirmPassword}
                  aria-describedby={errors.confirmPassword ? 'reset-confirm-error' : undefined}
                  required
                />
              </div>
              {errors.confirmPassword && <p className="field-error" id="reset-confirm-error">{errors.confirmPassword}</p>}
            </div>

            <button className="btn" type="submit" disabled={loading || !token}>
              {loading ? 'Resetting password…' : 'Reset password'}
            </button>
          </form>

          <p className="auth-switch">
            Need a new link? <Link to="/forgot-password">Request another reset email</Link>
          </p>
        </div>
      </section>
    </main>
  )
}
