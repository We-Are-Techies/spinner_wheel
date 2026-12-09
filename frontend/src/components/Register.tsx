import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE } from '../lib/auth'
import { useAuth } from '../context/AuthContext'

interface RegisterForm {
  name: string
  email: string
  phoneNumber: string
  password: string
}

interface FieldErrors {
  name?: string
  email?: string
  phoneNumber?: string
  password?: string
}

export const Register = () => {
  const [form, setForm] = useState<RegisterForm>({
    name: '',
    email: '',
    phoneNumber: '',
    password: ''
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState<string>('')
  const [success, setSuccess] = useState<string>('')
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()
  const { login } = useAuth()

  const validate = (): boolean => {
    const next: FieldErrors = {}
    if (!form.name.trim()) {
      next.name = 'Full name is required'
    }
    if (!form.email.trim()) {
      next.email = 'Email is required'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      next.email = 'Enter a valid email address'
    }
    if (form.phoneNumber.trim() && !/^[+\d][\d\s-]{5,}$/.test(form.phoneNumber.trim())) {
      next.phoneNumber = 'Enter a valid phone number'
    }
    if (!form.password) {
      next.password = 'Password is required'
    } else if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters'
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
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.phoneNumber.trim() ? { phoneNumber: form.phoneNumber.trim() } : {})
      }
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        login(data.access_token, data.user)
        setSuccess('Account created. Redirecting…')
        setTimeout(() => navigate('/spin-page'), 600)
      } else {
        const msg = Array.isArray(data.message) ? data.message[0] : data.message
        setApiError(msg || 'Registration failed. Please try again.')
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
          <h1 className="auth-brand__title">Create your account in seconds</h1>
          <p className="auth-brand__text">
            Join thousands of teams using our platform to work smarter. Get
            started for free — no credit card required.
          </p>
          <ul className="auth-brand__points">
            <li><span className="dot" aria-hidden="true">1</span> Free to get started</li>
            <li><span className="dot" aria-hidden="true">2</span> Secure, encrypted data</li>
            <li><span className="dot" aria-hidden="true">3</span> Set up in under a minute</li>
          </ul>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <h2 className="auth-card__title">Create Account</h2>
          <p className="auth-card__subtitle">Fill in your details to get started.</p>

          {apiError && (
            <div className="alert alert--error" role="alert">{apiError}</div>
          )}
          {success && (
            <div className="alert alert--success" role="status">{success}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="register-name">Full name</label>
              <div className="input-wrap">
                <input
                  id="register-name"
                  className={`form-input${errors.name ? ' is-error' : ''}`}
                  type="text"
                  autoComplete="name"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'register-name-error' : undefined}
                  required
                />
              </div>
              {errors.name && <p className="field-error" id="register-name-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="register-email">Email address</label>
              <div className="input-wrap">
                <input
                  id="register-email"
                  className={`form-input${errors.email ? ' is-error' : ''}`}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'register-email-error' : undefined}
                  required
                />
              </div>
              {errors.email && <p className="field-error" id="register-email-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="register-phone">Phone number <span style={{ color: '#94a3b8', fontWeight: 400 }}>(optional)</span></label>
              <div className="input-wrap">
                <input
                  id="register-phone"
                  className={`form-input${errors.phoneNumber ? ' is-error' : ''}`}
                  type="tel"
                  autoComplete="tel"
                  placeholder="+1 555 123 4567"
                  value={form.phoneNumber}
                  onChange={e => setForm({ ...form, phoneNumber: e.target.value })}
                  aria-invalid={!!errors.phoneNumber}
                  aria-describedby={errors.phoneNumber ? 'register-phone-error' : undefined}
                />
              </div>
              {errors.phoneNumber && <p className="field-error" id="register-phone-error">{errors.phoneNumber}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="register-password">Password</label>
              <div className="input-wrap">
                <input
                  id="register-password"
                  className={`form-input has-toggle${errors.password ? ' is-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'register-password-error' : undefined}
                  required
                  minLength={6}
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
              {errors.password && <p className="field-error" id="register-password-error">{errors.password}</p>}
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? 'Creating account…' : 'Register'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </section>
    </main>
  )
}