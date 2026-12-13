import { Platform } from "react-native";

/** Expo push tokens are iOS/Android only; web uses in-app prefs without push delivery. */
export function isPushSupported(): boolean {
  return Platform.OS === "ios" || Platform.OS === "android";
}