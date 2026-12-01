import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/features/auth/AuthProvider'
import { request } from '@/shared/api/client'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

export const AuthPage = ({ mode }: { mode: 'login' | 'register' }) => {
  const isRegister = mode === 'register'
  const { refresh } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values = Object.fromEntries(data.entries())
    setError('')
    setBusy(true)
    try {
      if (isRegister) {
        if (values.password !== values.passwordConfirmation) throw new Error('Пароли не совпадают.')
        await request('/auth/register', { method: 'POST', body: JSON.stringify(values) })
        setSuccess('Заявка отправлена. Дождитесь одобрения администратора.')
      } else {
        await request('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ ...values, remember: data.has('remember') }),
        })
        await refresh()
        void navigate('/')
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось выполнить запрос.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-6">
      <h1 className="text-primary text-3xl font-semibold">{isRegister ? 'Регистрация' : 'Вход'}</h1>
      {success ? (
        <p role="status">
          {success}{' '}
          <Link className="text-primary underline" to="/login">
            Войти
          </Link>
        </p>
      ) : (
        <form className="grid gap-4 rounded-xl border bg-white p-6 shadow-sm" onSubmit={submit}>
          {isRegister && (
            <>
              <div className="grid gap-2">
                <Label htmlFor="name">Имя</Label>
                <Input id="name" name="name" maxLength={120} required />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="login">Логин</Label>
                <Input
                  id="login"
                  name="login"
                  minLength={3}
                  maxLength={50}
                  pattern="[A-Za-z0-9_.-]+"
                  autoComplete="username"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  maxLength={255}
                  autoComplete="email"
                  required
                />
              </div>
            </>
          )}
          {!isRegister && (
            <div className="grid gap-2">
              <Label htmlFor="identifier">Логин или email</Label>
              <Input
                id="identifier"
                name="identifier"
                maxLength={255}
                autoComplete="username"
                required
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="password">Пароль</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
          </div>
          {isRegister ? (
            <div className="grid gap-2">
              <Label htmlFor="passwordConfirmation">Повторите пароль</Label>
              <Input
                id="passwordConfirmation"
                name="passwordConfirmation"
                type="password"
                autoComplete="new-password"
                required
              />
            </div>
          ) : (
            <label className="flex items-center gap-2 text-sm">
              <input name="remember" type="checkbox" /> Запомнить меня
            </label>
          )}
          {error && (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          )}
          <Button disabled={busy} type="submit">
            {busy ? 'Подождите…' : isRegister ? 'Отправить заявку' : 'Войти'}
          </Button>
        </form>
      )}
      <p className="text-sm">
        {isRegister ? 'Уже есть аккаунт? ' : 'Нет аккаунта? '}
        <Link className="text-primary underline" to={isRegister ? '/login' : '/register'}>
          {isRegister ? 'Войти' : 'Зарегистрироваться'}
        </Link>
      </p>
    </section>
  )
}
