import { createContext, useState, useEffect, useCallback } from 'react'
import { authApi } from '@/api/endpoints/auth'
import { setAccessToken, clearAccessToken } from '@/api/client'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // true while we're attempting session restore on first load
  const [loading, setLoading] = useState(true)

  // On mount: attempt to restore session via stored refresh token
  useEffect(() => {
    const refreshToken = localStorage.getItem('gatk_refresh_token')
    if (!refreshToken) {
      setLoading(false)
      return
    }

    authApi
      .refresh(refreshToken)
      .then(({ accessToken }) => {
        setAccessToken(accessToken)
        return authApi.me()
      })
      .then((userData) => setUser(userData))
      .catch(() => {
        // Refresh failed (expired, revoked, or account deactivated)
        localStorage.removeItem('gatk_refresh_token')
        clearAccessToken()
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    // Throws on 401/403 — LoginPage handles ACCOUNT_NOT_ACTIVE / ACCOUNT_REJECTED
    const { user: userData, tokens } = await authApi.login(email, password)
    localStorage.setItem('gatk_refresh_token', tokens.refreshToken)
    setAccessToken(tokens.accessToken)
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Stateless logout — server is no-op, always clear client side
    }
    localStorage.removeItem('gatk_refresh_token')
    clearAccessToken()
    setUser(null)
  }, [])

  // After change-password the backend does NOT issue new tokens.
  // User must re-authenticate — clear session and redirect to /login.
  const changePasswordAndLogout = useCallback(async (currentPassword, newPassword) => {
    await authApi.changePassword(currentPassword, newPassword)
    localStorage.removeItem('gatk_refresh_token')
    clearAccessToken()
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, changePasswordAndLogout }}>
      {children}
    </AuthContext.Provider>
  )
}
