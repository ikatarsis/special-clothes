const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api'

type ApiErrorResponse = {
  error?: string
}

export class ApiError extends Error {
  public readonly status: number

  public constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export const request = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as ApiErrorResponse
    throw new ApiError(data.error ?? 'Не удалось выполнить запрос к серверу.', response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
