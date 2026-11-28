import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().min(12).max(128), confirmation: z.string().min(12).max(128) });

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const admin = await getAdminIdentity();
  if (!admin) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات معتبر نیست." }, { status: 400 }); }
  if (!parsed.success || parsed.data.newPassword !== parsed.data.confirmation) return NextResponse.json({ error: "گذرواژه‌ی تازه باید حداقل ۱۲ نویسه باشد و تکرار آن مطابقت کند." }, { status: 400 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "سرویس احراز هویت در دسترس نیست." }, { status: 503 });
  const email = `bardia-admin-${admin.username}@example.com`;
  const { error: reauthError } = await client.auth.signInWithPassword({ email, password: parsed.data.currentPassword });
  if (reauthError) return NextResponse.json({ error: "گذرواژه‌ی فعلی درست نیست." }, { status: 401 });
  const { error } = await client.auth.updateUser({ password: parsed.data.newPassword });
  if (error) return NextResponse.json({ error: "تغییر گذرواژه انجام نشد." }, { status: 400 });
  await client.from("admin_audit_logs").insert({ actor_id: admin.id, action: "admin_password_changed", entity_type: "admin_user", entity_id: admin.id });
  return NextResponse.json({ ok: true });
}
