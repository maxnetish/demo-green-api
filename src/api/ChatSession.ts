import type CheckAccountFound from './dto/CheckAccountFound'
import type InstanceState from './dto/InstanceState'
import type GreenApiCredentials from './GreenApiCredentials'

/**
 * Chat parameters state
 */
export default interface ChatSession {
  credentials: GreenApiCredentials
  state: InstanceState
  account: CheckAccountFound
}
