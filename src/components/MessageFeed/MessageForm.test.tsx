import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { of, Subject, throwError } from 'rxjs'
import type ChatSession from '../../api/ChatSession'
import { sendMessage } from '../../api/greenApi'
import MessageForm from './MessageForm'

vi.mock('../../api/greenApi', () => ({ sendMessage: vi.fn() }))

const sendMessageMock = vi.mocked(sendMessage)

const SESSION: ChatSession = {
  credentials: {
    apiUrl: 'https://api.green-api.com',
    idInstance: '12345',
    apiTokenInstance: 'token',
  },
  state: { stateInstance: 'authorized' },
  account: { exist: true, chatId: '10000000' },
}

describe('MessageForm', () => {
  beforeEach(() => {
    sendMessageMock.mockReset()
    // jsdom не реализует scrollIntoView
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('keeps the submit button disabled until a message is typed', async () => {
    const user = userEvent.setup()
    render(<MessageForm session={SESSION} onSent={vi.fn()} />)

    const submit = screen.getByRole('button', { name: 'Отправить' })
    expect(submit).toBeDisabled()
    expect(screen.getByLabelText('Сообщение')).toHaveAttribute(
      'maxlength',
      '4096',
    )

    await user.type(screen.getByLabelText('Сообщение'), 'Привет')
    expect(submit).toBeEnabled()
  })

  it('sends the trimmed message and reports it to the feed', async () => {
    sendMessageMock.mockReturnValue(of({ idMessage: '42' }))
    const onSent = vi.fn()
    const user = userEvent.setup()
    render(<MessageForm session={SESSION} onSent={onSent} />)

    await user.type(screen.getByLabelText('Сообщение'), '  Привет  ')
    await user.click(screen.getByRole('button', { name: 'Отправить' }))

    expect(sendMessageMock).toHaveBeenCalledWith({
      credentials: SESSION.credentials,
      chatId: '10000000',
      message: 'Привет',
    })
    expect(onSent).toHaveBeenCalledWith(
      expect.objectContaining({ id: '42', text: 'Привет', type: 'outcoming' }),
    )
    expect(screen.getByLabelText('Сообщение')).toHaveValue('')
  })

  it('disables the button while the message is being sent', async () => {
    sendMessageMock.mockReturnValue(new Subject())
    const user = userEvent.setup()
    render(<MessageForm session={SESSION} onSent={vi.fn()} />)

    await user.type(screen.getByLabelText('Сообщение'), 'Привет')
    await user.click(screen.getByRole('button', { name: 'Отправить' }))

    expect(screen.getByRole('button', { name: 'Отправить' })).toBeDisabled()
  })

  it('shows the send error and enables the button again', async () => {
    sendMessageMock.mockReturnValue(
      throwError(() => new Error('GREEN-API: HTTP 502')),
    )
    const user = userEvent.setup()
    render(<MessageForm session={SESSION} onSent={vi.fn()} />)

    await user.type(screen.getByLabelText('Сообщение'), 'Привет')
    await user.click(screen.getByRole('button', { name: 'Отправить' }))

    expect(screen.getByRole('alert')).toHaveTextContent('GREEN-API: HTTP 502')
    expect(screen.getByRole('button', { name: 'Отправить' })).toBeEnabled()
  })
})
