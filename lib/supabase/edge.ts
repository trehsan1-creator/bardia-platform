export type BardiaEdgeResponse = {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
};

export async function callBardiaEdge(
  action: string,
  payload: Record<string, unknown> = {},
  origin?: string | null,
): Promise<BardiaEdgeResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const internalSecret = process.env.BARDIA_INTERNAL_API_SECRET;
  if (!url || !key || !internalSecret) return { ok: false, status: 503, data: { error: "اتصال سرور هنوز پیکربندی نشده است." } };

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/functions/v1/bardia-api`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "x-bardia-internal-key": internalSecret,
        ...(origin ? { Origin: origin } : {}),
      },
      body: JSON.stringify({ action, ...payload }),
      cache: "no-store",
    });
    let data: Record<string, unknown> = {};
    try { data = await response.json() as Record<string, unknown>; } catch { /* no body */ }
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 503, data: { error: "اتصال امن به سرور برقرار نشد." } };
  }
}
