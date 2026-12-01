import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { request } from '@/shared/api/client'

export type User = {
  id: number
  name: string
  login: string
  email: string
  role: 'admin' | 'operator' | 'guest'
  loginCount: number | null
  previousLoginAt: string | null
}
type AuthContextValue = {
  user: User | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  logout: () => Promise<void>
}
const AuthContext = createContext<AuthContextValue | null>(null)
let initialRequest: Promise<{ user: User | null }> | undefined

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    try {
      const result = await request<{ user: User | null }>('/auth/me')
      setUser(result.user)
      setError(null)
    } catch {
      setUser(null)
      setError('Не удалось проверить вход. Проверьте подключение к серверу.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    let active = true
    initialRequest ??= request<{ user: User | null }>('/auth/me').finally(() => {
      initialRequest = undefined
    })
    initialRequest
      .then((result) => {
        if (active) setUser(result.user)
      })
      .catch(() => {
        if (active) setError('Не удалось проверить вход. Проверьте подключение к серверу.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])
  const logout = async () => {
    await request('/auth/logout', { method: 'POST' })
    setUser(null)
  }
  return (
    <AuthContext.Provider value={{ user, loading, error, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider отсутствует')
  return value
}
