import "react-native-url-polyfill/auto";

import { Platform } from "react-native";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseAuthEnabled } from "@/api/config";
import { authStorage } from "@/lib/authStorage";

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseAuthEnabled()) return null;
  if (client) return client;
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  if (!url || !key) return null;
  client = createClient(url, key, {
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === "web",
    },
  });
  return client;
}

export type { Session };