import { catchError, throwError, type Observable } from 'rxjs'
import { fromFetch } from 'rxjs/fetch'
import GreenApiError from './GreenApiError'
import type GreenApiCredentials from './GreenApiCredentials'

function instanceUrl({
  credentials,
  apiMethod,
}: {
  credentials: GreenApiCredentials
  apiMethod: string
}): string {
  const {apiUrl, idInstance, apiTokenInstance} = credentials
  const host = apiUrl.trim().replace(/\/+$/, '')

  return `${host}/waInstance${idInstance}/${apiMethod}/${apiTokenInstance}`
}

const CONNECTION_ERROR = 'Не удалось подключиться. Проверьте параметры.'

// fetch не бросает исключение на HTTP-ошибки, поэтому ok проверяем сами
async function readBody<T>(response: Response): Promise<T> {
  const text = await response.text()
  const body = (text ? parseJson(text) : undefined) as
    | { reason?: string }
    | undefined

  if (!response.ok) {
    throw httpError(response, body?.reason)
  }

  return body as T
}

// 401 и 403 - неверные idInstance/apiTokenInstance, ответ приходит без reason
function httpError(response: Response, reason?: string): GreenApiError {
  const {status} = response

  if (reason) return new GreenApiError(reason, status)

  if (status === 401 || status === 403) {
    return new GreenApiError(CONNECTION_ERROR, status)
  }

  return new GreenApiError(`GREEN-API: HTTP ${status}`, status)
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

// неверный idInstance отвечает без CORS-заголовков, и fetch падает TypeError'ом
function toGreenApiError(error: unknown): GreenApiError {
  if (error instanceof GreenApiError) return error

  return new GreenApiError(CONNECTION_ERROR)
}

export function request<T>({
  credentials,
  method,
  apiMethod,
  body,
}: {
  credentials: GreenApiCredentials
  method: 'GET' | 'POST'
  apiMethod: string
  body?: object
}): Observable<T> {
  return fromFetch(instanceUrl({credentials, apiMethod}), {
    method,
    headers: body ? {'Content-Type': 'application/json'} : undefined,
    body: body ? JSON.stringify(body) : undefined,
    selector: readBody<T>,
  }).pipe(
    catchError((error: unknown) => throwError(() => toGreenApiError(error))),
  )
}
