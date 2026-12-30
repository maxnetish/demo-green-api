import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Subject, throwError } from 'rxjs'
import type ChatSession from '../../api/ChatSession'
import { connect } from '../../api/greenApi'
import LoginForm from './LoginForm'

vi.mock('../../api/greenApi', () => ({ connect: vi.fn() }))

const connectMock = vi.mocked(connect)

const SESSION: ChatSession = {
  credentials: {
    apiUrl: 'https://api.green-api.com',
    idInstance: '12345',
    apiTokenInstance: 'token',
  },
  state: { stateInstance: 'authorized' },
  account: { exist: true, chatId: '10000000' },
}

async function fillValidForm() {
  const user = userEvent.setup()

  await user.type(screen.getByLabelText('idInstance'), '12345')
  await user.type(screen.getByLabelText('apiTokenInstance'), 'token')
  await user.type(screen.getByLabelText('phoneNumber'), '+79991234567')

  return user
}

describe('LoginForm', () => {
  beforeEach(() => {
    connectMock.mockReset()
  })

  it('renders default values and field attributes', () => {
    render(<LoginForm onLogin={vi.fn()} />)

    expect(screen.getByLabelText('apiUrl')).toHaveValue(
      'https://api.green-api.com',
    )
    expect(screen.getByLabelText('idInstance')).toHaveAttribute(
      'placeholder',
      'idInstance',
    )
    expect(screen.getByLabelText('idInstance')).toHaveAttribute(
      'maxlength',
      '32',
    )
    expect(screen.getByLabelText('apiTokenInstance')).toHaveAttribute(
      'type',
      'password',
    )
    expect(screen.getByLabelText('apiTokenInstance')).toHaveAttribute(
      'maxlength',
      '64',
    )
    expect(screen.getByLabelText('phoneNumber')).toHaveAttribute('type', 'tel')
    expect(
      screen.getByRole('button', { name: 'Перейти в чат' }),
    ).toBeInTheDocument()
  })

  it('shows required errors under empty fields on submit', async () => {
    const user = userEvent.setup()
    render(<LoginForm onLogin={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(screen.getAllByText('Обязательно для заполнения')).toHaveLength(3)
    expect(screen.getByLabelText('idInstance')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(connectMock).not.toHaveBeenCalled()
  })

  it('validates the URL and phone format', async () => {
    const user = userEvent.setup()
    render(<LoginForm onLogin={vi.fn()} />)

    const apiUrl = screen.getByLabelText('apiUrl')
    await user.clear(apiUrl)
    await user.type(apiUrl, 'not-a-url')
    await user.type(screen.getByLabelText('phoneNumber'), '89991234567')
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(screen.getByText('Введите корректный URL')).toBeInTheDocument()
    expect(
      screen.getByText('Введите номер в международном формате'),
    ).toBeInTheDocument()
    expect(connectMock).not.toHaveBeenCalled()
  })

  it('submits valid values and switches to the pending state', async () => {
    const response = new Subject<ChatSession>()
    connectMock.mockReturnValue(response)
    const onLogin = vi.fn()
    render(<LoginForm onLogin={onLogin} />)

    const user = await fillValidForm()
    const apiUrl = screen.getByLabelText('apiUrl')
    await user.clear(apiUrl)
    await user.type(apiUrl, 'https://api.green-api.com/')
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(connectMock).toHaveBeenCalledWith({
      apiUrl: 'https://api.green-api.com',
      idInstance: '12345',
      apiTokenInstance: 'token',
      phoneNumber: '+79991234567',
    })
    expect(screen.getByRole('button', { name: 'Переходим...' })).toBeDisabled()

    await act(async () => {
      response.next(SESSION)
      response.complete()
    })

    expect(onLogin).toHaveBeenCalledWith(SESSION)
  })

  it('shows the API error and enables the button again', async () => {
    connectMock.mockReturnValue(
      throwError(
        () => new Error('Инстанс не в состоянии authorized: notAuthorized'),
      ),
    )
    const onLogin = vi.fn()
    render(<LoginForm onLogin={onLogin} />)

    const user = await fillValidForm()
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Инстанс не в состоянии authorized: notAuthorized',
    )
    expect(screen.getByRole('button', { name: 'Перейти в чат' })).toBeEnabled()
    expect(onLogin).not.toHaveBeenCalled()
  })

  it('keeps the error until the next attempt answers', async () => {
    connectMock.mockReturnValueOnce(throwError(() => new Error('Первая ошибка')))
    render(<LoginForm onLogin={vi.fn()} />)

    const user = await fillValidForm()
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Первая ошибка')

    const response = new Subject<ChatSession>()
    connectMock.mockReturnValue(response)
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(screen.getByRole('button', { name: 'Переходим...' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Первая ошибка')

    await act(async () => {
      response.error(new Error('Вторая ошибка'))
    })

    expect(screen.getByRole('alert')).toHaveTextContent('Вторая ошибка')
  })
})
