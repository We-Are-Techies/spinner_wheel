import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE, authHeaders, clearToken } from '../lib/auth'

interface ProfileUser {
  id: number
  name: string
  email: string
  phoneNumber?: string
  role: {
    id: number
    roleName: string
    slug: string
  }
}

export const Profile = () => {
  const [user, setUser] = useState<ProfileUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const navigate = useNavigate()

  const logout = () => {
    clearToken()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    let active = true

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`${API_BASE}/auth/profile`, {
          method: 'GET',
          headers: { ...authHeaders() }
        })

        if (res.status === 401) {
          clearToken()
          navigate('/login', { replace: true })
          return
        }

        const data = await res.json().catch(() => ({}))

        if (!res.ok) {
          const msg = Array.isArray(data.message) ? data.message[0] : data.message
          setError(msg || 'Failed to load profile')
          return
        }

        if (active) setUser(data.user as ProfileUser)
      } catch {
        if (active) setError('Unable to reach the server. Please try again.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [navigate])

  return (
    <main className="profile-page">
      <div className="profile-card">
        <div className="profile-card__header">
          <div>
            <h1 className="profile-card__title">Your Profile</h1>
            <p className="profile-card__subtitle">Account details from the server</p>
          </div>
          <button className="btn btn--ghost" type="button" onClick={logout}>
            Logout
          </button>
        </div>

        {loading && <p className="profile-muted">Loading profile…</p>}

        {error && !loading && (
          <div className="alert alert--error" role="alert">{error}</div>
        )}

        {user && !loading && (
          <dl className="profile-list">
            <div className="profile-row">
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div className="profile-row">
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div className="profile-row">
              <dt>Phone</dt>
              <dd>{user.phoneNumber || '—'}</dd>
            </div>
            <div className="profile-row">
              <dt>Role</dt>
              <dd>{user.role.roleName}</dd>
            </div>
          </dl>
        )}
      </div>
    </main>
  )
}