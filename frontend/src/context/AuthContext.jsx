import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../services/endpoints'
import { tokenStore } from '../services/api'

const AuthContext = createContext(null)

export const homeFor = (role) => (role === 'caregiver' ? '/caregiver' : role === 'patient' ? '/patient' : '/login')

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [initializing, setInitializing] = useState(Boolean(tokenStore.get()))

  // Restore the session from the stored JWT (verified by the backend, never trusted blindly).
  useEffect(() => {
    if (!tokenStore.get()) return undefined
    let alive = true
    authApi
      .me()
      .then((res) => alive && setUser(res.user))
      .catch(() => tokenStore.clear())
      .finally(() => alive && setInitializing(false))
    return () => {
      alive = false
    }
  }, [])

  // The API layer fires this when the backend rejects the token.
  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('ss:unauthorized', onUnauthorized)
    return () => window.removeEventListener('ss:unauthorized', onUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password })
    tokenStore.set(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(async (body) => {
    const res = await authApi.register(body)
    tokenStore.set(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* the token is removed locally either way */
    }
    tokenStore.clear()
    setUser(null)
  }, [])

  const refreshToken = useCallback((token) => token && tokenStore.set(token), [])

  const value = useMemo(
    () => ({ user, initializing, login, register, logout, setUser, refreshToken }),
    [user, initializing, login, register, logout, refreshToken],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
