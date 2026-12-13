// Centralized API base + token handling for auth integration.
//
// API_BASE defaults to "/api" which the Vite dev server proxies to the
// NestJS backend (see vite.config.ts). In other environments set the
// VITE_API_URL env var (e.g. http://localhost:3000) to call the backend
// directly.

export const API_BASE: string = import.meta.env.VITE_API_URL ?? '/api'

const TOKEN_KEY = 'token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}