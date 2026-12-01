import { CreateIssuanceDialog } from '@/features/create-issuance'
import { RecentIssuancesTable } from '@/widgets/recent-issuances'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthProvider'
import { Button } from '@/shared/ui/button'

import { useDashboardIssuances } from '../hooks/useDashboardIssuances.ts'

export const DashboardPage = () => {
  const { user, loading, error } = useAuth()
  if (loading) return <p>Проверяем вход…</p>
  if (error) return <p role="alert">{error}</p>
  if (user?.role === 'admin') return <AdminDashboard />
  return (
    <section className="max-w-2xl space-y-5">
      <p className="text-primary text-sm font-semibold">Система учёта</p>
      <h1 className="text-primary text-4xl font-bold tracking-tight">Учёт спецодежды</h1>
      <p className="text-muted-foreground text-lg">
        Система для учёта сотрудников, спецодежды и её выдачи.
      </p>
      {user?.role === 'operator' && (
        <div className="space-y-2 rounded-xl border bg-white p-5">
          <p className="font-semibold">Режим оператора активен</p>
          {user.loginCount === 1 ? (
            <p>Добро пожаловать!</p>
          ) : (
            user.loginCount !== null && (
              <>
                <p>Вы зашли {user.loginCount} раз.</p>
                {user.previousLoginAt && (
                  <p>
                    Последнее посещение: {new Date(user.previousLoginAt).toLocaleString('ru-RU')}
                  </p>
                )}
              </>
            )
          )}
        </div>
      )}
      {user ? (
        <Button asChild>
          <Link to="/reports">Перейти к ведомости</Link>
        </Button>
      ) : (
        <div className="flex gap-3">
          <Button asChild>
            <Link to="/login">Войти</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/register">Зарегистрироваться</Link>
          </Button>
        </div>
      )}
    </section>
  )
}

const AdminDashboard = () => {
  const { recentIssuances, isLoading, error, reload } = useDashboardIssuances()

  return (
    <div className="grid gap-10">
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-[720px]">
          <p className="text-primary mb-2.5 text-sm font-semibold">Система учёта</p>
          <h1 className="text-primary m-0 text-[clamp(32px,5vw,52px)] leading-[1.05] font-bold tracking-[-0.05em]">
            Учёт спецодежды
          </h1>
          <p className="text-muted-foreground mt-[18px] mb-0 max-w-[620px] text-lg leading-relaxed">
            Контролируйте выдачи, сотрудников, цеха и стоимость спецодежды в одном месте.
          </p>
        </div>
        <CreateIssuanceDialog onCreated={reload} />
      </section>

      <RecentIssuancesTable error={error} isLoading={isLoading} issuances={recentIssuances} />
    </div>
  )
}
