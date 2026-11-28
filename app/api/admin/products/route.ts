import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{1,79}$/),
  description: z.string().trim().max(2000).default(""),
  categorySlug: z.enum(["prints", "boards", "albums"]),
});

export async function GET() {
  if (!await getAdminIdentity()) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const { data, error } = await client.from("products").select("id,slug,name,description,status,is_published,requires_configuration,requires_quote,base_price_toman,category_id,created_at").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "بارگذاری محصولات انجام نشد." }, { status: 500 });
  return NextResponse.json({ products: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  if (!await getAdminIdentity()) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  let parsed: ReturnType<typeof createSchema.safeParse>;
  try { parsed = createSchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات محصول معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "نام، نشانی یا دسته‌ی محصول را بررسی کنید." }, { status: 400 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const { data: category } = await client.from("product_categories").select("id").eq("slug", parsed.data.categorySlug).maybeSingle();
  if (!category) return NextResponse.json({ error: "دسته‌ی محصول پیدا نشد." }, { status: 400 });
  const { data, error } = await client.from("products").insert({
    category_id: category.id,
    slug: parsed.data.slug,
    name: parsed.data.name,
    description: parsed.data.description,
    status: "draft",
    is_published: false,
    requires_configuration: true,
    requires_quote: true,
    base_price_toman: null,
    specifications: { configuration_required: true },
  }).select("id,slug,name,status").single();
  if (error) return NextResponse.json({ error: "ساخت محصول انجام نشد؛ احتمالاً نشانی تکراری است." }, { status: 400 });
  return NextResponse.json({ product: data }, { status: 201 });
}
