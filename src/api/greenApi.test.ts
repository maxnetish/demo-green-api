import { firstValueFrom } from 'rxjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import GreenApiError from './GreenApiError'
import type LoginInput from './LoginInput'
import { connect } from './greenApi'

const INPUT: LoginInput = {
  apiUrl: 'https://api.green-api.com/',
  idInstance: '12345',
  apiTokenInstance: 'token',
  phoneNumber: '+7 (999) 123-45-67',
}

const STATE = { stateInstance: 'authorized' }
const SETTINGS = { wid: '12345@telegram', incomingWebhook: 'yes' }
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

  it('requests state, settings and account in order', async () => {
    const fetchMock = stubFetch(
      json(STATE),
      json(SETTINGS),
      json(ACCOUNT),
    )

    const session = await firstValueFrom(connect(INPUT))

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.green-api.com/waInstance12345/getStateInstance/token',
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'GET' })
    expect(fetchMock.mock.calls[1][0]).toBe(
      'https://api.green-api.com/waInstance12345/getSettings/token',
    )
    expect(fetchMock.mock.calls[2][0]).toBe(
      'https://api.green-api.com/waInstance12345/checkAccount/token',
    )
    expect(fetchMock.mock.calls[2][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ phoneNumber: 79991234567 }),
      headers: { 'Content-Type': 'application/json' },
    })
    expect(session).toEqual({
      credentials: INPUT,
      state: STATE,
      settings: SETTINGS,
      account: ACCOUNT,
    })
  })

  it('skips the account request when the instance is not authorized', async () => {
    const fetchMock = stubFetch(json({ stateInstance: 'notAuthorized' }), json(SETTINGS))

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'Инстанс не в состоянии authorized: notAuthorized',
    )
    expect(fetchMock).toHaveBeenCalledTimes(2)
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
      json(SETTINGS),
      json({ status: false, reason: 'Rate limited by messenger' }, 469),
    )

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'Rate limited by messenger',
    )
  })

  it('fails when the phone number has no Telegram account', async () => {
    stubFetch(
      json(STATE),
      json(SETTINGS),
      json({ exist: false, chatId: '' }),
    )

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'У номера нет аккаунта Telegram',
    )
  })

  it('fails when checkAccount answers with a failure status', async () => {
    stubFetch(
      json(STATE),
      json(SETTINGS),
      json({ status: false, reason: 'instance is starting or not authorized' }),
    )

    await expect(firstValueFrom(connect(INPUT))).rejects.toThrow(
      'instance is starting or not authorized',
    )
  })
})
