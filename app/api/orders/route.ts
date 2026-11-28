import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { orderRequestSchema } from "@/lib/validation";
import { callBardiaEdge } from "@/lib/supabase/edge";
import { getRequestFingerprint, verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json({ error: "ثبت آنلاین سفارش هنوز پیکربندی نشده است. لطفاً با لابراتوار تماس بگیرید." }, { status: 503 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "اطلاعات فرم معتبر نیست." }, { status: 400 }); }
  const parsed = orderRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "نام، شماره تماس، نشانی یا مشخصات سفارش کامل نیست." }, { status: 400 });

  const edge = await callBardiaEdge("create-order", { order: parsed.data, requestKey: getRequestFingerprint(request) }, request.headers.get("origin"));
  if (!edge.ok) {
    const error = typeof edge.data.error === "string" ? edge.data.error : "ثبت سفارش انجام نشد.";
    return NextResponse.json({ error }, { status: edge.status });
  }
  const orderId = typeof edge.data.orderId === "string" ? edge.data.orderId : "";
  const orderNumber = typeof edge.data.orderNumber === "string" ? edge.data.orderNumber : "";
  const accessToken = typeof edge.data.accessToken === "string" ? edge.data.accessToken : "";
  if (!orderId || !orderNumber || !accessToken) return NextResponse.json({ error: "پاسخ سرور معتبر نیست." }, { status: 502 });

  const cookieStore = await cookies();
  cookieStore.set(`bardia_order_${orderId}`, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  return NextResponse.json({ orderId, orderNumber, status: "received" }, { status: 201 });
}
