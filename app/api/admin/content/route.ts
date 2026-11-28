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
  const { data, error } = await client.from("content_blocks").select("id,block_key,title,body,is_published,updated_at").order("block_key");
  if (error) return NextResponse.json({ error: "محتوا بارگذاری نشد." }, { status: 500 });
  return NextResponse.json({ blocks: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const admin = await getAdminIdentity();
  if (!admin) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const schema = z.object({ id: z.string().uuid().optional(), blockKey: z.string().trim().min(2).max(80).regex(/^[a-z0-9_-]+$/), title: z.string().trim().max(180), body: z.string().trim().max(2000), isPublished: z.boolean() });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات محتوا معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "کلید یا متن محتوا معتبر نیست." }, { status: 400 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const values = { block_key: parsed.data.blockKey, title: parsed.data.title, body: parsed.data.body, is_published: parsed.data.isPublished, updated_by: admin.id, updated_at: new Date().toISOString() };
  const query = parsed.data.id
    ? client.from("content_blocks").update(values).eq("id", parsed.data.id)
    : client.from("content_blocks").upsert(values, { onConflict: "block_key" });
  const { error } = await query;
  if (error) return NextResponse.json({ error: "ذخیره‌ی محتوا انجام نشد." }, { status: 400 });
  await client.from("admin_audit_logs").insert({ actor_id: admin.id, action: "content_updated", entity_type: "content", entity_id: parsed.data.blockKey, details: { published: parsed.data.isPublished } });
  return NextResponse.json({ ok: true });
}
