import type TextMessageData from './TextMessageData'

export default interface MessageData {
  typeMessage: string
  textMessageData?: TextMessageData
}
