import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Subject, throwError } from 'rxjs'
import type ChatSession from '../../api/ChatSession'
import type Notification from '../../api/dto/Notification'
import { pollNotifications } from '../../api/pollNotifications'
import MessageFeed from './MessageFeed'

vi.mock('../../api/pollNotifications', () => ({ pollNotifications: vi.fn() }))

const pollMock = vi.mocked(pollNotifications)

const SESSION: ChatSession = {
  credentials: {
    apiUrl: 'https://api.green-api.com',
    idInstance: '12345',
    apiTokenInstance: 'token',
  },
  state: { stateInstance: 'authorized' },
  account: { exist: true, chatId: '10000000' },
}

function notification(
  overrides: Partial<Notification> = {},
): Notification {
  return {
    typeWebhook: 'incomingMessageReceived',
    instanceData: {
      idInstance: 4100000000,
      wid: '79876543210@c.us',
      typeInstance: 'telegram',
    },
    timestamp: 1763115112,
    idMessage: '1',
    senderData: { chatId: '10000000', sender: '10000000' },
    messageData: {
      typeMessage: 'textMessage',
      textMessageData: { textMessage: 'Привет' },
    },
    ...overrides,
  }
}

// polling is subscribed one macrotask after mount, see MessageFeed
async function renderFeed() {
  const view = render(<MessageFeed session={SESSION} />)
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

  return view
}

describe('MessageFeed', () => {
  beforeEach(() => {
    pollMock.mockReset()
    // jsdom не реализует scrollIntoView
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('renders incoming text messages of the session chat', async () => {
    const stream = new Subject<Notification>()
    pollMock.mockReturnValue(stream)
    await renderFeed()

    await act(async () => {
      stream.next(notification())
    })

    expect(screen.getByText('Привет')).toBeInTheDocument()
  })

  it('ignores other chats and non-text notifications', async () => {
    const stream = new Subject<Notification>()
    pollMock.mockReturnValue(stream)
    await renderFeed()

    await act(async () => {
      stream.next(
        notification({
          idMessage: '2',
          senderData: { chatId: '999', sender: '999' },
        }),
      )
      stream.next(
        notification({ idMessage: '3', messageData: { typeMessage: 'imageMessage' } }),
      )
    })

    expect(screen.queryByText('Привет')).not.toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('ignores delivery status notifications', async () => {
    const stream = new Subject<Notification>()
    pollMock.mockReturnValue(stream)
    await renderFeed()

    await act(async () => {
      stream.next(
        notification({
          typeWebhook: 'outgoingMessageStatus',
          messageData: undefined,
          senderData: undefined,
        }),
      )
    })

    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('does not duplicate a message with the same id', async () => {
    const stream = new Subject<Notification>()
    pollMock.mockReturnValue(stream)
    await renderFeed()

    await act(async () => {
      stream.next(notification())
      stream.next(notification())
    })

    expect(screen.getAllByText('Привет')).toHaveLength(1)
  })

  it('shows the polling error', async () => {
    pollMock.mockReturnValue(
      throwError(() => new Error('GREEN-API: HTTP 401')),
    )
    await renderFeed()

    expect(screen.getByRole('alert')).toHaveTextContent('GREEN-API: HTTP 401')
  })

  it('stops polling on unmount', async () => {
    const stream = new Subject<Notification>()
    pollMock.mockReturnValue(stream)
    const { unmount } = await renderFeed()

    expect(stream.observed).toBe(true)

    unmount()

    expect(stream.observed).toBe(false)
  })
})
