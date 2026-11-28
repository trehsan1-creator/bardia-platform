import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function GET() {
  if (!await getAdminIdentity()) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const { data, error } = await client.from("partnership_inquiries").select("id,name,phone,message,status,created_at").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "درخواست‌های همکاری بارگذاری نشدند." }, { status: 500 });
  return NextResponse.json({ inquiries: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  if (!await getAdminIdentity()) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const schema = z.object({ id: z.string().uuid(), status: z.enum(["new", "contacted", "accepted", "declined"]) });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات درخواست معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "وضعیت معتبر نیست." }, { status: 400 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const { error } = await client.from("partnership_inquiries").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error) return NextResponse.json({ error: "ذخیره‌ی وضعیت انجام نشد." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
