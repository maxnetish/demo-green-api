import { useId, useState, type FormEvent } from 'react'
import styles from './LoginForm.module.css'

type FieldName = 'apiUrl' | 'idInstance' | 'apiTokenInstance' | 'phoneNumber'
type Values = Record<FieldName, string>
type FieldErrors = Partial<Record<FieldName, string>>

const INITIAL_VALUES: Values = {
  apiUrl: 'https://api.green-api.com',
  idInstance: '',
  apiTokenInstance: '',
  phoneNumber: '',
}

const PHONE_PATTERN = /^\+[1-9]\d{6,14}$/

function validateField(field: FieldName, values: Values): string | undefined {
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
    apiUrl: validateField('apiUrl', values),
    idInstance: validateField('idInstance', values),
    apiTokenInstance: validateField('apiTokenInstance', values),
    phoneNumber: validateField('phoneNumber', values),
  }
}

function LoginForm() {
  const id = useId();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);

  const updateValue = (field: FieldName, value: string) => {
    const nextValues = {...values, [field]: value}
    setValues(nextValues)

    setErrors({
      ...errors,
      [field]: validateField(field, nextValues),
    })
  }

  const validateOnBlur = (field: FieldName) => {
    setErrors({
      ...errors,
      [field]: validateField(field, values),
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    setSubmittedOnce(true);

    setErrors(validate(values));

    event.preventDefault();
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
          onChange={(event) => updateValue('apiUrl', event.target.value)}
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
          onChange={(event) => updateValue('idInstance', event.target.value)}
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
          onChange={(event) => updateValue('apiTokenInstance', event.target.value)}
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
          onChange={(event) => updateValue('phoneNumber', event.target.value)}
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

      <button className={styles.submit} type="submit">
        Перейти в чат
      </button>
    </form>
  )
}

export default LoginForm
