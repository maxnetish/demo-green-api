import { firstValueFrom } from 'rxjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GreenApiError from './GreenApiError'
import type GreenApiCredentials from './GreenApiCredentials'
import type LoginInput from './LoginInput'
import {
  connect,
  deleteNotification,
  receiveNotification,
  sendMessage,
} from './greenApi'

const CREDENTIALS: GreenApiCredentials = {
  apiUrl: 'https://api.green-api.com',
  idInstance: '12345',
  apiTokenInstance: 'token',
}

const INPUT: LoginInput = {
  ...CREDENTIALS,
  phoneNumber: '+7 (999) 123-45-67',
}

const STATE = { stateInstance: 'authorized' }
const ACCOUNT = { exist: true, chatId: '10000000' }

function json(body: unknown, status = 200) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status })
}

function stubFetch(...responses: Response[]) {
  const fetchMock = vi.fn()
  responses.forEach((response) => fetchMock.mockResolvedValueOnce(response))
  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}

describe('connect', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('requests state and account in order', async () => {
    const fetchMock = stubFetch(json(STATE), json(ACCOUNT))

    const session = await firstValueFrom(connect(INPUT))

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.green-api.com/waInstance12345/getStateInstance/token',
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'GET' })
    expect(fetchMock.mock.calls[1][0]).toBe(
      'https://api.green-api.com/waInstance12345/checkAccount/token',
    )
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ phoneNumber: 79991234567 }),
      headers: { 'Content-Type': 'application/json' },
    })
    expect(session).toEqual({
      credentials: INPUT,
      state: STATE,
      account: ACCOUNT,
    })
  })

  it('skips the account request when the instance is not authorized', async () => {
    const fetchMock = stubFetch(json({ stateInstance: 'notAuthorized' }))

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'Инстанс не в состоянии authorized: notAuthorized',
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports rejected credentials with a connection problem', async () => {
    stubFetch(json(undefined, 401))

    const error = await firstValueFrom(connect(INPUT)).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(GreenApiError)
    expect(error).toMatchObject({
      status: 401,
      message: 'Не удалось подключиться. Проверьте параметры.',
    })
  })

  it('keeps the status for other HTTP errors with a non-JSON body', async () => {
    stubFetch(new Response('<html>Bad Gateway</html>', { status: 502 }))

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'GREEN-API: HTTP 502',
    )
  })

  it('reports a failed request as a connection problem', async () => {
    const fetchMock = vi.fn()
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'Не удалось подключиться. Проверьте параметры.',
    )
  })

  it('uses the reason from the response body', async () => {
    stubFetch(
      json(STATE),
      json({ status: false, reason: 'Rate limited by messenger' }, 469),
    )

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'Rate limited by messenger',
    )
  })

  it('fails when the phone number has no Telegram account', async () => {
    stubFetch(json(STATE), json({ exist: false, chatId: '' }))

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'У номера нет аккаунта Telegram',
    )
  })

  it('fails when checkAccount answers with a failure status', async () => {
    stubFetch(
      json(STATE),
      json({ status: false, reason: 'instance is starting or not authorized' }),
    )

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'instance is starting or not authorized',
    )
  })
})

describe('notifications and messages', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('long-polls the notification queue and returns null when it is empty', async () => {
    const fetchMock = stubFetch(json(null))

    await expect(
      firstValueFrom(receiveNotification({ credentials: CREDENTIALS })),
    ).resolves.toBeNull()

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.green-api.com/waInstance12345/receiveNotification/token?receiveTimeout=30',
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'GET' })
  })

  it('deletes a notification by receiptId', async () => {
    const fetchMock = stubFetch(json({ result: true, reason: '' }))

    const response = await firstValueFrom(
      deleteNotification({ credentials: CREDENTIALS, receiptId: 1234567 }),
    )

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.green-api.com/waInstance12345/deleteNotification/token/1234567',
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'DELETE' })
    expect(response).toEqual({ result: true, reason: '' })
  })

  it('sends a text message to the chat', async () => {
    const fetchMock = stubFetch(json({ idMessage: '42' }))

    const response = await firstValueFrom(
      sendMessage({
        credentials: CREDENTIALS,
        chatId: '10000000',
        message: 'Привет',
      }),
    )

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.green-api.com/waInstance12345/sendMessage/token',
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ chatId: '10000000', message: 'Привет' }),
      headers: { 'Content-Type': 'application/json' },
    })
    expect(response).toEqual({ idMessage: '42' })
  })
})
