import { defer, filter, map, of, repeat, switchMap, type Observable } from 'rxjs'
import type Notification from './dto/Notification'
import type GreenApiCredentials from './GreenApiCredentials'
import { deleteNotification, receiveNotification } from './greenApi'

/**
 * Delay between polling steps
 */
const POLL_PAUSE_MS = 1000;

/**
 * Endless notification polling: ReceiveNotification -> DeleteNotification -> repeat.
 *
 * Emits notification bodies only; `null` means the queue is empty and the next
 * cycle starts right away. Unsubscribing aborts the pending request.
 */
export function pollNotifications({
  credentials,
}: {
  credentials: GreenApiCredentials
}): Observable<Notification> {
  // One step:
  const cycle$ = defer(() => {
    // request notifications
    return receiveNotification({credentials}).pipe(
      switchMap((response) => {

        // Empty response, nothing to do here
        if (!response) {
          return of(undefined)
        }

        // got notification, remove it from server queue to not receive in next step
        return deleteNotification({
          credentials,
          receiptId: response.receiptId,
        }).pipe(map(() => response.body))
      }),
    );
  });

  return cycle$.pipe(
    // Repeat step while subscription live
    repeat({delay: POLL_PAUSE_MS}),
    // Do not emit empty emits
    filter(
      (notification): notification is Notification => notification !== undefined,
    ),
  );
}
