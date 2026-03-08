import { Capacitor } from "@capacitor/core";

/**
 * Check if running on native Android (where SMS reading is possible)
 */
export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

/**
 * Check if running on native platform (Android or iOS)
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Register a Capacitor plugin for reading SMS on Android.
 * This requires a custom Capacitor plugin or community plugin.
 * For now, we use a bridge pattern that works with the native layer.
 */
export async function readSMSMessages(): Promise<string[]> {
  if (!isNativeAndroid()) {
    throw new Error("SMS reading is only available on Android");
  }

  try {
    // This requires the @nicknisi/capacitor-sms or similar plugin
    // For now, we'll use Capacitor's registerPlugin pattern
    const { Plugins } = await import("@capacitor/core");
    const SMSReader = (Plugins as any).SMSReader;

    if (!SMSReader) {
      throw new Error("SMS Reader plugin not available");
    }

    const result = await SMSReader.getMessages({
      filter: "bank|transaction|debited|credited|payment|transferred",
      maxCount: 50,
    });

    return result.messages || [];
  } catch (error) {
    console.error("Failed to read SMS:", error);
    throw error;
  }
}
