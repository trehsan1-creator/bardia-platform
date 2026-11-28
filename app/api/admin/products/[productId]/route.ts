import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000),
  status: z.enum(["draft", "active", "archived"]),
  isPublished: z.boolean(),
  requiresConfiguration: z.boolean(),
  requiresQuote: z.boolean(),
  basePriceToman: z.number().int().nonnegative().nullable(),
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ productId: string }> }) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const admin = await getAdminIdentity();
  if (!admin) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const { productId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(productId)) return NextResponse.json({ error: "محصول معتبر نیست." }, { status: 400 });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات محصول معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "اطلاعات محصول معتبر نیست." }, { status: 400 });
  const value = parsed.data;
  if (value.isPublished && (value.status !== "active" || value.requiresConfiguration || (!value.requiresQuote && value.basePriceToman === null))) {
    return NextResponse.json({ error: "برای انتشار، وضعیت فعال و مشخصات کامل لازم است؛ قیمت را فقط پس از تأیید لابراتوار ثبت کنید." }, { status: 400 });
  }
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const { data, error } = await client.from("products").update({
    name: value.name,
    description: value.description,
    status: value.status,
    is_published: value.isPublished,
    requires_configuration: value.requiresConfiguration,
    requires_quote: value.requiresQuote,
    base_price_toman: value.requiresQuote ? null : value.basePriceToman,
    updated_at: new Date().toISOString(),
  }).eq("id", productId).select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "ذخیره‌ی محصول انجام نشد." }, { status: 400 });
  await client.from("admin_audit_logs").insert({ actor_id: admin.id, action: "product_updated", entity_type: "product", entity_id: productId, details: { status: value.status, is_published: value.isPublished } });
  return NextResponse.json({ ok: true });
}
