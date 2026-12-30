type YesNo = 'yes' | 'no'

export default interface InstanceSettings {
  wid: string
  countryInstance: string
  typeInstance: string
  webhookUrl: string
  webhookUrlToken: string
  delaySendMessagesMilliseconds: number
  markIncomingMessagesReaded: YesNo
  markIncomingMessagesReadedOnReply: YesNo
  outgoingWebhook: YesNo
  outgoingMessageWebhook: YesNo
  outgoingAPIMessageWebhook: YesNo
  incomingWebhook: YesNo
  stateWebhook: YesNo
  keepOnlineStatus: YesNo
  editedMessageWebhook: YesNo
  deletedMessageWebhook: YesNo
}
