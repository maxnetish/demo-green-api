import { useId, useState, type FormEvent } from 'react'
import { connect } from '../../api/greenApi'
import type ChatSession from '../../api/ChatSession'
import styles from './LoginForm.module.css'

type FieldName = 'apiUrl' | 'idInstance' | 'apiTokenInstance' | 'phoneNumber'
type Values = Record<FieldName, string>
type FieldErrors = Partial<Record<FieldName, string>>

interface LoginFormProps {
  onLogin: (session: ChatSession) => void
}

const INITIAL_VALUES: Values = {
  apiUrl: 'https://api.green-api.com',
  idInstance: '',
  apiTokenInstance: '',
  phoneNumber: '',
}

const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/

function validateField({
  field,
  values,
}: {
  field: FieldName
  values: Values
}): string | undefined {
  const value = values[field].trim()

  if (field === 'apiUrl') {
    if (!value) return 'Обязательно для заполнения'
    try {
      const {protocol} = new URL(value)
      return protocol === 'http:' || protocol === 'https:'
        ? undefined
        : 'Введите корректный URL'
    } catch {
      return 'Введите корректный URL'
    }
  }

  // All fields required
  if (!value) return 'Обязательно для заполнения'

  if (field === 'idInstance') {
    return value.length > 32 ? 'Не более 32 символов' : undefined
  }

  if (field === 'apiTokenInstance') {
    return value.length > 64 ? 'Не более 64 символов' : undefined
  }

  return PHONE_PATTERN.test(value)
    ? undefined
    : 'Введите номер в международном формате'
}

function validate(values: Values): FieldErrors {
  return {
    apiUrl: validateField({field: 'apiUrl', values}),
    idInstance: validateField({field: 'idInstance', values}),
    apiTokenInstance: validateField({field: 'apiTokenInstance', values}),
    phoneNumber: validateField({field: 'phoneNumber', values}),
  }
}

function LoginForm({ onLogin }: LoginFormProps) {
  const id = useId();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();

  const updateValue = ({
    field,
    value,
  }: {
    field: FieldName
    value: string
  }) => {
    const nextValues = {...values, [field]: value}
    setValues(nextValues)

    setErrors({
      ...errors,
      [field]: validateField({field, values: nextValues}),
    })
  }

  const validateOnBlur = (field: FieldName) => {
    setErrors({
      ...errors,
      [field]: validateField({field, values}),
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSubmittedOnce(true);

    const nextErrors = validate(values);
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      setFormError(undefined);
      return;
    }

    setPending(true);

    connect({
      apiUrl: values.apiUrl.trim().replace(/\/+$/, ''),
      idInstance: values.idInstance.trim(),
      apiTokenInstance: values.apiTokenInstance.trim(),
      phoneNumber: values.phoneNumber.trim(),
    }).subscribe({
      next: (session) => {
        setPending(false);
        onLogin(session);
      },
      error: (error: unknown) => {
        setPending(false);
        setFormError(
          error instanceof Error ? error.message : 'Не удалось подключиться',
        );
      },
    });
  }

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-apiUrl`}>
          apiUrl
        </label>
        <input
          id={`${id}-apiUrl`}
          className={styles.input}
          type="url"
          name="apiUrl"
          value={values.apiUrl}
          onChange={(event) => updateValue({field: 'apiUrl', value: event.target.value})}
          onBlur={() => validateOnBlur('apiUrl')}
          aria-invalid={submittedOnce && Boolean(errors.apiUrl)}
          aria-describedby={errors.apiUrl ? `${id}-apiUrl-error` : undefined}
        />
        {submittedOnce && errors.apiUrl && (
          <span className={styles.error} id={`${id}-apiUrl-error`}>
            {errors.apiUrl}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-idInstance`}>
          idInstance
        </label>
        <input
          id={`${id}-idInstance`}
          className={styles.input}
          type="text"
          name="idInstance"
          placeholder="idInstance"
          maxLength={32}
          value={values.idInstance}
          onChange={(event) => updateValue({field: 'idInstance', value: event.target.value})}
          onBlur={() => validateOnBlur('idInstance')}
          aria-invalid={submittedOnce && Boolean(errors.idInstance)}
          aria-describedby={errors.idInstance ? `${id}-idInstance-error` : undefined}
        />
        {submittedOnce && errors.idInstance && (
          <span className={styles.error} id={`${id}-idInstance-error`}>
            {errors.idInstance}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-apiTokenInstance`}>
          apiTokenInstance
        </label>
        <input
          id={`${id}-apiTokenInstance`}
          className={styles.input}
          type="password"
          name="apiTokenInstance"
          placeholder="apiTokenInstance"
          maxLength={64}
          autoComplete="off"
          value={values.apiTokenInstance}
          onChange={(event) => updateValue({field: 'apiTokenInstance', value: event.target.value})}
          onBlur={() => validateOnBlur('apiTokenInstance')}
          aria-invalid={submittedOnce && Boolean(errors.apiTokenInstance)}
          aria-describedby={
            errors.apiTokenInstance ? `${id}-apiTokenInstance-error` : undefined
          }
        />
        {submittedOnce && errors.apiTokenInstance && (
          <span className={styles.error} id={`${id}-apiTokenInstance-error`}>
            {errors.apiTokenInstance}
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${id}-phoneNumber`}>
          phoneNumber
        </label>
        <input
          id={`${id}-phoneNumber`}
          className={styles.input}
          type="tel"
          name="phoneNumber"
          placeholder="phoneNumber"
          inputMode="tel"
          value={values.phoneNumber}
          onChange={(event) => updateValue({field: 'phoneNumber', value: event.target.value})}
          onBlur={() => validateOnBlur('phoneNumber')}
          aria-invalid={submittedOnce && Boolean(errors.phoneNumber)}
          aria-describedby={
            errors.phoneNumber ? `${id}-phoneNumber-error` : undefined
          }
        />
        {submittedOnce && errors.phoneNumber && (
          <span className={styles.error} id={`${id}-phoneNumber-error`}>
            {errors.phoneNumber}
          </span>
        )}
      </div>

      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={pending}>
        {pending ? 'Переходим...' : 'Перейти в чат'}
      </button>
    </form>
  )
}

export default LoginForm
