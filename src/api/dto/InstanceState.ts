export type InstanceStateName =
  | 'authorized'
  | 'notAuthorized'
  | 'blocked'
  | 'sleepMode'
  | 'starting'
  | 'yellowCard'
  | 'suspended'
  | 'pendingPassword'

export default interface InstanceState {
  stateInstance: InstanceStateName
  suspendedType?: 'real' | 'shadow'
  suspendedUntil?: number
}
