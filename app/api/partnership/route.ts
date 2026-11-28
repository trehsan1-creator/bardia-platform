import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callBardiaEdge } from "@/lib/supabase/edge";
import { getRequestFingerprint, verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
const schema = z.object({ name: z.string().trim().min(2).max(90), phone: z.string().trim().min(8).max(20), message: z.string().trim().max(1000).optional().default("") });

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 403 });
  let parsed: ReturnType<typeof schema.safeParse>;
  try { parsed = schema.safeParse(await request.json()); }
  catch { return NextResponse.json({ error: "اطلاعات فرم معتبر نیست." }, { status: 400 }); }
  if (!parsed.success) return NextResponse.json({ error: "نام یا شماره‌ی تماس را بررسی کنید." }, { status: 400 });
  const edge = await callBardiaEdge("partnership", { ...parsed.data, requestKey: getRequestFingerprint(request) }, request.headers.get("origin"));
  if (!edge.ok) return NextResponse.json({ error: typeof edge.data.error === "string" ? edge.data.error : "ثبت درخواست ناموفق بود." }, { status: edge.status });
  return NextResponse.json({ message: edge.data.message }, { status: 201 });
}
