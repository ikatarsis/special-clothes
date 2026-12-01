import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './AuthProvider'

export const RequireAuth = ({ adminOnly = false }: { adminOnly?: boolean }) => {
  const { user, loading, error } = useAuth()
  if (loading) return <p>Проверяем вход…</p>
  if (error) return <p role="alert">{error}</p>
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin')
    return <p>Недостаточно прав для доступа к данному разделу.</p>
  return <Outlet />
}
