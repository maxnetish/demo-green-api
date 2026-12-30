import { map, switchMap, type Observable } from 'rxjs'
import type ChatSession from './ChatSession'
import type CheckAccountRequest from './dto/CheckAccountRequest'
import type { CheckAccountResponse } from './dto/CheckAccountResponse'
import type InstanceSettings from './dto/InstanceSettings'
import type InstanceState from './dto/InstanceState'
import GreenApiError from './GreenApiError'
import type GreenApiCredentials from './GreenApiCredentials'
import { request } from './greenApiUtils'
import type LoginInput from './LoginInput'

/**
 * green api: GetStateInstance. Get instance state.
 *
 * @see https://green-api.com/telegram/docs/api/account/GetStateInstance/
 */
export function getStateInstance(
  credentials: GreenApiCredentials,
): Observable<InstanceState> {
  return request<InstanceState>({
    credentials,
    method: 'GET',
    apiMethod: 'getStateInstance',
  })
}

/**
 * green api: GetSettings. Get instance settings.
 *
 * @see https://green-api.com/telegram/docs/api/account/GetSettings/
 */
export function getSettings(
  credentials: GreenApiCredentials,
): Observable<InstanceSettings> {
  return request<InstanceSettings>({
    credentials,
    method: 'GET',
    apiMethod: 'getSettings',
  })
}

/**
 * green api: CheckAccount. Check that the phone number has a Telegram account
 * and get its chatId.
 *
 * @see https://green-api.com/telegram/docs/api/service/CheckAccount/
 */
export function checkAccount({
  credentials,
  phoneNumber,
}: {
  credentials: GreenApiCredentials
  phoneNumber: string
}): Observable<CheckAccountResponse> {
  const body: CheckAccountRequest = {
    phoneNumber: Number(phoneNumber.replace(/\D/g, '')),
  }

  return request<CheckAccountResponse>({
    credentials,
    method: 'POST',
    apiMethod: 'checkAccount',
    body,
  })
}

/**
 * Logs in to the instance and resolves the recipient chat.
 *
 * Calls sequentially: GetStateInstance -> GetSettings -> CheckAccount.
 * CheckAccount is skipped when the instance state is not `authorized`.
 *
 * Errors when the instance is not authorized, when CheckAccount answers with
 * `status: false`, or when the phone number has no Telegram account.
 *
 * @returns session with the credentials, instance state, settings and found chat account.
 */
export function connect(input: LoginInput): Observable<ChatSession> {
  return getStateInstance(input).pipe(
    switchMap((state) => {
      return getSettings(input).pipe(
        map((settings) => {
          if (state.stateInstance !== 'authorized') {
            throw new GreenApiError(
              `Инстанс не в состоянии authorized: ${state.stateInstance}`,
            )
          }
          return {state, settings}
        }),
      );
    }),
    switchMap(({state, settings}) => {
      return checkAccount({
        credentials: input,
        phoneNumber: input.phoneNumber,
      }).pipe(
        map((account): ChatSession => {
          if ('status' in account) {
            throw new GreenApiError(account.reason)
          }

          if (!account.exist) {
            throw new GreenApiError('У номера нет аккаунта Telegram')
          }

          return {
            credentials: input,
            state,
            settings,
            account,
          };
        }),
      );
    }),
  )
}
