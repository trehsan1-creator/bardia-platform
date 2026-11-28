import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { callBardiaEdge } from "@/lib/supabase/edge";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const uploadSchema = z.object({
  filename: z.string().trim().min(1).max(180),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic"]),
  size: z.number().int().positive().max(25 * 1024 * 1024),
});

export async function POST(request: NextRequest, context: { params: Promise<{ orderId: string }> }) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const { orderId } = await context.params;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(`bardia_order_${orderId}`)?.value;
  if (!accessToken) return NextResponse.json({ error: "دسترسی این سفارش تأیید نشد." }, { status: 403 });
  let parsed: ReturnType<typeof uploadSchema.safeParse>;
  try { parsed = uploadSchema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات فایل معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "فرمت یا اندازه‌ی فایل پشتیبانی نمی‌شود. حداکثر اندازه ۲۵ مگابایت است." }, { status: 400 });

  const edge = await callBardiaEdge("authorize-upload", { orderId, accessToken, file: parsed.data }, request.headers.get("origin"));
  if (!edge.ok) return NextResponse.json({ error: typeof edge.data.error === "string" ? edge.data.error : "ساخت پیوند بارگذاری ناموفق بود." }, { status: edge.status });
  return NextResponse.json(edge.data);
}
