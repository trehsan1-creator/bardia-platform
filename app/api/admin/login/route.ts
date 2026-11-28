import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServer } from "@/lib/supabase/server";
import { isRateLimited, verifySameOrigin, getRequestFingerprint } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({ username: z.string().trim().min(3).max(48).regex(/^[A-Za-z0-9][A-Za-z0-9._-]+$/), password: z.string().min(1).max(128) });

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const fingerprint = getRequestFingerprint(request);
  if (isRateLimited(`admin-login:${fingerprint}`)) return NextResponse.json({ error: "تلاش‌های زیادی انجام شده؛ کمی بعد دوباره امتحان کنید." }, { status: 429 });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات ورود معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "نام کاربری یا گذرواژه درست نیست." }, { status: 401 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "ورود مدیریت هنوز پیکربندی نشده است." }, { status: 503 });

  const username = parsed.data.username.toLowerCase();
  const email = `bardia-admin-${username}@example.com`;
  const { data: signedIn, error: signInError } = await client.auth.signInWithPassword({ email, password: parsed.data.password });
  if (signInError || !signedIn.user) return NextResponse.json({ error: "نام کاربری یا گذرواژه درست نیست." }, { status: 401 });

  const { data: admin, error: adminError } = await client.from("admin_users").select("id,is_active").eq("auth_user_id", signedIn.user.id).maybeSingle();
  if (adminError || !admin?.is_active) {
    await client.auth.signOut();
    return NextResponse.json({ error: "نام کاربری یا گذرواژه درست نیست." }, { status: 401 });
  }
  await client.from("admin_users").update({ last_login_at: new Date().toISOString() }).eq("id", admin.id);
  return NextResponse.json({ ok: true });
}
