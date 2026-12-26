import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

export function hapticLight(): void {
  if (!Capacitor.isNativePlatform()) return
  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
}

export function hapticMedium(): void {
  if (!Capacitor.isNativePlatform()) return
  void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {})
}

export function hapticSuccess(): void {
  if (!Capacitor.isNativePlatform()) return
  void Haptics.notification({ type: NotificationType.Success }).catch(() => {})
}
