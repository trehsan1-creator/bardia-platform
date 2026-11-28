import { NextRequest, NextResponse } from "next/server";
import { adminOrderPatchSchema } from "@/lib/validation";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function GET() {
  const admin = await getAdminIdentity();
  if (!admin) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });
  const { data, error } = await client.from("orders")
    .select("id,order_number,status,payment_status,total_price_toman,price_confirmed,delivery_city,delivery_address,created_at,internal_note,customers(full_name,phone),order_items(product_name,quantity,configuration),order_files(id,original_filename,file_size_bytes,upload_status,processing_status)")
    .order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "بارگذاری سفارش‌ها انجام نشد." }, { status: 500 });
  return NextResponse.json({ orders: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const admin = await getAdminIdentity();
  if (!admin) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  let parsed: ReturnType<typeof adminOrderPatchSchema.safeParse>;
  try { parsed = adminOrderPatchSchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات تغییر سفارش معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "اطلاعات تغییر سفارش معتبر نیست." }, { status: 400 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "پایگاه‌داده در دسترس نیست." }, { status: 503 });

  if (parsed.data.confirmPrice) {
    const { error } = await client.rpc("admin_confirm_order_quote", {
      p_order_id: parsed.data.orderId,
      p_total_price_toman: parsed.data.totalPriceToman!,
      p_note: null,
    });
    if (error) {
      const message = error.message.includes("paid order quote")
        ? "پس از تأیید پرداخت، مبلغ سفارش قابل تغییر نیست."
        : "ثبت قیمت نهایی انجام نشد؛ دسترسی مدیر و وضعیت سفارش را بررسی کنید.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  let order: unknown = null;
  if (parsed.data.status || parsed.data.paymentStatus || parsed.data.note?.trim()) {
    const { data, error } = await client.rpc("admin_update_order", {
      p_order_id: parsed.data.orderId,
      p_new_status: parsed.data.status ?? null,
      p_note: parsed.data.note?.trim() || null,
      p_payment_status: parsed.data.paymentStatus ?? null,
    });
    if (error) {
      const message = error.message.includes("confirmed quote")
        ? "برای تأیید پرداخت، ابتدا مبلغ نهایی را در پنل ثبت و تأیید کنید."
        : "به‌روزرسانی سفارش انجام نشد؛ وضعیت را بررسی کنید.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    order = data;
  }
  return NextResponse.json({ ok: true, order });
}
