import { NextRequest, NextResponse } from "next/server";
import { getAdminIdentity } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(_request: NextRequest, context: { params: Promise<{ fileId: string }> }) {
  const admin = await getAdminIdentity();
  if (!admin) return NextResponse.json({ error: "اجازه‌ی دسترسی ندارید." }, { status: 401 });
  const { fileId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(fileId)) return NextResponse.json({ error: "فایل معتبر نیست." }, { status: 400 });
  const client = await createSupabaseServer();
  if (!client) return NextResponse.json({ error: "ذخیره‌سازی در دسترس نیست." }, { status: 503 });
  const { data: file } = await client.from("order_files").select("storage_bucket,storage_path,original_filename").eq("id", fileId).maybeSingle();
  if (!file) return NextResponse.json({ error: "فایل پیدا نشد." }, { status: 404 });
  const { data, error } = await client.storage.from(file.storage_bucket).createSignedUrl(file.storage_path, 60, { download: file.original_filename });
  if (error || !data?.signedUrl) return NextResponse.json({ error: "پیوند خصوصی فایل ساخته نشد." }, { status: 500 });
  return NextResponse.json({ url: data.signedUrl }, { headers: { "Cache-Control": "no-store" } });
}
