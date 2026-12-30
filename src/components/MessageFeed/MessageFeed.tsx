import { useEffect, useState } from 'react'
import { switchMap, timer } from 'rxjs'
import type ChatSession from '../../api/ChatSession'
import type Notification from '../../api/dto/Notification'
import { pollNotifications } from '../../api/pollNotifications'
import type ChatMessage from './ChatMessage'
import MessageForm from './MessageForm'
import styles from './MessageFeed.module.css'

function toChatMessage(
  notification: Notification,
  chatId: string,
): ChatMessage | undefined {
  const messageData = notification.messageData
  const text = messageData?.textMessageData?.textMessage

  if (messageData?.typeMessage !== 'textMessage' || !text) return undefined
  if (notification.senderData?.chatId !== chatId) return undefined

  return {
    id: notification.idMessage ?? String(notification.timestamp),
    text,
    type: notification.typeWebhook === 'incomingMessageReceived' ? 'incoming' : 'outcoming',
    timestamp: notification.timestamp * 1000,
  };
}

function addMessage(
  messages: ChatMessage[],
  message: ChatMessage,
): ChatMessage[] {
  // If feed already contains oncoming message do nothing
  if (messages.some((item) => item.id === message.id)) {
    return messages;
  }

  return [...messages, message]
}

function MessageFeed({session}: { session: ChatSession }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [feedError, setFeedError] = useState<string>()

  useEffect(() => {
    // StrictMode runs the effect twice in dev, so the polling starts one
    // macrotask later: the first mount is cancelled before its request begins.
    const subscription = timer(0)
      .pipe(
        switchMap(() =>
          pollNotifications({credentials: session.credentials}),
        ),
      )
      .subscribe({
        next: (notification) => {
          const message = toChatMessage(notification, session.account.chatId)
          if (!message) return;

          setMessages((prev) => addMessage(prev, message))
        },
        error: (error: unknown) => {
          setFeedError(
            error instanceof Error
              ? error.message
              : 'Не удалось получить сообщения',
          )
        },
      })

    // Stop polling on unmount
    return () => subscription.unsubscribe()
  }, [session])

  return (
    <section className={styles.feed}>
      {feedError && (
        <p className={styles.error} role="alert">
          {feedError}
        </p>
      )}

      <ol className={styles.messages}>
        {messages.map((message) => (
          <li
            key={message.id}
            className={`${styles.message} ${message.type === 'outcoming' ? styles.outcoming : ''}`}
          >
            <span className={styles.time}>
              {new Date(message.timestamp).toLocaleTimeString()}
            </span>
            <span className={styles.text}>{message.text}</span>
          </li>
        ))}
      </ol>

      <MessageForm
        session={session}
        onSent={(message) => setMessages((prev) => addMessage(prev, message))}
      />
    </section>
  )
}

export default MessageFeed
