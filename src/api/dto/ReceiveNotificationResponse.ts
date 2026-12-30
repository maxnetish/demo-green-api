import type Notification from './Notification'

export default interface ReceiveNotificationResponse {
  receiptId: number
  body: Notification
}
