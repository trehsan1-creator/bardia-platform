import type { SupabaseClient } from "@supabase/supabase-js";
import { hashToken } from "@/lib/security";

export async function enforcePersistentRateLimit(
  client: SupabaseClient,
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const { data, error } = await client.rpc("consume_rate_limit", {
    p_key_hash: hashToken(key),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) return { limited: true, unavailable: true };
  return { limited: data === true, unavailable: false };
}
