import { createBrowserRouter } from 'react-router-dom'

import { AppLayout } from '../../layouts/app-layout/AppLayout.tsx'
import { DashboardPage } from '@/pages/dashboard'
import { EmployeesPage } from '@/pages/employees'
import { IssuancesPage } from '@/pages/issuances'
import { NotFoundPage } from '@/pages/not-found'
import { ReportsPage } from '@/pages/reports'
import { WorkshopsPage } from '@/pages/workshops'
import { WorkwearPage } from '@/pages/workwear'
import { AuthPage } from '@/pages/auth/AuthPage'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { UsersPage } from '@/pages/users/UsersPage'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'login', element: <AuthPage key="login" mode="login" /> },
      { path: 'register', element: <AuthPage key="register" mode="register" /> },
      { element: <RequireAuth />, children: [{ path: 'reports', element: <ReportsPage /> }] },
      {
        element: <RequireAuth adminOnly />,
        children: [
          { path: 'workshops', element: <WorkshopsPage /> },
          { path: 'employees', element: <EmployeesPage /> },
          { path: 'workwear', element: <WorkwearPage /> },
          { path: 'issuances', element: <IssuancesPage /> },
          { path: 'users', element: <UsersPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
