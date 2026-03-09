import { Capacitor } from "@capacitor/core";

/**
 * Returns true when running inside a Capacitor native shell (Android/iOS APK).
 * Uses Capacitor.isNativePlatform() which is the most reliable check.
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Returns the current platform: 'android' | 'ios' | 'web'
 */
export function getPlatform(): string {
  return Capacitor.getPlatform();
}

/** React hook wrapper */
export function useIsNative() {
  return isNativePlatform();
}
