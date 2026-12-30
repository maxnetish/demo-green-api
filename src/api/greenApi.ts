import { map, switchMap, type Observable } from 'rxjs'
import type ChatSession from './ChatSession'
import type CheckAccountRequest from './dto/CheckAccountRequest'
import type { CheckAccountResponse } from './dto/CheckAccountResponse'
import type DeleteNotificationResponse from './dto/DeleteNotificationResponse'
import type InstanceState from './dto/InstanceState'
import type ReceiveNotificationResponse from './dto/ReceiveNotificationResponse'
import type SendMessageRequest from './dto/SendMessageRequest'
import type SendMessageResponse from './dto/SendMessageResponse'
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
  const {apiUrl, idInstance, apiTokenInstance} = credentials

  return request<InstanceState>({
    url: `${apiUrl}/waInstance${idInstance}/getStateInstance/${apiTokenInstance}`,
    method: 'GET',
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
  const {apiUrl, idInstance, apiTokenInstance} = credentials
  const body: CheckAccountRequest = {
    phoneNumber: Number(phoneNumber.replace(/\D/g, '')),
  }

  return request<CheckAccountResponse>({
    url: `${apiUrl}/waInstance${idInstance}/checkAccount/${apiTokenInstance}`,
    method: 'POST',
    body,
  })
}

/**
 * green api: ReceiveNotification. Take the first notification from the instance
 * queue; long-polls for `receiveTimeout` seconds. The answer is `null` when the
 * queue is empty.
 *
 * @see https://green-api.com/telegram/docs/api/receiving/technology-http-api/ReceiveNotification/
 */
export function receiveNotification({
  credentials,
  receiveTimeout = 30,
}: {
  credentials: GreenApiCredentials
  receiveTimeout?: number
}): Observable<ReceiveNotificationResponse | null> {
  const {apiUrl, idInstance, apiTokenInstance} = credentials
  const url = `${apiUrl}/waInstance${idInstance}/receiveNotification/${apiTokenInstance}`

  return request<ReceiveNotificationResponse | null>({
    url: `${url}?receiveTimeout=${receiveTimeout}`,
    method: 'GET',
  })
}

/**
 * green api: DeleteNotification. Confirm that the notification is processed,
 * otherwise it is returned by ReceiveNotification again.
 *
 * @see https://green-api.com/telegram/docs/api/receiving/technology-http-api/DeleteNotification/
 */
export function deleteNotification({
  credentials,
  receiptId,
}: {
  credentials: GreenApiCredentials
  receiptId: number
}): Observable<DeleteNotificationResponse> {
  const {apiUrl, idInstance, apiTokenInstance} = credentials

  return request<DeleteNotificationResponse>({
    url: `${apiUrl}/waInstance${idInstance}/deleteNotification/${apiTokenInstance}/${receiptId}`,
    method: 'DELETE',
  })
}

/**
 * green api: SendMessage. Send a text message to the chat.
 *
 * @see https://green-api.com/telegram/docs/api/sending/SendMessage/
 */
export function sendMessage({
  credentials,
  chatId,
  message,
}: {
  credentials: GreenApiCredentials
  chatId: string
  message: string
}): Observable<SendMessageResponse> {
  const {apiUrl, idInstance, apiTokenInstance} = credentials
  const body: SendMessageRequest = {chatId, message}

  return request<SendMessageResponse>({
    url: `${apiUrl}/waInstance${idInstance}/sendMessage/${apiTokenInstance}`,
    method: 'POST',
    body,
  })
}

/**
 * Logs in to the instance and resolves the recipient chat.
 *
 * Calls sequentially: GetStateInstance -> CheckAccount. CheckAccount is skipped
 * when the instance state is not `authorized`.
 *
 * Errors when the instance is not authorized, when CheckAccount answers with
 * `status: false`, or when the phone number has no Telegram account.
 *
 * @returns session with the credentials, instance state and found chat account.
 */
export function connect(input: LoginInput): Observable<ChatSession> {
  return getStateInstance(input).pipe(
    switchMap((state) => {
      if (state.stateInstance !== 'authorized') {
        throw new GreenApiError(
          `Инстанс не в состоянии authorized: ${state.stateInstance}`,
        )
      }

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
            account,
          }
        }),
      )
    }),
  )
}
