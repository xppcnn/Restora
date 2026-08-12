import { defaultRestPolicy } from '@restora/domain'
import type { AppSettings } from '@restora/shared-types'

export const defaultAppSettings: AppSettings = {
  restPolicy: defaultRestPolicy,
  theme: 'system',
  launchAtLogin: true,
  onboardingCompleted: false
}
