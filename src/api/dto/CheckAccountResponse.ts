import type CheckAccountFound from './CheckAccountFound'

type CheckAccountResponse =
  | CheckAccountFound
  | { exist: false; chatId: string }
  | { status: false; reason: string; data?: unknown }

export type { CheckAccountResponse }
