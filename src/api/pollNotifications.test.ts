import { firstValueFrom } from 'rxjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type Notification from './dto/Notification'
import type GreenApiCredentials from './GreenApiCredentials'
import { pollNotifications } from './pollNotifications'

const CREDENTIALS: GreenApiCredentials = {
  apiUrl: 'https://api.green-api.com',
  idInstance: '12345',
  apiTokenInstance: 'token',
}

const NOTIFICATION: Notification = {
  typeWebhook: 'incomingMessageReceived',
  instanceData: {
    idInstance: 4100000000,
    wid: '79876543210@c.us',
    typeInstance: 'telegram',
  },
  timestamp: 1763115112,
  idMessage: '1763115112345',
  senderData: { chatId: '10000000', sender: '10000000', senderName: 'Василиса' },
  messageData: {
    typeMessage: 'textMessage',
    textMessageData: { textMessage: 'Привет' },
  },
}

function json(body: unknown, status = 200) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status })
}

function stubFetch(...responses: Response[]) {
  const fetchMock = vi.fn()
  responses.forEach((response) => fetchMock.mockResolvedValueOnce(response))
  vi.stubGlobal('fetch', fetchMock)

  return fetchMock
}

describe('pollNotifications', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('acknowledges the notification and emits its body', async () => {
    const fetchMock = stubFetch(
      json({ receiptId: 7, body: NOTIFICATION }),
      json({ result: true, reason: '' }),
    )

    const notification = await firstValueFrom(
      pollNotifications({ credentials: CREDENTIALS }),
    )

    expect(notification).toEqual(NOTIFICATION)
    expect(fetchMock.mock.calls[0][0]).toContain('/receiveNotification/')
    expect(fetchMock.mock.calls[1][0]).toBe(
      'https://api.green-api.com/waInstance12345/deleteNotification/token/7',
    )
  })

  it('keeps polling an empty queue without deleting anything', async () => {
    const fetchMock = stubFetch(json(null))

    const subscription = pollNotifications({
      credentials: CREDENTIALS,
    }).subscribe()

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    subscription.unsubscribe()

    expect(fetchMock.mock.calls[0][0]).toContain('/receiveNotification/')
  })
})
