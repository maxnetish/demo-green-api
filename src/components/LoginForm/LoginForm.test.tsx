import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import LoginForm from './LoginForm'

describe('LoginForm', () => {
  it('renders default values and field attributes', () => {
    render(<LoginForm />)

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
    render(<LoginForm />)

    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(screen.getAllByText('Обязательно для заполнения')).toHaveLength(3)
    expect(screen.getByLabelText('idInstance')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('validates the URL and phone format', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    const apiUrl = screen.getByLabelText('apiUrl')
    await user.clear(apiUrl)
    await user.type(apiUrl, 'not-a-url')
    await user.type(screen.getByLabelText('phoneNumber'), '89991234567')
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(screen.getByText('Введите корректный URL')).toBeInTheDocument()
    expect(
      screen.getByText('Введите номер в международном формате'),
    ).toBeInTheDocument()
  })

  it('accepts valid values without errors', async () => {
    const user = userEvent.setup()
    render(<LoginForm />)

    await user.type(screen.getByLabelText('idInstance'), '12345')
    await user.type(screen.getByLabelText('apiTokenInstance'), 'token')
    await user.type(screen.getByLabelText('phoneNumber'), '+79991234567')
    await user.click(screen.getByRole('button', { name: 'Перейти в чат' }))

    expect(
      screen.queryByText('Обязательно для заполнения'),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('Введите номер в международном формате'),
    ).not.toBeInTheDocument()
  })
})
