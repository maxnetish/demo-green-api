import type CheckAccountFound from './dto/CheckAccountFound'
import type InstanceSettings from './dto/InstanceSettings'
import type InstanceState from './dto/InstanceState'
import type GreenApiCredentials from './GreenApiCredentials'

export default interface ChatSession {
  credentials: GreenApiCredentials
  state: InstanceState
  settings: InstanceSettings
  account: CheckAccountFound
}
