import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { callBardiaEdge } from "@/lib/supabase/edge";
import { verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({ fileId: z.string().uuid() });

export async function POST(request: NextRequest, context: { params: Promise<{ orderId: string }> }) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  const { orderId } = await context.params;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(`bardia_order_${orderId}`)?.value;
  if (!accessToken) return NextResponse.json({ error: "دسترسی این سفارش تأیید نشد." }, { status: 403 });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "شناسه‌ی فایل معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "شناسه‌ی فایل معتبر نیست." }, { status: 400 });
  const edge = await callBardiaEdge("complete-upload", { orderId, accessToken, fileId: parsed.data.fileId }, request.headers.get("origin"));
  if (!edge.ok) return NextResponse.json({ error: typeof edge.data.error === "string" ? edge.data.error : "تأیید دریافت فایل ناموفق بود." }, { status: edge.status });
  return NextResponse.json(edge.data);
}
