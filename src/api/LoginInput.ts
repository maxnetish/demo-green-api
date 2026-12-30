import type GreenApiCredentials from './GreenApiCredentials'

export default interface LoginInput extends GreenApiCredentials {
  phoneNumber: string
}
