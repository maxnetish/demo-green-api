import type InstanceData from './InstanceData'
import type MessageData from './MessageData'
import type SenderData from './SenderData'

export default interface Notification {
  typeWebhook: string
  instanceData: InstanceData
  timestamp: number
  idMessage?: string
  senderData?: SenderData
  messageData?: MessageData
}
