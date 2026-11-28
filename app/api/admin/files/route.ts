import { NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  if (!await getAdminIdentity()) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "ذخیره‌سازی در دسترس نیست." }, { status: 503 });
  const { data, error } = await client.from("order_files").select("id,original_filename,file_size_bytes,upload_status,processing_status,mime_type,created_at,orders(order_number,status)").order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "بارگذاری فهرست فایل‌ها انجام نشد." }, { status: 500 });
  return NextResponse.json({ files: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
