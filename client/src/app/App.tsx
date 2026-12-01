import { RouterProvider } from 'react-router-dom'

import { router } from './providers/router/router'
import { AuthProvider } from '@/features/auth/AuthProvider'

export const App = () => {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
