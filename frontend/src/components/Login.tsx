import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE, setToken } from '../lib/auth'

interface LoginForm {
  email: string
  password: string
}

interface FieldErrors {
  email?: string
  password?: string
}

export const Login = () => {
  const [form, setForm] = useState<LoginForm>({ email: '', password: '' })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string>('')
  const [success, setSuccess] = useState<string>('')
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()

  const validate = (): boolean => {
    const next: FieldErrors = {}
    if (!form.email.trim()) {
      next.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Enter a valid email address'
    }
    if (!form.password) {
      next.password = 'Password is required'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setApiError('')
    setSuccess('')
    if (!validate()) return

    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setToken(data.access_token)
        setSuccess('Login successful. Redirecting…')
        setTimeout(() => navigate('/profile'), 500)
      } else {
        const msg = Array.isArray(data.message) ? data.message[0] : data.message
        setApiError(msg || 'Invalid email or password')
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
          <h1 className="auth-brand__title">Welcome back to your workspace</h1>
          <p className="auth-brand__text">
            Sign in to pick up right where you left off. Your projects, data and
            preferences are waiting for you.
          </p>
          <ul className="auth-brand__points">
            <li><span className="dot" aria-hidden="true">1</span> Secure, encrypted authentication</li>
            <li><span className="dot" aria-hidden="true">2</span> Fast access to your dashboard</li>
            <li><span className="dot" aria-hidden="true">3</span> Trusted by modern teams</li>
          </ul>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-card__title">Welcome Back</h2>
          <p className="auth-card__subtitle">Sign in to your account to continue.</p>

          {apiError && (
            <div className="alert alert--error" role="alert">{apiError}</div>
          )}
          {success && (
            <div className="alert alert--success" role="status">{success}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email address</label>
              <div className="input-wrap">
                <input
                  id="login-email"
                  className={`form-input${errors.email ? ' is-error' : ''}`}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'login-email-error' : undefined}
                  required
                />
              </div>
              {errors.email && <p className="field-error" id="login-email-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <div className="form-label-row">
                <label className="form-label" htmlFor="login-password">Password</label>
                <Link className="auth-link" to="/forgot-password">Forgot password?</Link>
              </div>
              <div className="input-wrap">
                <input
                  id="login-password"
                  className={`form-input has-toggle${errors.password ? ' is-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                  required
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
              {errors.password && <p className="field-error" id="login-password-error">{errors.password}</p>}
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Login'}
            </button>
          </form>

          <p className="auth-switch">
            Don&apos;t have an account? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </section>
    </main>
  )
}