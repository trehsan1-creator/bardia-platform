import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { callBardiaEdge } from "@/lib/supabase/edge";
import { getRequestFingerprint, isRateLimited, verifyBootstrapSecret, verifySameOrigin } from "@/lib/security";
import { z } from "zod";

export const runtime = "nodejs";
const schema = z.object({
  fullName: z.string().trim().min(2).max(120),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]{2,47}$/),
  password: z.string().min(12).max(128),
  passwordConfirmation: z.string().min(12).max(128),
  bootstrapSecret: z.string().min(1).max(512),
});

export async function GET(request: NextRequest) {
  if (!process.env.ADMIN_BOOTSTRAP_SECRET || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ available: false }, { status: 503 });
  }
  const edge = await callBardiaEdge("bootstrap-state", {}, request.headers.get("origin"));
  if (!edge.ok) return NextResponse.json({ available: false }, { status: edge.status });
  return NextResponse.json({ available: edge.data.available === true }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const fingerprint = getRequestFingerprint(request);
  if (isRateLimited(`bootstrap:${fingerprint}`)) return NextResponse.json({ error: "تلاش‌های زیادی انجام شده؛ کمی بعد دوباره امتحان کنید." }, { status: 429 });

  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات فرم معتبر نیست." }, { status: 400 }); }
  if (!parsed.success || parsed.data.password !== parsed.data.passwordConfirmation) {
    return NextResponse.json({ error: "نام، نام کاربری یا گذرواژه با شرایط لازم مطابقت ندارد." }, { status: 400 });
  }
  const expected = process.env.ADMIN_BOOTSTRAP_SECRET;
  if (!expected || !verifyBootstrapSecret(parsed.data.bootstrapSecret, expected)) {
    return NextResponse.json({ error: "اطلاعات راه‌اندازی معتبر نیست." }, { status: 403 });
  }

  const edge = await callBardiaEdge("admin-bootstrap", {
    fullName: parsed.data.fullName,
    username: parsed.data.username,
    password: parsed.data.password,
    passwordConfirmation: parsed.data.passwordConfirmation,
    bootstrapSecret: parsed.data.bootstrapSecret,
    requestKey: fingerprint,
  }, request.headers.get("origin"));
  if (!edge.ok) return NextResponse.json({ error: typeof edge.data.error === "string" ? edge.data.error : "راه‌اندازی مدیر انجام نشد." }, { status: edge.status });

  const session = edge.data.session as { access_token?: string; refresh_token?: string } | undefined;
  if (!session?.access_token || !session.refresh_token) {
    return NextResponse.json({ needsLogin: true, message: edge.data.message ?? "حساب مدیر ساخته شد؛ وارد شوید." }, { status: 201 });
  }
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ needsLogin: true, message: "حساب ساخته شد؛ اکنون وارد شوید." }, { status: 201 });
  const { error } = await client.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
  if (error) return NextResponse.json({ needsLogin: true, message: "حساب ساخته شد؛ اکنون وارد شوید." }, { status: 201 });
  return NextResponse.json({ redirectTo: "/admin" }, { status: 201 });
}
