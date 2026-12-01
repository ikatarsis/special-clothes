import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { request } from '@/shared/api/client'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

type Application = {
  id: number
  name: string
  login: string
  email: string
  role: 'guest' | 'operator' | 'admin'
  status: 'pending' | 'active'
  createdAt: string
}

export const UsersPage = () => {
  const [users, setUsers] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<Application | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    request<Application[]>('/users')
      .then((result) => {
        if (active) setUsers(result)
      })
      .catch((reason: unknown) => {
        if (active)
          setError(reason instanceof Error ? reason.message : 'Не удалось загрузить пользователей.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    const approved = form.get('status') === 'active'
    setBusy(true)
    setError('')
    try {
      const updated = await request<Application>(`/users/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: form.get('name'),
          login: form.get('login'),
          email: form.get('email'),
          role: approved ? 'operator' : 'guest',
          status: approved ? 'active' : 'pending',
        }),
      })
      setUsers((current) => current.map((user) => (user.id === updated.id ? updated : user)))
      setEditing(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось сохранить пользователя.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-primary text-3xl font-semibold">Пользователи и заявки</h1>
        <p className="text-muted-foreground mt-2">Проверяйте заявки и выдавайте права оператора.</p>
      </div>
      {error && (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p>Загружаем пользователей…</p>
      ) : users.length === 0 ? (
        <p>Пользователей пока нет.</p>
      ) : (
        <div className="space-y-3">
          {users.map((user) => (
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-5"
              key={user.id}
            >
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="text-muted-foreground text-sm">
                  {user.login} · {user.email}
                </p>
                <p className="mt-1 text-sm">
                  {user.role === 'admin'
                    ? 'Администратор'
                    : user.status === 'active'
                      ? 'Оператор'
                      : 'Ожидает одобрения'}
                </p>
              </div>
              {user.role !== 'admin' && (
                <Button
                  onClick={() => {
                    setError('')
                    setEditing(user)
                  }}
                  variant="outline"
                >
                  Изменить
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
      {editing && (
        <form
          className="grid max-w-md gap-4 rounded-xl border bg-white p-5"
          key={editing.id}
          onSubmit={save}
        >
          <h2 className="text-xl font-semibold">Редактирование заявки</h2>
          <div className="grid gap-2">
            <Label htmlFor="user-name">Имя</Label>
            <Input
              id="user-name"
              name="name"
              defaultValue={editing.name}
              maxLength={120}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="user-login">Логин</Label>
            <Input
              id="user-login"
              name="login"
              defaultValue={editing.login}
              minLength={3}
              maxLength={50}
              pattern="[A-Za-z0-9_.-]+"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="user-email">Email</Label>
            <Input
              id="user-email"
              name="email"
              type="email"
              defaultValue={editing.email}
              maxLength={255}
              required
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              name="status"
              type="checkbox"
              value="active"
              defaultChecked={editing.status === 'active'}
            />{' '}
            Одобрить и назначить оператором
          </label>
          <div className="flex gap-2">
            <Button disabled={busy} type="submit">
              Сохранить
            </Button>
            <Button
              disabled={busy}
              onClick={() => setEditing(null)}
              type="button"
              variant="outline"
            >
              Отмена
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}
