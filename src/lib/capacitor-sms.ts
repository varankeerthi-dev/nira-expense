import { Capacitor, registerPlugin } from "@capacitor/core";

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

interface SMSReaderPlugin {
  getMessages(options: { filter: string; maxCount: number }): Promise<{ messages: string[] }>;
}

const SMSReader = registerPlugin<SMSReaderPlugin>("SMSReader");

/**
 * Read SMS messages on Android using a native Capacitor plugin.
 * Requires a custom Android plugin to be registered.
 */
export async function readSMSMessages(): Promise<string[]> {
  if (!isNativeAndroid()) {
    throw new Error("SMS reading is only available on Android");
  }

  try {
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
